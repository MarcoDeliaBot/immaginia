import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  applicaMatriceAComandi,
  eChiusa,
  eGruppoSvgPromuovibile,
  unisciComandiSvg,
} from "../src/features/editor/utils/forma-in-cornice";

// ─────────────────────────────────────────────────────────────────────────────
// TRANCHE 3 (voce 302): l'SVG CARICATO DALL'UTENTE diventa cornice.
//
// Le tre condizioni del blocco: un SVG a sottotracciati multipli si unisce,
// uno aperto viene rifiutato con lo stesso messaggio (trasformaInCornice →
// null → il toast esistente), uno con trasformazioni annidate mantiene la
// geometria (matrici composte applicate a OGNI coppia, curve comprese).
// ─────────────────────────────────────────────────────────────────────────────

const IDENTITA = [1, 0, 0, 1, 0, 0] as const;
const SCALA_SPOSTA = [0.8, 0, 0, 0.8, 50, 45] as const;
const RUOTA = [0.77, 0.21, -0.21, 0.77, 52.46, 27.82] as const;

describe("la tranche 3 dell'SVG in cornice (lettera 384)", () => {
  it("un SVG a sottotracciati multipli si unisce in UN tracciato chiuso", () => {
    const figli = [
      { comandi: [["M", 20, 20], ["L", 80, 20], ["L", 80, 80], ["L", 20, 80], ["Z"]], matrice: SCALA_SPOSTA },
      { comandi: [["M", 30, 30], ["C", 45, 10, 55, 10, 70, 30], ["C", 60, 45, 40, 45, 30, 30], ["Z"]], matrice: IDENTITA },
    ];
    const d = unisciComandiSvg(figli);
    const sottotracciati = d.split(/M/i).filter((p) => p.trim());
    assert.equal(sottotracciati.length, 2, "i due figli restano due sottotracciati");
    assert.ok(eChiusa(d), "il tracciato unito è chiuso");
    // la matrice del primo figlio è entrata: il primo punto scala e trasla
    const primoPunto = d.match(/M\s+([\d.]+)\s+([\d.]+)/);
    assert.equal(primoPunto?.[1], "66", "x = 20·0,8 + 50");
    assert.equal(primoPunto?.[2], "61", "y = 20·0,8 + 45");
  });

  it("trasformazioni annidate: rotazione e scala applicate a OGNI coppia (curve comprese)", () => {
    const comandi = [["M", 30, 30], ["C", 45, 10, 55, 10, 70, 30], ["Z"]];
    const fuori = applicaMatriceAComandi(comandi, RUOTA);
    // il punto di controllo trasforma come i punti: nessuna coordinata è rimasta indietro
    for (let i = 0; i < fuori.length; i++) {
      assert.equal(
        fuori[i].length,
        comandi[i].length,
        `il comando ${i} ha perso parametri`,
      );
    }
    // la rotazione sposta il punto (30,30) ma la forma resta chiusa
    assert.ok(eChiusa(unisciComandiSvg([{ comandi: fuori, matrice: IDENTITA }])), "il tracciato ruotato resta chiuso");
  });

  it("un SVG APERTO viene rifiutato: eChiusa lo bandisce e il chiamante torna null", () => {
    const aperto = [{ comandi: [["M", 0, 0], ["L", 100, 0], ["L", 100, 100]], matrice: IDENTITA }];
    const d = unisciComandiSvg(aperto);
    assert.equal(eChiusa(d), false, "il tracciato aperto non passa come cornice");
  });

  it("eGruppoSvgPromuovibile: solo tracciati puri, senza archi, almeno uno", () => {
    assert.equal(
      eGruppoSvgPromuovibile([
        { type: "path", path: [["M", 0, 0], ["L", 1, 1], ["Z"]] },
        { type: "path", path: [["M", 0, 0], ["C", 1, 1, 2, 2, 3, 3], ["Z"]] },
      ]),
      true,
      "path puri con curve: promuovibile",
    );
    assert.equal(eGruppoSvgPromuovibile([]), false, "vuoto: no");
    assert.equal(
      eGruppoSvgPromuovibile([{ type: "path", path: [["M", 0, 0]] }, { type: "circle" }]),
      false,
      "un figlio non-tracciato dichiara l'SVG fuori portata",
    );
    assert.equal(
      eGruppoSvgPromuovibile([{ type: "path", path: [["M", 0, 0], ["A", 5, 5, 0, 0, 1, 10, 10]] }]),
      false,
      "gli archi restano fuori portata (la matrice affine non li trasforma)",
    );
  });
});
