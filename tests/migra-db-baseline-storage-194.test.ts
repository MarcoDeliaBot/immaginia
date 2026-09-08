import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import * as baseline from '../scripts/migra-db-baseline.mjs';
import { fotografia } from '../scripts/schema-catalogo.mjs';
import { differenzeCatalogo } from '../scripts/migra-db-piano.mjs';

type Command = { sql: string; params: unknown[] };
async function fixture() {
  const db = new PGlite();
  await db.waitReady;
  await db.exec("CREATE TABLE fixture (id integer PRIMARY KEY, value text NOT NULL); INSERT INTO fixture VALUES (1, 'intatto')");
  const query = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows;
  const batch = async (commands: Command[]) => db.transaction(async (tx) => {
    for (const command of commands) await tx.query(command.sql, command.params);
  });
  const snapshot = await fotografia(query);
  const historical = Array.from({ length: 7 }, (_, index) => ({
    tag: `000${index}_storico`, hash: createHash('sha256').update(`storico${index}`).digest('hex'),
    when: index + 1, statements: [],
  }));
  const manifest = {
    format: 1, id: 'fixture-baseline', metadataSchemaInitiallyAbsent: true,
    sourceCommit: 'a'.repeat(40), snapshot, snapshotHash: baseline.firma(snapshot),
    databaseName: snapshot.database,
    endpointFingerprint: createHash('sha256').update('localhost').digest('hex').slice(0, 8),
    acceptedHistorical: historical.map(({ tag, hash, when }) => ({ tag, hash, when })),
    authorization: 'Prova esplicita su PGlite: nessun database remoto',
    recipe: { sql: ['CREATE TABLE fixture (id integer PRIMARY KEY, value text NOT NULL)'] },
  };
  const hash = baseline.firma(manifest);
  const commands = () => baseline.pacchettoAdozione({ manifest, manifestHash: hash, snapshot, commit: 'b'.repeat(40) });
  const adoption = async () => {
    await batch(commands());
    return { snapshot: await fotografia(query), state: await baseline.leggiBaseline(query) };
  };
  const future = { tag: '0007_nuova', hash: 'c'.repeat(64), when: 8, position: 1,
    statements: [{ sql: 'ALTER TABLE fixture ADD COLUMN note text' }] };
  const afterFuture = async () => {
    const bank = new PGlite();
    try {
      await bank.waitReady;
      await bank.exec(manifest.recipe.sql[0]);
      await bank.exec(future.statements[0].sql);
      return await fotografia(async (sql: string, params: unknown[]) => (await bank.query(sql, params)).rows);
    } finally { await bank.close(); }
  };
  return { db, query, batch, snapshot, historical, manifest, hash, commands, adoption, future, afterFuture };
}

test('194 baseline storage: manifest, identita e approvazione esatta obbligatori', async (t) => {
  const f = await fixture(); t.after(() => f.db.close());
  assert.deepEqual(baseline.validaManifest(f.manifest), []);
  const options = { manifest: f.manifest, manifestHash: f.hash,
    url: `postgresql://fixture@localhost/${f.snapshot.database}`, snapshot: f.snapshot,
    confirmation: f.snapshot.database, production: true, approvedHash: f.hash };
  assert.equal(baseline.autorizzaAdozione(options), true);
  for (const change of [{ approvedHash: undefined }, { approvedHash: 'd'.repeat(64) },
    { production: false }, { confirmation: 'altro' }, { url: 'postgresql://fixture@altro/altro' }]) {
    assert.equal(baseline.autorizzaAdozione({ ...options, ...change }), false);
  }
  assert.ok(baseline.validaManifest({ ...f.manifest, metadataSchemaInitiallyAbsent: false }).length);
  assert.equal((await baseline.leggiBaseline(f.query)).exists, false);
});

test('194 baseline storage: i sette hash sono assorbiti, mai ricevute storiche eseguite', async (t) => {
  const f = await fixture(); t.after(() => f.db.close());
  assert.deepEqual(baseline.verificaStoria(f.manifest, f.historical), []);
  const changed = structuredClone(f.historical); changed[0].hash = 'd'.repeat(64);
  assert.ok(baseline.verificaStoria(f.manifest, changed).length);
  assert.ok(baseline.verificaStoria(f.manifest, f.historical.slice(1)).length);
  assert.ok(f.commands().every((command) => !/^INSERT INTO drizzle\.__drizzle_migrations/i.test(command.sql)));
  await f.adoption();
  assert.equal((await f.query("SELECT to_regclass('drizzle.__drizzle_migrations') AS name"))[0].name, null);
});

test('194 baseline storage: adozione cambia solo metadati, schema applicativo e dati intatti', async (t) => {
  const f = await fixture(); t.after(() => f.db.close());
  const adopted = await f.adoption();
  assert.deepEqual(await baseline.verificaMetadati(adopted.snapshot), []);
  assert.deepEqual(baseline.verificaRicevuta(f.manifest, adopted.state, f.historical), []);
  assert.deepEqual(differenzeCatalogo(f.snapshot, baseline.catalogoApplicativo(adopted.snapshot)), []);
  assert.deepEqual(await f.query('SELECT * FROM fixture'), [{ id: 1, value: 'intatto' }]);
  assert.equal(adopted.state.receipts.length, 1);
  assert.equal(adopted.state.migrations.length, 0);
});

test('194 baseline storage: un secondo pacchetto non crea duplicati', async (t) => {
  const f = await fixture(); t.after(() => f.db.close());
  await f.adoption();
  await assert.rejects(() => f.batch(f.commands()));
  assert.equal((await baseline.leggiBaseline(f.query)).receipts.length, 1);
});

test('194 baseline storage: schema drizzle preesistente rifiutato nella transazione', async (t) => {
  const f = await fixture(); t.after(() => f.db.close());
  await f.db.exec('CREATE SCHEMA drizzle');
  await assert.rejects(() => f.batch(f.commands()), { code: '22012' });
  assert.equal((await baseline.leggiBaseline(f.query)).exists, false);
  assert.deepEqual(await f.query('SELECT * FROM fixture'), [{ id: 1, value: 'intatto' }]);
});

test('194 baseline storage: piano obsoleto non registra una fotografia diversa', async (t) => {
  const f = await fixture(); t.after(() => f.db.close());
  await f.db.exec('ALTER TABLE fixture ADD COLUMN arrivata_dopo text');
  await assert.rejects(() => f.batch(f.commands()), { code: '22012' });
  assert.equal((await baseline.leggiBaseline(f.query)).exists, false);
});

test('194 baseline storage: ritorno esatto, compreso namespace e dati', async (t) => {
  const f = await fixture(); t.after(() => f.db.close());
  const adopted = await f.adoption();
  await f.batch(baseline.pacchettoRitorno({ manifestHash: f.hash, ...adopted }));
  assert.deepEqual(await fotografia(f.query), f.snapshot);
  assert.equal((await f.query("SELECT to_regnamespace('drizzle') AS name"))[0].name, null);
  assert.deepEqual(await f.query('SELECT * FROM fixture'), [{ id: 1, value: 'intatto' }]);
});

test('194 baseline storage: ritorno RESTRICT preserva oggetti estranei e metadati', async (t) => {
  const f = await fixture(); t.after(() => f.db.close());
  const adopted = await f.adoption();
  await f.db.exec('CREATE SEQUENCE drizzle.estranea');
  const commands = baseline.pacchettoRitorno({ manifestHash: f.hash, ...adopted });
  assert.ok(commands.every((command) => !/\bCASCADE\b/.test(command.sql)));
  await assert.rejects(() => f.batch(commands));
  assert.equal((await baseline.leggiBaseline(f.query)).receipts.length, 1);
  assert.ok((await f.query("SELECT to_regclass('drizzle.estranea') AS name"))[0].name);
});

test('194 baseline storage: SQL futuro reale, una ricevuta e rifiuto del piano ripetuto', async (t) => {
  const f = await fixture(); t.after(() => f.db.close());
  const adopted = await f.adoption();
  const expectedSnapshot = await f.afterFuture();
  const commands = baseline.pacchettoSuccessive({ manifestHash: f.hash, pending: [f.future], ...adopted, expectedSnapshot });
  await f.batch(commands);
  const state = await baseline.leggiBaseline(f.query);
  assert.deepEqual(baseline.verificaRicevuta(f.manifest, state, [...f.historical, f.future]), []);
  assert.equal(state.migrations.length, 1);
  assert.deepEqual(await f.query('SELECT * FROM fixture'), [{ id: 1, value: 'intatto', note: null }]);
  await assert.rejects(() => f.batch(commands), { code: '22012' });
  assert.equal((await baseline.leggiBaseline(f.query)).migrations.length, 1);
  assert.throws(() => baseline.pacchettoRitorno({ manifestHash: f.hash, snapshot: adopted.snapshot, state }), /migrazioni successive/);
});

test('194 baseline storage: errore a meta migrazione futura annulla SQL e ricevuta', async (t) => {
  const f = await fixture(); t.after(() => f.db.close());
  const adopted = await f.adoption();
  const broken = { ...f.future, statements: [...f.future.statements, { sql: 'SELECT 1 / 0' }] };
  await assert.rejects(() => f.batch(baseline.pacchettoSuccessive({ manifestHash: f.hash, pending: [broken], ...adopted, expectedSnapshot: undefined })), { code: '22012' });
  assert.deepEqual(await fotografia(f.query), adopted.snapshot);
  assert.equal((await baseline.leggiBaseline(f.query)).migrations.length, 0);
});

test('194 baseline storage: deriva metadata o manifest salvato non viene nascosta', async (t) => {
  const f = await fixture(); t.after(() => f.db.close());
  await f.adoption();
  await f.db.exec("UPDATE drizzle.__immaginia_baseline SET manifest=jsonb_set(manifest, '{id}', '\"diverso\"')");
  const tampered = await baseline.leggiBaseline(f.query);
  assert.ok(baseline.verificaRicevuta(f.manifest, tampered, f.historical).length);
  await f.db.exec('ALTER TABLE drizzle.__immaginia_baseline ADD COLUMN estranea text');
  const broken = await baseline.leggiBaseline(f.query);
  assert.ok(broken.differences?.length);
  assert.ok(baseline.verificaRicevuta(f.manifest, broken, f.historical).length);
});
