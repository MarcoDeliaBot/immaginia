import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync, execFileSync } from 'node:child_process';
import { inventario, leggi, sorgenti } from './schema-sorgenti.mjs';
import { mappaStatica } from './schema-statica.mjs';
import { confronta, firmaColonna, chiave } from './schema-catalogo.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export function banco(root = ROOT, order = ['A', 'B', 'C', 'altro'], migrationCount = Infinity) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'schema-194-'));
  const output = path.join(dir, 'replay.json');
  const env = { ...process.env };
  for (const name of ['DATABASE_URL', 'DB_LOCALE_FINTO', 'SUPERUSER_EMAIL', 'NODE_OPTIONS', 'NODE_TEST_CONTEXT']) delete env[name];
  try {
    const child = spawnSync(process.execPath, ['--import', 'tsx', '--experimental-test-module-mocks', path.join(ROOT, 'scripts/schema-rigioca.mjs'), '--child', path.resolve(root), output, order.join(','), String(migrationCount)], { cwd: root, env, encoding: 'utf8', timeout: 120000, maxBuffer: 1024 * 1024 });
    if (child.status !== 0) throw new Error(`Banco PGlite non partito (${child.status}): ${child.stderr}`);
    return JSON.parse(fs.readFileSync(output, 'utf8'));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

export function compila(root, replay) {
  const inventory = inventario(root);
  const statica = mappaStatica(inventory.statements);
  const all = [...statica.declarations, ...replay.future.declarations];
  const grouped = new Map();
  for (const c of all) grouped.set(chiave(c), [...(grouped.get(chiave(c)) ?? []), c]);
  const ownership = [...grouped].map(([column, declarations]) => ({ column, declarations,
    multiple: new Set(declarations.map((c) => c.parent === 'A-schema' ? 'A' : c.parent)).size > 1,
    conflict: new Set(declarations.map(firmaColonna)).size > 1,
  })).sort((a, b) => a.column.localeCompare(b.column));
  const latest = replay.future.previous.tables;
  const current = replay.future.current.tables;
  const futureColumns = statica.ownership.map(({ column, parents }) => {
    const { table, name } = parents[0];
    const before = latest[`public.${table}`]?.columns[name];
    const after = current[`public.${table}`]?.columns[name];
    return { column, snapshot: !!before, schema: !!after, action: !before && after ? (latest[`public.${table}`] ? 'ADD COLUMN' : 'CREATE TABLE') : before && !after ? 'DROP COLUMN/TABLE' : !before && !after ? 'invisibile: nessuna istruzione' : 'gia nello snapshot: vedi SQL generato' };
  });
  const total = inventory.statements.length;
  const outside = inventory.statements.filter((s) => s.parent !== 'A').length;
  const outsideColumns = statica.ownership.filter((o) => !o.parents.some((p) => p.parent === 'A')).length;
  // G2 (201 §3.2): colonne del catalogo di produzione senza dichiarazione in
  // schema.ts. La T3 finisce quando la misura è 0: finché è > 0, `generate`
  // non vedrebbe (e quindi non proteggerebbe) quelle colonne.
  const dichiarate = new Set(replay.future.declarations.map((c) => chiave(c)));
  const invisibleColumns = replay.snapshot.columns.filter((c) => !dichiarate.has(chiave(c))).length;
  const measures = {
    tables: replay.snapshot.tables.length, columns: replay.snapshot.columns.length,
    multipleDdl: statica.ownership.filter((o) => o.multiple).length,
    multipleIncludingSchema: ownership.filter((o) => o.multiple).length,
    conflictsDdl: statica.ownership.filter((o) => o.conflict).length,
    conflictsIncludingSchema: ownership.filter((o) => o.conflict).length,
    ddlStatements: total, outsideStatements: outside, outsideStatementsPercent: 100 * outside / total,
    outsideColumns, outsideColumnsPercent: 100 * outsideColumns / statica.columns.length,
    futureStatements: replay.future.sql.length, invisibleColumns,
    files: ['src/db/schema.ts', ...sorgenti.map(([, file]) => file), 'scripts/local-linux/immaginia-publish'].map((file) => {
      const text = leggi(root, file);
      return { file, lines: text.trimEnd().split('\n').length, createTableText: (text.match(/CREATE TABLE/g) ?? []).length, alterTableText: (text.match(/ALTER TABLE/g) ?? []).length, addColumnText: (text.match(/ADD COLUMN/g) ?? []).length };
    }),
  };
  return { version: 1, commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), measures, inventory, statica, ownership, futureColumns, replay, differences: confronta(statica, replay.snapshot) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    if (args.some((x, i) => i % 2 === 0 && !['--out', '--confronta'].includes(x)) || args.length % 2) throw new Error('Uso: node scripts/schema-mappa.mjs [--out mappa.json] [--confronta fotografia.json]');
    const replay = banco();
    const map = compila(ROOT, replay);
    if (args.includes('--out')) fs.writeFileSync(args[args.indexOf('--out') + 1], `${JSON.stringify(map, null, 2)}\n`);
    console.log(JSON.stringify(map.measures, null, 2));
    if (args.includes('--confronta')) {
      const actual = JSON.parse(fs.readFileSync(args[args.indexOf('--confronta') + 1], 'utf8'));
      const differences = confronta(replay.snapshot, actual);
      console.log(JSON.stringify({ differences }, null, 2));
      if (differences.length) process.exitCode = 4;
    }
    if (replay.failures.length || replay.network || map.differences.length) {
      console.error(JSON.stringify({ failures: replay.failures, network: replay.network, differences: map.differences }, null, 2));
      process.exitCode = 4;
    }
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
