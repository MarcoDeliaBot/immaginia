import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { ROOT } from '../scripts/schema-mappa.mjs';
import { migrazioni } from '../scripts/schema-sorgenti.mjs';
import { fotografia } from '../scripts/schema-catalogo.mjs';
import { esegui, autorizzazione, opzioni } from '../scripts/migra-db.mjs';
import { modello } from '../scripts/migra-db-piano.mjs';
import { JOURNAL, leggiRegistro } from '../scripts/migra-db-driver.mjs';

const models = new Map();
const build = (root: string, count: number) => {
  const key = `${root}:${count}`;
  if (!models.has(key)) {
    const model = modello(root, count);
    const cache = new Map();
    const original = model.preflight;
    model.preflight = (stage: string) => { if (!cache.has(stage)) cache.set(stage, original(stage)); return cache.get(stage); };
    models.set(key, model);
  }
  return models.get(key);
};

function fixture() {
  const db = new PGlite();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'migra-194-'));
  let connections = 0, batches = 0;
  const query = async (sql: string, params: unknown[] = []) => (await db.query(sql, params)).rows;
  const batch = async (commands: Array<{ sql: string; params: unknown[] }>) => {
    batches++;
    return db.transaction(async (tx) => { for (const c of commands) await tx.query(c.sql, c.params); });
  };
  const connect = async () => { connections++; return { query, batch, close: async () => {} }; };
  const options = { root: ROOT, logDir: dir, url: 'postgresql://fixture:fixture@localhost/prova194', mode: 'secco', confirmation: '', production: false };
  return { db, dir, query, batch, connect, options,
    stats: () => ({ connections, batches }),
    run: (changes = {}) => esegui({ ...options, ...changes }, { connect, build }),
    close: async () => { await db.close(); fs.rmSync(dir, { recursive: true, force: true }); },
  };
}

test('194: conferma e argomenti, prima di aprire qualsiasi connessione', async () => {
  const f = fixture();
  try {
    assert.equal(opzioni([], { NODE_ENV: 'test' }).mode, 'secco');
    assert.throws(() => opzioni(['--applica', '--secco'], { NODE_ENV: 'test' }));
    assert.throws(() => opzioni(['--conferma'], { NODE_ENV: 'test' }));
    assert.throws(() => opzioni(['--forza'], { NODE_ENV: 'test' }));
    assert.equal(autorizzazione('postgresql://x@db-prod/db', 'applica', 'db', false), false);
    assert.equal(autorizzazione('postgresql://x@db-prod/db', 'applica', 'db', true), true);
    assert.equal(autorizzazione('postgresql://x@db-prod/db', 'secco', '', false), false);
    assert.equal(autorizzazione('postgresql://x@localhost/nome%20db', 'applica', 'nome db', false), true);
    for (const changes of [{ mode: 'applica' }, { mode: 'applica', confirmation: 'altro' }, { mode: 'applica', confirmation: 'prova194', url: 'postgresql://x@db-prod/prova194' }]) {
      const r = await f.run(changes);
      assert.equal(r.code, 2);
    }
    assert.deepEqual(f.stats(), { connections: 0, batches: 0 });
    const rows = fs.readFileSync(path.join(f.dir, 'runs.jsonl'), 'utf8').trim().split('\n').map((s) => JSON.parse(s));
    assert.equal(rows.filter((r) => r.phase === 'end' && r.code === 2).length, 3);
    assert.ok(rows.every((r) => r.commit && r.instant && r.mode && Array.isArray(r.pending)));
    assert.ok(!JSON.stringify(rows).includes('postgresql://'));
    const env: NodeJS.ProcessEnv = { ...process.env, DATABASE_URL: 'postgresql://fixture:mai-stampare@db-prod/prova194', MIGRA_DB_REGISTRO: f.dir };
    delete env.MIGRA_CONFERMA; delete env.NODE_OPTIONS; delete env.NODE_TEST_CONTEXT;
    const cli = spawnSync(process.execPath, [path.join(ROOT, 'scripts/migra-db.mjs'), '--applica'], { env, encoding: 'utf8' });
    assert.equal(cli.status, 2, cli.stderr);
    assert.equal(JSON.parse(cli.stdout).code, 2);
    assert.ok(!cli.stdout.includes('mai-stampare'));
  } finally { await f.close(); }
});

test('194: journal locale non ordinato o con percorso esterno, rifiuto prima di leggere SQL', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'journal-194-'));
  try {
    fs.mkdirSync(path.join(dir, 'drizzle/meta'), { recursive: true });
    const original = JSON.parse(fs.readFileSync(path.join(ROOT, 'drizzle/meta/_journal.json'), 'utf8'));
    for (const mutate of [
      (j: typeof original) => { j.entries[1].when = j.entries[0].when; },
      (j: typeof original) => { j.entries[0].tag = '../../vietato'; },
      (j: typeof original) => { j.entries[1].idx = 0; },
    ]) {
      const journal = structuredClone(original); mutate(journal);
      fs.writeFileSync(path.join(dir, 'drizzle/meta/_journal.json'), JSON.stringify(journal));
      assert.throws(() => migrazioni(dir), /Journal non ordinato, duplicato o percorso non valido/);
    }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('194: schema gia popolato senza ricevute non viene adottato automaticamente', async () => {
  const f = fixture();
  try {
    for (const m of migrazioni(ROOT)) for (const s of m.statements) await f.db.exec(s.sql);
    const r = await f.run({ mode: 'applica', confirmation: 'prova194' });
    assert.equal(r.code, 4);
    assert.equal(f.stats().batches, 0);
    assert.deepEqual(await leggiRegistro(f.query), []);
  } finally { await f.close(); }
});

test('194: database vuoto, applicazione atomica, idempotenza e deriva reale', async (t) => {
  const f = fixture();
  try {

    await t.test('secco vuoto: ventitré pendenti, exit 3, nessuna scrittura di metadati', async () => {
      const before = await fotografia(f.query);
      const r = await f.run();
      assert.equal(r.code, 3, JSON.stringify(r));
      assert.equal(r.pending.length, 23); // 391+393+394+186+454: 0018 libri, 0019 provenienza, 0020 versioni, 0021 rilettura, 0022 user_campagna // 391+393+394+186: 0018 libri, 0019 provenienza, 0020 versioni, 0021 rilettura      assert.equal(r.instructions, 0);
      assert.deepEqual(await fotografia(f.query), before);
      assert.deepEqual(await leggiRegistro(f.query), []);
      assert.equal(f.stats().batches, 0);
    });

    await t.test('applica confermato: 199 istruzioni, ventitré ricevute nel registro Drizzle', async () => {
      const r = await f.run({ mode: 'applica', confirmation: 'prova194' });
      assert.equal(r.code, 0, JSON.stringify(r));
      assert.equal(r.pending.length, 0);
      assert.equal(r.instructions, 199); // 194 + 0021 (2) + 0022 (3: CREATE TABLE, il DO della FK, l'indice)
      assert.equal((await leggiRegistro(f.query)).length, 23);
      assert.equal((await fotografia(f.query)).columns.length, 527); // +8 roadmap_revisione, +6 user_campagna // +4 libri, +1 provenienza, +2 intenzione, +8 roadmap_revisione
    });
    await t.test('seconda applicazione: zero istruzioni e zero nuovi batch', async () => {
      const before = await fotografia(f.query), batches = f.stats().batches;
      const r = await f.run({ mode: 'applica', confirmation: 'prova194' });
      assert.equal(r.code, 0, JSON.stringify(r));
      assert.equal(r.instructions, 0);
      assert.equal(r.writes, 0);
      assert.equal(f.stats().batches, batches);
      assert.deepEqual(await fotografia(f.query), before);
      assert.equal((await f.run()).code, 0);
    });
    for (const [name, setup, restore, expected] of [
      ['colonna estranea', 'ALTER TABLE "user" ADD COLUMN "estranea194" boolean', 'ALTER TABLE "user" DROP COLUMN "estranea194"', 'estranea194'],
      ['colonna mancante', 'ALTER TABLE "user" DROP COLUMN "image"', 'ALTER TABLE "user" ADD COLUMN "image" text', 'image'],
      ['tipo diverso', 'ALTER TABLE "user" ALTER COLUMN "image" TYPE integer USING NULL', 'ALTER TABLE "user" ALTER COLUMN "image" TYPE text', 'image'],
      ['tabella vuota sconosciuta', 'CREATE TABLE "estranea194" ()', 'DROP TABLE "estranea194"', 'estranea194'],
      ['tabella in altro schema', 'CREATE SCHEMA "altro194"; CREATE TABLE "altro194"."t" (id text)', 'DROP TABLE "altro194"."t"; DROP SCHEMA "altro194"', 'altro194'],
      ['indice mancante', 'DROP INDEX "ticket_source_unique"', 'CREATE UNIQUE INDEX "ticket_source_unique" ON "ticket" ("source", "refId")', 'ticket_source_unique'],
    ]) await t.test(`${name}: exit 4 e nessuna applicazione`, async () => {
      await f.db.exec(setup);
      const before = await fotografia(f.query), batches = f.stats().batches;
      const r = await f.run({ mode: 'applica', confirmation: 'prova194' });
      assert.equal(r.code, 4, JSON.stringify(r));
      assert.match(JSON.stringify(r), new RegExp(expected));
      assert.equal(f.stats().batches, batches);
      assert.deepEqual(await fotografia(f.query), before);
      await f.db.exec(restore);
    });
    await t.test('registro alterato: hash non riconosciuto rifiutato', async () => {
      const old = (await leggiRegistro(f.query))[0];
      await f.db.query(`UPDATE ${JOURNAL} SET hash = 'alterato' WHERE created_at = $1`, [old.created_at]);
      const r = await f.run({ mode: 'applica', confirmation: 'prova194' });
      assert.equal(r.code, 4);
      assert.match(r.outcome, /registro/);
      await f.db.query(`UPDATE ${JOURNAL} SET hash = $1 WHERE created_at = $2`, [old.hash, old.created_at]);
    });
  } finally { await f.close(); }
});

test('194: errore durante il batch annulla anche DDL e registro', async () => {
  const f = fixture();
  try {
    const connect = async () => ({ query: f.query, close: async () => {}, batch: async (commands: Array<{ sql: string; params: unknown[] }>) => f.batch([...commands, { sql: 'SELECT funzione_che_non_esiste_194()', params: [] }]) });
    const r = await esegui({ ...f.options, mode: 'applica', confirmation: 'prova194' }, { connect, build });
    assert.equal(r.code, 1);
    assert.equal((await fotografia(f.query)).tables.length, 0);
    assert.deepEqual(await leggiRegistro(f.query), []);
  } finally { await f.close(); }
});

test('194: piano diventato obsoleto fra lettura e batch, rifiuto atomico', async () => {
  const f = fixture();
  try {
    const connect = async () => ({ query: f.query, close: async () => {}, batch: async (commands: Array<{ sql: string; params: unknown[] }>) => {
      await f.db.exec('CREATE TABLE "concorrenza194" (id text)');
      return f.batch(commands);
    } });
    const r = await esegui({ ...f.options, mode: 'applica', confirmation: 'prova194' }, { connect, build });
    assert.equal(r.code, 4, JSON.stringify(r));
    assert.deepEqual((await fotografia(f.query)).tables.map((r: { name: string }) => r.name), ['concorrenza194']);
    assert.deepEqual(await leggiRegistro(f.query), []);
  } finally { await f.close(); }
});

test('194: controllo positivo, la stessa prova arrossisce col rilevatore indebolito', async () => {
  const f = fixture();
  try {
    await f.db.exec('CREATE TABLE "t" (id text)');
    const before = await fotografia(f.query);
    await f.db.exec('ALTER TABLE "t" ADD COLUMN "fuoriMappa" boolean');
    const after = await fotografia(f.query);
    const original = path.join(ROOT, 'scripts/migra-db-piano.mjs');
    const mutant = path.join(f.dir, 'piano-mutato.mjs');
    const text = fs.readFileSync(original, 'utf8').replace(/from '(\.\/[^']+)'/g, (_, relative) => `from '${pathToFileURL(path.resolve(path.dirname(original), relative)).href}'`)
      .replace('const differences = confronta(expected, actual);', 'return []; // mutazione deliberata\n  const differences = confronta(expected, actual);');
    fs.writeFileSync(mutant, text);
    const proof = path.join(f.dir, 'controprova.mjs');
    fs.writeFileSync(proof, `import assert from 'node:assert/strict';\nconst {differenzeCatalogo}=await import(process.argv[2]);\nassert.ok(differenzeCatalogo(${JSON.stringify(before)},${JSON.stringify(after)}).some(d=>d.column==='public.t.fuoriMappa'), 'CONTROLLO POSITIVO: colonna estranea non vista');\n`);
    const env = { ...process.env }; delete env.NODE_TEST_CONTEXT; delete env.NODE_OPTIONS; delete env.DATABASE_URL;
    const green = spawnSync(process.execPath, [proof, pathToFileURL(original).href], { env, encoding: 'utf8' });
    const red = spawnSync(process.execPath, [proof, pathToFileURL(mutant).href], { env, encoding: 'utf8' });
    assert.equal(green.status, 0, green.stderr);
    assert.equal(red.status, 1);
    assert.match(red.stderr, /CONTROLLO POSITIVO/);
  } finally { await f.close(); }
});

test('194: ALTER incompatibile provato prima sul banco, zero chiamate batch al bersaglio', async () => {
  const f = fixture();
  try {
    const root = path.join(f.dir, 'repo');
    fs.mkdirSync(root);
    for (const name of ['drizzle']) fs.cpSync(path.join(ROOT, name), path.join(root, name), { recursive: true });
    for (const name of ['src', 'node_modules', 'scripts']) fs.symlinkSync(path.join(ROOT, name), path.join(root, name), 'junction');
    // ⚠️ .git può essere un FILE (worktree, come sul box) o una DIRECTORY
    // (clone pieno, come su Windows): la copia si adegua, altrimenti il
    // sandbox è rosso per piattaforma e non per difetto.
    for (const name of ['package.json', 'tsconfig.json', '.git']) {
      const sorgente = path.join(ROOT, name);
      if (fs.statSync(sorgente).isDirectory()) fs.cpSync(sorgente, path.join(root, name), { recursive: true });
      else fs.copyFileSync(sorgente, path.join(root, name));
    }
    const migrations = migrazioni(ROOT);
    await f.db.exec(`CREATE SCHEMA drizzle; CREATE TABLE ${JOURNAL} (id serial PRIMARY KEY, hash text NOT NULL, created_at bigint)`);
    for (const m of migrations.slice(0, 6)) {
      for (const s of m.statements) await f.db.exec(s.sql);
      await f.db.query(`INSERT INTO ${JOURNAL} (hash,created_at) VALUES ($1,$2)`, [m.hash, m.when]);
    }
    fs.appendFileSync(path.join(root, `drizzle/${migrations[6].tag}.sql`), '\n--> statement-breakpoint\nALTER TABLE "user" ADD COLUMN "image" integer;\n');
    const before = await fotografia(f.query);
    const r = await esegui({ ...f.options, root, mode: 'applica', confirmation: 'prova194' }, { connect: f.connect, build });
    assert.equal(r.code, 4, JSON.stringify(r));
    assert.match(JSON.stringify(r), /image.*already exists/);
    assert.equal(f.stats().batches, 0);
    assert.deepEqual(await fotografia(f.query), before);
  } finally { await f.close(); }
});
