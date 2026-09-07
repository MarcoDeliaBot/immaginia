import { Hono } from "hono";
import { z } from "zod";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { and, eq, isNull, lt, or, sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { ensureOauthTables } from "@/db/ensure-product-tables";
import { oauthClients, oauthCodes, oauthTokens } from "@/db/schema";
import { getClientIp } from "@/lib/rate-limit";
import { consumeRateLimitCondiviso } from "@/lib/rate-limit-condiviso";
import { getDbTx } from "@/db/drizzle-tx";
import { logActivity } from "@/lib/activity";
import { risorsaMcp } from "@/lib/oauth/indirizzi";
import {
  ambitiDelRinnovo,
  esitoCodice,
  esitoRinnovo,
} from "@/lib/oauth/decisioni";
import {
  AMBITI_OAUTH,
  DURATE,
  PREFISSO_ACCESSO,
  PREFISSO_CLIENT,
  PREFISSO_CODICE,
  PREFISSO_RINNOVO,
  confrontaSegreti,
  erroreOauth,
  generaSegreto,
  improntaSegreto,
  leggiAmbiti,
  leggiRedirect,
  redirectAmmessa,
  redirectRegistrabile,
  rileggiAmbiti,
  scriviAmbiti,
  stessoDestinatario,
  verificaPkce,
} from "@/lib/oauth/protocollo";

// ═════════════════════════════════════════════════════════════════════════════
// GLI ENDPOINT OAUTH 2.1 (2/8)
// ═════════════════════════════════════════════════════════════════════════════
//
// ⚠️ QUI DENTRO NON SI STAMPA MAI NIENTE.
// Non c'è un solo `console.log` in questo file, e la mancanza è voluta. Ogni
// valore che passa di qui è un segreto o serve a ottenerne uno; un log di
// debug lasciato acceso — quello che si aggiunge «solo per capire perché non
// funziona» — mette un token spendibile nei log di Vercel, che restano, e che
// leggono più persone di quante ne autorizzerebbe chiunque. Quando serve
// capire, si guarda `activity_log`, che registra CHE COSA è successo e a chi,
// mai con che cosa.
//
// ⚠️ E GLI ERRORI SONO POCHI E GENERICI, DI PROPOSITO.
// `invalid_grant` risponde a: codice inesistente, scaduto, già speso, di un
// altro client, con la redirect sbagliata, con il PKCE che non torna. Sei casi,
// una risposta. Distinguerli sarebbe più gentile con chi sviluppa e sarebbe un
// oracolo per chi attacca: gli direbbe quale pezzo ha già indovinato.
// ═════════════════════════════════════════════════════════════════════════════

/** Quanto può durare al massimo un `state`, e quindi un giro di consenso. */
const MASSIMO_REDIRECT = 2_000;

const ora = () => new Date();

/**
 * Le intestazioni di ogni risposta OAuth. `no-store` è prescritto da RFC 6749
 * §5.1 per le risposte con i token: senza, un proxy intermedio può conservare
 * un access token e servirlo a qualcun altro.
 */
const senzaCache = (c: any) => {
  c.header("Cache-Control", "no-store");
  c.header("Pragma", "no-cache");
  c.header("X-Content-Type-Options", "nosniff");
};

const app = new Hono()
  .use("*", async (c, next) => {
    senzaCache(c);
    // I client OAuth possono essere pagine. Nessun cookie viaggia qui — il
    // token endpoint si autentica con PKCE o con il segreto nel corpo — quindi
    // `*` non concede niente a nessuno.
    c.header("Access-Control-Allow-Origin", "*");
    c.header("Access-Control-Allow-Headers", "Authorization, Content-Type");
    c.header("Access-Control-Allow-Methods", "POST, OPTIONS");
    await next();
  })
  // ⚠️ QUI NON C'È UN GESTORE DI `OPTIONS`, E NON È UNA DIMENTICANZA.
  // `src/app/api/[[...route]]/route.ts` esporta GET, POST, PATCH e DELETE: una
  // `OPTIONS` non arriva mai a Hono, quindi un gestore scritto qui sarebbe
  // codice morto che sembra una garanzia. Per aggiungerlo servirebbe esportare
  // `OPTIONS` per TUTTE le rotte dell'API, che è un cambiamento fuori da questo
  // lavoro.
  //
  // Conseguenza vera, e dichiarata: il preflight del browser non è servito.
  // Non blocca il flusso di ChatGPT, che chiama il token endpoint dal proprio
  // server; e il token endpoint usa `application/x-www-form-urlencoded`, che è
  // una richiesta «semplice» e non ne fa partire nessuno. Lo sarebbe per una
  // registrazione dinamica fatta da dentro una pagina, con corpo JSON: quella,
  // oggi, da browser non si può fare.

  // ───────────────────────────────────────────────────────────────────────────
  // REGISTRAZIONE DINAMICA (RFC 7591)
  // ───────────────────────────────────────────────────────────────────────────
  //
  // ⚠️ APERTA, E IL MOTIVO NON È LA COMODITÀ.
  // La schermata «Crea app» di ChatGPT non ha un posto dove incollare un
  // `client_id` che gli abbiamo dato noi: il client si registra da solo o non
  // si collega. Quindi l'endpoint è aperto — come lo sono quelli di tutti i
  // server MCP pubblici — e la difesa non sta nel chiudere la porta ma in cosa
  // c'è dietro: un client registrato non ottiene NIENTE finché una persona non
  // preme «Autorizzo» sulla pagina di consenso, con la sua sessione Immaginia.
  // Registrarsi crea una riga, non un permesso.
  //
  // Il tetto per indirizzo IP c'è lo stesso, perché una tabella che cresce
  // senza limite è un problema anche quando ogni riga è innocua.
  .post(
    "/register",
    zValidator(
      "json",
      z
        .object({
          redirect_uris: z.array(z.string().max(MASSIMO_REDIRECT)).min(1).max(10),
          client_name: z.string().trim().min(1).max(120).optional(),
          grant_types: z.array(z.string()).max(10).optional(),
          response_types: z.array(z.string()).max(10).optional(),
          scope: z.string().max(500).optional(),
          token_endpoint_auth_method: z
            .enum(["none", "client_secret_basic", "client_secret_post"])
            .optional(),
        })
        // ⚠️ NON `.strict()`: RFC 7591 §2 permette al client di mandare campi
        // che non conosciamo (`logo_uri`, `contacts`, `software_id`…) e impone
        // di ignorarli, non di rifiutare. Rifiutare qui vorrebbe dire che
        // ChatGPT non riesce a registrarsi perché manda un campo in più.
        .passthrough(),
      // Il messaggio d'errore di Zod uscirebbe con dentro il corpo ricevuto.
      (risultato, c) => {
        if (!risultato.success) {
          return c.json(
            erroreOauth("invalid_request", "redirect_uris è obbligatorio"),
            400,
          );
        }
      },
    ),
    async (c) => {
      const limite = await consumeRateLimitCondiviso(
        `oauth:register:${getClientIp(c.req.raw.headers)}`,
        10,
        3_600_000,
        getDbTx,
      );
      if (!limite.allowed) {
        c.header("Retry-After", String(limite.retryAfter));
        return c.json(erroreOauth("invalid_request", "troppe registrazioni"), 429);
      }

      const corpo = c.req.valid("json");

      const cattive = corpo.redirect_uris.filter((u) => !redirectRegistrabile(u));
      if (cattive.length) {
        // Si dice QUALE regola è stata violata, senza ripetere l'URI: chi
        // sviluppa deve poter capire, e la regola è pubblica.
        return c.json(
          erroreOauth(
            "invalid_redirect_uri",
            "ogni redirect_uri deve essere https (o http su localhost), senza frammento e senza credenziali",
          ),
          400,
        );
      }

      // I `grant_type` che non sappiamo fare si rifiutano invece di ignorarli:
      // un client che chiede `implicit` e riceve un `client_id` crede di poter
      // fare una cosa che qui non esiste, e scopre il contrario a metà giro.
      const ammessi = new Set(["authorization_code", "refresh_token"]);
      const chiesti = corpo.grant_types ?? ["authorization_code"];
      if (chiesti.some((g) => !ammessi.has(g))) {
        return c.json(
          erroreOauth("invalid_request", "grant_types ammessi: authorization_code, refresh_token"),
          400,
        );
      }

      const ambiti = leggiAmbiti(corpo.scope);
      if (!ambiti.ok) {
        return c.json(
          erroreOauth("invalid_scope", `ambiti disponibili: ${AMBITI_OAUTH.join(" ")}`),
          400,
        );
      }

      await ensureOauthTables();

      const metodo = corpo.token_endpoint_auth_method ?? "none";
      const clientId = generaSegreto(PREFISSO_CLIENT);
      // Il segreto esiste solo per i client che hanno detto di volerlo. A un
      // client pubblico darlo sarebbe peggio che inutile: finirebbe dentro una
      // pagina, e chi lo legge crederebbe che serva a qualcosa.
      const segreto = metodo === "none" ? null : generaSegreto("img_cs_");

      await db.insert(oauthClients).values({
        id: clientId,
        name: corpo.client_name ?? "Client OAuth",
        secretHash: segreto ? improntaSegreto(segreto) : null,
        redirectUris: JSON.stringify(corpo.redirect_uris),
        scopes: scriviAmbiti(ambiti.ambiti),
        tokenEndpointAuthMethod: metodo,
        createdAt: ora(),
      });

      return c.json(
        {
          client_id: clientId,
          ...(segreto ? { client_secret: segreto } : {}),
          client_id_issued_at: Math.floor(Date.now() / 1000),
          // 0 = non scade mai, come prescrive RFC 7591 §3.2.1.
          ...(segreto ? { client_secret_expires_at: 0 } : {}),
          client_name: corpo.client_name ?? "Client OAuth",
          redirect_uris: corpo.redirect_uris,
          grant_types: chiesti,
          response_types: ["code"],
          scope: scriviAmbiti(ambiti.ambiti),
          token_endpoint_auth_method: metodo,
        },
        201,
      );
    },
  )

  // ───────────────────────────────────────────────────────────────────────────
  // IL CONSENSO → IL CODICE
  // ───────────────────────────────────────────────────────────────────────────
  //
  // Lo chiama il form della pagina `/oauth/authorize`, che ha già verificato
  // tutto per poter DISEGNARE la schermata. Qui si riverifica da capo, e non è
  // una ripetizione inutile: la pagina decide cosa mostrare, questa rotta
  // decide cosa concedere, e chi manda una POST non è obbligato a essere
  // passato dalla pagina.
  .post(
    "/consenso",
    verifyAuth(),
    zValidator(
      "form",
      z.object({
        client_id: z.string().min(8).max(200),
        redirect_uri: z.string().max(MASSIMO_REDIRECT),
        scope: z.string().max(500).optional(),
        state: z.string().max(1000).optional(),
        code_challenge: z.string().min(43).max(128),
        code_challenge_method: z.string().max(10),
        resource: z.string().max(500).optional(),
        decisione: z.enum(["autorizzo", "rifiuto"]),
      }),
    ),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) return c.json(erroreOauth("access_denied"), 401);

      const limite = await consumeRateLimitCondiviso(`oauth:consenso:${auth.token.id}`, 30, 60_000, getDbTx);
      if (!limite.allowed) {
        c.header("Retry-After", String(limite.retryAfter));
        return c.json(erroreOauth("invalid_request", "troppe richieste"), 429);
      }

      const f = c.req.valid("form");
      await ensureOauthTables();

      const [client] = await db
        .select()
        .from(oauthClients)
        .where(eq(oauthClients.id, f.client_id))
        .limit(1);

      // ⚠️ CLIENT SCONOSCIUTO O REDIRECT NON REGISTRATA: NON SI REDIRIGE.
      // È la regola di RFC 6749 §4.1.2.1, e la ragione è esatta: rimandare
      // l'utente a un indirizzo non verificato è proprio l'attacco. In questi
      // due casi l'errore si mostra, non si spedisce.
      if (!client) return c.json(erroreOauth("invalid_client"), 400);
      const registrate = leggiRedirect(client.redirectUris);
      if (!redirectAmmessa(f.redirect_uri, registrate)) {
        return c.json(erroreOauth("invalid_request", "redirect_uri non registrata"), 400);
      }

      // Da qui in poi la redirect è verificata: gli errori tornano AL CLIENT,
      // come vuole il protocollo, con lo `state` che gli permette di legarli
      // alla richiesta che li ha causati.
      const rispedisci = (parametri: Record<string, string>) => {
        const u = new URL(f.redirect_uri);
        for (const [k, v] of Object.entries(parametri)) u.searchParams.set(k, v);
        if (f.state) u.searchParams.set("state", f.state);
        return c.json({ location: u.toString() }, 200);
      };

      if (f.decisione === "rifiuto") {
        logActivity(auth.token.id, "oauth.consenso.rifiutato", f.client_id);
        return rispedisci({ error: "access_denied" });
      }

      if (f.code_challenge_method !== "S256") {
        return rispedisci({
          error: "invalid_request",
          error_description: "serve code_challenge_method=S256",
        });
      }

      const ambiti = leggiAmbiti(f.scope);
      if (!ambiti.ok) return rispedisci({ error: "invalid_scope" });

      // Il destinatario: quello dichiarato dal client se combacia col nostro,
      // il nostro se non ne ha dichiarato nessuno. Se ne dichiara uno diverso,
      // è una richiesta per un altro server e qui non si concede niente.
      const nostra = risorsaMcp();
      if (f.resource && !stessoDestinatario(f.resource, nostra)) {
        return rispedisci({
          error: "invalid_request",
          error_description: "resource non corrisponde a questo server",
        });
      }

      const codice = generaSegreto(PREFISSO_CODICE);
      await db.insert(oauthCodes).values({
        codeHash: improntaSegreto(codice),
        clientId: client.id,
        userId: auth.token.id,
        redirectUri: f.redirect_uri,
        scopes: scriviAmbiti(ambiti.ambiti),
        codeChallenge: f.code_challenge,
        codeChallengeMethod: f.code_challenge_method,
        resource: nostra,
        expiresAt: new Date(Date.now() + DURATE.codice),
        createdAt: ora(),
      });

      logActivity(auth.token.id, "oauth.consenso.concesso", client.id, scriviAmbiti(ambiti.ambiti));
      // Il codice va nella query della redirect: è dove il protocollo lo mette,
      // ed è l'unico segreto che ci finisce — vive un minuto e si spende una
      // volta. Gli access token, che durano, non passano mai da un URL.
      return rispedisci({ code: codice });
    },
  )

  // ───────────────────────────────────────────────────────────────────────────
  // IL TOKEN ENDPOINT
  // ───────────────────────────────────────────────────────────────────────────
  .post("/token", async (c) => {
    const ip = getClientIp(c.req.raw.headers);
    const limite = await consumeRateLimitCondiviso(`oauth:token:${ip}`, 60, 60_000, getDbTx);
    if (!limite.allowed) {
      c.header("Retry-After", String(limite.retryAfter));
      return c.json(erroreOauth("invalid_request", "troppe richieste"), 429);
    }

    const form = await c.req.parseBody().catch(() => null);
    if (!form || typeof form !== "object") {
      return c.json(erroreOauth("invalid_request"), 400);
    }
    const leggi = (k: string): string | undefined => {
      const v = (form as Record<string, unknown>)[k];
      return typeof v === "string" ? v : undefined;
    };

    const grant = leggi("grant_type");
    if (grant !== "authorization_code" && grant !== "refresh_token") {
      return c.json(erroreOauth("unsupported_grant_type"), 400);
    }

    await ensureOauthTables();

    // ── L'IDENTITÀ DEL CLIENT ────────────────────────────────────────────────
    const daHeader = credenzialiBasic(c.req.header("authorization"));
    const clientId = daHeader?.id ?? leggi("client_id");
    const clientSecret = daHeader?.segreto ?? leggi("client_secret");
    if (!clientId) return c.json(erroreOauth("invalid_client"), 401);

    const [client] = await db
      .select()
      .from(oauthClients)
      .where(eq(oauthClients.id, clientId))
      .limit(1);
    if (!client) return c.json(erroreOauth("invalid_client"), 401);

    if (client.secretHash) {
      // Client confidenziale: il segreto è obbligatorio e si confronta a tempo
      // costante, sull'impronta.
      if (!clientSecret || !confrontaSegreti(improntaSegreto(clientSecret), client.secretHash)) {
        c.header("WWW-Authenticate", 'Basic realm="Immaginia OAuth"');
        return c.json(erroreOauth("invalid_client"), 401);
      }
    }

    return grant === "authorization_code"
      ? scambiaCodice(c, client, leggi)
      : rinnova(c, client, leggi);
  })

  // ───────────────────────────────────────────────────────────────────────────
  // LA REVOCA (RFC 7009)
  // ───────────────────────────────────────────────────────────────────────────
  //
  // ⚠️ RISPONDE 200 ANCHE QUANDO IL TOKEN NON ESISTE, ed è prescritto
  // (RFC 7009 §2.2): un 404 direbbe a chi prova che quel valore era buono. E
  // revocare un refresh token spegne anche gli access token nati con lui —
  // altrimenti «ho revocato» sarebbe una frase falsa per un'ora.
  .post("/revoke", async (c) => {
    const limite = await consumeRateLimitCondiviso(
      `oauth:revoke:${getClientIp(c.req.raw.headers)}`,
      60,
      60_000,
      getDbTx,
    );
    if (!limite.allowed) {
      c.header("Retry-After", String(limite.retryAfter));
      return c.json(erroreOauth("invalid_request", "troppe richieste"), 429);
    }

    const form = await c.req.parseBody().catch(() => null);
    const grezzo = form && typeof (form as any).token === "string" ? (form as any).token : "";
    if (!grezzo) return c.body(null, 200);

    await ensureOauthTables();
    const adesso = ora();
    const [riga] = await db
      .update(oauthTokens)
      .set({ revokedAt: adesso })
      .where(and(eq(oauthTokens.tokenHash, improntaSegreto(grezzo)), isNull(oauthTokens.revokedAt)))
      .returning({ id: oauthTokens.id, kind: oauthTokens.kind, codeId: oauthTokens.codeId, userId: oauthTokens.userId });

    if (riga?.kind === "refresh" && riga.codeId) {
      await db
        .update(oauthTokens)
        .set({ revokedAt: adesso })
        .where(and(eq(oauthTokens.codeId, riga.codeId), isNull(oauthTokens.revokedAt)));
    }
    if (riga) logActivity(riga.userId, "oauth.token.revocato", riga.id);

    return c.body(null, 200);
  });

// ── AIUTANTI ─────────────────────────────────────────────────────────────────

/** `Authorization: Basic base64(client_id:client_secret)`, RFC 6749 §2.3.1. */
const credenzialiBasic = (header: string | undefined) => {
  if (!header?.toLowerCase().startsWith("basic ")) return null;
  try {
    const chiaro = Buffer.from(header.slice(6).trim(), "base64").toString("utf8");
    const taglio = chiaro.indexOf(":");
    if (taglio < 0) return null;
    return {
      id: decodeURIComponent(chiaro.slice(0, taglio)),
      segreto: decodeURIComponent(chiaro.slice(taglio + 1)),
    };
  } catch {
    return null;
  }
};

type Client = typeof oauthClients.$inferSelect;

/**
 * Costruisce la risposta con i token. È una funzione sola perché i due grant
 * devono rispondere allo stesso modo: due costruzioni separate divergono al
 * primo campo aggiunto, e il client ne vedrebbe una sola delle due.
 */
const emettiCoppia = async (
  client: Client,
  userId: string,
  ambiti: string,
  destinatario: string | null,
  codeId: string | null,
) => {
  const accesso = generaSegreto(PREFISSO_ACCESSO);
  const rinnovo = generaSegreto(PREFISSO_RINNOVO);
  const adesso = ora();
  await db.insert(oauthTokens).values([
    {
      kind: "access",
      tokenHash: improntaSegreto(accesso),
      clientId: client.id,
      userId,
      scopes: ambiti,
      resource: destinatario,
      codeId,
      expiresAt: new Date(Date.now() + DURATE.accesso),
      createdAt: adesso,
    },
    {
      kind: "refresh",
      tokenHash: improntaSegreto(rinnovo),
      clientId: client.id,
      userId,
      scopes: ambiti,
      resource: destinatario,
      codeId,
      expiresAt: new Date(Date.now() + DURATE.rinnovo),
      createdAt: adesso,
    },
  ]);
  return {
    access_token: accesso,
    token_type: "Bearer",
    expires_in: Math.floor(DURATE.accesso / 1000),
    refresh_token: rinnovo,
    scope: ambiti,
  };
};

const scambiaCodice = async (
  c: any,
  client: Client,
  leggi: (k: string) => string | undefined,
) => {
  const codice = leggi("code");
  const verificatore = leggi("code_verifier");
  const redirect = leggi("redirect_uri");
  if (!codice || !verificatore || !redirect) {
    return c.json(erroreOauth("invalid_request"), 400);
  }

  // ⚠️ IL CONSUMO È ATOMICO, E DEVE ESSERLO.
  // «Leggo il codice, controllo che non sia usato, poi lo marco» è tre
  // istruzioni: due richieste che arrivano insieme passano entrambe il
  // controllo prima che l'altra scriva, e il codice vale due volte. Qui il
  // controllo e la marcatura sono la stessa UPDATE, e il database garantisce
  // che una sola delle due torni una riga.
  const adesso = ora();
  const [preso] = await db
    .update(oauthCodes)
    .set({ usedAt: adesso })
    .where(and(eq(oauthCodes.codeHash, improntaSegreto(codice)), isNull(oauthCodes.usedAt)))
    .returning();

  if (!preso) {
    // Nessuna riga: o il codice non esiste, o era già stato speso. Il secondo
    // caso va gestito, perché due copie in giro significa che una l'ha rubata
    // qualcuno — e non si sa quale delle due sia arrivata prima.
    const [gia] = await db
      .select({ id: oauthCodes.id })
      .from(oauthCodes)
      .where(eq(oauthCodes.codeHash, improntaSegreto(codice)))
      .limit(1);
    if (gia) {
      // ⚠️ SI SPEGNE TUTTO QUELLO CHE È NATO DA QUEL CODICE.
      // È la contromisura prescritta da OAuth 2.1 §4.1.3.6. Sembra sproporzionata
      // — l'utente perde la sessione — ed è l'unica onesta: se il codice è stato
      // speso due volte, i token già emessi potrebbero essere in mano al ladro.
      await db
        .update(oauthTokens)
        .set({ revokedAt: adesso })
        .where(and(eq(oauthTokens.codeId, gia.id), isNull(oauthTokens.revokedAt)));
    }
    return c.json(erroreOauth("invalid_grant"), 400);
  }

  // ⚠️ Le cinque regole stanno in `lib/oauth/decisioni.ts`, non qui: sono
  // provate una per una in `tests/oauth-decisioni.test.ts`. Il motivo resta
  // dentro; verso il client esce sempre e solo `invalid_grant`.
  const esito = esitoCodice(
    preso,
    { clientId: client.id, redirectUri: redirect, verificatore },
    adesso,
  );
  if (!esito.ok) return c.json(erroreOauth("invalid_grant"), 400);

  const risposta = await emettiCoppia(
    client,
    preso.userId,
    preso.scopes,
    preso.resource,
    preso.id,
  );
  await db
    .update(oauthClients)
    .set({ lastUsedAt: adesso })
    .where(eq(oauthClients.id, client.id))
    .catch(() => undefined);
  logActivity(preso.userId, "oauth.token.emesso", client.id, preso.scopes);
  return c.json(risposta, 200);
};

const rinnova = async (
  c: any,
  client: Client,
  leggi: (k: string) => string | undefined,
) => {
  const grezzo = leggi("refresh_token");
  if (!grezzo) return c.json(erroreOauth("invalid_request"), 400);

  const adesso = ora();
  const impronta = improntaSegreto(grezzo);
  const [riga] = await db
    .select()
    .from(oauthTokens)
    .where(and(eq(oauthTokens.tokenHash, impronta), eq(oauthTokens.kind, "refresh")))
    .limit(1);

  if (!riga) return c.json(erroreOauth("invalid_grant"), 400);

  const esito = esitoRinnovo(riga, client.id, adesso);
  if (!esito.ok) {
    // ⚠️ UN REFRESH GIÀ RUOTATO CHE TORNA È UN FURTO, NON UNA DISTRAZIONE.
    // La rotazione serve proprio a questo: se il vecchio ricompare, o l'ha
    // usato il ladro (e il legittimo lo scoprirà subito) o l'ha usato il
    // legittimo (e il ladro ha già il nuovo). In entrambi i casi si spegne
    // tutta la famiglia — e questo è l'unico motivo che merita una reazione
    // diversa dal semplice rifiuto.
    if (esito.motivo === "gia-ruotato" && riga.codeId) {
      await db
        .update(oauthTokens)
        .set({ revokedAt: adesso })
        .where(and(eq(oauthTokens.codeId, riga.codeId), isNull(oauthTokens.revokedAt)));
    }
    return c.json(erroreOauth("invalid_grant"), 400);
  }

  // Il client può restringere gli ambiti al rinnovo, mai allargarli
  // (RFC 6749 §6). Chiedere di più è `invalid_scope`, non un silenzioso «no».
  const chiesti = leggi("scope");
  const letti = chiesti ? leggiAmbiti(chiesti) : null;
  if (letti && !letti.ok) return c.json(erroreOauth("invalid_scope"), 400);
  const ristretti = ambitiDelRinnovo(
    riga.scopes.split(/\s+/).filter(Boolean),
    letti?.ok ? letti.ambiti : null,
  );
  if (!ristretti.ok) return c.json(erroreOauth("invalid_scope"), 400);
  const ambiti = scriviAmbiti(ristretti.ambiti);

  const risposta = await emettiCoppia(client, riga.userId, ambiti, riga.resource, riga.codeId);
  // Il vecchio muore appena nasce il nuovo, e resta la traccia della catena.
  await db
    .update(oauthTokens)
    .set({ revokedAt: adesso, replacedBy: improntaSegreto(risposta.refresh_token) })
    .where(eq(oauthTokens.id, riga.id));
  // Anche l'access token della coppia precedente: tenerlo vivo vorrebbe dire
  // che dopo un rinnovo ne circolano due, e uno non lo controlla più nessuno.
  await db
    .update(oauthTokens)
    .set({ revokedAt: adesso })
    .where(
      and(
        eq(oauthTokens.kind, "access"),
        eq(oauthTokens.clientId, client.id),
        eq(oauthTokens.userId, riga.userId),
        riga.codeId ? eq(oauthTokens.codeId, riga.codeId) : sql`false`,
        isNull(oauthTokens.revokedAt),
        lt(oauthTokens.createdAt, adesso),
      ),
    );
  logActivity(riga.userId, "oauth.token.rinnovato", client.id);
  return c.json(risposta, 200);
};

/**
 * Toglie di mezzo codici e token scaduti da un pezzo. Non è igiene: un codice
 * scaduto che resta è un'impronta in più da cui, con abbastanza tempo, si
 * possono dedurre cose. Si chiama dai percorsi già autenticati, senza bloccare.
 */
export const potaOauth = async (): Promise<void> => {
  const soglia = new Date(Date.now() - 7 * 24 * 60 * 60_000);
  await Promise.all([
    db.delete(oauthCodes).where(lt(oauthCodes.expiresAt, soglia)),
    db
      .delete(oauthTokens)
      .where(
        or(
          lt(oauthTokens.expiresAt, soglia),
          and(eq(oauthTokens.kind, "access"), lt(oauthTokens.createdAt, soglia)),
        ),
      ),
  ]);
};

export default app;
