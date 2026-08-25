import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { scegliLivelli } from "../src/features/editor/utils/livelli-selezione";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 225 — la scelta multipla dal pannello Livelli, provata sul contratto.
//
// Prima NESSUNA prova sceglieva due righe e guardava cosa restava scelto: è
// il motivo per cui «due e la selezione sparisce» è passato. Qui si prova la
// decisione pura; il collegamento al canvas (ActiveSelection, evidenziazione
// delle righe da `getActiveObjects`) sta nella prova in browser.
// ─────────────────────────────────────────────────────────────────────────────

const righe = ["a", "b", "c", "d", "e"] as const;

describe("livelli-selezione: le regole che chiunque si aspetta (voce 225)", () => {
  it("clic semplice: solo quella riga, e l'àncora si pianta lì", () => {
    const esito = scegliLivelli({
      righe, selezione: ["a", "b"], indice: 3,
      gesto: { aggiungi: false, intervallo: false }, ancora: 0,
    });
    assert.deepEqual(esito.prossimi, ["d"]);
    assert.equal(esito.ancora, 3);
  });

  it("Ctrl+clic su una riga NON scelta: si aggiunge, la scelta non sparisce", () => {
    const esito = scegliLivelli({
      righe, selezione: ["b"], indice: 3,
      gesto: { aggiungi: true, intervallo: false }, ancora: 1,
    });
    assert.deepEqual(esito.prossimi, ["b", "d"], "due elementi scelti insieme: il cuore della voce 225");
    assert.equal(esito.ancora, 3);
  });

  it("Ctrl+clic su una riga GIÀ scelta: si toglie solo quella", () => {
    const esito = scegliLivelli({
      righe, selezione: ["b", "d"], indice: 3,
      gesto: { aggiungi: true, intervallo: false }, ancora: 1,
    });
    assert.deepEqual(esito.prossimi, ["b"]);
  });

  it("l'ordine della scelta è quello del pannello, non quello dei clic", () => {
    const esito = scegliLivelli({
      righe, selezione: ["d"], indice: 0,
      gesto: { aggiungi: true, intervallo: false }, ancora: 3,
    });
    assert.deepEqual(esito.prossimi, ["a", "d"], "prima `a` perché sta sopra, anche se cliccata dopo");
  });

  it("Maiusc+clic: l'intervallo dall'àncora, estremi compresi, verso il basso e verso l'alto", () => {
    const giu = scegliLivelli({
      righe, selezione: ["b"], indice: 3,
      gesto: { aggiungi: false, intervallo: true }, ancora: 1,
    });
    assert.deepEqual(giu.prossimi, ["b", "c", "d"]);
    assert.equal(giu.ancora, 1, "l'àncora non si muove: il prossimo Maiusc allarga dallo stesso capo");
    const su = scegliLivelli({
      righe, selezione: ["d"], indice: 1,
      gesto: { aggiungi: false, intervallo: true }, ancora: 3,
    });
    assert.deepEqual(su.prossimi, ["b", "c", "d"]);
  });

  it("Maiusc senza àncora: come un clic semplice, niente capi inventati", () => {
    const esito = scegliLivelli({
      righe, selezione: [], indice: 2,
      gesto: { aggiungi: false, intervallo: true }, ancora: null,
    });
    assert.deepEqual(esito.prossimi, ["c"]);
    assert.equal(esito.ancora, 2);
  });

  it("Ctrl+clic sull'unica riga scelta: la scelta si svuota (è un gesto voluto, non una sparizione)", () => {
    const esito = scegliLivelli({
      righe, selezione: ["c"], indice: 2,
      gesto: { aggiungi: true, intervallo: false }, ancora: 2,
    });
    assert.deepEqual(esito.prossimi, []);
  });

  it("un indice fuori elenco non tocca la scelta corrente", () => {
    const esito = scegliLivelli({
      righe, selezione: ["a"], indice: 99,
      gesto: { aggiungi: false, intervallo: false }, ancora: 0,
    });
    assert.deepEqual(esito.prossimi, ["a"]);
  });
});
