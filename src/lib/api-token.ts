import { createHash, randomBytes } from "node:crypto";

import { and, eq, gt, isNull } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { ensureMcpTables, ensureOauthTables } from "@/db/ensure-product-tables";
import { apiTokens, oauthTokens } from "@/db/schema";
import { consumeRateLimit, getClientIp } from "@/lib/rate-limit";
import { risorsaMcp } from "@/lib/oauth/indirizzi";
import { rileggiAmbiti } from "@/lib/oauth/protocollo";
import { esitoAccesso } from "@/lib/oauth/decisioni";
import { ruoloApreIlPannello } from "@/lib/server/admin-auth";
import { ruoloDiUtente } from "@/lib/server/ruolo-utente";

export const API_TOKEN_PREFIX = "img_pat_";
// ── GLI AMBITI DI UN TOKEN, IN DUE FAMIGLIE (23/8) ───────────────────────────
// Gli ambiti erano un elenco solo, e questo ha prodotto una fuga di dati: la
// rotta che crea un token personale li concedeva TUTTI a chiunque avesse fatto
// il login, compresi quelli che leggono le cose degli altri. Un elenco unico
// non permette di dire «questi cinque sono diversi», quindi qui ce ne sono due.
//
// ⚠️ IL CRITERIO E' UNO SOLO, E SI GUARDA DALLA PARTE DEI DATI, NON DEI VERBI:
// **di chi sono le cose che l'ambito tocca.** Se toccano soltanto la roba di
// chi chiede, l'ambito e' personale; se toccano la roba di ALTRE persone, e'
// amministrativo — anche quando il verbo sembra innocuo. `users:read` legge e
// basta, ma legge l'anagrafica di duecento persone che non sono il chiamante:
// sta di la'.
//
// ⚠️ Un ambito che non stia in NESSUNA delle due famiglie non deve poter
// esistere: `tests/ambiti-famiglie.test.ts` pretende che l'unione sia esatta e
// che le due non si sovrappongano. Chi aggiunge un ambito e si scorda di
// classificarlo trova il rosso subito, non dopo la fuga.

/**
 * PERSONALI — riguardano SOLO le cose di chi chiede il token.
 *
 * `projects:write` (31/7) permette di CREARE progetti e template. Aggiungere un
 * ambito qui **non lo regala ai token gia' emessi**, ed e' voluto: gli ambiti
 * si salvano dentro la riga del token al momento della creazione, e
 * `parseApiTokenScopes` filtra cio' che trova contro questo elenco. Un token
 * vecchio continua a portare i suoi ambiti e basta.
 *
 * La conseguenza va detta perche' sembra un difetto e non lo e': per far creare
 * progetti a un'automazione serve **un token nuovo**. Il contrario — allargare
 * i poteri di una chiave gia' in giro senza che nessuno l'abbia deciso — e' il
 * modo in cui si scopre troppo tardi chi ce l'aveva.
 *
 * ── GLI ASSET (issue #3, 7/8) ──
 * `assets:write` serve solo alle chiamate che caricano DAVVERO delle immagini
 * (`/projects/completo` con `asset`). Separato da `projects:write` perche' sono
 * due poteri diversi: creare un foglio non costa niente, caricare file occupa
 * spazio che si paga. ⚠️ I token creati prima del 7/8 NON ce l'hanno — gli
 * ambiti si congelano alla creazione — e per questo la rotta lo pretende
 * soltanto quando gli asset ci sono.
 */
export const AMBITI_PERSONALI = [
  "projects:read",
  "projects:write",
  "commands:write",
  "assets:write",
] as const;

/**
 * AMMINISTRATIVI — riguardano le cose DEGLI ALTRI, e per questo non bastano da
 * soli: dal 23/8 chiedono anche che chi li usa **sia** un amministratore, e il
 * controllo sta in `authenticateApiToken` qui sotto. L'ambito dice cosa puo'
 * fare la chiave, il ruolo dice chi e' la persona: sono due domande diverse, e
 * finche' se ne faceva una sola un errore sulla prima diventava una fuga.
 *
 * ⚠️ Che questi cinque fossero speciali si sapeva gia': `concedibileViaOauth`
 * li esclude tutti dalla via OAuth fin dal 2/8. Quello che mancava era dirlo
 * anche alla rotta dei token personali.
 *
 * ── I TICKET (31/7, voce 19) ──
 * Due ambiti distinti, e la distinzione e' il punto: `tickets:read` fa leggere
 * le conversazioni, `tickets:draft` fa scrivere BOZZE. Non esiste un ambito che
 * manda una risposta, perche' non esiste una rotta che lo faccia: la decisione
 * di Marco e' «prepara, io confermo», e un permesso che non c'e' e' l'unico che
 * non si puo' usare per sbaglio.
 *
 * ── GLI UTENTI E LA MODERAZIONE (1/8, voci 21 e 20) ──
 * Stessa forma dei ticket, e per lo stesso motivo. `users:read` e' il piu'
 * mite dei cinque — legge gli account SENZA gli indirizzi email, perche' un
 * indirizzo che esce di li' e' uscito per sempre — ma resta di qua: legge
 * duecento account che non sono quello di chi chiede.
 *
 * Gli altri due dicono `propose` e non `write`, ed e' una promessa mantenuta
 * dalle rotte: non esiste nessuna via per cui un token applichi da solo una
 * limitazione, un cambio di ruolo o una mail. Scrivono una riga «in attesa» e
 * si fermano li'. Un ambito chiamato `users:write` avrebbe fatto credere il
 * contrario a chiunque lo legga fra sei mesi.
 */
export const AMBITI_AMMINISTRATIVI = [
  "tickets:read",
  "tickets:draft",
  "users:read",
  "users:propose",
  "moderation:propose",
] as const;

/**
 * L'unione delle due famiglie, e nient'altro. Resta il nome storico perche' e'
 * quello che tutto il resto del progetto importa — le prove, il filtro di
 * `parseApiTokenScopes`, i documenti di scoperta OAuth — e cambiarlo avrebbe
 * spostato il rischio invece di toglierlo.
 */
export const API_TOKEN_SCOPES = [
  ...AMBITI_PERSONALI,
  ...AMBITI_AMMINISTRATIVI,
] as const;
export type ApiTokenScope = (typeof API_TOKEN_SCOPES)[number];

/**
 * Questo ambito tocca le cose di ALTRE persone? Si chiede qui, in un posto
 * solo, cosi' nessuno deve ricordarsi a memoria quali sono i cinque.
 */
export const eAmbitoAmministrativo = (scope: string): boolean =>
  (AMBITI_AMMINISTRATIVI as readonly string[]).includes(scope);

/**
 * Gli ambiti che una persona con QUESTO ruolo puo' ricevere in una chiave nuova.
 *
 * ⚠️ Fail-closed: un ruolo `null` — utente senza ruolo, oppure database che non
 * risponde (`ruoloDiUtente` torna `null` anche in caso di guasto) — riceve i
 * soli personali. Un guasto che concedesse i poteri amministrativi li
 * concederebbe proprio nel momento in cui nessuno sta guardando.
 */
export const ambitiPerRuolo = (ruolo: string | null): ApiTokenScope[] =>
  ruoloApreIlPannello(ruolo) ? [...API_TOKEN_SCOPES] : [...AMBITI_PERSONALI];

export const hashApiToken = (token: string) =>
  createHash("sha256").update(token, "utf8").digest("hex");

export const createApiTokenSecret = () => {
  const token = `${API_TOKEN_PREFIX}${randomBytes(32).toString("base64url")}`;
  return {
    token,
    tokenHash: hashApiToken(token),
    prefix: `${token.slice(0, 16)}…`,
  };
};

export interface ApiTokenIdentity {
  tokenId: string;
  userId: string;
  scopes: ApiTokenScope[];
  expiresAt: Date;
  /** `pat` per i token personali, `oauth` per un access token OAuth 2.1. */
  origine: OrigineToken;
  /** Il client OAuth che ha ottenuto il token. Assente per i PAT. */
  clientId?: string;
}

export const parseApiTokenScopes = (raw: string): ApiTokenScope[] => {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((scope): scope is ApiTokenScope =>
        (API_TOKEN_SCOPES as readonly string[]).includes(scope),
      );
    }
  } catch {}
  return [];
};

export type ApiTokenAuthResult =
  | { ok: true; identity: ApiTokenIdentity }
  | { ok: false; status: 401 | 403 | 429; error: string; retryAfter?: number };

// ─────────────────────────────────────────────────────────────────────────────
// DUE MODI DI PRESENTARSI, UNA SOLA PORTA (2/8)
//
// Dal 2/8 esiste anche l'access token OAuth (`img_oat_`), perché la schermata
// «Crea app» di ChatGPT non ha un posto dove incollare un PAT. Le due strade
// finiscono QUI, nella stessa funzione, e non in due funzioni parallele.
//
// ⚠️ IL MOTIVO È IL CONTROLLO DEGLI AMBITI. Ogni rotta di `mcp.ts` chiama
// `authenticateApiToken(headers, ambito)` e si fida della risposta. Una seconda
// funzione di autenticazione avrebbe voluto dire ricontrollare gli ambiti in un
// secondo posto — e il giorno in cui una rotta nuova ne chiama una sola delle
// due, quella rotta non è protetta e nessun test lo dice. Un solo ingresso
// significa che aggiungere un modo di autenticarsi non può, per costruzione,
// creare un buco in una rotta esistente.
//
// Il PAT resta INTATTO: stesso formato, stessa tabella, stesso comportamento.
// Il server MCP locale e i client già configurati non si accorgono di niente.
// ─────────────────────────────────────────────────────────────────────────────

/** Come si è presentato chi chiama: serve ai log e alle prove, mai alle regole. */
export type OrigineToken = "pat" | "oauth";

const FORMA_BEARER = /^Bearer\s+(img_(?:pat|oat)_[A-Za-z0-9_-]{43})$/;

const readBearer = (headers: Headers): string | null => {
  const header = headers.get("authorization") ?? "";
  return header.match(FORMA_BEARER)?.[1] ?? null;
};

export const authenticateApiToken = async (
  headers: Headers,
  requiredScope: ApiTokenScope,
): Promise<ApiTokenAuthResult> => {
  const raw = readBearer(headers);
  if (!raw) return { ok: false, status: 401, error: "invalid_token" };

  const preAuthRate = consumeRateLimit(
    `api-token-auth:${getClientIp(headers)}`,
    180,
    60_000,
  );
  if (!preAuthRate.allowed) {
    return {
      ok: false,
      status: 429,
      error: "rate_limited",
      retryAfter: preAuthRate.retryAfter,
    };
  }

  const risolto = raw.startsWith(API_TOKEN_PREFIX)
    ? await risolviPat(raw)
    : await risolviOauth(raw);
  if (!risolto) return { ok: false, status: 401, error: "invalid_token" };

  // ⚠️ IL CONTROLLO DEGLI AMBITI STA QUI E IN NESSUN ALTRO POSTO.
  // Vale identico per le due origini: un access token OAuth porta al massimo
  // `projects:read` e `projects:write`, quindi una rotta che chiede
  // `tickets:read` gli risponde 403 senza che nessuno abbia dovuto ricordarsene
  // scrivendola. Il permesso che non c'è è l'unico che non si può usare per
  // sbaglio.
  if (!risolto.scopes.includes(requiredScope)) {
    return { ok: false, status: 403, error: "insufficient_scope" };
  }

  // ⚠️ E IL RUOLO SI CONTROLLA QUI, PER LO STESSO IDENTICO MOTIVO (23/8).
  //
  // L'ambito dice **cosa puo' fare questa chiave**; il ruolo dice **chi e' la
  // persona**. Sono due domande diverse, e fino al 23/8 se ne faceva una sola:
  // bastava un errore sulla prima — la rotta dei token concedeva tutti e nove
  // gli ambiti a chiunque si fosse iscritto — perche' l'anagrafica degli utenti
  // e il testo dei ticket uscissero da una chiave qualunque.
  //
  // Sta nella STESSA funzione degli ambiti e non nelle rotte, e non e' una
  // comodita': le rotte amministrative sono nove, e una decima che nascesse
  // domani chiamerebbe `bearerError` senza sapere niente di tutto questo. Qui
  // e' protetta per costruzione; copiato in nove punti, il buco sarebbe il
  // decimo.
  //
  // ⚠️ Vale anche per gli ambiti CONGELATI nelle chiavi gia' emesse: una chiave
  // vecchia continua a portarsi dietro i cinque ambiti amministrativi, ma se
  // chi l'ha creata non e' amministratore non le servono piu' a niente. E' la
  // ragione per cui il controllo sta sulla porta d'ingresso e non sulla
  // concessione: la concessione ripara le chiavi future, questo ripara anche
  // quelle che sono gia' in giro.
  if (eAmbitoAmministrativo(requiredScope)) {
    const ruolo = await ruoloDiUtente(risolto.userId);
    if (!ruoloApreIlPannello(ruolo)) {
      return { ok: false, status: 403, error: "insufficient_role" };
    }
  }

  const limit = requiredScope === "commands:write" ? 30 : 120;
  const rate = consumeRateLimit(
    `api-token:${risolto.tokenId}:${getClientIp(headers)}:${requiredScope}`,
    limit,
    60_000,
  );
  if (!rate.allowed) {
    return {
      ok: false,
      status: 429,
      error: "rate_limited",
      retryAfter: rate.retryAfter,
    };
  }

  risolto.tocca();

  return {
    ok: true,
    identity: {
      tokenId: risolto.tokenId,
      userId: risolto.userId,
      scopes: risolto.scopes,
      expiresAt: risolto.expiresAt,
      origine: risolto.origine,
      ...(risolto.clientId ? { clientId: risolto.clientId } : {}),
    },
  };
};

interface Risoluzione {
  tokenId: string;
  userId: string;
  scopes: ApiTokenScope[];
  expiresAt: Date;
  origine: OrigineToken;
  clientId?: string;
  /** Aggiorna `lastUsedAt` senza far fallire la chiamata se non ci riesce. */
  tocca: () => void;
}

const risolviPat = async (raw: string): Promise<Risoluzione | null> => {
  await ensureMcpTables();
  const rows = await db
    .select({
      id: apiTokens.id,
      userId: apiTokens.userId,
      scopes: apiTokens.scopes,
      expiresAt: apiTokens.expiresAt,
    })
    .from(apiTokens)
    .where(
      and(
        eq(apiTokens.tokenHash, hashApiToken(raw)),
        isNull(apiTokens.revokedAt),
        gt(apiTokens.expiresAt, new Date()),
      ),
    )
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return {
    tokenId: row.id,
    userId: row.userId,
    scopes: parseApiTokenScopes(row.scopes),
    expiresAt: row.expiresAt,
    origine: "pat",
    tocca: () => {
      void db
        .update(apiTokens)
        .set({ lastUsedAt: new Date() })
        .where(eq(apiTokens.id, row.id))
        .catch(() => {});
    },
  };
};

const risolviOauth = async (raw: string): Promise<Risoluzione | null> => {
  await ensureOauthTables();
  // ⚠️ LA RIGA SI CERCA PER IMPRONTA E BASTA: DECIDE UNA FUNZIONE SOLA.
  //
  // La tentazione è filtrare in SQL (`kind = 'access' AND revokedAt IS NULL
  // AND expiresAt > now()`) e controllare il destinatario dopo. Funziona, e
  // spezza la decisione in due posti: metà in una query, metà in TypeScript.
  // Provarla vorrebbe dire un database; e il giorno in cui si aggiunge una
  // regola, si aggiunge in uno dei due posti.
  //
  // Qui la query trova la riga (l'indice sull'impronta è unico: costa uguale)
  // e `esitoAccesso` decide — quattro regole, tutte eseguite in
  // `tests/oauth-decisioni.test.ts`, compreso il caso in cui un **refresh
  // token** si presenta come access token: stessa tabella, stesso formato,
  // trenta giorni di vita. È il difetto che non si vede perché non rompe
  // niente.
  const rows = await db
    .select({
      id: oauthTokens.id,
      userId: oauthTokens.userId,
      clientId: oauthTokens.clientId,
      scopes: oauthTokens.scopes,
      kind: oauthTokens.kind,
      resource: oauthTokens.resource,
      expiresAt: oauthTokens.expiresAt,
      revokedAt: oauthTokens.revokedAt,
    })
    .from(oauthTokens)
    .where(eq(oauthTokens.tokenHash, hashApiToken(raw)))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  if (!esitoAccesso(row, risorsaMcp(), new Date()).ok) return null;

  return {
    tokenId: row.id,
    userId: row.userId,
    // ⚠️ IL CAST È SICURO SOLO FINCHÉ VALE UNA COSA, E QUELLA COSA È PROVATA.
    // `rileggiAmbiti` filtra contro gli ambiti OAuth, che sono un
    // SOTTOINSIEME di quelli dei PAT. Se un giorno se ne aggiungesse uno che
    // non esiste fra i secondi, questo cast lo farebbe passare per un permesso
    // valido senza che il compilatore fiatasse.
    // Non è un commento che spera: `tests/oauth-ambiti.test.ts` importa i due
    // elenchi veri e pretende l'inclusione. L'ho vista diventare rossa
    // aggiungendo un ambito finto.
    scopes: rileggiAmbiti(row.scopes) as unknown as ApiTokenScope[],
    expiresAt: row.expiresAt,
    origine: "oauth",
    clientId: row.clientId,
    tocca: () => {
      void db
        .update(oauthTokens)
        .set({ lastUsedAt: new Date() })
        .where(eq(oauthTokens.id, row.id))
        .catch(() => {});
    },
  };
};
