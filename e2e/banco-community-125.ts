// ─────────────────────────────────────────────────────────────────────────────
// IL BANCO: UN POSTGRESQL 16 VERO, EFFIMERO, LOCALE (voce 125)
//
// ── PERCHE' NON BASTA UNA SPIA SULLE ISTRUZIONI ──
// «Le tre scritture sono atomiche» e' una proprieta' del DATABASE, non del
// codice che le manda. Una spia che conta le istruzioni conferma soltanto che
// le abbiamo scritte nell'ordine che avevamo in mente: non sa se un errore a
// meta' lascia dietro una riga. Per saperlo bisogna far fallire una
// transazione vera e poi ANDARE A GUARDARE le righe.
//
// ── COSA C'E' DAVVERO IN QUESTO BANCO, E COSA NO ──
// · PostgreSQL 16 in un contenitore effimero, senza porte pubbliche.
// · Il driver di PRODUZIONE — `@neondatabase/serverless` su WebSocket, lo
//   stesso di `getDbTx()` — attraverso `wsproxy`, immagine gia' presente in
//   locale. Quindi e' il driver vero contro un Postgres vero.
// · ⛔ NON e' lo store di Neon: non ci sono i suoi limiti, la sua latenza, il
//   suo pooling ne' il suo `neon-http`. Le LETTURE, in produzione, passano da
//   `neon-http`, che qui non si puo' esercitare. Questo banco prova le
//   proprieta' transazionali e il comportamento SQL, non «il nostro database».
//
// ── LO SCHEMA E' COPIATO, E QUESTO E' IL SUO LIMITE ──
// Il DDL qui sotto e' ricopiato da `admin-migrations.ts` (v55) e da
// `ensure-product-tables.ts`. Se una migrazione cambia e questo file no, il
// banco resta verde su uno schema che non esiste piu'. Non e' evitabile finche'
// le migrazioni girano su `neon-http`, che il banco non puo' servire: e'
// scritto qui perche' chi legge un verde sappia di preciso cosa ha misurato.
// ─────────────────────────────────────────────────────────────────────────────

import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";
import { sql, type SQL } from "drizzle-orm";

import type {
  PlannerCommunityDbPorts,
  PlannerCommunityReader,
  PlannerCommunityWriter,
} from "@/lib/server/planner-community-db";

const URL_PREDEFINITA = "postgresql://prova125:prova125@127.0.0.1:55432/immaginia125";
const WSPROXY_PREDEFINITO = "127.0.0.1:55433/v1";

export const CONNESSIONE = process.env.PG125_URL ?? URL_PREDEFINITA;

let pool: Pool | null = null;
let banco: NeonDatabase<Record<string, never>> | null = null;

/** Il guasto iniettato: quale istruzione dell'operazione corrente deve cadere. */
let guastoAlla: number | null = null;
let contatore = 0;

export const iniettaGuasto = (numeroIstruzione: number | null) => {
  guastoAlla = numeroIstruzione;
  contatore = 0;
};

const forse = async <T>(esegui: () => Promise<T>): Promise<T> => {
  contatore += 1;
  if (guastoAlla !== null && contatore === guastoAlla) {
    throw new Error(`guasto-iniettato-alla-istruzione-${guastoAlla}`);
  }
  return esegui();
};

export const apriBanco = async (): Promise<NeonDatabase<Record<string, never>>> => {
  if (banco) return banco;
  // ⚠️ `ws` non ha i tipi in questo progetto e non si installa niente per una
  // prova: import dinamico, esattamente come fa `src/db/drizzle-tx.ts`.
  type CostruttoreWebSocket = NonNullable<typeof neonConfig.webSocketConstructor>;
  const nome = "ws";
  const modulo = (await import(nome)) as { default: CostruttoreWebSocket };
  neonConfig.webSocketConstructor = modulo.default;
  neonConfig.useSecureWebSocket = false;
  neonConfig.pipelineTLS = false;
  neonConfig.pipelineConnect = false;
  neonConfig.wsProxy = () => process.env.PG125_WSPROXY ?? WSPROXY_PREDEFINITO;
  pool = new Pool({ connectionString: CONNESSIONE });
  banco = drizzle(pool);
  // ⚠️ Nessun salto silenzioso: se il banco non c'e', si dice come accenderlo.
  try {
    await banco.execute(sql`SELECT 1`);
  } catch (errore) {
    throw new Error(
      "Il banco PostgreSQL non risponde su " + CONNESSIONE + ".\n" +
        "Accendilo con: bash scripts/banco-community-125.sh su\n" +
        "Causa: " + String(errore),
    );
  }
  return banco;
};

export const chiudiBanco = async () => {
  const p = pool;
  pool = null;
  banco = null;
  if (p) await p.end().catch(() => {});
};

/** Le porte del gateway puntate al banco, con il guasto iniettabile in mezzo. */
export const portePerIlBanco = (base: NeonDatabase<Record<string, never>>): PlannerCommunityDbPorts => {
  const lettore: PlannerCommunityReader = {
    execute: (query) => forse(() => base.execute(query) as Promise<unknown>),
  };
  const scrittore: PlannerCommunityWriter = {
    transaction: (fn) =>
      base.transaction(async (tx) =>
        fn({ execute: (query) => forse(() => tx.execute(query) as Promise<unknown>) })),
  };
  return {
    read: lettore,
    write: async () => scrittore,
    // Le tabelle le crea `preparaSchema`: qui la creazione pigra non serve.
    ensure: async () => {},
  };
};

/** Una connessione SENZA guasti, per andare a guardare com'e' rimasto il db. */
export const guarda = async <T>(base: NeonDatabase<Record<string, never>>, query: SQL) => {
  const risultato = (await base.execute(query)) as unknown;
  return ((risultato as { rows?: T[] }).rows ?? (risultato as T[])) as T[];
};

export const preparaSchema = async (base: NeonDatabase<Record<string, never>>) => {
  await base.execute(sql`
    CREATE TABLE IF NOT EXISTS "user" (
      "id" text PRIMARY KEY,
      "name" text,
      "email" text NOT NULL,
      "handle" text,
      "role" text
    )
  `);
  await base.execute(sql`
    CREATE TABLE IF NOT EXISTS "planner_style" (
      "id" text PRIMARY KEY,
      "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
      "name" text NOT NULL,
      "revision" integer NOT NULL DEFAULT 1
        CONSTRAINT "planner_style_revision_positive" CHECK ("revision" > 0),
      "style" text NOT NULL,
      "sourcePublicationId" text,
      "createdAt" timestamp NOT NULL DEFAULT now(),
      "updatedAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await base.execute(sql`
    CREATE TABLE IF NOT EXISTS "planner_style_publication" (
      "id" text PRIMARY KEY,
      "sourceStyleId" text NOT NULL REFERENCES "planner_style"("id") ON DELETE CASCADE,
      "authorId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
      "title" text NOT NULL,
      "description" text,
      "license" text NOT NULL DEFAULT 'non-dichiarata',
      "style" text NOT NULL,
      "snapshotRevision" integer NOT NULL,
      "revision" integer NOT NULL DEFAULT 1,
      "copyCount" integer NOT NULL DEFAULT 0,
      "favoriteCount" integer NOT NULL DEFAULT 0
        CONSTRAINT "planner_style_publication_favorite_count_nonnegative"
        CHECK ("favoriteCount" >= 0),
      "publishedAt" timestamp NOT NULL DEFAULT now(),
      "updatedAt" timestamp NOT NULL DEFAULT now(),
      "withdrawnAt" timestamp
    )
  `);
  await base.execute(sql`
    CREATE TABLE IF NOT EXISTS "planner_style_publication_favorite" (
      "publicationId" text NOT NULL
        REFERENCES "planner_style_publication"("id") ON DELETE CASCADE,
      "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
      "createdAt" timestamp NOT NULL DEFAULT now(),
      PRIMARY KEY ("publicationId", "userId")
    )
  `);
  await base.execute(sql`
    CREATE TABLE IF NOT EXISTS "social_report" (
      "id" text PRIMARY KEY, "reporterId" text NOT NULL,
      "targetType" text NOT NULL, "targetId" text NOT NULL,
      "reason" text NOT NULL, "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await base.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "social_report_unique"
      ON "social_report" ("reporterId", "targetType", "targetId")
  `);
  await base.execute(sql`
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
  await base.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "ticket_source_unique" ON "ticket" ("source", "refId")
  `);
  await base.execute(sql`
    CREATE TABLE IF NOT EXISTS "ticket_message" (
      "id" text PRIMARY KEY, "ticketId" text NOT NULL, "authorId" text,
      "fromAdmin" boolean NOT NULL DEFAULT false, "text" text NOT NULL,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await base.execute(sql`
    CREATE TABLE IF NOT EXISTS "activity_log" (
      "id" text PRIMARY KEY, "userId" text NOT NULL, "action" text NOT NULL,
      "targetId" text, "meta" text,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
};

export const svuota = async (base: NeonDatabase<Record<string, never>>) => {
  await base.execute(sql`
    TRUNCATE "planner_style_publication_favorite", "planner_style_publication",
             "planner_style", "social_report", "ticket", "ticket_message",
             "activity_log", "user" RESTART IDENTITY CASCADE
  `);
};
