// ─────────────────────────────────────────────────
// IL BANCO DELLE TRE CORSE (tranche 0 della voce 248, 3/9): PostgreSQL 16 vero,
// effimero, locale — lo stesso di `banco-community-125.ts`, con lo schema dei
// premi e della collaborazione.
//
// ── PERCHE' NON BASTA IL BANCO FINTO DI PGLITE ──
// `scripts/db-locale-finto.mjs` serve il protocollo HTTP di Neon: ogni POST e'
// una query a se', senza sessione. La cura delle tre corse vive dentro
// `getDbTx()` — `@neondatabase/serverless` su WebSocket, `BEGIN … COMMIT`,
// `pg_advisory_xact_lock` — e quel driver un endpoint HTTP non lo puo' servire.
// Qui invece c'e' `wsproxy` davanti a un Postgres vero: e' il DRIVER DI
// PRODUZIONE contro un database che onora davvero i lock. E' l'unico posto di
// questo repository dove «la seconda transazione ASPETTA» si puo' misurare
// invece che dichiarare (limite scritto in `contatti-quota.mock-test.ts`).
//
// ── COSA C'E' E COSA NO (gli stessi limiti di `banco-community-125.ts`) ──
// · Postgres 16 in un contenitore senza porte pubbliche, dati in tmpfs;
// · il driver vero, attraverso `wsproxy`;
// · ⛔ NON e' lo store di Neon (limiti, latenza, pooling, `neon-http`);
// · lo schema e' RICOPIATO dal DDL delle migrazioni (`admin-migrations.ts`
//   v31/v43/v50/v64 e `ensure-product-tables.ts`): se una migrazione cambia e
//   questo file no, il banco resta verde su uno schema che non esiste piu'.
//   E' scritto qui perche' chi legge un verde sappia cosa ha misurato.
//
// Si accende con: bash scripts/banco-community-125.sh su
// ─────────────────────────────────────────────────

import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";
import { sql, type SQL } from "drizzle-orm";

const URL_PREDEFINITA = "postgresql://prova125:prova125@127.0.0.1:55432/immaginia125";
const WSPROXY_PREDEFINITO = "127.0.0.1:55433/v1";

export const CONNESSIONE = process.env.PG125_URL ?? URL_PREDEFINITA;

let pool: Pool | null = null;
let banco: NeonDatabase<Record<string, never>> | null = null;

/**
 * Prepara `neonConfig` come lo prepara il banco della 125, e PRIMA che il
 * prodotto tocchi `getDbTx()`: `drizzle-tx.ts` imposta solo il costruttore del
 * WebSocket (e solo se manca), quindi `wsProxy`, `useSecureWebSocket` e i due
 * `pipeline*` restano quelli messi qui. E' cio' che permette alla funzione di
 * PRODUZIONE di parlare con questo banco senza una riga di codice in piu'.
 */
export const preparaDriverPerIlBanco = async () => {
  type CostruttoreWebSocket = NonNullable<typeof neonConfig.webSocketConstructor>;
  const nome = "ws";
  const modulo = (await import(nome)) as { default: CostruttoreWebSocket };
  neonConfig.webSocketConstructor = modulo.default;
  neonConfig.useSecureWebSocket = false;
  neonConfig.pipelineTLS = false;
  neonConfig.pipelineConnect = false;
  neonConfig.wsProxy = () => process.env.PG125_WSPROXY ?? WSPROXY_PREDEFINITO;
  // ⚠️ `getDbTx()` legge `DATABASE_URL` alla PRIMA chiamata: va impostata
  // prima, e su questo indirizzo — non su Neon.
  process.env.DATABASE_URL = CONNESSIONE;
};

export const apriBanco = async (): Promise<NeonDatabase<Record<string, never>>> => {
  if (banco) return banco;
  await preparaDriverPerIlBanco();
  pool = new Pool({ connectionString: CONNESSIONE });
  banco = drizzle(pool);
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

/** Una lettura pulita, per andare a GUARDARE le righe com'e' rimasto il db. */
export const guarda = async <T>(base: NeonDatabase<Record<string, never>>, query: SQL) => {
  const risultato = (await base.execute(query)) as unknown;
  return ((risultato as { rows?: T[] }).rows ?? (risultato as T[])) as T[];
};

export const conta = async (base: NeonDatabase<Record<string, never>>, tabella: string) => {
  const righe = await guarda<{ n: number }>(
    base,
    sql`SELECT count(*)::int AS n FROM ${sql.raw(`"${tabella}"`)}`,
  );
  return Number(righe[0]?.n ?? 0);
};

/** Lo schema dei PREMI, ricopiato da admin-migrations.ts (v31, v43, v50, v64). */
export const preparaSchemaPremi = async (base: NeonDatabase<Record<string, never>>) => {
  await base.execute(sql`
    CREATE TABLE IF NOT EXISTS "user" (
      "id" text PRIMARY KEY, "name" text, "email" text NOT NULL,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await base.execute(sql`
    CREATE TABLE IF NOT EXISTS "premio_codice" (
      "userId" text PRIMARY KEY,
      "codice" text NOT NULL UNIQUE,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await base.execute(sql`
    CREATE TABLE IF NOT EXISTS "premio_uso" (
      "id" text PRIMARY KEY,
      "codice" text NOT NULL,
      "userId" text NOT NULL UNIQUE,
      "pagato" boolean NOT NULL DEFAULT false,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await base.execute(sql`
    CREATE TABLE IF NOT EXISTS "premio_evento" (
      "seq" bigserial PRIMARY KEY,
      "usoId" text NOT NULL,
      "tipo" text NOT NULL,
      "at" timestamp NOT NULL DEFAULT now()
    )
  `);
  await base.execute(sql`
    CREATE TABLE IF NOT EXISTS "feedback" (
      "id" text PRIMARY KEY, "userId" text NOT NULL,
      "accettato" boolean NOT NULL DEFAULT false
    )
  `);
  await base.execute(sql`
    CREATE TABLE IF NOT EXISTS "premio_speso" (
      "seq" bigserial PRIMARY KEY,
      "userId" text NOT NULL,
      "mesi" integer NOT NULL,
      "riferimento" text NOT NULL,
      "at" timestamp NOT NULL DEFAULT now()
    )
  `);
  await base.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "premio_speso_riferimento" ON "premio_speso" ("riferimento")
  `);
  await base.execute(sql`
    CREATE TABLE IF NOT EXISTS "premio_sconto" (
      "id" text PRIMARY KEY,
      "codice" text NOT NULL,
      "userId" text NOT NULL UNIQUE,
      "at" timestamp NOT NULL DEFAULT now()
    )
  `);
};

/** Lo schema della COLLABORAZIONE, ricopiato da ensure-product-tables.ts e admin-migrations.ts. */
export const preparaSchemaCollaborazione = async (base: NeonDatabase<Record<string, never>>) => {
  await base.execute(sql`
    CREATE TABLE IF NOT EXISTS "project" (
      "id" text PRIMARY KEY, "name" text NOT NULL, "userId" text NOT NULL,
      "json" text NOT NULL, "height" integer NOT NULL, "width" integer NOT NULL,
      "thumbnailUrl" text
    )
  `);
  await base.execute(sql`
    CREATE TABLE IF NOT EXISTS "project_member" (
      "id" text PRIMARY KEY, "projectId" text NOT NULL, "userId" text NOT NULL,
      "role" text NOT NULL DEFAULT 'commenter', "invitedBy" text,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  // Lo stesso indice della produzione (admin-migrations.ts, `project_member_unique`):
  // e' quello su cui `upsertProjectMember` fa ON CONFLICT.
  await base.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "project_member_unique" ON "project_member" ("projectId", "userId")
  `);
  await base.execute(sql`
    CREATE TABLE IF NOT EXISTS "project_share_link" (
      "id" text PRIMARY KEY, "projectId" text NOT NULL, "userId" text NOT NULL,
      "tokenHash" text NOT NULL UNIQUE, "role" text NOT NULL DEFAULT 'commenter',
      "expiresAt" timestamp NOT NULL, "revokedAt" timestamp,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await base.execute(sql`
    CREATE TABLE IF NOT EXISTS "project_ops" (
      "seq" bigserial PRIMARY KEY, "id" text NOT NULL UNIQUE,
      "projectId" text NOT NULL, "autore" text NOT NULL,
      "clock" integer NOT NULL, "oggetto" text NOT NULL,
      "campo" text NOT NULL, "valore" text NOT NULL,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await base.execute(sql`
    CREATE TABLE IF NOT EXISTS "project_presence" (
      "projectId" text NOT NULL, "userId" text NOT NULL,
      "nome" text NOT NULL DEFAULT '',
      "lastSeenAt" timestamp NOT NULL DEFAULT now(),
      PRIMARY KEY ("projectId", "userId")
    )
  `);
  await base.execute(sql`
    CREATE TABLE IF NOT EXISTS "project_version" (
      "id" text PRIMARY KEY, "projectId" text NOT NULL, "userId" text NOT NULL,
      "name" text NOT NULL, "json" text NOT NULL, "width" integer NOT NULL,
      "height" integer NOT NULL, "thumbnailUrl" text,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await base.execute(sql`
    CREATE TABLE IF NOT EXISTS "project_review_state" (
      "projectId" text PRIMARY KEY, "status" text NOT NULL DEFAULT 'draft',
      "actorName" text, "updatedAt" timestamp NOT NULL DEFAULT now()
    )
  `);
};

export const svuotaPremi = async (base: NeonDatabase<Record<string, never>>) => {
  await base.execute(sql`
    TRUNCATE "premio_speso", "premio_sconto", "premio_evento", "premio_uso",
             "premio_codice", "feedback", "user" RESTART IDENTITY CASCADE
  `);
};

export const svuotaCollaborazione = async (base: NeonDatabase<Record<string, never>>) => {
  await base.execute(sql`
    TRUNCATE "project_ops", "project_presence", "project_share_link", "project_member",
             "project_version", "project_review_state", "project" RESTART IDENTITY CASCADE
  `);
};

/**
 * Semina tre amici PAGANTI per una persona, con la stessa forma che produrrebbe
 * il prodotto (`registraUso` + `segnaPagato`): un codice, tre usi, e per ogni
 * uso i due fatti in coda — `usato` poi `pagato` — ordinati dalla sequenza.
 */
export const seminaAmiciPaganti = async (
  base: NeonDatabase<Record<string, never>>,
  userId: string,
  amici: number,
) => {
  const codice = `CODICE${userId.replace(/[^A-Z0-9]/gi, "").toUpperCase().slice(0, 6)}`;
  await base.execute(sql`INSERT INTO "user" ("id", "email") VALUES (${userId}, ${`${userId}@prova.invalid`}) ON CONFLICT DO NOTHING`);
  await base.execute(sql`INSERT INTO "premio_codice" ("userId", "codice") VALUES (${userId}, ${codice})`);
  for (let i = 0; i < amici; i += 1) {
    const usoId = `${userId}-uso-${i}`;
    await base.execute(sql`
      INSERT INTO "premio_uso" ("id", "codice", "userId") VALUES (${usoId}, ${codice}, ${`${userId}-amico-${i}`})
    `);
    await base.execute(sql`INSERT INTO "premio_evento" ("usoId", "tipo") VALUES (${usoId}, 'usato')`);
    await base.execute(sql`INSERT INTO "premio_evento" ("usoId", "tipo") VALUES (${usoId}, 'pagato')`);
  }
  return codice;
};
