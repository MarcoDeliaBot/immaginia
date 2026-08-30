// ─────────────────────────────────────────────────────────────────────────────
// IL SEGFAULT DEL BUILD SI RACCONTA, E SI RIPROVA UNA VOLTA (26/8).
//
// Alle 13:22 del 26/8 il build e' morto con
//     Next.js build worker exited with code: null and signal: SIGSEGV
// e la corsa ha detto «il build e' fallito: i warning si guardano dopo» — come
// se il codice fosse rosso. Ma la swap era piena (4,0 GB su 4,0, 31 MB liberi)
// e la stessa build era passata alle 12:08 e ripassata alle 13:28: crollo da
// macchina, non difetto del codice. Qui si prova che il copione lo dice in
// chiaro, fotografa la memoria, rifa' il giro UNA volta — e che NON riprova
// mai un rosso normale, perche' nascondere un rosso vero dietro un secondo
// giro sarebbe l'opposto di quello che serve.
//
// La seam e' il PATH: un finto `npm` davanti a quello vero. Nessuna variabile
// dentro il copione sotto prova, che resta identico a come gira in corsa.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

// ⚠️ `.pathname` su Windows torna `/C:/...`: passato a node come modulo
// diventava `C:\C:\...` e MODULE_NOT_FOUND. `fileURLToPath` è la via giusta
// su tutti i sistemi.
const copione = fileURLToPath(new URL("../scripts/check-build-warnings.mjs", import.meta.url));

// La scena di queste prove è UNIX di suo: il finto `npm` è uno script bash
// che fa `kill -SEGV`, e l'uscita 139 È il semaforo del segnale — su
// Windows i segnali non arrivano come codice d'uscita e cmd non esegue mai
// il finto npm. Dove la scena non può accadere, la prova non finge di girare.
const saltaSuWindows = process.platform === "win32";

// La riga stabile del warning dichiarato, come la stampa webpack: serve al
// finto build verde per superare i controlli sui warning che vengono dopo.
const RIGA_WARNING =
  "Accessing import.meta directly is unsupported (only property access or destructuring is supported)";

const finto = (contenuto: string) => {
  const cartella = mkdtempSync(join(tmpdir(), "crollo-build-"));
  const npmFinto = join(cartella, "npm");
  writeFileSync(npmFinto, contenuto);
  chmodSync(npmFinto, 0o755);
  return cartella;
};

const lancia = (cartella: string) =>
  spawnSync(process.execPath, [copione], {
    encoding: "utf8",
    env: {
      ...process.env,
      PATH: `${cartella}:${process.env.PATH}`,
      FINTO_MARKER: join(cartella, "gia-crollato"),
    },
  });

test("un segfault sistematico resta rosso 139, raccontato come macchina e mai come warning", { skip: saltaSuWindows }, (t) => {
  const cartella = finto("#!/usr/bin/env bash\nkill -SEGV $$\n");
  t.after(() => rmSync(cartella, { recursive: true, force: true }));
  const esito = lancia(cartella);
  const log = esito.stdout + esito.stderr;

  assert.equal(esito.status, 139, `uscita ${esito.status}, doveva essere 139 (macchina)\n${log}`);
  assert.match(log, /crollo da macchina, NON un rosso del codice/);
  assert.match(log, /RAM disponibile .* swap libera/, "manca la fotografia della memoria");
  assert.match(log, /secondo tentativo di build/, "il retry deve essere visibile nel log");
  assert.doesNotMatch(
    log,
    /i warning si guardano dopo/,
    "un crollo da macchina non deve essere raccontato come un build rosso",
  );
});

test("un segfault isolato si rifa da solo: secondo giro verde, corsa verde", { skip: saltaSuWindows }, (t) => {
  const cartella = finto(
    '#!/usr/bin/env bash\n' +
      'if [[ ! -e "$FINTO_MARKER" ]]; then\n' +
      '  touch "$FINTO_MARKER"\n' +
      '  echo "Next.js build worker exited with code: null and signal: SIGSEGV"\n' +
      '  exit 1\n' +
      'fi\n' +
      "printf 'Compiled with warnings\\n\\n'\n" +
      "printf './node_modules/@huggingface/transformers/dist/transformers.web.js\\n'\n" +
      `printf '%s\\n' "${RIGA_WARNING}"\n` +
      'exit 0\n',
  );
  t.after(() => rmSync(cartella, { recursive: true, force: true }));
  const esito = lancia(cartella);
  const log = esito.stdout + esito.stderr;

  assert.equal(esito.status, 0, `il secondo giro era verde, la corsa doveva esserlo\n${log}`);
  assert.match(log, /crollo da macchina, NON un rosso del codice/);
  assert.match(log, /secondo tentativo di build/);
  assert.match(log, /✓ warning del build/, "dopo il retry i warning si controllano davvero");
});

test("un rosso normale resta rosso subito: nessun retry che lo nasconda", { skip: saltaSuWindows }, (t) => {
  const cartella = finto("#!/usr/bin/env bash\nexit 1\n");
  t.after(() => rmSync(cartella, { recursive: true, force: true }));
  const esito = lancia(cartella);
  const log = esito.stdout + esito.stderr;

  assert.equal(esito.status, 1);
  assert.match(log, /i warning si guardano dopo/);
  assert.doesNotMatch(log, /crollo da macchina/);
  assert.doesNotMatch(log, /secondo tentativo/, "un rosso vero non si riprova");
});
