import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { banco, compila, ROOT } from '../scripts/schema-mappa.mjs';
import { estraiTs, compatta } from '../scripts/schema-sorgenti.mjs';
import { mappaStatica } from '../scripts/schema-statica.mjs';
import { confronta, fotografia } from '../scripts/schema-catalogo.mjs';
import { salvaFotografia } from '../scripts/schema-fotografia.mjs';

const replay = banco();
const map = compila(ROOT, replay);

test('194: SQL statico e funzioni reali A/B/C concordano; zero rete', () => {
  assert.deepEqual(replay.failures, []);
  assert.equal(replay.network, 0);
  assert.deepEqual(map.differences, []);
  assert.ok(replay.trace.length > 400, 'il banco non deve leggere il vuoto');
  const normalize = (s: string) => compatta(s).replace(/;$/, '').replace(/^ALTER TABLE IF EXISTS /i, 'ALTER TABLE ');
  const staticSql = map.inventory.statements.map((s: { sql: string }) => normalize(s.sql)).sort();
  const executedSql = replay.trace.filter((s: { ddl: boolean }) => s.ddl).map((s: { sql: string }) => normalize(s.sql)).sort();
  assert.deepEqual(executedSql, staticSql, 'ogni istruzione statica deve essere raggiunta, e viceversa');
  assert.ok(replay.trace.filter((s: { ddl: boolean }) => s.ddl).every((s: { source: unknown[] }) => s.source.length));
});

test('194: i numeri della ricevuta si ricalcolano dal JSON dei padri', () => {
  const saved = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/migratore-194/mappa.json'), 'utf8'));
  const multiple = saved.ownership.filter((o: { multiple: boolean }) => o.multiple).length;
  assert.equal(multiple, map.measures.multipleIncludingSchema);
  // G2: la misura va dichiarata finché è > 0; la T3 finisce quando è 0 (201 §3.2).
  assert.equal(typeof saved.measures.invisibleColumns, 'number');
  assert.ok(saved.measures.invisibleColumns > 0, 'invisibleColumns non misurato');
  // ⚠️ I percorsi dei file si normalizzano: su Windows il ricalcolo produce
  // separatori \ e il confronto sarebbe rosso per piattaforma, non per numeri.
  const pianifica = (m: { measures: unknown }) =>
    JSON.parse(JSON.stringify(m.measures).replace(/\\/g, '/'));
  assert.deepEqual(pianifica(saved), pianifica(map));
  const doc = fs.readFileSync(path.join(ROOT, 'docs/MIGRATORE-CANONICO-MAPPA.md'), 'utf8');
  assert.ok(doc.includes(`<!-- padri-multipli:${multiple} -->`));
});

test('194: controllo positivo, ADD COLUMN doppio con altro padre e tipo diverso', () => {
  const fixture = [
    { parent: 'A', file: 'fixture.sql', line: 1, sql: 'CREATE TABLE "t" ("id" text PRIMARY KEY);' },
    { parent: 'B', file: 'fixture.sql', line: 2, sql: 'ALTER TABLE "t" ADD COLUMN IF NOT EXISTS "x" text;' },
  ];
  const before = mappaStatica(fixture);
  const after = mappaStatica([...fixture, { parent: 'C', file: 'fixture.sql', line: 3, sql: 'ALTER TABLE "t" ADD COLUMN IF NOT EXISTS "x" integer;' }]);
  assert.equal(before.ownership.filter((o: { multiple: boolean }) => o.multiple).length, 0);
  assert.equal(after.ownership.filter((o: { multiple: boolean }) => o.multiple).length, 1);
  assert.equal(after.ownership.find((o: { column: string }) => o.column === 'public.t.x')?.conflict, true);
  assert.equal(after.columns.find((c: { name: string }) => c.name === 'x')?.type, 'text');
});

test('194: AST espande il ciclo, esclude commenti, conserva maiuscole quotate', () => {
  const source = '// CREATE TABLE "fake" ()\nfor (const col of [\'"camelCase"\', "unquoted"]) { db.execute(sql.raw(`ALTER TABLE "t" ADD COLUMN IF NOT EXISTS ${col} text`)); }';
  const extracted = estraiTs(source, 'fixture.ts', 'B');
  assert.equal(extracted.length, 2);
  const parsed = mappaStatica([{ parent: 'A', file: 'fixture.sql', line: 1, sql: 'CREATE TABLE "t" ("id" text)' }, ...extracted]);
  assert.deepEqual(parsed.columns.map((c: { name: string }) => c.name).sort(), ['camelCase', 'id', 'unquoted']);
  assert.throws(() => estraiTs('db.execute(sql.raw(`ALTER TABLE "t" ADD COLUMN ${dynamic} text`))', 'fixture.ts', 'B'), /Dynamic DDL/);
});

test('194: ordine invertito B prima di A fallisce su user, C prima di A collide', () => {
  assert.match(banco(ROOT, ['B', 'A', 'C']).failures[0].error, /user.*does not exist/);
  assert.match(banco(ROOT, ['C', 'A', 'B']).failures[0].error, /api_token.*already exists/);
});

test('194: fotografia su PGlite in sola lettura e confronto rileva aggiunte e definizioni', async () => {
  const db = new PGlite();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'foto-194-'));
  try {
    await db.exec('CREATE TABLE "prova" ("id" text PRIMARY KEY, "n" integer DEFAULT 4)');
    await db.exec('BEGIN READ ONLY');
    const before = await fotografia(async (sql: string, params: unknown[]) => (await db.query(sql, params)).rows);
    await db.exec('COMMIT');
    salvaFotografia(path.join(dir, 'foto.json'), before);
    assert.throws(() => salvaFotografia(path.join(dir, 'foto.json'), before), /EEXIST/);
    assert.ok(before.indexes.length && before.constraints.length);
    await db.exec('ALTER TABLE "prova" ADD COLUMN "estranea" boolean; ALTER TABLE "prova" ALTER COLUMN "n" SET DEFAULT 5');
    const after = await fotografia(async (sql: string, params: unknown[]) => (await db.query(sql, params)).rows);
    assert.deepEqual(confronta(before, after).map((d: { kind: string }) => d.kind).sort(), ['definition', 'unknown']);
  } finally { await db.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});

test('194: generate è un diff tra snapshot; dopo la 0012 tace, le invisibili restano misurate', () => {
  // G2 (201 §3.2): dal momento della 0012 lo snapshot conosce le tabelle
  // dichiarate e `generate` non deve più proporre nulla per loro.
  assert.deepEqual(replay.future.sql, [], 'generate deve tacere dopo la 0012');
  assert.equal(map.measures.futureStatements, 0);
  // Le colonne mai registrate restano invisibili a generate: è la coda della T3b.
  const unseen = map.futureColumns.filter((c: { action: string }) => c.action.startsWith('invisibile'));
  assert.ok(unseen.some((c: { column: string }) => c.column === 'public.user.betaStorico'));
  assert.equal(map.measures.conflictsIncludingSchema, map.ownership.filter((o: { conflict: boolean }) => o.conflict).length);
});
