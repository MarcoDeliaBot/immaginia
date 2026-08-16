// Prove del selettore del browser (#143) — standalone, eseguibile con `node --test`.
//
// COSA VERIFICANO, E PERCHE'. La versione vecchia di `e2e-base` decideva il
// browser guardando se la CARTELLA cache di Playwright esisteva. Ma una cartella
// che esiste non e' la prova che dentro ci sia il browser giusto: puo' essere
// vuota, avere una revisione vecchia, o essere un residuo. Il selettore corretto
// deve chiedersi una cosa sola: «l'ESEGUIBILE esatto atteso da Playwright c'e'
// ED e' eseguibile?». Se no, si scende ai browser di sistema, sempre chiedendo
// «questo file c'e' ed e' eseguibile?». Mai la sola presenza di un percorso o
// di una cartella. Queste prove iniettano un predicato `eseguibile` REALE
// (basato su file temporanei con o senza bit di esecuzione), niente mock.
import assert from "node:assert/strict";
import {
  accessSync,
  chmodSync,
  constants,
  mkdirSync,
  mkdtempSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, it } from "node:test";

import { BROWSER_DI_SISTEMA, decidiBrowser } from "../e2e/e2e-base.mjs";

// Predicato reale: il file esiste, e' un file ed ha il bit di esecuzione.
const eseguibile = (percorso) => {
  try {
    accessSync(percorso, constants.X_OK);
    return statSync(percorso).isFile();
  } catch {
    return false;
  }
};

const RADICE = mkdtempSync(join(tmpdir(), "143-selettore-"));
after(() => rmSync(RADICE, { recursive: true, force: true }));

let contatore = 0;
// Crea un file eseguibile e ne ritorna il percorso.
const fileEseguibile = (nome) => {
  const p = join(RADICE, `${nome}-${contatore++}`);
  writeFileSync(p, "#!/bin/sh\nexit 0\n");
  chmodSync(p, 0o755);
  return p;
};
// Crea un file NON eseguibile (bit di esecuzione assente).
const fileNonEseguibile = (nome) => {
  const p = join(RADICE, `${nome}-${contatore++}`);
  writeFileSync(p, "non un eseguibile\n");
  chmodSync(p, 0o644);
  return p;
};
// Percorso di un file che NON esiste.
const percorsoAssente = (nome) => join(RADICE, `${nome}-assente-${contatore++}`);

describe("decidiBrowser (#143)", () => {
  it("il percorso esplicito (CHROMIUM_PATH) vince su tutto", () => {
    const esplicito = "/percorso/scelto/a/mano/chrome";
    const risultato = decidiBrowser({
      chromiumPath: esplicito,
      playwrightBrowsersPath: "0",
      eseguibileGestito: fileEseguibile("gestito"),
      candidati: [fileEseguibile("sys")],
      eseguibile,
    });
    assert.equal(risultato, esplicito);
  });

  it("PLAYWRIGHT_BROWSERS_PATH=0 => undefined (semantica corrente)", () => {
    // vale anche quando un gestito eseguibile o candidati validi esistono.
    assert.equal(
      decidiBrowser({
        playwrightBrowsersPath: "0",
        eseguibileGestito: fileEseguibile("gestito"),
        candidati: [fileEseguibile("sys")],
        eseguibile,
      }),
      undefined,
    );
    assert.equal(
      decidiBrowser({
        playwrightBrowsersPath: "0",
        candidati: [fileEseguibile("sys")],
        eseguibile,
      }),
      undefined,
    );
  });

  it("una cache stantia/qualsiasi e una revisione vecchia non contano", () => {
    // Esiste una cartella cache e una vecchia revisione di chrome sul disco,
    // ma NESSUNA e' l'eseguibile gestito esatto atteso: si deve scendere ai
    // candidati di sistema, non restituire undefined per la sola presenza.
    const cache = join(RADICE, `cache-${contatore++}`);
    mkdirSync(cache, { recursive: true });
    fileEseguibile("chrome-revisione-vecchia"); // c'e', ma non e' il gestito esatto
    const gestitoEsatto = percorsoAssente("gestito-esatto");
    const sistema = fileEseguibile("google-chrome-sistema");
    const risultato = decidiBrowser({
      eseguibileGestito: gestitoEsatto,
      candidati: [sistema],
      eseguibile,
    });
    assert.equal(risultato, sistema);
  });

  it("eseguibile Playwright esatto assente => fallback ai candidati", () => {
    const sistema = fileEseguibile("chromium-sistema");
    const risultato = decidiBrowser({
      eseguibileGestito: percorsoAssente("gestito"),
      candidati: [sistema],
      eseguibile,
    });
    assert.equal(risultato, sistema);
  });

  it("eseguibile Playwright esatto presente ED eseguibile => undefined", () => {
    const risultato = decidiBrowser({
      eseguibileGestito: fileEseguibile("gestito-valido"),
      candidati: [fileEseguibile("sys")],
      eseguibile,
    });
    assert.equal(risultato, undefined);
  });

  it("gestito esatto presente ma NON eseguibile => respinto, fallback", () => {
    const sistema = fileEseguibile("google-chrome-sistema");
    const risultato = decidiBrowser({
      eseguibileGestito: fileNonEseguibile("gestito-non-exec"),
      candidati: [sistema],
      eseguibile,
    });
    assert.equal(risultato, sistema);
  });

  it("candidati non eseguibili respinti, si prende il primo eseguibile", () => {
    const nonExec = fileNonEseguibile("candidato-non-exec");
    const buono = fileEseguibile("candidato-buono");
    const risultato = decidiBrowser({
      candidati: [nonExec, buono],
      eseguibile,
    });
    assert.equal(risultato, buono);
  });

  it("nessun candidato eseguibile => undefined", () => {
    const risultato = decidiBrowser({
      candidati: [fileNonEseguibile("a"), percorsoAssente("b")],
      eseguibile,
    });
    assert.equal(risultato, undefined);
  });

  it("riconosce /opt/google/chrome/chrome e i candidati Linux noti", () => {
    for (const atteso of [
      "/opt/google/chrome/chrome",
      "/usr/bin/google-chrome",
      "/usr/bin/google-chrome-stable",
      "/usr/bin/chromium",
      "/usr/bin/chromium-browser",
    ]) {
      assert.ok(
        BROWSER_DI_SISTEMA.includes(atteso),
        `BROWSER_DI_SISTEMA deve contenere ${atteso}`,
      );
    }
  });
});
