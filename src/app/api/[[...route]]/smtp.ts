// ─────────────────────────────────────────────────────────────────────────────
// IMPOSTAZIONI SMTP — rotte (26/7, richiesta di Marco).
//
// Solo superuser: chi può cambiare il server di posta può far partire email a
// nome del dominio, ed è un potere che non si condivide con gli admin.
//
// La password **non esce mai** da qui: in lettura si dice soltanto se c'è.
//
// Correzione del 26/7, dopo una segnalazione di Marco: il pannello diceva
// «impostazioni salvate» e subito sotto «nessun server configurato». Il
// salvataggio riusciva, la **rilettura** falliva in silenzio, e la risposta
// dichiarava `source: "database"` senza averlo verificato. Ora dopo aver
// scritto si **rilegge**, e si riferisce quello che si è letto davvero: una
// scrittura riuscita non è una configurazione attiva finché non la si rivede.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono } from "hono";

import {
  allowAdminSuper,
  type AdminVariables,
} from "@/lib/server/admin-auth";
import { zValidator } from "@hono/zod-validator";
import {
  SMTP_PORTS,
  describeSmtp,
  extractEmail,
  mergeSmtp,
  smtpWarnings,
  validateSmtp,
} from "@/lib/smtp-config";
import { loadSmtp, saveSmtpConfig } from "@/lib/server/smtp-store";
import { destinatarioAvviso } from "@/lib/server/ticket-avviso";
import {
  DKIM_SELECTORS,
  checkMailDns,
  mailDnsVerdict,
} from "@/lib/mail-dns";

/**
 * Alcuni errori di invio hanno una causa nota e una soluzione precisa: dirla
 * qui evita di far cercare a mano un messaggio in inglese. Si **aggiunge** al
 * messaggio del server, non lo sostituisce: quello resta la fonte.
 */
const diagnosi = (message: string): string => {
  if (/self.signed|SELF_SIGNED|altnames|CERT_|unable to verify/i.test(message)) {
    return " — Il certificato TLS del server di posta non è valido per quel nome (spesso è quello predefinito di Plesk). Due strade: la definitiva è generare un Let's Encrypt nel pannello ServerPlan (includendo il sottodominio «mail») e assegnarlo al server di posta; la rapida è la spunta «accetta il certificato di questo server» qui sopra, che fa partire le email subito ma lascia la connessione non autenticata.";
  }
  if (/ENOTFOUND|getaddrinfo/i.test(message)) {
    return " — Quel nome non esiste nel DNS: controlla il server di posta in uscita. Per immaginia.com il record MX punta a mail.immaginia.com.";
  }
  if (/ETIMEDOUT|ECONNREFUSED/i.test(message)) {
    return " — Nessuna risposta su quella porta: prova la 465, l'unica aperta sul server di ServerPlan.";
  }
  if (/535|authentication|AUTH/i.test(message)) {
    return " — Utente o password non accettati: la casella deve esistere sul server, e l'utente è di norma l'indirizzo completo.";
  }
  return "";
};

/**
 * Interroga il DNS del dominio del mittente. Ogni ricerca può fallire e non
 * deve portarsi via le altre: un dominio senza `_dmarc` risponde con un
 * errore, ed è un'informazione, non un guasto.
 */
const leggiDnsPosta = async (dominio: string, host: string) => {
  const dns = await import("node:dns/promises");
  const txtDi = async (nome: string): Promise<string[]> => {
    try {
      return (await dns.resolveTxt(nome)).map((parti) => parti.join(""));
    } catch {
      return [];
    }
  };

  const [txt, dmarc, ...dkim] = await Promise.all([
    txtDi(dominio),
    txtDi(`_dmarc.${dominio}`),
    ...DKIM_SELECTORS.map(async (sel) =>
      (await txtDi(`${sel}._domainkey.${dominio}`)).length ? sel : "",
    ),
  ]);

  let ip: string | null = null;
  try {
    ip = (await dns.resolve4(host))[0] ?? null;
  } catch {
    ip = null; // l'SPF suggerito resterà quello generico
  }

  // Si interroga anche il **server di posta come nameserver**. Sembra strano e
  // scopre la trappola più costosa: Plesk e cPanel tengono una loro copia
  // della zona, ci scrivono l'SPF, e nessuno al mondo la legge. Senza questo
  // confronto il pannello direbbe «SPF assente» a chi ce l'ha davanti agli
  // occhi, e la reazione sarebbe riscriverlo nello stesso posto sbagliato.
  let txtServerPosta: string[] = [];
  if (ip) {
    try {
      const locale = new dns.Resolver({ timeout: 3_000, tries: 1 });
      locale.setServers([ip]);
      txtServerPosta = (await locale.resolveTxt(dominio)).map((parti) =>
        parti.join(""),
      );
    } catch {
      // Un server di posta che non fa anche da DNS è del tutto normale.
      txtServerPosta = [];
    }
  }

  return {
    txt,
    dmarc,
    dkimSelettori: dkim.filter(Boolean) as string[],
    ip,
    txtServerPosta,
  };
};

const app = new Hono<{ Variables: AdminVariables }>()
  // ── «Ho premuto invia e non è arrivata niente» (26/7) ──
  // Il server accettava l'email e Gmail la scartava, perché il dominio non ha
  // né SPF né DKIM. Nessuna schermata lo diceva, e senza questa non c'era modo
  // di scoprirlo dal pannello: si vedeva solo «inviata» e una casella vuota.
  .get("/dns", async (c) => {
    if (!(await allowAdminSuper(c))) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const { config } = await loadSmtp();
    const mittente = extractEmail(config.from);
    const dominio = mittente?.split("@")[1];
    if (!dominio) {
      return c.json({
        ok: false,
        error: "Serve prima un mittente valido: è da lì che si ricava il dominio da controllare.",
      });
    }
    const facts = await leggiDnsPosta(dominio, config.host || dominio);
    const checks = checkMailDns(facts);
    return c.json({
      ok: true,
      dominio,
      ip: facts.ip,
      checks,
      verdetto: mailDnsVerdict(checks),
    });
  })
  .get("/", async (c) => {
    if (!(await allowAdminSuper(c))) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const loaded = await loadSmtp();
    // ── C'È QUALCUNO CHE RICEVE GLI AVVISI DEI TICKET? (voce 59, 6/8) ──
    // ⚠️ Nasce da un giro di diagnosi perso: Marco ha aperto un ticket, la mail
    // non è arrivata, e per sapere PERCHÉ bisognava andare nei log di Vercel.
    // Le cause possibili sono due — «nessun destinatario» e «la posta non
    // parte» — e sono in due posti diversi: qui si vede la prima, il pulsante
    // di prova qui sotto risponde alla seconda. **Esce solo un booleano e il
    // nome della variabile**: l'indirizzo non serve a chi guarda il pannello, e
    // un'email in una risposta HTTP è un'email in più in giro.
    const avvisoA = destinatarioAvviso(process.env);
    return c.json({
      ok: true,
      settings: describeSmtp(loaded.config),
      warnings: loaded.config.host ? smtpWarnings(loaded.config) : [],
      source: loaded.origine,
      lettura: loaded.lettura,
      dettaglio: loaded.dettaglio,
      ports: SMTP_PORTS,
      avvisoTicket: {
        configurato: avvisoA !== null,
        origine: process.env.SUPPORT_ALERT_TO?.trim()
          ? "SUPPORT_ALERT_TO"
          : process.env.SUPERUSER_EMAIL?.trim()
            ? "SUPERUSER_EMAIL"
            : null,
      },
    });
  })
  .post(
    "/",
    zValidator(
      "json",
      z.object({
        host: z.string().max(200),
        port: z.number(),
        user: z.string().max(200),
        // Vuota = «non cambiarla». Il pannello non la rimanda mai indietro.
        pass: z.string().max(400).optional(),
        from: z.string().max(200),
        // Deroga esplicita sulla verifica del certificato: assente = no.
        allowSelfSigned: z.boolean().optional(),
      }),
    ),
    async (c) => {
      if (!(await allowAdminSuper(c))) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const current = (await loadSmtp()).config;
      const merged = mergeSmtp(current, c.req.valid("json"));
      const check = validateSmtp(merged);
      if (!check.ok) return c.json({ ok: false, errors: check.errors }, 400);

      const saved = await saveSmtpConfig(
        check.config,
        (c.get("authUser") as { token?: { id?: string } } | null)?.token?.id ?? null,
      );
      if (!saved) {
        return c.json(
          {
            ok: false,
            errors: [
              "Tabella non ancora migrata: esegui «Esegui la migrazione» qui sopra e riprova.",
            ],
          },
          503,
        );
      }
      // Rilettura: è l'unico modo per sapere se ciò che si è scritto è anche
      // ciò che il resto dell'applicazione userà per spedire.
      const reread = await loadSmtp();
      if (reread.lettura !== "ok" || reread.origine !== "database") {
        return c.json(
          {
            ok: false,
            errors: [
              reread.lettura === "tabella-assente"
                ? "Scritto, ma la tabella delle impostazioni non si rilegge: esegui «Esegui la migrazione» qui sopra e salva di nuovo."
                : `Scritto, ma la rilettura non ha trovato la configurazione${
                    reread.dettaglio ? `: ${reread.dettaglio}` : "."
                  }`,
            ],
            settings: describeSmtp(reread.config),
            source: reread.origine,
            lettura: reread.lettura,
          },
          503,
        );
      }
      return c.json({
        ok: true,
        settings: describeSmtp(reread.config),
        warnings: smtpWarnings(reread.config),
        source: reread.origine,
        lettura: reread.lettura,
      });
    },
  )
  // Prova vera: si manda un'email e si riferisce che cosa ha risposto il
  // server. Una configurazione «salvata» non è una configurazione «che
  // funziona», e la differenza si scopre solo provando.
  .post(
    "/test",
    zValidator("json", z.object({ to: z.string().email().max(200) })),
    async (c) => {
      if (!(await allowAdminSuper(c))) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const loaded = await loadSmtp();
      const config = loaded.config;
      if (!config.host) {
        // Distinguere «non l'hai ancora salvata» da «non riesco a rileggerla»:
        // sono due problemi diversi e chiedono due gesti diversi.
        return c.json(
          {
            ok: false,
            error:
              loaded.lettura === "tabella-assente"
                ? "La tabella delle impostazioni non esiste ancora: premi «Esegui la migrazione» qui sopra, poi salva di nuovo."
                : loaded.lettura === "errore"
                  ? `Non riesco a rileggere le impostazioni salvate: ${loaded.dettaglio ?? "errore del database"}`
                  : "Nessun server di posta configurato: salva prima le impostazioni.",
          },
          400,
        );
      }
      const to = c.req.valid("json").to;
      try {
        const nodemailer = await import("nodemailer");
        const transporter = nodemailer.createTransport({
          host: config.host,
          port: config.port,
          secure: config.secure,
          auth: config.user ? { user: config.user, pass: config.pass } : undefined,
          // La deroga vale solo se è stata scelta: `rejectUnauthorized` resta
          // `true` in tutti gli altri casi, compreso quello in cui il campo
          // non è mai stato salvato.
          tls: { rejectUnauthorized: !config.allowSelfSigned },
        });
        await transporter.sendMail({
          from: config.from,
          to,
          subject: "Prova di invio — Immaginia",
          html:
            '<div style="font-family:Inter,Arial,sans-serif;font-size:15px;line-height:1.6;color:#1A1533">' +
            "<p>Se stai leggendo questa email, il server di posta di Immaginia funziona.</p>" +
            `<p style="color:#6B6580;font-size:13px">Inviata da ${config.host}:${config.port} come ${extractEmail(config.from) ?? config.from}.</p>` +
            "</div>",
        });
        return c.json({
          ok: true,
          message:
            // «Accettata», non «inviata». `sendMail` che non solleva
            // eccezioni significa che il server ha preso in carico il
            // messaggio: che poi arrivi dipende da chi lo riceve, e dire
            // «inviata» ha mandato Marco a cercare in una casella vuota (26/7).
            `Il server di posta ha accettato il messaggio per ${to}. Accettato non vuol dire consegnato: se non arriva entro qualche minuto usa «Controlla i record DNS» qui sotto — senza SPF e DKIM, Gmail scarta le email senza nemmeno metterle nello spam.` +
            (config.allowSelfSigned
              ? " ⚠️ Il certificato del server non è stato verificato: l'invio funziona, ma la connessione non è autenticata. Rimetti la spunta quando avrai un certificato valido."
              : ""),
        });
      } catch (error) {
        // Il messaggio del server di posta è la cosa più utile che abbiamo:
        // si riporta com'è, troncato, invece di un generico «non riuscito».
        const raw = String(error instanceof Error ? error.message : error);
        return c.json({
          ok: false,
          error: `Il server ha rifiutato l'invio: ${raw.slice(0, 240)}${diagnosi(raw)}`,
        });
      }
    },
  );

export default app;
