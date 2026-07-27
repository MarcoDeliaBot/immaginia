import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  brushKeyDirection,
  compositeFor,
  hasRealPressure,
  nextBrushRadius,
  pressureToFlow,
  RAGGIO_MAX,
  RAGGIO_MIN,
} from "../src/features/editor/utils/brush-controls";

describe("la misura del pennello con [ e ]", () => {
  it("le parentesi quadre, come in ogni programma di disegno", () => {
    // Chi ritocca le ha nelle dita: inventarne altre due significherebbe
    // chiedere a quelle persone di disimparare qualcosa.
    assert.equal(brushKeyDirection("["), -1);
    assert.equal(brushKeyDirection("]"), 1);
    assert.equal(brushKeyDirection("a"), null);
    assert.equal(brushKeyDirection("ArrowUp"), null);
  });

  it("il passo cresce con la misura", () => {
    // Due pixel su un pennello da 6 sono un terzo della sua misura; gli stessi
    // due su 120 sono impercettibili.
    const piccolo = nextBrushRadius(8, 1) - 8;
    const grande = nextBrushRadius(120, 1) - 120;
    assert.ok(grande > piccolo, `passo ${piccolo} su 8, ${grande} su 120`);
  });

  it("sotto i sedici pixel si va di uno per volta", () => {
    assert.equal(nextBrushRadius(6, 1), 7);
    assert.equal(nextBrushRadius(6, -1), 5);
  });

  it("non scende sotto il minimo ne' sale sopra il massimo", () => {
    assert.equal(nextBrushRadius(RAGGIO_MIN, -1), RAGGIO_MIN);
    assert.equal(nextBrushRadius(RAGGIO_MAX, 1), RAGGIO_MAX);
    assert.equal(nextBrushRadius(-50, -1), RAGGIO_MIN);
    assert.equal(nextBrushRadius(9999, 1), RAGGIO_MAX);
  });

  it("un valore non numerico non blocca il pennello", () => {
    assert.ok(Number.isFinite(nextBrushRadius(Number.NaN, 1)));
  });

  it("poche pressioni bastano a raddoppiare", () => {
    let r = 24;
    let quante = 0;
    while (r < 48 && quante < 20) {
      r = nextBrushRadius(r, 1);
      quante++;
    }
    assert.ok(quante <= 8, `servite ${quante} pressioni per raddoppiare`);
  });
});

describe("la pressione della penna", () => {
  it("il mouse NON deve accorgersi che questa funzione esiste", () => {
    // Il mouse riporta 0,5 fisso: preso alla lettera dipingerebbe per sempre a
    // meta' intensita'. Alcuni browser riportano 0, cioe' non dipingerebbe.
    assert.equal(pressureToFlow(0.5, 0.8, false), 0.8);
    assert.equal(pressureToFlow(0, 0.8, false), 0.8);
  });

  it("con una penna vera l'intensita' segue la mano", () => {
    const leggero = pressureToFlow(0.1, 1, true);
    const forte = pressureToFlow(1, 1, true);
    assert.ok(forte > leggero);
    assert.equal(forte, 1);
  });

  it("sfiorando appena resta comunque una traccia", () => {
    // A intensita' zero non lascerebbe segno, e sembrerebbe che la penna non
    // venga letta affatto.
    assert.ok(pressureToFlow(0, 1, true) >= 0.2);
  });

  it("valori sporchi non producono intensita' impossibili", () => {
    for (const p of [Number.NaN, -3, 12, Infinity]) {
      const f = pressureToFlow(p, 0.8, true);
      assert.ok(f >= 0 && f <= 1, `pressione ${p} -> ${f}`);
    }
  });
});

describe("distinguere una penna vera", () => {
  it("il mouse non e' una penna", () => {
    assert.equal(hasRealPressure("mouse", 0.5), false);
  });

  it("il dito, che riporta 0 o 1, non e' una penna che misura", () => {
    assert.equal(hasRealPressure("touch", 1), false);
    assert.equal(hasRealPressure("pen", 0), false);
    assert.equal(hasRealPressure("pen", 1), false);
  });

  it("una penna con pressione intermedia si', quella sta misurando", () => {
    assert.equal(hasRealPressure("pen", 0.42), true);
  });

  it("dati mancanti: si comporta come un mouse, invece di indovinare", () => {
    assert.equal(hasRealPressure(undefined, undefined), false);
    assert.equal(hasRealPressure("pen", Number.NaN), false);
  });
});

describe("la gomma e' lo stesso pennello che toglie", () => {
  it("cancellare usa destination-out", () => {
    // Applicato al SOLO livello di ritocco lascia intatta la foto sotto: e' la
    // promessa del ritocco non distruttivo, e una gomma che la violasse sarebbe
    // la contraddizione peggiore possibile.
    assert.equal(compositeFor("cancella"), "destination-out");
    assert.equal(compositeFor("timbra"), "source-over");
  });
});
