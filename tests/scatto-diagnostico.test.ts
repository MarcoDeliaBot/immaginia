// ─────────────────────────────────────────────────────────────────────────────
// UNO SCATTO DIAGNOSTICO NON PUO' FERMARE UNA PROVA (26/8).
//
// Il 26/8 alle 12:44 `smoke-ritorno-eliminato.mjs` e' morto cosi':
//     EACCES: permission denied, open 'e2e/out-repro-229-rientro.png'
// e la pubblicazione si e' fermata per un'immagine. Il file era stato creato
// da un altro utente, e nel container la prova non poteva sovrascriverlo.
// La regola di `immaginia-publish` — «il log non deve diventare il motivo per
// cui non si pubblica» — vale identica per gli screenshot: da oggi ogni
// scrittura d'immagine passa da `scattoDiagnostico`, che se non puo' scrivere
// lo dice e va avanti. Qui si finge esattamente quella scrittura impossibile.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { scattoDiagnostico } from "../e2e/e2e-base.mjs";

// Un finto bersaglio Playwright: `screenshot({ path })` scrive il file come fa
// quello vero. Su un file 0444 la scrittura muore con EACCES — la stessa morte
// della corsa delle 12:44.
const bersaglioFinto = {
  screenshot: async (opzioni: { path?: string } = {}) => {
    const dati = Buffer.from("png-finta");
    if (opzioni.path) writeFileSync(opzioni.path, dati);
    return dati;
  },
};

test("la scrittura impossibile non fa cadere la prova: avvisa e va avanti", async () => {
  const cartella = mkdtempSync(join(tmpdir(), "scatto-diagnostico-"));
  const percorso = join(cartella, "out.png");
  writeFileSync(percorso, "scatto-di-un-altro-utente");
  chmodSync(percorso, 0o444);
  try {
    // Oggi (prima della cura) questa chiamata ESPLODE con EACCES: e' la prova
    // rossa. Con la cura torna null, la prova prosegue e il file resta intatto.
    const esito = await scattoDiagnostico(bersaglioFinto, { path: percorso });
    assert.equal(esito, null);
    assert.equal(readFileSync(percorso, "utf8"), "scatto-di-un-altro-utente");
  } finally {
    chmodSync(percorso, 0o644);
    rmSync(cartella, { recursive: true, force: true });
  }
});

test("la scrittura possibile scrive davvero e torna i byte", async () => {
  const cartella = mkdtempSync(join(tmpdir(), "scatto-diagnostico-"));
  const percorso = join(cartella, "out.png");
  try {
    const esito = await scattoDiagnostico(bersaglioFinto, { path: percorso });
    assert.ok(esito);
    assert.equal(readFileSync(percorso, "utf8"), "png-finta");
  } finally {
    rmSync(cartella, { recursive: true, force: true });
  }
});

test("un bersaglio che esplode senza percorso non fa cadere la prova", async () => {
  const esito = await scattoDiagnostico(
    { screenshot: async () => { throw new Error("pagina gia' chiusa"); } },
    {},
  );
  assert.equal(esito, null);
});
