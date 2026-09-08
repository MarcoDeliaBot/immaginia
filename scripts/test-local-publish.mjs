import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chmod, mkdtemp, mkdir, readFile, readdir, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

const source = new URL('./local-linux/immaginia-publish', import.meta.url).pathname;
const fixedDate = '2099-12-31';
// Credenziali inventate: nessuna prova apre connessioni o legge il segreto vero.
const fakeDatabaseUrl = 'postgresql://utente-prova:segreto-finto@db.example.test/nomedb';
const staleDatabaseUrl = 'postgresql://vecchio:segreto-obsoleto@altro.example.test/altrodb';
const nextEnvFiles = [
  '.env', '.env.local', '.env.production', '.env.production.local',
  '.env.development', '.env.development.local', '.env.test', '.env.test.local',
];

async function executable(file, contents) {
  await writeFile(file, contents, 'utf8');
  await chmod(file, 0o750);
}

async function fixture({
  ahead = 0,
  state = false,
  workflow = 'on:\n  workflow_dispatch:\n',
  stagingFallisce = false,
  stagingSegnale = false,
  stagingProveRosse = false,
  stagingSegreti = false,
  conferma = '',
  commitDopoStaging = '',
  dbDaApplicare = false,
  dbOwnerDiverso = false,
  databaseShell,
} = {}) {
  const root = await mkdtemp(path.join(tmpdir(), 'immaginia-publish-test-'));
  const repo = path.join(root, 'repo');
  const bin = path.join(root, 'bin');
  const stateDir = path.join(root, 'state');
  const events = path.join(root, 'events.log');
  const semaforoEvents = path.join(root, 'events-semaforo.log');
  const workflowFile = path.join(root, 'quality.yml');
  const dbSecret = path.join(root, '.db-segreto');
  // HEAD non e' piu' una costante: sta in un file, e il finto `staging` puo'
  // riscriverlo a meta' corsa. E' l'altro agente che committa mentre i
  // controlli girano.
  const headFile = path.join(root, 'head');
  await Promise.all([mkdir(repo), mkdir(bin), mkdir(stateDir)]);
  await writeFile(events, '', 'utf8');
  await writeFile(semaforoEvents, '', 'utf8');
  await writeFile(workflowFile, workflow, 'utf8');
  await writeFile(headFile, 'abc1234\n', 'utf8');
  // Il segreto della fixture e' FUORI dal checkout, come quello della macchina.
  await writeFile(dbSecret, `DATABASE_URL="${fakeDatabaseUrl}"\n`, { mode: 0o600 });
  await mkdir(path.join(repo, 'scripts'));
  await writeFile(path.join(repo, 'scripts', 'migra-db.mjs'), String.raw`
import { appendFileSync } from 'node:fs';
const args = process.argv.slice(2);
const mode = args.includes('--secco') ? 'secco' : 'applica';
const expectedArgs = ['--' + mode, '--produzione', '--conferma', 'nomedb'];
const valid = process.env.DATABASE_URL === ${JSON.stringify(fakeDatabaseUrl)}
  && JSON.stringify(args) === JSON.stringify(expectedArgs)
  && process.execArgv.includes('--env-file=' + process.env.FAKE_DB_SECRET);
appendFileSync(process.env.FAKE_EVENTS, 'db-' + mode + (valid ? '-valido' : '-rifiutato') + '\n');
process.exitCode = valid ? (mode === 'secco' && process.env.FAKE_DB_APPLICA === '1' ? 3 : 0) : 2;
`, 'utf8');

  await executable(path.join(bin, 'git'), `#!/usr/bin/env bash
set -Eeuo pipefail
case "\${1:-} \${2:-}" in
  "branch --show-current") printf 'main\\n' ;;
  "status --porcelain") ;;
  "remote get-url") printf 'git@github.com:MarcoDeliaBot/immaginia.git\\n' ;;
  "fetch --prune") printf 'fetch\\n' >> "$FAKE_EVENTS" ;;
  "merge-base --is-ancestor") ;;
  "rev-list --count") printf '%s\\n' "$FAKE_AHEAD" ;;
  "show "*) cat "$FAKE_WORKFLOW" ;;
  "log --oneline") printf 'abc1234 prova locale\\n' ;;
  "diff --stat") printf ' file | 1 +\\n' ;;
  "push origin") printf 'push %s\\n' "\${3:-}" >> "$FAKE_EVENTS" ;;
  "rev-parse HEAD") cat "$FAKE_HEAD_FILE" ;;
  *) printf 'git finto: argomenti inattesi: %s\\n' "$*" >&2; exit 90 ;;
esac
`);
  await executable(path.join(bin, 'gh'), `#!/usr/bin/env bash
set -Eeuo pipefail
printf '%s\\n' "\${FAKE_QUALITY_STATE:-active}"
`);
  await executable(path.join(bin, 'date'), `#!/usr/bin/env bash
set -Eeuo pipefail
printf '%s\\n' "$FAKE_DATE"
`);

  // I finti aiutanti registrano anche se il SEMAFORO della pubblicazione era
  // acceso mentre giravano: è l'unico modo di provare che la pausa copre tutta
  // la parte pesante e non solo un istante (16/8).
  // Il proprietario estraneo e' un metadato simulato: l'utente immaginia
  // non puo' creare file di un altro UID. File, mode e Node restano reali.
  await executable(path.join(bin, 'stat'), `#!/usr/bin/env bash
set -Eeuo pipefail
if [[ "$FAKE_DB_OWNER_DIVERSO" == 1 && "\${1:-}" == -c && "\${2:-}" == %u && "\${4:-}" == "$FAKE_DB_SECRET" ]]; then
  printf '0\\n'
else
  exec /usr/bin/stat "$@"
fi
`);

  const helpers = {};
  for (const name of ['run', 'staging', 'backup']) {
    helpers[name] = path.join(root, name);
    const extraStaging =
      name === 'staging' && stagingSegnale
        ? 'exit 139'
        : name === 'staging' && stagingProveRosse
          ? `printf '\\n──────── test:e2e:smoke (1/1) ────────\\n'
printf '  FAIL addImage su un indirizzo irraggiungibile torna false\\n'
printf '✗ e2e/smoke-elaborazione.mjs (riprovo dopo)\n'
printf '\\n════════ STAGING ════════\\n'
printf '✗ test:e2e:smoke\\n'
printf '\\n✗ FALLITI:\\n'
printf '   · e2e/smoke-elaborazione.mjs\\n'
exit 1`
          : name === 'staging' && stagingSegreti
            ? `printf 'connessione: postgres://utente:password@db.example.com/neondb\\n'
printf ' PAT img_pat_${'C'.repeat(43)} Bearer abcdefghijklmnopqrstuvwxyz12\\n'`
            : '';
    const spostaHead =
      name === 'staging' && commitDopoStaging
        ? `printf '${commitDopoStaging}\\n' > "$FAKE_HEAD_FILE"`
        : '';
    await executable(helpers[name], `#!/usr/bin/env bash
set -Eeuo pipefail
if [[ \${DATABASE_URL+x} == x ]]; then
  printf 'database-vietato-${name}\\n' >> "$FAKE_EVENTS"
  exit 91
fi
${name === 'run' ? '[[ "\${1:-}" == npm ]] || { printf "database-passato-da-run\\n" >> "$FAKE_EVENTS"; exit 92; }' : ''}
printf '${name}\\n' >> "$FAKE_EVENTS"

if [[ -e "$FAKE_SEMAFORO" ]]; then printf '${name}\\n' >> "$FAKE_SEMAFORO_EVENTS"; fi
${name === 'backup' ? "printf 'BACKUP_OK=finto\\n'" : ''}
${spostaHead}
${name === 'staging' && stagingFallisce ? 'exit 1' : ''}
${extraStaging}
`);
  }

  // Il passo [4/4] chiede a `/api/health` chi sta rispondendo: da una prova non
  // si telefona a Vercel. Qui si registra soltanto con quale commit e' stato
  // chiamato, che e' l'unica cosa che queste prove devono sapere.
  const verifica = path.join(root, 'verifica-finta.mjs');
  await writeFile(
    verifica,
    "import { appendFileSync } from 'node:fs';\n"
      + "if (Object.hasOwn(process.env, 'DATABASE_URL')) { appendFileSync(process.env.FAKE_EVENTS, 'database-vietato-verifica\\n'); throw new Error('DATABASE_URL non ammessa nella verifica'); }\n"
      + "appendFileSync(process.env.FAKE_EVENTS, `verifica ${process.argv.slice(2).join(' ')}\\n`);\n",
    'utf8',
  );

  const stateFile = path.join(stateDir, 'last-daily-push');
  if (state) {
    await writeFile(stateFile, `${fixedDate}\n`, 'utf8');
  }

  const env = {
    ...process.env,
    // il PATH comprende la directory del node in uso: nel container di
    // pubblicazione node sta in /usr/local/bin, non in /usr/bin, e uno
    // PATH fisso lo renderebbe invisibile ai copioni sotto prova.
    PATH: `${bin}:${process.execPath.split("/").slice(0, -1).join("/")}:/usr/bin:/bin`,
    IMMAGINIA_PUBLISH_TEST_MODE: '1',
    IMMAGINIA_PUBLISH_REPO: repo,
    IMMAGINIA_PUBLISH_DB_SECRET: dbSecret,
    IMMAGINIA_PUBLISH_RUN: helpers.run,
    IMMAGINIA_PUBLISH_STAGING: helpers.staging,
    IMMAGINIA_PUBLISH_BACKUP: helpers.backup,
    IMMAGINIA_PUBLISH_STATE_DIR: stateDir,
    IMMAGINIA_PUBLISH_SEMAFORO: new URL('./semaforo-pubblicazione.mjs', import.meta.url).pathname,
    IMMAGINIA_PUBLISH_VERIFICA: verifica,
    // Voce 182: il generatore di report VERO, quello che ripulisce il log e
    // scrive la scheda della corsa. Le prove qui sotto ne verificano il lavoro
    // attraverso la pubblicazione, come farebbe la macchina.
    IMMAGINIA_PUBLISH_REPORT_BIN: new URL('./local-linux/publish-run-report.mjs', import.meta.url).pathname,
    IMMAGINIA_REDACT_VALUES: 'valore-esatto-che-non-deve-restare-9999',
    // La macchina ha altri agenti al lavoro: senza questo, la prova aspetterebbe
    // davvero che i loro lavori pesanti finiscano. Qui si vuole provare lo
    // spegnimento del semaforo, non l'attesa (che ha una prova sua).
    IMMAGINIA_ATTESA_LAVORI_MS: '0',
    FAKE_DB_SECRET: dbSecret,
    FAKE_DB_APPLICA: dbDaApplicare ? '1' : '0',
    FAKE_DB_OWNER_DIVERSO: dbOwnerDiverso ? '1' : '0',
    FAKE_AHEAD: String(ahead),
    FAKE_DATE: fixedDate,
    FAKE_EVENTS: events,
    FAKE_SEMAFORO: path.join(stateDir, 'pubblicazione-in-corso'),
    FAKE_SEMAFORO_EVENTS: semaforoEvents,
    FAKE_WORKFLOW: workflowFile,
    FAKE_HEAD_FILE: headFile,
    FAKE_QUALITY_STATE: 'active',
  };

  // Non copiare mai una DATABASE_URL reale dalla macchina nella fixture.
  // I casi di eredita' ricevono esclusivamente il valore inventato qui sopra.
  delete env.DATABASE_URL;
  if (databaseShell !== undefined) env.DATABASE_URL = databaseShell;

  return {
    repo,
    dbSecret,
    events,
    semaforoEvents,
    headFile,
    root,
    stateFile,
    semaforo: path.join(stateDir, 'pubblicazione-in-corso'),
    run(...args) {
      return spawnSync('/usr/bin/bash', [source, ...args], {
        encoding: 'utf8',
        env,
        input: conferma,
      });
    },
  };
}

test('marker giornaliero presente: verify-only completa anche senza commit ahead', async (t) => {
  const f = await fixture({ state: true, ahead: 0 });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  const result = f.run('daily', '--verify-only');

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /VERIFICA_COMPLETA: nessun push eseguito/);
  assert.match(await readFile(f.events, 'utf8'), /run\nstaging\nbackup\n/);
});

test('marker giornaliero presente: la pubblicazione reale viene bloccata', async (t) => {
  const f = await fixture({ state: true, ahead: 1 });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  const result = f.run('daily');

  assert.equal(result.status, 1);
  assert.match(result.stderr, /push giornaliero.*gia eseguito/);
  assert.doesNotMatch(await readFile(f.events, 'utf8'), /push/);
});

test('verify-only non modifica il marker, non chiede conferma e non esegue push', async (t) => {
  const f = await fixture({ state: true, ahead: 1 });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  const before = await stat(f.stateFile);
  const contents = await readFile(f.stateFile, 'utf8');
  const result = f.run('daily', '--verify-only');
  const after = await stat(f.stateFile);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(await readFile(f.stateFile, 'utf8'), contents);
  assert.equal(after.mtimeMs, before.mtimeMs);
  assert.doesNotMatch(result.stdout, /PUBBLICA MAIN/);
  assert.doesNotMatch(await readFile(f.events, 'utf8'), /push/);
});

test('Quality active con solo workflow_dispatch viene accettato', async (t) => {
  const f = await fixture({ ahead: 1 });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  const result = f.run('daily', '--verify-only');

  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stderr, /trigger automatici/);
});

// ── IL SEMAFORO SI ACCENDE E SI SPEGNE SEMPRE (16/8) ─────────────────────────
// «Quando si pubblica, le altre attivita' vanno in pausa; dopo la pubblicazione
// si riprende.» La seconda meta' della frase e' quella che si rompe da sola: un
// semaforo che resta acceso blocca la macchina per sempre. Qui si prova che
// resta acceso per TUTTA la parte pesante e che si spegne anche quando la
// pubblicazione fallisce.
test('il semaforo resta acceso durante controlli, staging e backup, poi si spegne', async (t) => {
  const f = await fixture({ ahead: 1 });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  const result = f.run('daily', '--verify-only');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(await readFile(f.semaforoEvents, 'utf8'), 'run\nstaging\nbackup\n');
  assert.equal(existsSync(f.semaforo), false, 'il semaforo doveva essere spento a fine corsa');
});

test('il semaforo si spegne anche se la pubblicazione fallisce a meta', async (t) => {
  const f = await fixture({ ahead: 1, stagingFallisce: true });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  const result = f.run('daily', '--verify-only');

  assert.notEqual(result.status, 0, 'lo staging finto doveva far fallire la pubblicazione');
  assert.equal(await readFile(f.semaforoEvents, 'utf8'), 'run\nstaging\n');
  assert.doesNotMatch(await readFile(f.events, 'utf8'), /backup/);
  assert.equal(existsSync(f.semaforo), false, 'il semaforo doveva essere spento anche dopo un errore');
});

for (const trigger of ['push', 'pull_request']) {
  test(`Quality active con ${trigger} blocca la pubblicazione reale`, async (t) => {
    const f = await fixture({
      ahead: 1,
      workflow: `on:\n  workflow_dispatch:\n  ${trigger}:\n`,
    });
    t.after(() => rm(f.root, { recursive: true, force: true }));
    const result = f.run('daily');

    assert.equal(result.status, 1);
    assert.match(result.stderr, /trigger automatici/);
    assert.match(result.stderr, /renderlo solo manuale/);
    assert.doesNotMatch(result.stdout, /PUBBLICA MAIN/);
    assert.doesNotMatch(await readFile(f.events, 'utf8'), /push/);
  });
}

// ── VOCE 182: IL LOG DELLA CORSA SI CONSERVA, SI RIPULISCE, SI CONTA ─────────
// Il 18/8 l'agente cancellava ogni log con un `trap` e il pannello nominava
// due suite rosse su tre. Qui si prova il contrario: il log intero resta,
// le credenziali dentro non restano, e il registro si tiene in 20 corse.

const leggeReport = async (dir) => {
  const voci = (await readdir(dir)).filter((v) => v.endsWith('.json') && !v.endsWith('.inizio.json'));
  assert.equal(voci.length, 1, `un solo report per corsa, trovati: ${voci.length}`);
  return JSON.parse(await readFile(path.join(dir, voci[0]), 'utf8'));
};

test('il log intero si conserva e le credenziali dentro non sopravvivono', async (t) => {
  const f = await fixture({ ahead: 1, stagingSegreti: true });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  const result = f.run('daily', '--verify-only');

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /LOG_CONSERVATO=/);
  const runsDir = path.join(f.root, 'state', 'runs');
  const logFile = (await readdir(runsDir)).find((v) => v.endsWith('.log'));
  assert.ok(logFile, 'il file di log deve esistere');
  const conservato = await readFile(path.join(runsDir, logFile), 'utf8');
  assert.match(conservato, /\[1\/3\] Controlli statici/, 'il log contiene il passo vero');
  assert.doesNotMatch(conservato, /postgres:\/\/utente:password/, 'la connessione deve essere redatta');
  assert.doesNotMatch(conservato, /img_pat_[A-Za-z0-9_-]{43}/, 'il PAT deve essere redatto');
  assert.doesNotMatch(conservato, /Bearer abcdefghijklmnopqrstuvwxyz12/, 'il Bearer deve essere redatto');
  assert.doesNotMatch(conservato, /valore-esatto-che-non-deve-restare-9999/, 'il valore esatto deve essere redatto');
  assert.match(conservato, /\[NASCOSTO\]/);

  const report = await leggeReport(runsDir);
  assert.equal(report.ok, true);
  assert.equal(report.kind, 'publish');
  assert.equal(report.mode, 'daily');
  assert.equal(report.avviatoDa, 'riga di comando');
  assert.ok(report.redazioni >= 3, `redazioni: ${report.redazioni}`);
  assert.equal(report.passi.length, 3);
  assert.ok(report.macchina.inizio && report.macchina.fine, 'lo stato della macchina si registra a entrambe le estremità');
});

test('la rotazione tiene le ultime 20 corse e butta le più vecchie', async (t) => {
  const f = await fixture({ ahead: 1, state: true });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  const runsDir = path.join(f.root, 'state', 'runs');
  await mkdir(runsDir, { recursive: true });
  const { utimes } = await import('node:fs/promises');
  const ora = Date.now();
  for (let i = 0; i < 22; i += 1) {
    const vecchio = path.join(runsDir, `20${String(10 + (i % 10))}010${i % 10}T000000+0200-aaaaaaa${i}-daily.log`);
    await writeFile(vecchio, 'vecchia corsa\n', 'utf8');
    await utimes(vecchio, new Date(ora - (40 - i) * 3_600_000), new Date(ora - (40 - i) * 3_600_000));
  }
  const result = f.run('daily', '--verify-only');

  assert.equal(result.status, 0, result.stderr);
  const rimasti = (await readdir(runsDir)).filter((v) => v.endsWith('.log'));
  assert.equal(rimasti.length, 20, `rimasti ${rimasti.length}, dovevano essere 20`);
});

test('senza cartella scrivibile la pubblicazione va avanti lo stesso e lo dice', async (t) => {
  const f = await fixture({ ahead: 1 });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  // Un FILE al posto della directory `runs`: `install -d` non può crearla e
  // nemmeno aggirarla. Il registro non diventa il motivo per cui non si pubblica.
  await writeFile(path.join(f.root, 'state', 'runs'), 'sono un file, non una directory\n', 'utf8');
  const result = f.run('daily', '--verify-only');

  assert.equal(result.status, 0, 'la verifica deve riuscire anche senza log conservato');
  assert.match(result.stderr + result.stdout, /log non conservato/);
  assert.doesNotMatch(result.stdout, /LOG_CONSERVATO=/);
});

test('un processo ucciso dalla macchina non viene raccontato come prova rossa', async (t) => {
  const f = await fixture({ ahead: 1, stagingSegnale: true });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  const result = f.run('daily', '--verify-only');

  assert.notEqual(result.status, 0);
  const runsDir = path.join(f.root, 'state', 'runs');
  const report = await leggeReport(runsDir);
  assert.equal(report.ok, false);
  assert.equal(report.stato, 139);
  assert.equal(report.classifica, 'macchina');
  assert.match(report.motivi.join(' '), /segnale 11/);
  assert.equal(report.passi.find((p) => p.numero === '2/3').esito, 'ko');
});

test('le prove rosse arrivano col file, il controllo e il messaggio esatti', async (t) => {
  const f = await fixture({ ahead: 1, stagingProveRosse: true });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  const result = f.run('daily', '--verify-only');

  assert.notEqual(result.status, 0);
  const runsDir = path.join(f.root, 'state', 'runs');
  const report = await leggeReport(runsDir);
  assert.equal(report.classifica, 'prove-rosse');
  assert.equal(report.suiteRosse, 1);
  const prova = report.proveFallite[0];
  assert.equal(prova.file, 'e2e/smoke-elaborazione.mjs');
  assert.match(prova.nome, /addImage su un indirizzo irraggiungibile torna false/);
});

// ── IL COMMIT SI SIGILLA ALL'INIZIO (24/8) ───────────────────────────────────
// Si collauda l'auto numero 7 e al cancello deve uscire QUELLA, non quella che
// nel frattempo e' arrivata in fondo alla fila. Fra la prima lettura di HEAD e
// il push passano i controlli, lo staging e il backup: decine di minuti in cui
// un altro agente puo' committare sullo stesso `main` locale. Se il push
// spedisse `HEAD:main`, andrebbe online codice che nessun cancello ha guardato
// — e il registro direbbe che era tutto verde.
//
// Qui il finto `staging` fa esattamente quello: committa sotto, a meta' corsa.

test('se un altro agente committa durante i controlli, il push si rifiuta e lo dice', async (t) => {
  const f = await fixture({ ahead: 1, conferma: 'PUBBLICA MAIN\n', commitDopoStaging: 'def5678' });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  const result = f.run('daily');
  const eventi = await readFile(f.events, 'utf8');

  assert.notEqual(result.status, 0, 'un commit arrivato sotto deve fermare la pubblicazione');
  // Il messaggio porta TUTTI E DUE i numeri: chi legge deve capire in un colpo
  // che cosa era stato collaudato e che cosa c'e' adesso.
  assert.match(result.stderr, /abc1234/, 'manca il commit sigillato nel messaggio');
  assert.match(result.stderr, /def5678/, 'manca il commit sopraggiunto nel messaggio');
  // E soprattutto: non si "aggiusta" spingendo il commit nuovo.
  assert.doesNotMatch(eventi, /push/, 'nessun push doveva partire');
  assert.doesNotMatch(eventi, /verifica/, 'senza push non si verifica niente online');
  assert.doesNotMatch(result.stdout, /PUSH_OK/);
  assert.equal(existsSync(f.stateFile), false, 'senza push il marker giornaliero non si scrive');
});

test('senza movimenti si spinge il commit sigillato, mai la parola HEAD', async (t) => {
  // Due risposte, nell'ordine in cui il cancello le chiede: la frase del push
  // e il nome del database per la verifica dello schema (patch migratore-194,
  // aggiunta il 7/9 prima del push).
  const f = await fixture({ ahead: 1, conferma: 'PUBBLICA MAIN\nnomedb\n' });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  const result = f.run('daily');
  const eventi = await readFile(f.events, 'utf8');

  assert.equal(result.status, 0, result.stderr);
  // `HEAD:main` si risolve nell'istante della spinta: il bersaglio deve essere
  // il numero, non il segnaposto, anche quando nessuno ha toccato niente.
  assert.match(eventi, /push abc1234:main/, `bersaglio del push sbagliato:\n${eventi}`);
  assert.doesNotMatch(eventi, /push HEAD:main/, 'il push non deve spedire la parola HEAD');
  assert.match(result.stdout, /PUSH_OK=abc1234/);
  assert.match(eventi, /verifica --commit abc1234/, 'il passo [4/4] deve guardare il commit sigillato');
  assert.equal(await readFile(f.stateFile, 'utf8'), `${fixedDate}\n`);
});

// ── LA PAROLA D'ORDINE SBAGLIATA DEVE DIRE COSA HA RICEVUTO (26/8) ───────────
// Alle 13:28 del 26/8 una corsa tutta verde — 37 controlli, staging, backup —
// e' morta sull'ultima riga: era stato scritto PUBBLICA_MAIN col trattino
// basso, e «push annullato» non diceva cosa era arrivato. Chi ha sbagliato non
// poteva capire di aver sbagliato, e ha rifatto mezz'ora di controlli per un
// carattere. La conferma non e' un segreto: il messaggio mostra atteso e
// ricevuto. Ma troncato a 40 caratteri e privato dei non stampabili, perche'
// il cancello non diventi una via per stampare storture nei log.

test('la conferma sbagliata dice cosa era atteso e cosa e arrivato', async (t) => {
  const f = await fixture({ ahead: 1, conferma: 'PUBBLICA_MAIN\n' });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  const result = f.run('daily');

  assert.notEqual(result.status, 0, 'la conferma sbagliata deve annullare il push');
  assert.match(result.stderr, /atteso 'PUBBLICA MAIN'/, 'manca l\'atteso nel messaggio');
  assert.match(result.stderr, /ricevuto 'PUBBLICA_MAIN'/, 'manca il ricevuto nel messaggio');
  assert.doesNotMatch(await readFile(f.events, 'utf8'), /push/, 'nessun push doveva partire');
});

test('la conferma storta si mostra troncata a 40 caratteri e senza non stampabili', async (t) => {
  const f = await fixture({ ahead: 1, conferma: `PUBBLICA\x1b[31m ${'X'.repeat(80)}\n` });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  const result = f.run('daily');

  assert.notEqual(result.status, 0);
  assert.doesNotMatch(result.stderr, /\x1b/, 'i byte di escape non devono arrivare nel log');
  const mostrato = result.stderr.match(/ricevuto '([^']*)'/);
  assert.ok(mostrato, 'il messaggio deve mostrare il ricevuto');
  assert.ok(
    mostrato[1].length <= 40,
    `il ricevuto va troncato a 40 caratteri, mostrati ${mostrato[1].length}`,
  );
  assert.doesNotMatch(await readFile(f.events, 'utf8'), /push/, 'nessun push doveva partire');
});

// ── P8: IL SEGRETO DEL DATABASE ESISTE SOLO NEL PASSO DATABASE ──────────────
// Node e il suo --env-file sono reali. Git, controlli, backup e migratore
// sono finti; nessuna di queste prove puo' parlare con un database o un sito.
const nessunaCredenzialeStampata = (result) => {
  assert.doesNotMatch(result.stdout + result.stderr, /segreto-finto|segreto-obsoleto|postgresql:\/\//);
};

const nessunPushODatabase = async (f) => {
  const events = await readFile(f.events, 'utf8');
  assert.doesNotMatch(events, /^(?:db-|push |verifica )/m);
  assert.equal(existsSync(f.stateFile), false);
  assert.equal(existsSync(f.semaforo), false);
  return events;
};

test('solo secco e applica ricevono il segreto esterno; la DATABASE_URL della shell e ignorata', async (t) => {
  const f = await fixture({
    ahead: 1, conferma: 'PUBBLICA MAIN\nnomedb\n',
    dbDaApplicare: true, databaseShell: staleDatabaseUrl,
  });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  assert.equal(path.dirname(f.dbSecret), f.root);
  for (const file of nextEnvFiles) assert.equal(existsSync(path.join(f.repo, file)), false);

  const result = f.run('emergency');
  assert.equal(result.status, 0, result.stderr + result.stdout);
  assert.match(await readFile(f.events, 'utf8'), /run\nstaging\nbackup\ndb-secco-valido\ndb-applica-valido\npush abc1234:main\nverifica --commit abc1234\n/);
  nessunaCredenzialeStampata(result);
  const runsDir = path.join(f.root, 'state', 'runs');
  for (const file of await readdir(runsDir)) {
    assert.doesNotMatch(await readFile(path.join(runsDir, file), 'utf8'), /segreto-finto|segreto-obsoleto/);
  }
});

test('schema gia aggiornato: il segreto arriva al solo secco, senza applica', async (t) => {
  const f = await fixture({ ahead: 1, conferma: 'PUBBLICA MAIN\nnomedb\n' });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  const result = f.run('emergency');
  assert.equal(result.status, 0, result.stderr + result.stdout);
  const events = await readFile(f.events, 'utf8');
  assert.match(events, /backup\ndb-secco-valido\npush abc1234:main/);
  assert.doesNotMatch(events, /db-applica|database-vietato|database-passato-da-run/);
  nessunaCredenzialeStampata(result);
});

test('verify-only ignora la variabile della shell e non richiede ne legge il file segreto', async (t) => {
  const f = await fixture({ ahead: 1, databaseShell: staleDatabaseUrl });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  await rm(f.dbSecret);
  const result = f.run('daily', '--verify-only');
  assert.equal(result.status, 0, result.stderr + result.stdout);
  assert.match(await nessunPushODatabase(f), /run\nstaging\nbackup\n/);
  nessunaCredenzialeStampata(result);
});

test('segreto mancante: dopo la conferma si rifiutano database e push', async (t) => {
  const f = await fixture({ ahead: 1, conferma: 'PUBBLICA MAIN\nnomedb\n' });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  await rm(f.dbSecret);
  const result = f.run('emergency');
  assert.notEqual(result.status, 0);
  assert.match(await nessunPushODatabase(f), /run\nstaging\nbackup\n/);
  assert.match(result.stderr, /file DB separato.*assente/i);
  nessunaCredenzialeStampata(result);
});

for (const mode of [0o644, 0o400, 0o000]) {
  test(`segreto con modo ${mode.toString(8).padStart(3, '0')}: nessun database o push`, async (t) => {
    const f = await fixture({ ahead: 1, conferma: 'PUBBLICA MAIN\nnomedb\n' });
    t.after(() => rm(f.root, { recursive: true, force: true }));
    await chmod(f.dbSecret, mode);
    const result = f.run('emergency');
    assert.notEqual(result.status, 0);
    await nessunPushODatabase(f);
    nessunaCredenzialeStampata(result);
  });
}

test('un collegamento al segreto con permessi corretti viene rifiutato', async (t) => {
  const f = await fixture({ ahead: 1, conferma: 'PUBBLICA MAIN\nnomedb\n' });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  const target = path.join(f.root, 'segreto-destinazione');
  await writeFile(target, `DATABASE_URL="${fakeDatabaseUrl}"\n`, { mode: 0o600 });
  await rm(f.dbSecret);
  await symlink(target, f.dbSecret);
  const result = f.run('emergency');
  assert.notEqual(result.status, 0);
  await nessunPushODatabase(f);
  nessunaCredenzialeStampata(result);
});

test('una directory al posto del segreto viene rifiutata', async (t) => {
  const f = await fixture({ ahead: 1, conferma: 'PUBBLICA MAIN\nnomedb\n' });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  await rm(f.dbSecret);
  await mkdir(f.dbSecret);
  const result = f.run('emergency');
  assert.notEqual(result.status, 0);
  await nessunPushODatabase(f);
  nessunaCredenzialeStampata(result);
});

test('un segreto con proprietario diverso viene rifiutato anche con modo 600', async (t) => {
  const f = await fixture({ ahead: 1, conferma: 'PUBBLICA MAIN\nnomedb\n', dbOwnerDiverso: true });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  const result = f.run('emergency');
  assert.notEqual(result.status, 0);
  await nessunPushODatabase(f);
  assert.match(result.stderr, /proprietario/);
  nessunaCredenzialeStampata(result);
});

test('un file senza DATABASE_URL non puo usare il valore obsoleto della shell', async (t) => {
  const f = await fixture({
    ahead: 1, conferma: 'PUBBLICA MAIN\nnomedb\n', databaseShell: staleDatabaseUrl,
  });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  await writeFile(f.dbSecret, '# il segreto manca\n', 'utf8');
  const result = f.run('emergency');
  assert.notEqual(result.status, 0);
  const events = await readFile(f.events, 'utf8');
  assert.match(events, /db-secco-rifiutato/);
  assert.doesNotMatch(events, /db-applica|push |verifica /);
  nessunaCredenzialeStampata(result);
});

const assegnazioniVietate = [
  (value) => `DATABASE_URL="${value}"\n`,
  (value) => `  export  DATABASE_URL = "${value}"\n`,
  (value) => ` \tDATABASE_URL \t= "${value}"\n`,
  (value) => `export DATABASE_URL="${value}"\n`,
];
for (const [index, file] of nextEnvFiles.entries()) {
  test(`${file}: DATABASE_URL viene rifiutata prima dei controlli anche se iniettata dalla shell`, async (t) => {
    const f = await fixture({
      ahead: 1, conferma: 'PUBBLICA MAIN\nnomedb\n', databaseShell: staleDatabaseUrl,
    });
    t.after(() => rm(f.root, { recursive: true, force: true }));
    await writeFile(path.join(f.repo, file), assegnazioniVietate[index % assegnazioniVietate.length](fakeDatabaseUrl), { mode: 0o600 });
    const result = f.run('emergency');
    assert.notEqual(result.status, 0);
    assert.doesNotMatch(await nessunPushODatabase(f), /^(?:run|staging|backup)$/m);
    assert.match(result.stderr, /DATABASE_URL/);
    nessunaCredenzialeStampata(result);
  });
}

for (const [nome, contenuto] of [
  ['sintassi con due punti', `DATABASE_URL: "${fakeDatabaseUrl}"\n`],
  ['prefisso BOM', `\uFEFFDATABASE_URL="${fakeDatabaseUrl}"\n`],
]) {
  test(`.env.local con ${nome}: rifiuto prima dei controlli, come richiede il parser di Next`, async (t) => {
    const f = await fixture({
      ahead: 1, conferma: 'PUBBLICA MAIN\nnomedb\n', databaseShell: staleDatabaseUrl,
    });
    t.after(() => rm(f.root, { recursive: true, force: true }));
    await writeFile(path.join(f.repo, '.env.local'), contenuto, { mode: 0o600 });
    const result = f.run('emergency');
    assert.notEqual(result.status, 0);
    assert.doesNotMatch(await nessunPushODatabase(f), /^(?:run|staging|backup)$/m);
    assert.match(result.stderr, /DATABASE_URL/);
    nessunaCredenzialeStampata(result);
  });
}

test('i commenti e le variabili con un altro nome non sono assegnazioni DATABASE_URL', async (t) => {
  const f = await fixture({ ahead: 1, databaseShell: staleDatabaseUrl });
  t.after(() => rm(f.root, { recursive: true, force: true }));
  await writeFile(path.join(f.repo, '.env.local'), '# DATABASE_URL=commento\nOTHER_DATABASE_URL=valore-finto\n', 'utf8');
  const result = f.run('daily', '--verify-only');
  assert.equal(result.status, 0, result.stderr + result.stdout);
  assert.match(await nessunPushODatabase(f), /run\nstaging\nbackup\n/);
  nessunaCredenzialeStampata(result);
});
