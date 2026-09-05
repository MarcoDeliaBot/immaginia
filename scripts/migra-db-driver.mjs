import { CATALOGO_SQL } from './schema-catalogo.mjs';

export const JOURNAL = 'drizzle.__drizzle_migrations';
export const JOURNAL_SQL = `SELECT hash, created_at::text AS created_at FROM ${JOURNAL} m ORDER BY m.created_at, m.id`;

export async function leggiRegistro(query) {
  const rows = await query(`SELECT to_regclass('${JOURNAL}')::text AS name`, []);
  return rows[0]?.name ? query(JOURNAL_SQL, []) : [];
}

export function verificaRegistro(rows, migrations) {
  if (rows.length > migrations.length) return [{ kind: 'journal', error: 'Registro piu lungo del journal locale' }];
  return rows.flatMap((row, i) => row.hash === migrations[i].hash && String(row.created_at) === String(migrations[i].when)
    ? [] : [{ kind: 'journal', index: i, error: 'Hash/timestamp sconosciuto, modificato, duplicato o prefisso incompleto' }]);
}

export function pacchetto(pending, before, ledger) {
  const commands = [
    { sql: "SELECT set_config('lock_timeout', '5000', true)", params: [] },
    { sql: "SELECT set_config('statement_timeout', '60000', true)", params: [] },
    { sql: 'SELECT pg_advisory_xact_lock(194, 1)', params: [] },
    { sql: 'CREATE SCHEMA IF NOT EXISTS drizzle', params: [] },
    { sql: `CREATE TABLE IF NOT EXISTS ${JOURNAL} (id SERIAL PRIMARY KEY, hash text NOT NULL, created_at bigint)`, params: [] },
    // Recheck the exact observed state inside the locked transaction. The
    // denominator becomes zero on stale plans and aborts the entire batch.
    { sql: `SELECT 1 / (((SELECT snapshot::jsonb FROM (${CATALOGO_SQL}) c) = $1::jsonb)::int) AS schema_unchanged`, params: [JSON.stringify(before)] },
    { sql: `SELECT 1 / ((COALESCE((SELECT jsonb_agg(r) FROM (${JOURNAL_SQL}) r), '[]'::jsonb) = $1::jsonb)::int) AS ledger_unchanged`, params: [JSON.stringify(ledger)] },
  ];
  for (const m of pending) {
    commands.push(...m.statements.map((s) => ({ sql: s.sql, params: [] })));
    commands.push({ sql: `INSERT INTO ${JOURNAL} (hash, created_at) VALUES ($1, $2)`, params: [m.hash, m.when] });
  }
  return commands;
}

export async function connettiNeon(url) {
  const { neon } = await import('@neondatabase/serverless');
  const client = neon(url);
  return {
    query: async (sql, params) => (await client.transaction([client.query(sql, params)], { readOnly: true }))[0],
    // Neon HTTP supports a noninteractive transaction batch. No pg/WebSocket,
    // no BEGIN/COMMIT spread over independent HTTP calls.
    batch: (commands) => client.transaction(commands.map((c) => client.query(c.sql, c.params)), { isolationLevel: 'Serializable' }),
    close: async () => {},
  };
}
