import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { ROOT } from './schema-mappa.mjs';
import { migrazioni, inventario } from './schema-sorgenti.mjs';
import { fotografia } from './schema-catalogo.mjs';
import { confronta } from './schema-catalogo.mjs';
import { mappaStatica, analizza } from './schema-statica.mjs';
import { modello, scegliProfilo, differenzeCatalogo } from './migra-db-piano.mjs';
import { connettiNeon, leggiRegistro, verificaRegistro, pacchetto } from './migra-db-driver.mjs';
import { leggiBaseline } from './migra-db-baseline.mjs';
import { gestisciBaseline } from './migra-db-baseline-flow.mjs';

export function autorizzazione(url, mode, confirmation, production) {
  try {
    const parsed = new URL(url);
    if (!/^postgres(?:ql)?:$/.test(parsed.protocol)) return false;
    const name = decodeURIComponent(parsed.pathname.slice(1));
    if (!name || name.includes('/')) return false;
    if (/prod/i.test(parsed.hostname) && (!production || confirmation !== name)) return false;
    return mode === 'secco' || (['applica', 'adotta-baseline', 'secco-baseline'].includes(mode) && confirmation === name);
  } catch { return false; }
}

export function opzioni(args, env = process.env) {
  const options = { mode: 'secco', url: env.DATABASE_URL ?? '', confirmation: env.MIGRA_CONFERMA ?? '', production: false, approvedHash: '',
    root: ROOT, logDir: env.MIGRA_DB_REGISTRO ?? path.join(env.XDG_STATE_HOME ?? path.join(os.homedir(), '.local/state'), 'immaginia/migra-db') };
  const seen = new Set();
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (seen.has(arg)) throw new Error('Opzione ripetuta');
    seen.add(arg);
    if (['--applica', '--secco', '--adotta-baseline', '--secco-baseline'].includes(arg)) options.mode = arg.slice(2);
    else if (arg === '--produzione') options.production = true;
    else if (arg === '--conferma' && args[i + 1] && !args[i + 1].startsWith('--')) options.confirmation = args[++i];
    else if (arg === '--manifesto' && /^[a-f0-9]{64}$/.test(args[i + 1] ?? '')) options.approvedHash = args[++i];
    else throw new Error('Opzione non riconosciuta o valore mancante');
  }
  if (['--applica', '--secco', '--adotta-baseline', '--secco-baseline'].filter((mode) => seen.has(mode)).length > 1) throw new Error('Modi incompatibili');
  if (seen.has('--manifesto') && !seen.has('--adotta-baseline') && !seen.has('--secco-baseline')) throw new Error('Impronta ammessa solo per adozione distinta');
  return options;
}

export async function esegui(options, dependencies = {}) {
  const { root = ROOT, logDir, mode = 'secco', url, confirmation = '', production = false } = options;
  const connect = dependencies.connect ?? connettiNeon;
  const build = dependencies.build ?? modello;
  const report = { instant: new Date().toISOString(), commit: 'unknown', mode, pending: [], code: 1, outcome: 'avviato', instructions: 0, writes: 0, commitState: 'not-started' };
  let backend;
  // Persist a start record before even opening the connection. Failure to log
  // prevents writes. The final record closes every attempt, including refusal.
  const save = (phase) => fs.appendFileSync(path.join(logDir, 'runs.jsonl'), `${JSON.stringify({ instant: report.instant, commit: report.commit, mode, pending: report.pending.map((m) => m.name), code: report.code, outcome: report.outcome, instructions: report.instructions, writes: report.writes, commitState: report.commitState, phase })}\n`);
  try {
    fs.mkdirSync(logDir, { recursive: true });
    report.commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
    save('start');
    if (!autorizzazione(url, mode, confirmation, production)) {
      Object.assign(report, { code: 2, outcome: 'rifiuto: serve URL valido, nome esatto e --produzione per host prod' });
      return report;
    }
    const migrations = migrazioni(root);
    backend = await connect(url);
    const ledger = await leggiRegistro(backend.query);
    const baselineState = await leggiBaseline(backend.query);
    if (baselineState.exists || ['adotta-baseline', 'secco-baseline'].includes(mode)) {
      return await gestisciBaseline({ options: { ...options, root }, backend, report, migrations, ledger, state: baselineState, dependencies });
    }
    const journalDrift = verificaRegistro(ledger, migrations);
    report.pending = migrations.slice(ledger.length).map((m) => ({ name: m.tag, hash: m.hash, instructions: m.statements.map((s) => s.sql) }));
    if (journalDrift.length) { Object.assign(report, { code: 4, outcome: 'deriva registro', differences: journalDrift }); return report; }
    const before = await fotografia(backend.query);
    const model = await build(root, ledger.length);
    report.legacyReplayFailures = model.failures;
    const profile = scegliProfilo(model.profiles, before);
    report.stage = profile.stage;
    const inventory = inventario(root);
    report.legacy = inventory.statements.filter((s) => ['B', 'C'].includes(s.parent)).map((s) => ({ parent: s.parent, file: s.file, line: s.line, sql: s.sql,
      effects: analizza(s).map((a) => ({ table: a.table, kind: a.kind, columns: a.columns?.map((c) => ({ name: c.name, present: before.columns.some((b) => b.table === c.table && b.name === c.name) })), tablePresent: before.tables.some((t) => t.name === a.table) })),
      note: 'Solo previsione DDL; guardie DO, indici e backfill restano da valutare, B/C non vengono applicati',
    }));
    report.legacyMissing = confronta(mappaStatica(inventory.statements), before).filter((d) => d.kind === 'missing' && ['B', 'C'].includes(d.expected.parent));
    if (profile.differences.length) { Object.assign(report, { code: 4, outcome: 'deriva schema', differences: profile.differences }); return report; }
    const pending = migrations.slice(ledger.length);
    if (!pending.length) { Object.assign(report, { code: 0, outcome: 'nessuna migrazione Drizzle pendente' }); return report; }
    const preflight = await model.preflight(profile.stage);
    if (preflight.failures.length) { Object.assign(report, { code: 4, outcome: 'rifiuto della prova PGlite', differences: preflight.failures }); return report; }
    if (mode === 'secco') { Object.assign(report, { code: 3, outcome: 'migrazioni pendenti, prova PGlite riuscita' }); return report; }
    const commands = pacchetto(pending, before, ledger);
    report.commitState = 'unconfirmed';
    await backend.batch(commands);
    report.commitState = 'confirmed';
    report.instructions = pending.reduce((n, m) => n + m.statements.length, 0);
    report.writes = 2 + report.instructions + pending.length;
    report.batchStatements = commands.length;
    const after = await fotografia(backend.query);
    const afterLedger = await leggiRegistro(backend.query);
    const differences = [...differenzeCatalogo(preflight.snapshot, after), ...verificaRegistro(afterLedger, migrations)];
    if (afterLedger.length !== migrations.length) differences.push({ kind: 'journal', error: 'Registro finale incompleto' });
    if (differences.length) { Object.assign(report, { code: 4, outcome: 'verifica dopo applicazione fallita', differences }); return report; }
    Object.assign(report, { code: 0, outcome: 'applicata e verificata', applied: report.pending.map((m) => m.name), pending: [] });
    return report;
  } catch (error) {
    // Do not expose driver exceptions: they may embed SQL parameters or credentials.
    Object.assign(report, { code: error?.code === '22012' ? 4 : 1, outcome: error?.code === '22012' ? 'piano invalidato durante il controllo atomico; nessuna migrazione applicata' : 'errore operativo; rileggere stato e registro prima di riprovare' });
    if (report.commitState === 'unconfirmed') {
      report.commitState = error?.code ? 'rolled-back' : 'unknown: reread journal';
      if (!error?.code) { report.instructions = null; report.writes = null; }
    }
    return report;
  } finally {
    try { save('end'); } catch { report.code = 1; report.outcome = 'registro non scrivibile'; }
    if (backend) try { await backend.close(); } catch { report.code = 1; report.outcome = 'chiusura connessione fallita'; }
  }
}

async function principale() {
  let options;
  try { options = opzioni(process.argv.slice(2)); }
  catch {
    options = { ...opzioni([]), url: '' };
  }
  const result = await esegui(options);
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.code;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) principale();
