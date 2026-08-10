import assert from 'node:assert/strict';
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
} = {}) {
  const root = await mkdtemp(path.join(tmpdir(), 'immaginia-publish-test-'));
  const repo = path.join(root, 'repo');
  const bin = path.join(root, 'bin');
  const stateDir = path.join(root, 'state');
  const events = path.join(root, 'events.log');
  const workflowFile = path.join(root, 'quality.yml');
  await Promise.all([mkdir(repo), mkdir(bin), mkdir(stateDir)]);
  await writeFile(events, '', 'utf8');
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

  const helpers = {};
  for (const name of ['run', 'staging', 'backup']) {
    helpers[name] = path.join(root, name);
    await executable(helpers[name], `#!/usr/bin/env bash
set -Eeuo pipefail
printf '${name}\\n' >> "$FAKE_EVENTS"
${name === 'backup' ? "printf 'BACKUP_OK=finto\\n'" : ''}
`);
  }

  const stateFile = path.join(stateDir, 'last-daily-push');
  if (state) {
    await writeFile(stateFile, `${fixedDate}\n`, 'utf8');
  }

  const env = {
    ...process.env,
    PATH: `${bin}:/usr/bin:/bin`,
    IMMAGINIA_PUBLISH_TEST_MODE: '1',
    IMMAGINIA_PUBLISH_REPO: repo,
    IMMAGINIA_PUBLISH_RUN: helpers.run,
    IMMAGINIA_PUBLISH_STAGING: helpers.staging,
    IMMAGINIA_PUBLISH_BACKUP: helpers.backup,
    IMMAGINIA_PUBLISH_STATE_DIR: stateDir,
    FAKE_AHEAD: String(ahead),
    FAKE_DATE: fixedDate,
    FAKE_EVENTS: events,
    FAKE_WORKFLOW: workflowFile,
    FAKE_QUALITY_STATE: 'active',
  };

  return {
    events,
    root,
    stateFile,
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
