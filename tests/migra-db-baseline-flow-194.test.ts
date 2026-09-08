import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import test, { after, before } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { ROOT } from '../scripts/schema-mappa.mjs';
import { migrazioni } from '../scripts/schema-sorgenti.mjs';
import { fotografia } from '../scripts/schema-catalogo.mjs';
import { esegui, opzioni } from '../scripts/migra-db.mjs';
import { DEFAULT_MANIFEST, firma, validaManifest, leggiBaseline, catalogoApplicativo } from '../scripts/migra-db-baseline.mjs';
import { rigiocaBaseline } from '../scripts/migra-db-baseline-replay.mjs';

// Tutti i bersagli sono PGlite in memoria. Nessuna credenziale reale, nessun
// file .env e nessuna connessione Neon: anche una fetch accidentale arrossisce.
const fetchOriginale = globalThis.fetch;
let network = 0;
before(() => { globalThis.fetch = async () => { network++; throw new Error('Rete vietata nel banco sintetico 194'); }; });
after(() => { globalThis.fetch = fetchOriginale; assert.equal(network, 0); });
type Command = { sql: string; params?: unknown[] };
type Historical = { tag: string; hash: string; when: number };
const ddl = 'CREATE TABLE app_data (id integer PRIMARY KEY, title text NOT NULL, payload jsonb NOT NULL)';
const seed = "INSERT INTO app_data VALUES (1, 'Titolo da conservare', '{\"pagine\":[1,2],\"note\":\"àèì\"}'), (2, 'Secondo', '{\"vuoto\":null}')";
const futureSql = 'ALTER TABLE app_data ADD COLUMN published boolean NOT NULL DEFAULT false';

async function fixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'baseline-flow-194-'));
  const root = path.join(dir, 'repo');
  fs.mkdirSync(path.join(root, 'drizzle/meta'), { recursive: true });
  // Il riferimento git serve solo a leggere HEAD per la ricevuta. Non muta il checkout.
  const gitDir = execFileSync('git', ['rev-parse', '--absolute-git-dir'], { cwd: ROOT, encoding: 'utf8' }).trim();
  fs.writeFileSync(path.join(root, '.git'), `gitdir: ${gitDir}\n`);
  const journal = { version: '7', dialect: 'postgresql', entries: Array.from({ length: 7 }, (_, idx) => ({ idx, version: '7', when: 1000 + idx, tag: `000${idx}_historical`, breakpoints: true })) };
  const writeJournal = () => fs.writeFileSync(path.join(root, 'drizzle/meta/_journal.json'), JSON.stringify(journal));
  writeJournal();
  for (const entry of journal.entries) fs.writeFileSync(path.join(root, `drizzle/${entry.tag}.sql`), `CREATE TABLE historical_${entry.idx} (id integer);\n`);
  for (const file of ['src/lib/server/admin-migrations.ts', 'src/db/ensure-product-tables.ts', 'src/lib/rate-limit-store-pg.ts', 'src/lib/server/admin-feedback.ts']) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), 'export {};\n');
  }
  const db = new PGlite();
  const query = async (sql: string, params: unknown[] = []) => (await db.query<Record<string, unknown>>(sql, params)).rows;
  const empty = await fotografia(query);
  await db.exec(ddl); await db.exec(seed);
  const snapshot = await fotografia(query);
  const url = `postgresql://fixture:fixture@localhost/${snapshot.database}`;
  const bootstrapHash = firma([]);
  const manifest = {
    format: 1, id: 'baseline-sintetica-194', sourceCommit: 'a'.repeat(40),
    databaseName: snapshot.database,
    endpointFingerprint: createHash('sha256').update(new URL(url).host).digest('hex').slice(0, 8),
    authorization: 'Solo banco sintetico isolato, nessun database reale',
    metadataSchemaInitiallyAbsent: true, legacyDdlHash: bootstrapHash,
    acceptedHistorical: migrazioni(root).map(({ tag, hash, when }: Historical) => ({ tag, hash, when })),
    snapshot, snapshotHash: firma(snapshot), recipe: { sql: [ddl] },
  };
  const manifestFile = path.join(root, DEFAULT_MANIFEST);
  fs.mkdirSync(path.dirname(manifestFile), { recursive: true });
  const writeManifest = (value = manifest) => fs.writeFileSync(manifestFile, JSON.stringify(value));
  writeManifest();
  assert.deepEqual(validaManifest(manifest), []);
  let batches = 0, connections = 0;
  const commandsSeen: string[] = [];
  const batch = async (commands: Command[]) => {
    batches++;
    return db.transaction(async (tx) => {
      for (const command of commands) { commandsSeen.push(command.sql); await tx.query(command.sql, command.params ?? []); }
    });
  };
  const connect = async () => { connections++; return { query, batch, close: async () => {} }; };
  const replayCache = new Map();
  const baselineReplay = (value: typeof manifest, migrations = []) => {
    const key = firma({ value, migrations });
    if (!replayCache.has(key)) replayCache.set(key, rigiocaBaseline(value, migrations));
    return replayCache.get(key);
  };
  const dependencies = {
    connect, bootstrapHash: () => bootstrapHash, baselineReplay,
    // Il vecchio flusso deve rifiutare il popolato rispetto al profilo vuoto.
    build: async () => ({ failures: [], profiles: [{ stage: 'A', snapshot: empty }], preflight: () => { throw new Error('Non deve arrivare al replay storico'); } }),
  };
  const options = { root, logDir: path.join(dir, 'logs'), url, confirmation: snapshot.database, production: true, approvedHash: firma(manifest), mode: 'adotta-baseline' };
  const run = (changes = {}, overrides = {}) => esegui({ ...options, ...changes }, { ...dependencies, ...overrides });
  const data = async () => query('SELECT id, title, payload FROM app_data ORDER BY id');
  const state = async () => ({ snapshot: await fotografia(query), data: await data(), baseline: await leggiBaseline(query) });
  const unchanged = async (changes = {}, overrides = {}, code = 4) => {
    const previous = await state(), previousBatches = batches;
    const report = await run(changes, overrides);
    assert.equal(report.code, code, JSON.stringify(report));
    assert.equal(report.writes, 0, JSON.stringify(report));
    assert.equal(report.instructions, 0, JSON.stringify(report));
    assert.equal(batches, previousBatches);
    assert.deepEqual(await state(), previous);
    return report;
  };
  const addFuture = (sql = futureSql) => {
    journal.entries.push({ idx: 7, version: '7', when: 1007, tag: '0007_future', breakpoints: true });
    writeJournal(); fs.writeFileSync(path.join(root, 'drizzle/0007_future.sql'), sql + ';\n');
  };
  return { db, dir, root, query, batch, data, state, manifest, manifestFile, writeManifest, options, run, unchanged, addFuture, commandsSeen,
    stats: () => ({ batches, connections }),
    close: async () => { await db.close(); fs.rmSync(dir, { recursive: true, force: true }); },
  };
}

test('194 baseline: opzioni distinte e CLI rifiutata prima della connessione', () => {
  const env: NodeJS.ProcessEnv = { NODE_ENV: 'test', DATABASE_URL: 'postgresql://fixture:mai-stampare@localhost/fixture194' };
  const hash = 'a'.repeat(64);
  for (const mode of ['--adotta-baseline', '--secco-baseline']) {
    const parsed = opzioni([mode, '--produzione', '--conferma', 'fixture194', '--manifesto', hash], env);
    assert.equal(parsed.mode, mode.slice(2)); assert.equal(parsed.approvedHash, hash); assert.equal(parsed.production, true);
    for (const other of ['--secco', '--applica', '--adotta-baseline', '--secco-baseline']) assert.throws(() => opzioni([mode, other], env));
  }
  for (const args of [['--manifesto', hash], ['--applica', '--manifesto', hash], ['--adotta-baseline', '--manifesto', 'errato'], ['--secco-baseline', '--manifesto']]) assert.throws(() => opzioni(args, env));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'baseline-cli-194-'));
  try {
    const childEnv: NodeJS.ProcessEnv = { ...process.env, ...env, MIGRA_DB_REGISTRO: dir };
    delete childEnv.NODE_OPTIONS; delete childEnv.NODE_TEST_CONTEXT; delete childEnv.MIGRA_CONFERMA; delete childEnv.DB_LOCALE_FINTO;
    const cli = spawnSync(process.execPath, [path.join(ROOT, 'scripts/migra-db.mjs'), '--adotta-baseline', '--manifesto', 'errato'], { env: childEnv, encoding: 'utf8' });
    assert.equal(cli.status, 2, cli.stderr);
    assert.equal(JSON.parse(cli.stdout).code, 2);
    assert.ok(!cli.stdout.includes('mai-stampare'));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('194 baseline: adozione esplicita, dati identici e futura migrazione una volta sola', async (t) => {
  const f = await fixture();
  try {
    await t.test('--applica normale su popolato senza registro resta 4 e zero scritture', async () => {
      await f.unchanged({ mode: 'applica', approvedHash: '' });
    });
    await t.test('--secco-baseline ricostruisce SQL vero e lascia tutto identico', async () => {
      const report = await f.unchanged({ mode: 'secco-baseline' }, {}, 0);
      assert.equal(report.plan.applicationStatements, 0);
      assert.equal(report.plan.metadataSql.length, 3);
      assert.equal(report.baseline.historicalAbsorbed, 7);
      assert.equal(report.baseline.historicalExecuted, false);
    });
    await t.test('adozione crea solo schema, due tabelle e una ricevuta; nessun SQL storico', async () => {
      const data = await f.data();
      const report = await f.run();
      assert.equal(report.code, 0, JSON.stringify(report));
      assert.equal(report.instructions, 3); assert.equal(report.writes, 4); assert.equal(report.commitState, 'confirmed');
      const result = await f.state();
      assert.deepEqual(result.data, data);
      assert.deepEqual(catalogoApplicativo(result.snapshot), f.manifest.snapshot);
      assert.deepEqual(result.snapshot.tables.map(({ schema, name }: { schema: string; name: string }) => `${schema}.${name}`).sort(), ['drizzle.__immaginia_baseline', 'drizzle.__immaginia_migrations', 'public.app_data']);
      assert.equal(result.baseline.receipts.length, 1); assert.equal(result.baseline.migrations.length, 0);
      assert.equal(result.baseline.receipts[0].manifest_hash, firma(f.manifest));
      assert.deepEqual(result.baseline.receipts[0].manifest, f.manifest);
      assert.equal(result.baseline.receipts[0].adopted_commit, report.commit);
      assert.ok(!f.commandsSeen.some((sql) => /CREATE TABLE historical_/.test(sql)));
      assert.equal((await f.query("SELECT to_regclass('drizzle.__drizzle_migrations')::text AS name"))[0].name, null);
    });
    await t.test('seconda adozione e secco ordinario: zero scritture', async () => {
      await f.unchanged({}, {}, 0);
      await f.unchanged({ mode: 'secco', approvedHash: '' }, {}, 0);
    });
    await t.test('futura ALTER provata in PGlite prima di applicare: secco 3, bersaglio identico', async () => {
      f.addFuture();
      const report = await f.unchanged({ mode: 'secco', approvedHash: '' }, {}, 3);
      assert.equal(report.pending.length, 1); assert.equal(report.pending[0].name, '0007_future');
    });
    await t.test('futura applicazione senza produzione o nome esatto: rifiuto 2', async () => {
      await f.unchanged({ mode: 'applica', production: false, approvedHash: '' }, {}, 2);
      await f.unchanged({ mode: 'applica', confirmation: 'sbagliato', approvedHash: '' }, {}, 2);
    });
    await t.test('futura applicazione modifica la colonna e registra una sola migrazione', async () => {
      const data = await f.data(), batches = f.stats().batches;
      const report = await f.run({ mode: 'applica', approvedHash: '' });
      assert.equal(report.code, 0, JSON.stringify(report));
      assert.equal(report.instructions, 1); assert.equal(report.writes, 2);
      assert.deepEqual(report.applied, ['0007_future']); assert.equal(f.stats().batches, batches + 1);
      assert.deepEqual(await f.data(), data);
      assert.deepEqual(await f.query('SELECT published FROM app_data ORDER BY id'), [{ published: false }, { published: false }]);
      const state = await leggiBaseline(f.query);
      assert.equal(state.migrations.length, 1);
      assert.equal(state.migrations[0].hash, migrazioni(f.root)[7].hash);
      await f.unchanged({ mode: 'applica', approvedHash: '' }, {}, 0);
      await f.unchanged({ mode: 'secco', approvedHash: '' }, {}, 0);
    });
    for (const [name, setup, restore] of [
      ['ricevuta baseline alterata', "UPDATE drizzle.__immaginia_baseline SET manifest = jsonb_set(manifest, '{id}', '\"manomesso\"')", ''],
      ['ricevuta futura alterata', "UPDATE drizzle.__immaginia_migrations SET hash = 'alterato'", ''],
      ['colonna estranea applicativa', 'ALTER TABLE app_data ADD COLUMN estranea boolean', 'ALTER TABLE app_data DROP COLUMN estranea'],
      ['colonna estranea nei metadati', 'ALTER TABLE drizzle.__immaginia_baseline ADD COLUMN estranea boolean', 'ALTER TABLE drizzle.__immaginia_baseline DROP COLUMN estranea'],
    ]) await t.test(`${name}: rifiuto 4, nessun nuovo batch`, async () => {
      await f.db.exec(setup);
      await f.unchanged({ mode: 'applica', approvedHash: '' });
      if (restore) await f.db.exec(restore);
      else if (name.startsWith('ricevuta baseline')) await f.query('UPDATE drizzle.__immaginia_baseline SET manifest = $1::jsonb', [JSON.stringify(f.manifest)]);
      else await f.query('UPDATE drizzle.__immaginia_migrations SET hash = $1', [migrazioni(f.root)[7].hash]);
    });
    await t.test('SQL futuro gia applicato ma file cambiato: ricevuta incompatibile', async () => {
      const file = path.join(f.root, 'drizzle/0007_future.sql'), old = fs.readFileSync(file);
      fs.appendFileSync(file, '\n-- una modifica cambia anche la firma raw\n');
      await f.unchanged({ mode: 'applica', approvedHash: '' });
      fs.writeFileSync(file, old);
    });
  } finally { await f.close(); }
});

test('194 baseline: consensi, manifesto, sette storiche e vecchio registro non aggirabili', async (t) => {
  const f = await fixture();
  try {
    for (const [name, changes] of [
      ['impronta assente', { approvedHash: '' }], ['impronta errata', { approvedHash: '0'.repeat(64) }],
      ['produzione assente', { production: false }], ['nome errato', { confirmation: 'altro' }],
      ['endpoint diverso', { url: f.options.url.replace('localhost', '127.0.0.1') }],
    ]) await t.test(`${name}: rifiuto 2 e zero scritture`, async () => { await f.unchanged(changes, {}, 2); });
    await t.test('hash file storico diverso anche per solo commento', async () => {
      const file = path.join(f.root, 'drizzle/0000_historical.sql'), old = fs.readFileSync(file);
      fs.appendFileSync(file, '-- manomesso\n'); await f.unchanged(); fs.writeFileSync(file, old);
    });
    await t.test('data storica diversa nel journal', async () => {
      const file = path.join(f.root, 'drizzle/meta/_journal.json'), old = fs.readFileSync(file);
      const changed = JSON.parse(old.toString()); changed.entries[0].when = 999;
      fs.writeFileSync(file, JSON.stringify(changed)); await f.unchanged(); fs.writeFileSync(file, old);
    });
    await t.test('bootstrap fuori dalle sette migrazioni cambiato', async () => {
      await f.unchanged({}, { bootstrapHash: () => '0'.repeat(64) });
    });
    await t.test('manifesto con fotografia manomessa viene rifiutato con codice 4', async () => {
      const changed = structuredClone(f.manifest); changed.snapshotHash = '0'.repeat(64);
      f.writeManifest(changed);
      try { await f.unchanged(); } finally { f.writeManifest(); }
    });
    await t.test('manifesto JSON rotto: rifiuto 4 prima di qualsiasi batch', async () => {
      fs.writeFileSync(f.manifestFile, '{"format":');
      try { await f.unchanged(); } finally { f.writeManifest(); }
    });
    await t.test('manifesto assente: rifiuto 4; il vecchio --applica non tenta adozione', async () => {
      fs.unlinkSync(f.manifestFile);
      try {
        await f.unchanged();
        const report = await f.unchanged({ mode: 'applica', approvedHash: '' });
        assert.equal(report.outcome, 'deriva schema');
      } finally { f.writeManifest(); }
    });
    await t.test('manifesto valido ma firma approvata diversa: rifiuto 2', async () => {
      const changed = structuredClone(f.manifest); changed.authorization = 'Autorizzazione cambiata';
      f.writeManifest(changed); await f.unchanged({}, {}, 2); f.writeManifest();
    });
    await t.test('vecchio registro presente anche vuoto: rifiuto 4', async () => {
      await f.db.exec('CREATE SCHEMA drizzle; CREATE TABLE drizzle.__drizzle_migrations (id serial PRIMARY KEY, hash text NOT NULL, created_at bigint)');
      assert.equal((await f.query('SELECT count(*)::integer AS n FROM drizzle.__drizzle_migrations'))[0].n, 0);
      await f.unchanged();
      await f.db.exec('DROP TABLE drizzle.__drizzle_migrations; DROP SCHEMA drizzle');
    });
    await t.test('colonna estranea prima dell’adozione: rifiuto 4', async () => {
      await f.db.exec('ALTER TABLE app_data ADD COLUMN estranea integer'); await f.unchanged();
      await f.db.exec('ALTER TABLE app_data DROP COLUMN estranea');
    });
    await t.test('ricetta SQL incompatibile: banco rosso e bersaglio senza scritture', async () => {
      const changed = structuredClone(f.manifest); changed.recipe.sql.push('ALTER TABLE app_data ADD COLUMN title text');
      f.writeManifest(changed);
      const report = await f.unchanged({ approvedHash: firma(changed) });
      assert.match(report.outcome, /banco/); f.writeManifest();
    });
    await t.test('ricetta valida ma fotografia ricostruita diversa: rifiuto 4', async () => {
      const changed = structuredClone(f.manifest); changed.recipe.sql.push('ALTER TABLE app_data ADD COLUMN inattesa text');
      f.writeManifest(changed); await f.unchanged({ approvedHash: firma(changed) }); f.writeManifest();
    });
  } finally { await f.close(); }
});

test('194 baseline: transazioni atomiche e futura SQL incompatibile restano rosse', async (t) => {
  const f = await fixture();
  const brokenConnect = async () => ({ query: f.query, close: async () => {}, batch: (commands: Command[]) => f.batch([...commands, { sql: 'SELECT funzione_inesistente_194()', params: [] }]) });
  try {
    await t.test('errore dopo DDL e INSERT di adozione annulla schema, tabelle e ricevuta', async () => {
      const before = await f.state();
      const report = await f.run({}, { connect: brokenConnect });
      assert.equal(report.code, 1, JSON.stringify(report)); assert.equal(report.commitState, 'rolled-back');
      assert.equal(report.writes, 0); assert.equal(report.instructions, 0);
      assert.deepEqual(await f.state(), before);
      assert.equal((await f.query("SELECT to_regnamespace('drizzle')::text AS name"))[0].name, null);
    });
    assert.equal((await f.run()).code, 0);
    await t.test('futura SQL invalida provata davvero sul banco, zero batch sul bersaglio', async () => {
      f.addFuture('ALTER TABLE app_data ADD COLUMN title integer');
      const report = await f.unchanged({ mode: 'applica', approvedHash: '' });
      assert.match(report.outcome, /banco|PGlite/);
      fs.writeFileSync(path.join(f.root, 'drizzle/0007_future.sql'), futureSql + ';\n');
    });
    await t.test('errore dopo ALTER e ricevuta futura annulla entrambi', async () => {
      const before = await f.state();
      const report = await f.run({ mode: 'applica', approvedHash: '' }, { connect: brokenConnect });
      assert.equal(report.code, 1, JSON.stringify(report)); assert.equal(report.commitState, 'rolled-back');
      assert.equal(report.writes, 0); assert.equal(report.instructions, 0);
      assert.deepEqual(await f.state(), before);
    });
    await t.test('catalogo cambiato dopo lettura: guardia atomica 4, nessuna futura ALTER', async () => {
      const connect = async () => ({ query: f.query, close: async () => {}, batch: async (commands: Command[]) => {
        await f.db.exec('ALTER TABLE app_data ADD COLUMN concorrente integer'); return f.batch(commands);
      } });
      const data = await f.data();
      const report = await f.run({ mode: 'applica', approvedHash: '' }, { connect });
      assert.equal(report.code, 4, JSON.stringify(report)); assert.equal(report.commitState, 'rolled-back');
      const after = await f.state();
      assert.deepEqual(after.data, data); assert.equal(after.baseline.migrations.length, 0);
      assert.ok(after.snapshot.columns.some(({ name }: { name: string }) => name === 'concorrente'));
      assert.ok(!after.snapshot.columns.some(({ name }: { name: string }) => name === 'published'));
    });
  } finally { await f.close(); }
});
