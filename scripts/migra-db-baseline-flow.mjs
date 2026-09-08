import { inventario } from './schema-sorgenti.mjs';
import { fotografia } from './schema-catalogo.mjs';
import { differenzeCatalogo } from './migra-db-piano.mjs';
import {
  caricaManifest, firma, verificaStoria, verificaRicevuta, identitaBaseline,
  autorizzaAdozione, successive, leggiBaseline, catalogoApplicativo,
  pacchettoAdozione, pacchettoSuccessive, METADATA_DDL,
} from './migra-db-baseline.mjs';
import { rigiocaBaseline } from './migra-db-baseline-replay.mjs';

export function firmaBootstrap(root) {
  return firma(inventario(root).statements.filter((s) => s.parent !== 'A')
    .map(({ parent, file, sql }) => ({ parent, file, sql })));
}

// Chiamata dal migratore canonico, mai dai normali build o test del sito.
export async function gestisciBaseline({ options, backend, report, migrations, ledger, state, dependencies = {} }) {
  const reject = (outcome, differences = [], code = 4) => Object.assign(report, { code, outcome, differences });
  let loaded;
  try { loaded = (dependencies.loadManifest ?? caricaManifest)(options.root); }
  catch { return reject('manifesto baseline assente o non valido'); }
  const { manifest, manifestHash } = loaded;
  const replay = dependencies.baselineReplay ?? rigiocaBaseline;
  const banco = async (...args) => { try { return await replay(...args); } catch { return null; } };
  const storicoPresente = async () => Boolean((await backend.query("SELECT to_regclass('drizzle.__drizzle_migrations')::text AS name", []))[0]?.name);
  report.baseline = { id: manifest.id, manifestHash, historicalAbsorbed: manifest.acceptedHistorical.length,
    historicalExecuted: false };
  const historyDrift = verificaStoria(manifest, migrations);
  if (historyDrift.length) return reject('storia congelata diversa', historyDrift);
  let bootstrapHash;
  try { bootstrapHash = (dependencies.bootstrapHash ?? firmaBootstrap)(options.root); }
  catch { return reject('bootstrap non analizzabile per la baseline'); }
  if (manifest.legacyDdlHash !== bootstrapHash) {
    return reject('bootstrap storico modificato: serve una migrazione canonica esplicita');
  }
  if (ledger.length || await storicoPresente()) return reject('registri storico e baseline non possono essere mescolati');
  const fullBefore = await fotografia(backend.query);
  const before = catalogoApplicativo(fullBefore);
  if (!identitaBaseline(manifest, options.url, before)) return reject('identita database diversa dalla baseline', [], 2);
  if (options.mode === 'applica' && (!options.production || options.confirmation !== manifest.databaseName)) return reject('applicazione futura richiede nome esatto e produzione', [], 2);
  const isAdoption = options.mode === 'adotta-baseline' || options.mode === 'secco-baseline';

  if (isAdoption && !autorizzaAdozione({ manifest, manifestHash, url: options.url, snapshot: before,
    confirmation: options.confirmation, production: options.production, approvedHash: options.approvedHash })) {
    return reject('adozione richiede nome, produzione e impronta esatta del manifesto', [], 2);
  }

  if (state.exists) {
    const receiptDrift = verificaRicevuta(manifest, state, migrations);
    if (receiptDrift.length) return reject('ricevuta baseline o registro futuro diversi', receiptDrift);
    const future = successive(manifest, migrations);
    const applied = future.slice(0, state.migrations.length);
    const prior = applied.length ? await banco(manifest, applied) : { snapshot: manifest.snapshot };
    if (!prior) return reject('ricostruzione delle migrazioni applicate rifiutata dal banco');
    const expected = prior.snapshot;
    const differences = differenzeCatalogo(expected, before);
    if (differences.length) return reject('deriva schema dopo baseline', differences);
    if (isAdoption) {
      return Object.assign(report, { code: 0, outcome: 'baseline gia adottata e verificata; zero scritture', pending: [] });
    }
    const pending = future.slice(state.migrations.length);
    report.pending = pending.map((migration) => ({ name: migration.tag, hash: migration.hash,
      instructions: migration.statements.map((statement) => statement.sql) }));
    if (!pending.length) return Object.assign(report, { code: 0, outcome: 'baseline verificata, nessuna migrazione futura pendente' });
    const preflight = await banco(manifest, future);
    if (!preflight) return reject('migrazione futura incompatibile con la baseline: prova PGlite rifiutata');
    if (options.mode === 'secco') return Object.assign(report, { code: 3, outcome: 'migrazioni future provate sulla baseline isolata' });
    if (options.mode !== 'applica') return reject('modalita baseline non supportata', [], 2);
    const commands = pacchettoSuccessive({ manifestHash, pending, snapshot: fullBefore, state, expectedSnapshot: preflight.snapshot });
    report.commitState = 'unconfirmed';
    await backend.batch(commands);
    report.commitState = 'confirmed';
    report.instructions = pending.reduce((sum, migration) => sum + migration.statements.length, 0);
    report.writes = report.instructions + pending.length;
    const finalSnapshot = await fotografia(backend.query);
    const finalState = await leggiBaseline(backend.query);
    const finalDifferences = [...differenzeCatalogo(preflight.snapshot, catalogoApplicativo(finalSnapshot)),
      ...verificaRicevuta(manifest, finalState, migrations)];
    if (finalState.migrations.length !== future.length) finalDifferences.push({ kind: 'baseline', error: 'Registro futuro finale incompleto' });
    if (await storicoPresente()) finalDifferences.push({ kind: 'baseline', error: 'Registro storico apparso durante applicazione' });
    if (finalDifferences.length) return reject('verifica finale delle migrazioni future fallita', finalDifferences);
    return Object.assign(report, { code: 0, outcome: 'migrazioni future applicate e verificate', applied: report.pending.map((m) => m.name), pending: [] });
  }

  // Senza il comando distinto non si adotta un database popolato, neppure
  // quando la fotografia coincide. Il vecchio rifiuto resta obbligatorio.
  if (!isAdoption) return reject('database senza ricevuta baseline');
  const differences = differenzeCatalogo(manifest.snapshot, before);
  if (differences.length) return reject('catalogo diverso dal manifesto di adozione', differences);
  const [{ name: namespace } = {}] = await backend.query("SELECT to_regnamespace('drizzle')::text AS name", []);
  if (namespace) return reject('schema metadati gia presente: questa adozione richiede assenza iniziale');
  const rebuilt = await banco(manifest, []);
  if (!rebuilt) return reject('ricostruzione della baseline rifiutata dal banco');
  if (differenzeCatalogo(manifest.snapshot, rebuilt.snapshot).length) return reject('ricostruzione baseline non coincide');
  const commands = pacchettoAdozione({ manifest, manifestHash, snapshot: fullBefore, commit: report.commit });
  report.pending = [];
  report.plan = { manifestHash, snapshotHash: manifest.snapshotHash, metadataSql: METADATA_DDL,
    receipt: 'Una sola INSERT della baseline dichiarata; nessuna ricevuta dei sette SQL storici',
    applicationStatements: 0, transactionStatements: commands.length };
  if (options.mode === 'secco-baseline') return Object.assign(report, { code: 0, outcome: 'piano di adozione verificato sul banco, nessuna scrittura' });
  report.commitState = 'unconfirmed';
  await backend.batch(commands);
  report.commitState = 'confirmed';
  report.instructions = 3;
  report.writes = 4;
  const after = await fotografia(backend.query);
  const afterState = await leggiBaseline(backend.query);
  const finalDifferences = [...differenzeCatalogo(manifest.snapshot, catalogoApplicativo(after)),
    ...verificaRicevuta(manifest, afterState, migrations)];
  if (await storicoPresente()) finalDifferences.push({ kind: 'baseline', error: 'Registro storico presente dopo adozione' });
  if (finalDifferences.length) return reject('verifica dopo adozione fallita; pubblicazione vietata', finalDifferences);
  return Object.assign(report, { code: 0, outcome: 'baseline dichiarata adottata e verificata; dati applicativi invariati' });
}
