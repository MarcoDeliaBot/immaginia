import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { mock } from 'node:test';
import { createRequire, Module } from 'node:module';
import { PGlite } from '@electric-sql/pglite';
import { PgDialect } from 'drizzle-orm/pg-core';
import { fotografia } from './schema-catalogo.mjs';
import { inventario, ddl, compatta } from './schema-sorgenti.mjs';
import { generazione } from './schema-generazione.mjs';

// Invoked only as a child with tsx + experimental-test-module-mocks.
// A fresh process resets ensure*'s readiness flags and the Node module cache.
export async function rigioca(root, order = ['A', 'B', 'C', 'altro'], migrationCount = Infinity) {
  root = path.resolve(root);
  const inventory = inventario(root);
  const db = new PGlite();
  await db.waitReady;
  let network = 0;
  globalThis.fetch = async () => { network++; throw new Error('194: rete vietata'); };
  delete process.env.DATABASE_URL;
  delete process.env.DB_LOCALE_FINTO;
  delete process.env.SUPERUSER_EMAIL;
  const dialect = new PgDialect();
  const trace = [], checkpoints = [], failures = [];
  let parent = '';
  const execute = async (q) => {
    const { sql, params } = dialect.sqlToQuery(q);
    const item = { parent, sql, ddl: ddl(sql), source: inventory.statements.filter((s) => s.parent === parent && compatta(s.sql).replace(/;$/, '') === compatta(sql).replace(/;$/, '')).map((s) => ({ file: s.file, line: s.line })) };
    trace.push(item);
    try { return await db.query(sql, params); }
    catch (e) { item.error = e.message; throw e; }
  };
  // Absolute path is intentional: alias-only mocking does not intercept tsx imports.
  const moduleMock = mock.module(path.join(root, 'src/db/drizzle.ts'), { namedExports: { db: { execute } } });
  // tsx compiles this package's TS imports as CommonJS on Node 24/Windows.
  // Cover that resolution too; the real database module is never evaluated.
  const require = createRequire(import.meta.url);
  const databasePath = require.resolve(path.join(root, 'src/db/drizzle.ts'));
  const previousModule = require.cache[databasePath];
  const replacement = new Module(databasePath);
  replacement.filename = databasePath;
  replacement.loaded = true;
  replacement.exports = { db: { execute } };
  require.cache[databasePath] = replacement;
  try {
    for (const stage of order) {
      parent = stage;
      try {
        if (stage === 'A' || stage === 'pending') for (const m of stage === 'A' ? inventory.migrations.slice(0, migrationCount) : inventory.migrations.slice(migrationCount)) for (const s of m.statements) {
          trace.push({ parent, sql: s.sql, ddl: true, source: [{ file: s.file, line: s.line }] });
          await db.exec(s.sql);
        }
        if (stage === 'B') {
          const admin = await import(pathToFileURL(path.join(root, 'src/lib/server/admin-migrations.ts')).href);
          await admin.runAdminMigrations();
        }
        if (stage === 'C') {
          const ensure = await import(pathToFileURL(path.join(root, 'src/db/ensure-product-tables.ts')).href);
          const birth = fs.readFileSync(path.join(root, 'scripts/nasci-db.mjs'), 'utf8');
          const names = [...birth.matchAll(/"(ensure\w+Tables)"/g)].map((m) => m[1]);
          if (names.length !== 9) throw new Error(`Famiglie ensure cambiate: ${names.length}`);
          for (const name of names) await ensure[name]();
        }
        // The two remaining creators are separate from the A/B/C runtime replay.
        if (stage === 'altro') for (const s of inventory.statements.filter((s) => s.parent === stage)) {
          trace.push({ parent, sql: s.sql, ddl: true, source: [{ file: s.file, line: s.line }] });
          await db.exec(s.sql);
        }
      } catch (e) { failures.push({ stage, error: e.message }); break; }
      checkpoints.push({ stage, snapshot: await fotografia(async (sql, params) => (await db.query(sql, params)).rows) });
    }
    const future = await generazione(root, inventory.migrations.at(-1).tag);
    return { trace, checkpoints, failures, network, future, snapshot: await fotografia(async (sql, params) => (await db.query(sql, params)).rows) };
  } finally {
    moduleMock.restore();
    if (previousModule) require.cache[databasePath] = previousModule;
    else delete require.cache[databasePath];
    await db.close();
  }
}
if (process.argv[2] === '--child') {
  const root = process.argv[3];
  const output = process.argv[4];
  const result = await rigioca(root, process.argv[5]?.split(','), process.argv[6] === undefined ? Infinity : Number(process.argv[6]));
  fs.writeFileSync(output, `${JSON.stringify(result, null, 2)}\n`);
}
