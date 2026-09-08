import { PGlite } from '@electric-sql/pglite';
import { CATALOGO_SQL, fotografia } from './schema-catalogo.mjs';
import { differenzeCatalogo } from './migra-db-piano.mjs';
import { firma } from './migra-db-baseline-firma.mjs';

export const BASELINE_TABLE = 'drizzle.__immaginia_baseline';
export const FUTURE_TABLE = 'drizzle.__immaginia_migrations';
const names = new Set(['__immaginia_baseline', '__immaginia_migrations']);
const metadataRow = (row, section) => row.schema === 'drizzle'
  && names.has(section === 'tables' ? row.name : row.table);
const selectCatalog = (snapshot, include) => ({ ...snapshot,
  ...Object.fromEntries(['tables', 'columns', 'constraints', 'indexes'].map((section) => [section,
    snapshot[section].filter((row) => metadataRow(row, section) === include)])),
});
export const catalogoApplicativo = (snapshot) => selectCatalog(snapshot, false);
export const catalogoMetadati = (snapshot) => selectCatalog(snapshot, true);

// Esclusione per due nomi esatti: ogni altro oggetto rimane nel confronto.
export const BASELINE_CATALOGO_SQL = CATALOGO_SQL
  .replaceAll("table_name = '__drizzle_migrations'", "table_name IN ('__drizzle_migrations', '__immaginia_baseline', '__immaginia_migrations')")
  .replaceAll("r.relname = '__drizzle_migrations'", "r.relname IN ('__drizzle_migrations', '__immaginia_baseline', '__immaginia_migrations')")
  .replaceAll("p.tablename = '__drizzle_migrations'", "p.tablename IN ('__drizzle_migrations', '__immaginia_baseline', '__immaginia_migrations')");

export const METADATA_DDL = [
  'CREATE SCHEMA IF NOT EXISTS drizzle',
  `CREATE TABLE ${BASELINE_TABLE} (
    singleton integer PRIMARY KEY CHECK (singleton = 1),
    manifest_hash text NOT NULL UNIQUE,
    manifest jsonb NOT NULL,
    adopted_commit text NOT NULL,
    adopted_at timestamp with time zone NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE ${FUTURE_TABLE} (
    position integer PRIMARY KEY CHECK (position > 0),
    baseline_hash text NOT NULL REFERENCES ${BASELINE_TABLE}(manifest_hash),
    name text NOT NULL UNIQUE,
    hash text NOT NULL,
    created_at bigint NOT NULL,
    statements integer NOT NULL CHECK (statements > 0),
    applied_at timestamp with time zone NOT NULL DEFAULT now()
  )`,
];

let metadataPromise;
export function modelloMetadati() {
  metadataPromise ??= (async () => {
    const db = new PGlite();
    try {
      await db.waitReady;
      for (const sql of METADATA_DDL) await db.exec(sql);
      return await fotografia(async (sql, params) => (await db.query(sql, params)).rows);
    } finally { await db.close(); }
  })();
  return metadataPromise;
}

export async function verificaMetadati(snapshot) {
  return differenzeCatalogo(await modelloMetadati(), catalogoMetadati(snapshot));
}

export const BASELINE_SELECT = `SELECT singleton, manifest_hash, manifest, adopted_commit,
  adopted_at::text AS adopted_at FROM ${BASELINE_TABLE} ORDER BY singleton`;
export const FUTURE_SELECT = `SELECT position, baseline_hash, name, hash,
  created_at::text AS created_at, statements, applied_at::text AS applied_at
  FROM ${FUTURE_TABLE} ORDER BY position`;

export async function leggiBaseline(query) {
  const [found] = await query(`SELECT to_regclass('${BASELINE_TABLE}')::text AS baseline,
    to_regclass('${FUTURE_TABLE}')::text AS future`, []);
  if (!found?.baseline && !found?.future) return { exists: false, receipts: [], migrations: [] };
  if (!found?.baseline || !found?.future) return { exists: true, receipts: [], migrations: [], differences: [{ kind: 'baseline', error: 'Metadati baseline incompleti' }] };
  const differences = await verificaMetadati(await fotografia(query));
  if (differences.length) return { exists: true, receipts: [], migrations: [], differences };
  return { exists: true, receipts: await query(BASELINE_SELECT, []), migrations: await query(FUTURE_SELECT, []) };
}

const quoteIdentifier = (name) => '"' + name.replaceAll('"', '""') + '"';
export function blocchiCatalogo(snapshot) {
  const tables = snapshot.tables.filter((table) => table.kind === 'BASE TABLE')
    .map((table) => `${quoteIdentifier(table.schema)}.${quoteIdentifier(table.name)}`).sort();
  return tables.length ? [{ sql: `LOCK TABLE ${tables.join(', ')} IN ACCESS EXCLUSIVE MODE`, params: [] }] : [];
}

export function aperturaAtomica(snapshot) {
  return [
    { sql: "SELECT set_config('lock_timeout', '5000', true)", params: [] },
    { sql: "SELECT set_config('statement_timeout', '60000', true)", params: [] },
    { sql: 'SELECT pg_advisory_xact_lock(194, 1)', params: [] },
    ...blocchiCatalogo(snapshot),
    { sql: `SELECT 1 / (((SELECT snapshot::jsonb FROM (${CATALOGO_SQL}) c) = $1::jsonb)::int) AS catalog_unchanged`, params: [JSON.stringify(snapshot)] },
  ];
}

export function guardiaStatoBaseline(state) {
  return [
    { sql: `SELECT 1 / ((COALESCE((SELECT jsonb_agg(r) FROM (${BASELINE_SELECT}) r), '[]'::jsonb) = $1::jsonb)::int) AS baseline_unchanged`, params: [JSON.stringify(state.receipts)] },
    { sql: `SELECT 1 / ((COALESCE((SELECT jsonb_agg(r) FROM (${FUTURE_SELECT}) r), '[]'::jsonb) = $1::jsonb)::int) AS future_unchanged`, params: [JSON.stringify(state.migrations)] },
  ];
}

export function pacchettoAdozione({ manifest, manifestHash, snapshot, commit }) {
  if (manifest.metadataSchemaInitiallyAbsent !== true || firma(manifest) !== manifestHash) throw new Error('Manifesto adozione non confermato');
  return [
    ...aperturaAtomica(snapshot),
    { sql: `SELECT 1 / ((to_regnamespace('drizzle') IS NULL AND to_regclass('${BASELINE_TABLE}') IS NULL AND to_regclass('${FUTURE_TABLE}') IS NULL AND to_regclass('drizzle.__drizzle_migrations') IS NULL)::int) AS no_previous_ledger`, params: [] },
    ...METADATA_DDL.map((sql) => ({ sql, params: [] })),
    { sql: `INSERT INTO ${BASELINE_TABLE} (singleton, manifest_hash, manifest, adopted_commit) VALUES (1, $1, $2::jsonb, $3)`, params: [manifestHash, JSON.stringify(manifest), commit] },
    { sql: `SELECT 1 / (((SELECT snapshot::jsonb FROM (${BASELINE_CATALOGO_SQL}) c) = $1::jsonb)::int) AS application_unchanged`, params: [JSON.stringify(catalogoApplicativo(snapshot))] },
  ];
}

export function pacchettoSuccessive({ manifestHash, pending, snapshot, state, expectedSnapshot }) {
  const commands = [...aperturaAtomica(snapshot), ...guardiaStatoBaseline(state)];
  for (const migration of pending) {
    commands.push(...migration.statements.map((statement) => ({ sql: typeof statement === 'string' ? statement : statement.sql, params: [] })));
    commands.push({ sql: `INSERT INTO ${FUTURE_TABLE} (position, baseline_hash, name, hash, created_at, statements) VALUES ($1, $2, $3, $4, $5, $6)`,
      params: [migration.position, manifestHash, migration.tag, migration.hash, migration.when, migration.statements.length] });
  }
  if (expectedSnapshot) commands.push({
    sql: `SELECT 1 / (((SELECT snapshot::jsonb FROM (${BASELINE_CATALOGO_SQL}) c) = $1::jsonb)::int) AS application_expected`,
    params: [JSON.stringify({ ...expectedSnapshot, database: snapshot.database })],
  });
  return commands;
}

// Strumento interno per il ritorno verificato, non un comando CLI libero.
export function pacchettoRitorno({ manifestHash, snapshot, state }) {
  const receipt = state.receipts?.[0];
  if (!state.exists || state.receipts?.length !== 1 || !Array.isArray(state.migrations) || state.migrations.length
    || state.differences?.length || receipt?.manifest?.metadataSchemaInitiallyAbsent !== true
    || receipt.manifest_hash !== manifestHash || firma(receipt.manifest) !== manifestHash) throw new Error('Ritorno rifiutato: baseline diversa o migrazioni successive presenti');
  const expected = receipt.manifest.snapshot;
  // jsonb riordina le chiavi degli oggetti: la firma resta esatta sui valori.
  if (firma(expected) !== firma(catalogoApplicativo(snapshot))) throw new Error('Ritorno rifiutato: catalogo applicativo diverso');
  return [
    ...aperturaAtomica(snapshot), ...guardiaStatoBaseline(state),
    { sql: `DROP TABLE ${FUTURE_TABLE} RESTRICT`, params: [] },
    { sql: `DROP TABLE ${BASELINE_TABLE} RESTRICT`, params: [] },
    { sql: 'DROP SCHEMA drizzle RESTRICT', params: [] },
    { sql: `SELECT 1 / (((SELECT snapshot::jsonb FROM (${CATALOGO_SQL}) c) = $1::jsonb)::int) AS original_catalog_restored`, params: [JSON.stringify({ ...expected, database: snapshot.database })] },
  ];
}
