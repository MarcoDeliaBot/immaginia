import assert from "node:assert/strict";
import test from "node:test";
import {
  mkdtempSync,
  rmSync,
  accessSync,
  constants,
  statSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { percorsoBrowser } from "../e2e/e2e-base.mjs";

// I candidati di sistema, nello stesso ordine del sorgente: la prova cerca il
// PRIMO che sia davvero un file eseguibile, senza fidarsi del solo percorso.
const CANDIDATI = [
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/opt/google/chrome/chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];

const eseguibile = (percorso) => {
  try {
    accessSync(percorso, constants.X_OK);
    return statSync(percorso).isFile();
  } catch {
    return false;
  }
};

const salvaEnv = (chiave) => {
  const prima = process.env[chiave];
  return () => {
    if (prima === undefined) delete process.env[chiave];
    else process.env[chiave] = prima;
  };
};

// A. Cache gestita assente (PLAYWRIGHT_BROWSERS_PATH su cartella vuota) e nessun
// CHROMIUM_PATH: si deve scendere al primo browser di SISTEMA eseguibile.
test("A: cache gestita vuota -> primo browser di sistema eseguibile", () => {
  const ripristinaP = salvaEnv("PLAYWRIGHT_BROWSERS_PATH");
  const ripristinaC = salvaEnv("CHROMIUM_PATH");
  const vuota = mkdtempSync(join(tmpdir(), "pw-cache-vuota-"));
  try {
    process.env.PLAYWRIGHT_BROWSERS_PATH = vuota;
    delete process.env.CHROMIUM_PATH;

    const atteso = CANDIDATI.find(eseguibile);
    assert.ok(atteso, "serve almeno un browser di sistema eseguibile sul disco");
    assert.equal(percorsoBrowser(), atteso);
  } finally {
    ripristinaP();
    ripristinaC();
    rmSync(vuota, { recursive: true, force: true });
  }
});

// B. CHROMIUM_PATH dichiarato ma inesistente: percorsoBrowser deve LANCIARE, con
// un messaggio che nomina la variabile e riporta il percorso incriminato.
test("B: CHROMIUM_PATH assente -> throw con nome variabile e percorso", () => {
  const ripristinaC = salvaEnv("CHROMIUM_PATH");
  const assente = join(tmpdir(), "chromium-inesistente-143-nessun-file");
  try {
    process.env.CHROMIUM_PATH = assente;
    assert.throws(
      () => percorsoBrowser(),
      (errore) =>
        errore instanceof Error &&
        errore.message.includes("CHROMIUM_PATH") &&
        errore.message.includes(assente),
    );
  } finally {
    ripristinaC();
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PRIORITA' DIRETTE su decidiBrowser (#143). Helper puro e iniettabile: la
// funzione `eseguibile` arriva dai parametri, quindi decidiamo ogni ramo con
// file veri creati al volo (con e senza bit di esecuzione) senza toccare la
// macchina ne' Playwright. Non si ispeziona il testo del sorgente.
// ─────────────────────────────────────────────────────────────────────────────
import { writeFileSync, chmodSync } from "node:fs";
import { decidiBrowser } from "../e2e/e2e-base.mjs";

const radice = mkdtempSync(join(tmpdir(), "decidi-browser-"));
const creaFile = (nome, modo) => {
  const percorso = join(radice, nome);
  writeFileSync(percorso, "#!/bin/sh\n");
  chmodSync(percorso, modo);
  return percorso;
};
const ESEGUIBILE = creaFile("explicit", 0o755);
const GESTITO = creaFile("managed", 0o755);
const SISTEMA = creaFile("system", 0o755);
const NON_ESEGUIBILE = creaFile("non-exec", 0o644);

test.after(() => rmSync(radice, { recursive: true, force: true }));

test("priorita: CHROMIUM_PATH valido vince su gestito e sistema", () => {
  assert.equal(
    decidiBrowser({
      chromiumPath: ESEGUIBILE,
      eseguibileGestito: GESTITO,
      candidati: [SISTEMA],
      eseguibile,
    }),
    ESEGUIBILE,
  );
});

test("priorita: senza explicit, il gestito esatto eseguibile vince sul sistema", () => {
  assert.equal(
    decidiBrowser({
      eseguibileGestito: GESTITO,
      candidati: [SISTEMA],
      eseguibile,
    }),
    GESTITO,
  );
});

test("priorita: gestito mancante -> primo candidato di sistema eseguibile", () => {
  assert.equal(
    decidiBrowser({
      eseguibileGestito: NON_ESEGUIBILE,
      candidati: [NON_ESEGUIBILE, SISTEMA],
      eseguibile,
    }),
    SISTEMA,
  );
});

test("priorita: nessun eseguibile disponibile -> undefined", () => {
  assert.equal(
    decidiBrowser({
      eseguibileGestito: NON_ESEGUIBILE,
      candidati: [NON_ESEGUIBILE],
      eseguibile,
    }),
    undefined,
  );
});
