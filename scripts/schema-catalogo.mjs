// One catalog SELECT: a single consistent snapshot, also over Neon HTTP.
// No user rows, credentials, or application data are collected.
export const CATALOGO_SQL = `SELECT json_build_object(
  'version', 1,
  'database', current_database(),
  'tables', coalesce((SELECT json_agg(t ORDER BY t.schema, t.name) FROM (
    SELECT table_schema AS schema, table_name AS name, table_type AS kind
    FROM information_schema.tables WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
      AND left(table_schema, 3) <> 'pg_' AND NOT (table_schema = 'drizzle' AND table_name = '__drizzle_migrations')
  ) t), '[]'::json),
  'columns', coalesce((SELECT json_agg(c ORDER BY c.schema, c.table, c.name) FROM (
    SELECT table_schema AS schema, table_name AS table, column_name AS name,
      data_type AS type, udt_name AS udt, is_nullable = 'YES' AS nullable,
      column_default AS "default", character_maximum_length AS length,
      numeric_precision AS precision, numeric_scale AS scale,
      datetime_precision AS "datetimePrecision", is_identity AS identity,
      is_generated AS generated, generation_expression AS expression,
      collation_name AS collation
    FROM information_schema.columns WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
      AND left(table_schema, 3) <> 'pg_' AND NOT (table_schema = 'drizzle' AND table_name = '__drizzle_migrations')
  ) c), '[]'::json),
  'constraints', coalesce((SELECT json_agg(c ORDER BY c.schema, c.table, c.name) FROM (
    SELECT n.nspname AS schema, r.relname AS table, c.conname AS name,
      c.contype AS kind, pg_get_constraintdef(c.oid, true) AS definition,
      c.convalidated AS validated, c.condeferrable AS deferrable, c.condeferred AS deferred
    FROM pg_constraint c JOIN pg_class r ON r.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = r.relnamespace WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
      AND left(n.nspname, 3) <> 'pg_' AND NOT (n.nspname = 'drizzle' AND r.relname = '__drizzle_migrations')
  ) c), '[]'::json),
  'indexes', coalesce((SELECT json_agg(i ORDER BY i.schema, i.table, i.name) FROM (
    SELECT p.schemaname AS schema, p.tablename AS table, p.indexname AS name, p.indexdef AS definition,
      x.indisvalid AS valid, x.indisready AS ready
    FROM pg_indexes p JOIN pg_namespace n ON n.nspname = p.schemaname
    JOIN pg_class c ON c.relnamespace = n.oid AND c.relname = p.indexname
    JOIN pg_index x ON x.indexrelid = c.oid
    WHERE p.schemaname NOT IN ('pg_catalog', 'information_schema') AND left(p.schemaname, 3) <> 'pg_'
      AND NOT (p.schemaname = 'drizzle' AND p.tablename = '__drizzle_migrations')
  ) i), '[]'::json)
) AS snapshot`;

export async function fotografia(query) {
  const rows = await query(CATALOGO_SQL, []);
  const snap = rows[0]?.snapshot;
  if (!snap || snap.version !== 1 || !Array.isArray(snap.columns)) throw new Error('Catalogo incompleto');
  return snap;
}
export const chiave = (c) => `${c.schema ?? 'public'}.${c.table}.${c.name}`;
export const normalizzaDefault = (d) => d == null ? null : String(d)
  .replace(/^\(gen_random_uuid\(\)\)::text$/, 'gen_random_uuid()::text')
  .replace(/::(?:text|character varying|boolean|integer|bigint|numeric|jsonb)\b/g, '').replace(/\s+/g, ' ').trim();
export const firmaColonna = (c) => JSON.stringify({ type: c.type, nullable: c.nullable, default: normalizzaDefault(c.default) });
export function confronta(attesa, vera) {
  const a = new Map(attesa.columns.map((c) => [chiave(c), c]));
  const b = new Map(vera.columns.map((c) => [chiave(c), c]));
  const differenze = [];
  for (const [key, value] of a) {
    if (!b.has(key)) differenze.push({ column: key, kind: 'missing', expected: value });
    else if (firmaColonna(value) !== firmaColonna(b.get(key))) differenze.push({ column: key, kind: 'definition', expected: value, actual: b.get(key) });
  }
  for (const [key, value] of b) if (!a.has(key)) differenze.push({ column: key, kind: 'unknown', actual: value });
  return differenze.sort((x, y) => x.column.localeCompare(y.column));
}
