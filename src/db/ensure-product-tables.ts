import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { schemaGovernato } from "@/db/schema-governato";

let supportReady = false;
let supportPending: Promise<void> | null = null;
let collaborationReady = false;
let collaborationPending: Promise<void> | null = null;
let socialSafetyReady = false;
let socialSafetyPending: Promise<void> | null = null;
let contattiReady = false;
let contattiPending: Promise<void> | null = null;
let mcpReady = false;
let mcpPending: Promise<void> | null = null;
let feedReady = false;
let feedPending: Promise<void> | null = null;
let productAnalyticsReady = false;
let productAnalyticsPending: Promise<void> | null = null;
let oauthReady = false;
let oauthPending: Promise<void> | null = null;

// Le migrazioni SQL restano la fonte ufficiale. Questi bootstrap idempotenti
// rendono però il rollout serverless autonomo: la prima richiesta autorizzata
// non dipende da un clic manuale su /admin/migrate.
export const ensureSupportTables = async (): Promise<void> => {
  if (supportReady) return;
  // VOCE 194 T2: database governato → nessun DDL. Se una tabella manca,
  // l'errore vero della query arriva al chiamante, non una creazione silenziosa.
  if (await schemaGovernato()) { supportReady = true; return; }
  if (supportPending) return supportPending;
  supportPending = (async () => {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "ticket" (
        "id" text PRIMARY KEY, "userId" text, "email" text,
        "subject" text NOT NULL, "category" text NOT NULL DEFAULT 'altro',
        "status" text NOT NULL DEFAULT 'aperto',
        "priority" text NOT NULL DEFAULT 'media', "assigneeId" text,
        "source" text NOT NULL DEFAULT 'supporto', "refId" text,
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now()
      )
    `);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "ticket_message" (
        "id" text PRIMARY KEY, "ticketId" text NOT NULL, "authorId" text,
        "fromAdmin" boolean NOT NULL DEFAULT false, "text" text NOT NULL,
        "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "ticket_user_idx" ON "ticket" ("userId", "updatedAt")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "ticket_queue_idx" ON "ticket" ("status", "priority", "updatedAt")`);
    await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS "ticket_source_unique" ON "ticket" ("source", "refId")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "ticket_message_idx" ON "ticket_message" ("ticketId", "createdAt")`);
    // Prototipo roadmap-da-ticket (Marco 23/7): colonne additive, sicure sul DB
    // live (nessuna migrazione manuale, nessun dato toccato).
    await db.execute(sql`ALTER TABLE "ticket" ADD COLUMN IF NOT EXISTS "roadmapPublic" boolean NOT NULL DEFAULT false`);
    await db.execute(sql`ALTER TABLE "ticket" ADD COLUMN IF NOT EXISTS "roadmapStatus" text`);
    // ⚠️ QUESTA RIGA MANCAVA, E HA SPENTO IL CENTRO ASSISTENZA PER QUATTRO
    // GIORNI (6/8, segnalato da un cliente). `roadmapTitolo` è entrata in
    // `schema.ts` il 2/8 col commit 1934568 e nella migrazione MANUALE v37, ma
    // non qui. `db.select().from(tickets)` elenca in SQL **tutte** le colonne
    // dichiarate nello schema drizzle: bastava che una non esistesse nel
    // database perché Postgres rispondesse 42703 e la query morisse — e le due
    // rotte del supporto la catturano in un `catch` nudo, che la trasforma in
    // «Il supporto non è disponibile in questo momento». Database sano, tabella
    // sana, una colonna di troppo nell'elenco: nessun log, nessuno stato HTTP
    // d'errore, quattro giorni.
    // Il punto non è la colonna: è che questa funzione **promette di bastare**.
    // Esiste per non dipendere da un clic su /admin/migrate; se resta indietro
    // rispetto allo schema, quella promessa diventa una bugia silenziosa.
    // `tests/rete-di-sicurezza-schema.test.ts` adesso lo impedisce.
    await db.execute(sql`ALTER TABLE "ticket" ADD COLUMN IF NOT EXISTS "roadmapTitolo" text`);
    // ⚠️ STESSA CLASSE DELLA RIGA QUI SOPRA, trovata l'8/8 mentre si costruiva
    // l'assistente che scrive le bozze. `ticket_message.bozza` la creava SOLO
    // la migrazione manuale, e non era nemmeno dichiarata in `schema.ts` —
    // quindi il controllo nato il 6/8 per non far ripetere il guasto **non
    // poteva vederla**: confronta drizzle con questa funzione, e una colonna
    // che non sta in drizzle e' invisibile a tutti e due.
    // Non mordeva perche' in produzione la migrazione era passata. Su un
    // database nuovo, invece, `messaggiConBozze` nomina `"bozza"` in SQL
    // grezzo: Postgres avrebbe risposto 42703, il `catch` l'avrebbe
    // trasformato in «Il supporto non e' disponibile», e sarebbero stati di
    // nuovo quattro giorni. Adesso le colonne stanno in tutti e due i posti, e
    // il controllo le sorveglia da solo.
    await db.execute(sql`ALTER TABLE "ticket_message" ADD COLUMN IF NOT EXISTS "bozza" boolean NOT NULL DEFAULT false`);
    await db.execute(sql`ALTER TABLE "ticket_message" ADD COLUMN IF NOT EXISTS "bozzaDi" text`);
    // Il ciclo del ticket e la valutazione vivono in tabelle nuove: la prima
    // richiesta dopo il deploy le prepara da sola, senza aspettare il pulsante
    // delle migrazioni. Il registro e' append-only: archiviare o riaprire non
    // cancella il gesto precedente, quindi resta leggibile chi ha fatto cosa.
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "ticket_event" (
        "seq" bigserial PRIMARY KEY,
        "ticketId" text NOT NULL,
        "tipo" text NOT NULL,
        "actorId" text,
        "motivo" text,
        "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `);
    // Esplicita anche la rete di sicurezza per la sequenza: il controllo dello
    // schema sorveglia le colonne aggiungibili, non interpreta `bigserial`
    // dentro un CREATE TABLE.
    await db.execute(sql`
      ALTER TABLE "ticket_event" ADD COLUMN IF NOT EXISTS "seq" bigserial
    `);
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS "ticket_event_ticket_idx"
        ON "ticket_event" ("ticketId", "seq")
    `);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "ticket_feedback" (
        "ticketId" text PRIMARY KEY,
        "userId" text NOT NULL,
        "voto" text,
        "commento" text,
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now()
      )
    `);
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS "ticket_feedback_user_idx"
        ON "ticket_feedback" ("userId", "createdAt")
    `);
    supportReady = true;
  })();
  try {
    await supportPending;
  } finally {
    supportPending = null;
  }
};

// ── I LINK CORTI (voce 221, 25/8) ─────────────────────────────────────────────
// Codice → percorso NOSTRO. Il clic si conta dal primo giorno: aggiungere il
// conteggio dopo vorrebbe dire perdere i dati dei primi mesi, che sono quelli
// che dicono se la condivisione funziona.
let shortLinkPronto = false;
export const ensureShortLinkTables = async (): Promise<void> => {
  if (shortLinkPronto) return;
  // VOCE 194 T2: database governato → nessun DDL.
  if (await schemaGovernato()) { shortLinkPronto = true; return; }
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "short_link" (
      "code" text PRIMARY KEY,
      "target" text NOT NULL,
      "userId" text NOT NULL,
      "clicks" integer NOT NULL DEFAULT 0,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "short_link_destinazione_idx"
    ON "short_link" ("userId", "target")
  `);
  shortLinkPronto = true;
};

export const ensureCollaborationTables = async (): Promise<void> => {
  if (collaborationReady) return;
  // VOCE 194 T2: database governato → nessun DDL. Se una tabella manca,
  // l'errore vero della query arriva al chiamante, non una creazione silenziosa.
  if (await schemaGovernato()) { collaborationReady = true; return; }
  if (collaborationPending) return collaborationPending;
  collaborationPending = (async () => {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "project_share_link" (
        "id" text PRIMARY KEY, "projectId" text NOT NULL, "userId" text NOT NULL,
        "tokenHash" text NOT NULL UNIQUE, "role" text NOT NULL DEFAULT 'commenter',
        "expiresAt" timestamp NOT NULL, "revokedAt" timestamp,
        "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "project_share_project_idx" ON "project_share_link" ("projectId", "createdAt")`);
    // Voce 248: la colonna additiva `lastUsedAt` (anche v68 in admin-migrations).
    await db.execute(sql`ALTER TABLE "project_share_link" ADD COLUMN IF NOT EXISTS "lastUsedAt" timestamp`);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "review_comment" (
        "id" text PRIMARY KEY, "projectId" text NOT NULL, "shareId" text NOT NULL,
        "authorId" text, "guestName" text, "text" text NOT NULL,
        "x" integer, "y" integer, "pageId" text, "elementId" text,
        "status" text NOT NULL DEFAULT 'open',
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now()
      )
    `);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "review_comment_project_idx" ON "review_comment" ("projectId", "createdAt")`);
    // ── VOCE 268: aree e risposte sulle annotazioni ── le colonne si aggiungono
    // con IF NOT EXISTS: su un database già vivo il CREATE TABLE qui sopra non
    // fa nulla, e senza questi ALTER le colonne nuove non esisterebbero mai.
    await db.execute(sql`ALTER TABLE "review_comment" ADD COLUMN IF NOT EXISTS "w" integer`);
    await db.execute(sql`ALTER TABLE "review_comment" ADD COLUMN IF NOT EXISTS "h" integer`);
    await db.execute(sql`ALTER TABLE "review_comment" ADD COLUMN IF NOT EXISTS "parentCommentId" text`);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "project_review_state" (
        "projectId" text PRIMARY KEY, "status" text NOT NULL DEFAULT 'draft',
        "actorName" text, "updatedAt" timestamp NOT NULL DEFAULT now()
      )
    `);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "project_version" (
        "id" text PRIMARY KEY, "projectId" text NOT NULL, "userId" text NOT NULL,
        "name" text NOT NULL, "json" text NOT NULL, "width" integer NOT NULL,
        "height" integer NOT NULL, "thumbnailUrl" text,
        "unitaMisura" text, "dpi" integer,
        "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `);
    // 394: le tabelle nate prima dell'intenzione prendono le colonne nuove
    // (rete di sicurezza 6/8: ogni colonna dichiarata deve esser creabile qui)
    await db.execute(sql`ALTER TABLE "project_version" ADD COLUMN IF NOT EXISTS "unitaMisura" text`);
    await db.execute(sql`ALTER TABLE "project_version" ADD COLUMN IF NOT EXISTS "dpi" integer`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "project_version_idx" ON "project_version" ("projectId", "createdAt")`);
    // Voce 134 (tappa A): la storia delle operazioni e la presenza del
    // sondaggio. `seq` è il cursore; `id` unico rende idempotente il rinvio.
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "project_ops" (
        "seq" bigserial PRIMARY KEY, "id" text NOT NULL UNIQUE,
        "projectId" text NOT NULL, "autore" text NOT NULL,
        "clock" integer NOT NULL, "oggetto" text NOT NULL,
        "campo" text NOT NULL, "valore" text NOT NULL,
        "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "project_ops_project_idx" ON "project_ops" ("projectId", "seq")`);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "project_presence" (
        "projectId" text NOT NULL, "userId" text NOT NULL,
        "nome" text NOT NULL DEFAULT '',
        "lastSeenAt" timestamp NOT NULL DEFAULT now(),
        PRIMARY KEY ("projectId", "userId")
      )
    `);
    collaborationReady = true;
  })();
  try {
    await collaborationPending;
  } finally {
    collaborationPending = null;
  }
};

export const ensureSocialSafetyTables = async (): Promise<void> => {
  if (socialSafetyReady) return;
  // VOCE 194 T2: database governato → nessun DDL. Se una tabella manca,
  // l'errore vero della query arriva al chiamante, non una creazione silenziosa.
  if (await schemaGovernato()) { socialSafetyReady = true; return; }
  if (socialSafetyPending) return socialSafetyPending;
  socialSafetyPending = (async () => {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "user_safety" (
        "id" text PRIMARY KEY, "userId" text NOT NULL,
        "targetUserId" text NOT NULL, "kind" text NOT NULL,
        "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `);
    await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS "user_safety_unique" ON "user_safety" ("userId", "targetUserId", "kind")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "user_safety_target_idx" ON "user_safety" ("targetUserId", "kind")`);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "social_report" (
        "id" text PRIMARY KEY, "reporterId" text NOT NULL,
        "targetType" text NOT NULL, "targetId" text NOT NULL,
        "reason" text NOT NULL, "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `);
    await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS "social_report_unique" ON "social_report" ("reporterId", "targetType", "targetId")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "social_report_target_idx" ON "social_report" ("targetType", "targetId")`);
    socialSafetyReady = true;
  })();
  try {
    await socialSafetyPending;
  } finally {
    socialSafetyPending = null;
  }
};

// ── VOCE 36: le richieste di contatto ───────────────────────────────────────
// ⚠️ L'INDICE UNICO PARZIALE E' LA PARTE CHE CONTA, e non e' un ornamento del
// controllo che sta nel codice: due richieste della stessa coppia possono
// partire nello stesso istante, passare tutte e due il controllo «ce n'e' gia'
// una in attesa?» — che a quel momento e' vero per nessuna delle due — e
// arrivare insieme alla scrittura. Qui una delle due viene fermata dal
// database, che e' l'unico punto in cui la corsa si decide davvero.
// `user_safety` viene creata dal bootstrap del social; qui non si duplica.
export const ensureContattiTables = async (): Promise<void> => {
  if (contattiReady) return;
  // VOCE 194 T2: database governato → nessun DDL. Se una tabella manca,
  // l'errore vero della query arriva al chiamante, non una creazione silenziosa.
  if (await schemaGovernato()) { contattiReady = true; return; }
  if (contattiPending) return contattiPending;
  contattiPending = (async () => {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "richiesta_contatto" (
        "id" text PRIMARY KEY,
        "mittenteId" text NOT NULL,
        "destinatarioId" text NOT NULL,
        "motivo" text NOT NULL,
        "messaggio" text NOT NULL,
        "stato" text NOT NULL DEFAULT 'in_attesa',
        "letta" boolean NOT NULL DEFAULT false,
        "impronta" text NOT NULL,
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now()
      )
    `);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "richiesta_contatto_destinatario_idx" ON "richiesta_contatto" ("destinatarioId", "createdAt")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "richiesta_contatto_mittente_idx" ON "richiesta_contatto" ("mittenteId", "createdAt")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "richiesta_contatto_impronta_idx" ON "richiesta_contatto" ("mittenteId", "impronta")`);
    await db.execute(sql`
      CREATE UNIQUE INDEX IF NOT EXISTS "richiesta_contatto_aperta_unica"
      ON "richiesta_contatto" ("mittenteId", "destinatarioId")
      WHERE "stato" = 'in_attesa'
    `);
    // La tabella dei blocchi la usa anche il contatto: se il social non e'
    // ancora passato di qui, la richiesta non deve morire.
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "user_safety" (
        "id" text PRIMARY KEY, "userId" text NOT NULL,
        "targetUserId" text NOT NULL, "kind" text NOT NULL,
        "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `);
    // ⚠️ E QUELLA DELLE PREFERENZE, per la stessa ragione ma con una
    // conseguenza piu' seria. Da qui si legge «chi ti puo' contattare», e da
    // quando quella lettura non inghiotte piu' gli errori (`contatti-store.ts`)
    // una tabella mancante NON e' piu' innocua: senza questa riga, su un
    // database in cui le migrazioni non sono ancora passate ogni richiesta di
    // contatto verrebbe rifiutata. La lettura deve poter distinguere «non ha
    // mai scelto» da «non ho potuto leggere», e per farlo la tabella deve
    // esserci.
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "preferenza_utente" (
        "userId" text NOT NULL,
        "chiave" text NOT NULL,
        "valore" text NOT NULL,
        "updatedAt" timestamp NOT NULL DEFAULT now(),
        PRIMARY KEY ("userId", "chiave")
      )
    `);
    contattiReady = true;
  })();
  try {
    await contattiPending;
  } finally {
    contattiPending = null;
  }
};

export const ensureMcpTables = async (): Promise<void> => {
  if (mcpReady) return;
  // VOCE 194 T2: database governato → nessun DDL. Se una tabella manca,
  // l'errore vero della query arriva al chiamante, non una creazione silenziosa.
  if (await schemaGovernato()) { mcpReady = true; return; }
  if (mcpPending) return mcpPending;
  mcpPending = (async () => {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "api_token" (
        "id" text PRIMARY KEY, "userId" text NOT NULL,
        "name" text NOT NULL, "prefix" text NOT NULL,
        "tokenHash" text NOT NULL UNIQUE, "scopes" text NOT NULL,
        "expiresAt" timestamp NOT NULL, "lastUsedAt" timestamp,
        "revokedAt" timestamp, "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "api_token_user_idx" ON "api_token" ("userId", "createdAt")`);
    await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS "api_token_hash_unique" ON "api_token" ("tokenHash")`);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "project_command_queue" (
        "id" text PRIMARY KEY, "projectId" text NOT NULL,
        "userId" text NOT NULL, "tokenId" text, "batch" text NOT NULL,
        "status" text NOT NULL DEFAULT 'pending', "result" text,
        "claimedBy" text, "attempts" integer NOT NULL DEFAULT 0,
        "claimedAt" timestamp, "completedAt" timestamp,
        "expiresAt" timestamp NOT NULL,
        "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "project_command_pending_idx" ON "project_command_queue" ("userId", "projectId", "status", "createdAt")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "project_command_token_idx" ON "project_command_queue" ("tokenId", "createdAt")`);
    mcpReady = true;
  })();
  try {
    await mcpPending;
  } finally {
    mcpPending = null;
  }
};

/**
 * Le tre tabelle di OAuth 2.1 (2/8). Separate da `ensureMcpTables` di
 * proposito: chi usa un PAT non deve pagare la creazione di tabelle che non
 * userà mai, e soprattutto un guasto qui non deve rendere inutilizzabile il
 * PAT — che è la via che funziona già.
 */
export const ensureOauthTables = async (): Promise<void> => {
  if (oauthReady) return;
  // VOCE 194 T2: database governato → nessun DDL. Se una tabella manca,
  // l'errore vero della query arriva al chiamante, non una creazione silenziosa.
  if (await schemaGovernato()) { oauthReady = true; return; }
  if (oauthPending) return oauthPending;
  oauthPending = (async () => {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "oauth_client" (
        "id" text PRIMARY KEY, "name" text NOT NULL, "secretHash" text,
        "redirectUris" text NOT NULL, "scopes" text NOT NULL,
        "tokenEndpointAuthMethod" text NOT NULL DEFAULT 'none',
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "lastUsedAt" timestamp
      )
    `);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "oauth_client_created_idx" ON "oauth_client" ("createdAt")`);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "oauth_code" (
        "id" text PRIMARY KEY, "codeHash" text NOT NULL,
        "clientId" text NOT NULL, "userId" text NOT NULL,
        "redirectUri" text NOT NULL, "scopes" text NOT NULL,
        "codeChallenge" text NOT NULL, "codeChallengeMethod" text NOT NULL,
        "resource" text, "expiresAt" timestamp NOT NULL,
        "usedAt" timestamp, "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `);
    await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS "oauth_code_hash_unique" ON "oauth_code" ("codeHash")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "oauth_code_expiry_idx" ON "oauth_code" ("expiresAt")`);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "oauth_token" (
        "id" text PRIMARY KEY, "kind" text NOT NULL,
        "tokenHash" text NOT NULL, "clientId" text NOT NULL,
        "userId" text NOT NULL, "scopes" text NOT NULL, "resource" text,
        "codeId" text, "replacedBy" text,
        "expiresAt" timestamp NOT NULL, "revokedAt" timestamp,
        "lastUsedAt" timestamp,
        "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `);
    await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS "oauth_token_hash_unique" ON "oauth_token" ("tokenHash")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "oauth_token_owner_idx" ON "oauth_token" ("userId", "clientId", "kind")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "oauth_token_code_idx" ON "oauth_token" ("codeId")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "oauth_token_expiry_idx" ON "oauth_token" ("expiresAt")`);
    oauthReady = true;
  })();
  try {
    await oauthPending;
  } finally {
    oauthPending = null;
  }
};

export const ensureProductAnalyticsTables = async (): Promise<void> => {
  if (productAnalyticsReady) return;
  // VOCE 194 T2: database governato → nessun DDL. Se una tabella manca,
  // l'errore vero della query arriva al chiamante, non una creazione silenziosa.
  if (await schemaGovernato()) { productAnalyticsReady = true; return; }
  if (productAnalyticsPending) return productAnalyticsPending;
  productAnalyticsPending = (async () => {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "product_event" (
        "id" text PRIMARY KEY, "userId" text, "anonymousId" text,
        "sessionId" text NOT NULL, "name" text NOT NULL,
        "entityType" text, "entityId" text, "source" text,
        "rankingVersion" text, "position" integer, "properties" text,
        "occurredAt" timestamp NOT NULL DEFAULT now()
      )
    `);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "product_event_name_time_idx" ON "product_event" ("name", "occurredAt")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "product_event_user_time_idx" ON "product_event" ("userId", "occurredAt")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "product_event_anon_time_idx" ON "product_event" ("anonymousId", "occurredAt")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "product_event_entity_time_idx" ON "product_event" ("entityType", "entityId", "occurredAt")`);
    productAnalyticsReady = true;
  })();
  try {
    await productAnalyticsPending;
  } finally {
    productAnalyticsPending = null;
  }
};

/**
 * La scorsa del feed (voce 38). Tabella nuova, quindi sicura: nessuna SELECT
 * esistente la nomina. Vive qui **e** nella migrazione manuale **e** in
 * `schema.ts`: una tabella che sta in un posto solo e' invisibile al controllo
 * che dovrebbe sorvegliarla.
 */
export const ensureFeedTables = async (): Promise<void> => {
  if (feedReady) return;
  // VOCE 194 T2: database governato → nessun DDL. Se una tabella manca,
  // l'errore vero della query arriva al chiamante, non una creazione silenziosa.
  if (await schemaGovernato()) { feedReady = true; return; }
  if (feedPending) return feedPending;
  feedPending = (async () => {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "feed_scorsa" (
        "id" text PRIMARY KEY,
        "semePseudonimo" text NOT NULL,
        "sort" text NOT NULL,
        "limite" integer NOT NULL,
        "improntaFiltri" text NOT NULL,
        "epoca" integer NOT NULL,
        "versione" text NOT NULL,
        "istante" timestamp NOT NULL,
        "ordine" text NOT NULL,
        "creatoIl" timestamp NOT NULL DEFAULT now(),
        "scadeIl" timestamp NOT NULL
      )
    `);
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS "feed_scorsa_scadenza_idx"
        ON "feed_scorsa" ("scadeIl")
    `);
    feedReady = true;
  })();
  try {
    await feedPending;
  } finally {
    feedPending = null;
  }
};
