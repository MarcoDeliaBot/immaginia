import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chmod, mkdtemp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

const source = new URL('./local-linux/immaginia-publish', import.meta.url).pathname;
const fixedDate = '2099-12-31';

async function executable(file, contents) {
  await writeFile(file, contents, 'utf8');
  await chmod(file, 0o750);
}

async function fixture({
  ahead = 0,
  state = false,
  workflow = 'on:\n  workflow_dispatch:\n',
  stagingFallisce = false,
} = {}) {
  const root = await mkdtemp(path.join(tmpdir(), 'immaginia-publish-test-'));
  const repo = path.join(root, 'repo');
  const bin = path.join(root, 'bin');
  const stateDir = path.join(root, 'state');
  const events = path.join(root, 'events.log');
  const semaforoEvents = path.join(root, 'events-semaforo.log');
  const workflowFile = path.join(root, 'quality.yml');
  await Promise.all([mkdir(repo), mkdir(bin), mkdir(stateDir)]);
  await writeFile(events, '', 'utf8');
  await writeFile(semaforoEvents, '', 'utf8');
  await writeFile(workflowFile, workflow, 'utf8');

  await executable(path.join(bin, 'git'), `#!/usr/bin/env bash
set -Eeuo pipefail
case "\${1:-} \${2:-}" in
  "branch --show-current") printf 'main\\n' ;;
  "status --porcelain") ;;
  "remote get-url") printf 'git@github.com:MarcoDeliaBot/immaginia.git\\n' ;;
  "fetch --prune") printf 'fetch\\n' >> "$FAKE_EVENTS" ;;
  "merge-base --is-ancestor") ;;
  "rev-list --count") printf '%s\\n' "$FAKE_AHEAD" ;;
  "show HEAD:.github/workflows/quality.yml") cat "$FAKE_WORKFLOW" ;;
  "log --oneline") printf 'abc1234 prova locale\\n' ;;
  "diff --stat") printf ' file | 1 +\\n' ;;
  "push origin") printf 'push\\n' >> "$FAKE_EVENTS" ;;
  "rev-parse HEAD") printf 'abc1234\\n' ;;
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
  const helpers = {};
  for (const name of ['run', 'staging', 'backup']) {
    helpers[name] = path.join(root, name);
    await executable(helpers[name], `#!/usr/bin/env bash
set -Eeuo pipefail
printf '${name}\\n' >> "$FAKE_EVENTS"
if [[ -e "$FAKE_SEMAFORO" ]]; then printf '${name}\\n' >> "$FAKE_SEMAFORO_EVENTS"; fi
${name === 'backup' ? "printf 'BACKUP_OK=finto\\n'" : ''}
${name === 'staging' && stagingFallisce ? 'exit 1' : ''}
`);
  }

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
    IMMAGINIA_PUBLISH_RUN: helpers.run,
    IMMAGINIA_PUBLISH_STAGING: helpers.staging,
    IMMAGINIA_PUBLISH_BACKUP: helpers.backup,
    IMMAGINIA_PUBLISH_STATE_DIR: stateDir,
    IMMAGINIA_PUBLISH_SEMAFORO: new URL('./semaforo-pubblicazione.mjs', import.meta.url).pathname,
    // La macchina ha altri agenti al lavoro: senza questo, la prova aspetterebbe
    // davvero che i loro lavori pesanti finiscano. Qui si vuole provare lo
    // spegnimento del semaforo, non l'attesa (che ha una prova sua).
    IMMAGINIA_ATTESA_LAVORI_MS: '0',
    FAKE_AHEAD: String(ahead),
    FAKE_DATE: fixedDate,
    FAKE_EVENTS: events,
    FAKE_SEMAFORO: path.join(stateDir, 'pubblicazione-in-corso'),
    FAKE_SEMAFORO_EVENTS: semaforoEvents,
    FAKE_WORKFLOW: workflowFile,
    FAKE_QUALITY_STATE: 'active',
  };

  return {
    events,
    semaforoEvents,
    root,
    stateFile,
    semaforo: path.join(stateDir, 'pubblicazione-in-corso'),
    run(...args) {
      return spawnSync('/usr/bin/bash', [source, ...args], {
        encoding: 'utf8',
        env,
        input: '',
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
