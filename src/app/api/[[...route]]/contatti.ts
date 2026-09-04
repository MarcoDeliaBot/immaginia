// ─────────────────────────────────────────────────────────────────────────────
// LE ROTTE DEL CONTATTO (voce 36) — `/api/contatti/*`
//
// ── PERCHÉ UN MODULO SUO E NON UN PEZZO DI `social.ts` ──
// Due ragioni, e la prima non è il budget. Una richiesta di contatto NON è
// un'interazione social: non ha cuori, non entra nella galleria, non alimenta
// il ranking. È il canale con cui una persona che cerca un lavoro grafico
// raggiunge chi lo fa. Tenerla vicino ai like avrebbe fatto sembrare
// «un'altra reazione» una cosa che ha bisogno di consenso, stati e blocco.
// La seconda: `social.ts` è a una riga dal suo tetto, e la risposta prevista
// dal progetto è estrarre, non alzare.
//
// ── CHE COSA FA QUESTA ROTTA, E CHE COSA NO ──
// Fa il **controllo d'accesso** e la traduzione HTTP. Le regole stanno in
// `lib/contatti.ts`, la scrittura in `lib/server/contatti-store.ts`. Qui non c'è
// nessuna decisione di prodotto: se la trovi, è nel posto sbagliato.
//
// ── ⚠️ COSA NON ATTRAVERSA MAI QUESTE RIGHE ──
// Indirizzi di posta elettronica. Né in ingresso (non c'è nessun campo email
// nel corpo: chi scrive è già autenticato) né in uscita (`formattaRichiesta`
// elenca i campi a mano). E nessun `logActivity` porta con sé il testo del
// messaggio: si registra CHE una richiesta è partita e verso chi, non che cosa
// diceva.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono, type Context } from "hono";
import { sql } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import { logActivity } from "@/lib/activity";
import { getClientIp } from "@/lib/rate-limit";
import { consumeRateLimitCondiviso } from "@/lib/rate-limit-condiviso";
import { getDbTx } from "@/db/drizzle-tx";
import { notify, userIdByHandleStretto } from "@/lib/server/social-graph";
import {
  ensureSocialSafetyTables,
  ensureSupportTables,
} from "@/db/ensure-product-tables";
import {
  AZIONI_CONTATTO,
  MOTIVI_CONTATTO,
  eAzioneContatto,
  motivoPubblico,
  statoHttpDelRifiuto,
} from "@/lib/contatti";
import {
  agisciSuRichiesta,
  creaRichiestaContatto,
  daLeggere,
  dipendenzeReali,
  richiesteDi,
  segnaLette,
} from "@/lib/server/contatti-store";

const meDi = (c: { get: (key: "authUser") => { token?: { id?: string } } }) =>
  c.get("authUser").token?.id ?? null;

/**
 * La richiesta arriva da noi?
 *
 * ── ⚠️ PERCHÉ NON BASTA IL COOKIE `SameSite=Lax` ──
 * Basterebbe, in un browser aggiornato: `Lax` non si porta dietro il cookie di
 * sessione su una POST partita da un altro sito, e la richiesta arriverebbe
 * senza sessione. Ma quella garanzia vive in una libreria e in un browser, cioè
 * in due posti che questa consegna non controlla e non misura. Qui ce n'è una
 * seconda, che sta nel nostro codice e ha una prova che la guarda.
 *
 * L'`Origin` ASSENTE non viene bloccata, ed è una decisione: i client che non
 * sono browser non la mandano affatto, e rifiutarli vorrebbe dire rompere ogni
 * chiamata fatta da uno script. Un browser, su una POST, la manda **sempre** —
 * quindi l'assenza non è un modo per aggirare il controllo da una pagina web.
 *
 * Il confronto è con l'host della richiesta stessa, non con un elenco scritto a
 * mano: un elenco è una cosa che il giorno del cambio di dominio nessuno
 * aggiorna.
 */
const daNoi = (c: Context): boolean => {
  const origine = c.req.header("origin");
  if (!origine) return true;
  // Le tre facce dello stesso host, in ordine di attendibilita': quello che il
  // proxy dichiara, quello che il browser ha scritto, e quello dell'indirizzo
  // con cui la richiesta e' arrivata fin qui. Non e' un elenco di siti amici:
  // sono tre modi di chiedere «da dove sei entrato».
  const nostri = [
    c.req.header("x-forwarded-host"),
    c.req.header("host"),
    URL.canParse(c.req.url) ? new URL(c.req.url).host : null,
  ].filter((h): h is string => Boolean(h));
  try {
    return nostri.includes(new URL(origine).host);
  } catch {
    // `Origin: null` (sandbox, redirect fra origini) finisce qui: non è nostra.
    return false;
  }
};

const app = new Hono()
  // Stesso guardrail delle mutazioni social: un tetto per indirizzo di rete,
  // che vale anche per chi ha più account. Il limite per persona è un altro e
  // vive in `social-integrity.ts`: servono tutti e due, perché il primo non
  // vede i multi-account e il secondo non vede le botnet.
  .use("*", async (c, next) => {
    if (c.req.method === "POST") {
      // ⚠️ L'origine si guarda PRIMA del limite e prima della sessione: una
      // richiesta che non è nostra non deve nemmeno consumare il contatore di
      // chi la subisce.
      if (!daNoi(c)) return c.json({ error: "origine" }, 403);
      const ip = getClientIp(c.req.raw.headers);
      // 127: il freno passa dallo store condiviso (voce 10, tranche 0).
      // Con RATE_LIMIT_STORE assente è la memoria di sempre: comportamento invariato.
      const limite = await consumeRateLimitCondiviso(`contatti-write:${ip}`, 30, 15 * 60_000, getDbTx);
      c.header("X-RateLimit-Remaining", String(limite.remaining));
      if (!limite.allowed) {
        c.header("Retry-After", String(limite.retryAfter));
        return c.json({ error: "rate-limit", retryAfter: limite.retryAfter }, 429);
      }
    }
    await next();
  })

  // ── Le mie richieste: ricevute e inviate ──
  .get("/", verifyAuth(), async (c) => {
    const me = meDi(c);
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    return c.json(await richiesteDi(me));
  })

  // ── Quante ne devo ancora guardare (il pallino) ──
  .get("/conteggio", verifyAuth(), async (c) => {
    const me = meDi(c);
    if (!me) return c.json({ daLeggere: 0 });
    return c.json({ daLeggere: await daLeggere(me) });
  })

  // ── Le ho aperte: spegni il pallino (non cambia nessuno stato) ──
  .post("/lette", verifyAuth(), async (c) => {
    const me = meDi(c);
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    await segnaLette(me);
    return c.json({ ok: true });
  })

  // ── Apri una richiesta verso un @handle ──
  .post(
    "/",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        handle: z.string().trim().min(1).max(40),
        motivo: z.enum(MOTIVI_CONTATTO),
        // ⚠️ Il tetto qui è più alto di `LUNGHEZZA_MASSIMA` di proposito: la
        // lunghezza la giudica il modulo delle regole, che sa rispondere
        // «troppo lungo» con un testo comprensibile. Se la rifiutasse il
        // validatore, l'utente riceverebbe un 400 muto di Zod dopo aver
        // scritto mille parole.
        messaggio: z.string().max(4_000),
      }),
    ),
    async (c) => {
      const me = meDi(c);
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const corpo = c.req.valid("json");
      // ⚠️ La versione STRETTA: se il database non risponde, l'errore risale e
      // il gestore centrale risponde 503. Con quella morbida un guasto
      // rispondeva «questa persona non esiste» — cioè mandava qualcuno a
      // ricontrollare una @ che era giusta, e faceva sparire dal prodotto una
      // funzione che era solo momentaneamente muta.
      const destinatarioId = await userIdByHandleStretto(
        corpo.handle.toLowerCase().trim(),
      );
      if (!destinatarioId) return c.json({ error: "not-found" }, 404);

      const esito = await creaRichiestaContatto(
        {
          mittenteId: me,
          destinatarioId,
          motivo: corpo.motivo,
          messaggio: corpo.messaggio,
        },
        dipendenzeReali(
          async ({ destinatarioId: a, mittenteId: attore, richiestaId }) => {
            // ⚠️ `meta` porta il MOTIVO (una delle cinque parole chiuse), mai
            // il testo: la campanella si legge in un elenco, e il testo si
            // legge dopo aver accettato.
            await notify({
              userId: a,
              type: "contatto_richiesta",
              actorId: attore,
              targetId: richiestaId,
              meta: corpo.motivo,
            });
          },
          (mittenteId, altroId) => {
            void logActivity(mittenteId, "contatto.richiesta", altroId);
          },
        ),
      );

      if (!esito.ok) {
        // ⚠️ `motivoPubblico` NON e' una traduzione del motivo: e' una
        // riduzione. Tre rifiuti diversi escono con lo stesso codice, perche'
        // distinguerli qui vorrebbe dire dire a qualcuno che e' stato bloccato.
        //
        // ── ⚠️ E IL CONFRONTO E' CON `undefined`, NON UN CONTROLLO DI VERITA' ──
        // Prima era `esito.retryAfter ? … : {}`. Sembra la stessa cosa e non lo
        // e': uno `0` e' falsy, quindi spariva. Il tetto del giorno rispondeva
        // proprio `0`, e per un ciclo intero nessuno se n'e' accorto perche'
        // questa riga lo cancellava prima che arrivasse a qualcuno. Adesso
        // quello che dice il negozio dati ESCE, giusto o sbagliato che sia — e
        // se torna a essere sbagliato si vede.
        const attesa = esito.retryAfter;
        if (attesa !== undefined) c.header("Retry-After", String(attesa));
        return c.json(
          {
            error: motivoPubblico(esito.motivo),
            ...(attesa !== undefined ? { retryAfter: attesa } : {}),
          },
          statoHttpDelRifiuto(esito.motivo),
        );
      }
      return c.json({ ok: true, id: esito.id });
    },
  )

  // ⚠️ L'ORDINE DI QUESTE DUE ROTTE E' UNA CONDIZIONE DI CORRETTEZZA, non uno
  // stile. La via fissa `/<id>/segnala` deve stare PRIMA di `/<id>/<azione>`:
  // Hono prova le rotte in ordine di registrazione, e la seconda combacia per
  // forma anche con «segnala» — il suo validatore rifiuta la parola e risponde
  // 400 senza che la prima venga mai raggiunta. Misurato: con l'ordine
  // sbagliato la segnalazione rispondeva 400, con questo risponde 200.
  // La prova che lo tiene fermo sta in `tests/contatti.test.ts`.
  // ── Segnala chi ha scritto: stessa coda di moderazione delle altre ──
  .post(
    "/:id/segnala",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string().trim().min(1).max(100) })),
    zValidator(
      "json",
      z.object({
        reason: z.enum([
          "spam",
          "harassment",
          "inappropriate",
          "impersonation",
          "copyright",
          "other",
        ]),
        details: z.string().trim().max(1_000).optional(),
      }),
    ),
    async (c) => {
      const me = meDi(c);
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const { id } = c.req.valid("param");
      const { reason, details } = c.req.valid("json");
      try {
        await Promise.all([ensureSocialSafetyTables(), ensureSupportTables()]);
        // Solo chi l'ha ricevuta può segnalarla.
        const riga = rowsOf(
          await db.execute(sql`
            SELECT "destinatarioId" FROM "richiesta_contatto"
            WHERE "id" = ${id} LIMIT 1
          `),
        )[0];
        if (!riga || String(riga.destinatarioId ?? "") !== me) {
          return c.json({ error: "non-trovata" }, 404);
        }
        const inserita = rowsOf(
          await db.execute(sql`
            INSERT INTO "social_report"
              ("id", "reporterId", "targetType", "targetId", "reason")
            VALUES (${crypto.randomUUID()}, ${me}, 'contatto', ${id}, ${reason})
            ON CONFLICT ("reporterId", "targetType", "targetId") DO NOTHING
            RETURNING "id"
          `),
        );
        // Segnalare è anche rifiutare: nessuno segnala una richiesta e poi
        // vuole continuare a vedersela in attesa.
        await agisciSuRichiesta(id, me, "rifiuta");
        if (!inserita.length) return c.json({ ok: true, segnalata: true });

        const ticketId = crypto.randomUUID();
        const ticket = rowsOf(
          await db.execute(sql`
            INSERT INTO "ticket"
              ("id", "userId", "subject", "category", "status", "priority",
               "source", "refId", "createdAt", "updatedAt")
            VALUES (${ticketId}, ${me}, ${`Richiesta di contatto segnalata: ${id}`},
                    'segnalazione', 'aperto', 'alta', 'contatto', ${id}, now(), now())
            ON CONFLICT ("source", "refId") DO UPDATE SET "updatedAt" = now()
            RETURNING "id"
          `),
        );
        // ⚠️ Nel ticket va il motivo e quello che ha scritto CHI SEGNALA, non
        // il testo della richiesta: chi modera lo apre dall'identificativo. Una
        // copia in più dello stesso testo è una copia in più da cancellare il
        // giorno in cui qualcuno chiede di essere dimenticato.
        await db.execute(sql`
          INSERT INTO "ticket_message"
            ("id", "ticketId", "authorId", "fromAdmin", "text", "createdAt")
          VALUES (${crypto.randomUUID()}, ${String(ticket[0]?.id ?? ticketId)},
                  ${me}, false,
                  ${`Motivo: ${reason}\n${details ?? ""}`.trim()}, now())
        `);
        return c.json({ ok: true, segnalata: true });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )

  // ── Accetta / rifiuta / ritira ──
  .post(
    "/:id/:azione",
    // ⚠️ QUESTA GUARDIA STA PRIMA DELL'ACCESSO, ed è l'unico modo per far
    // rispondere «non esiste» a un indirizzo che non esiste. Questa via
    // combacia anche con `/r1/elimina` o `/r1/leggi`: se a scartarle fosse solo
    // il validatore — che gira dopo `verifyAuth()` — un tentativo senza
    // sessione riceverebbe 401, cioè «l'indirizzo c'è, entra e riprova».
    // Misurato: prima 401, adesso 404. La prova sta in `contatti-rotte.test.ts`.
    async (c, next) => {
      if (!eAzioneContatto(c.req.param("azione"))) {
        return c.json({ error: "non-trovata" }, 404);
      }
      await next();
    },
    verifyAuth(),
    zValidator(
      "param",
      z.object({
        id: z.string().trim().min(1).max(100),
        azione: z.enum(AZIONI_CONTATTO),
      }),
    ),
    async (c) => {
      const me = meDi(c);
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const { id, azione } = c.req.valid("param");
      const esito = await agisciSuRichiesta(id, me, azione);
      if (!esito.ok) {
        return c.json(
          { error: esito.errore },
          esito.errore === "non-trovata" ? 404 : esito.errore === "guasto" ? 503 : 409,
        );
      }
      // ⚠️ Si avvisa SOLO chi ha ricevuto un sì, e SOLO se la riga è cambiata
      // davvero. Un «ti ho rifiutato» non aiuta chi lo riceve e regala a chi
      // manda volantini la conferma che dall'altra parte c'è qualcuno che
      // legge; e un doppio clic su «accetta» non deve valere due campanelle e
      // due righe di registro per una decisione sola.
      if (esito.cambiata) {
        if (azione === "accetta") {
          await notify({
            userId: esito.altroId,
            type: "contatto_accettato",
            actorId: me,
            targetId: id,
          });
        }
        void logActivity(me, `contatto.${azione}`, esito.altroId);
      }
      return c.json({ ok: true, stato: esito.stato, cambiata: esito.cambiata });
    },
  );

export default app;
