import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  freezeForPixelTool,
  restoreAfterPixelTool,
  type Freezable,
} from "../src/features/editor/utils/pixel-tool-mode";

/** Un oggetto finto che si comporta come quelli di Fabric per il poco che serve. */
const fake = (initial: Freezable = {}): Freezable => ({ ...initial });
const apply = (object: Freezable, values: Freezable) => Object.assign(object, values);

describe("modalità pennello: il foglio si immobilizza", () => {
  it("bloccare vuol dire davvero non trascinabile", () => {
    // È il difetto segnalato da Marco: senza questo, toccare l'immagine col
    // timbro la sposta invece di dipingerci sopra.
    const image = fake();
    freezeForPixelTool([image], apply);
    assert.equal(image.lockMovementX, true);
    assert.equal(image.lockMovementY, true);
  });

  it("spariscono anche le maniglie, che stanno dove si dipinge", () => {
    const image = fake({ hasControls: true });
    freezeForPixelTool([image], apply);
    assert.equal(image.hasControls, false);
    assert.equal(image.lockScalingX, true);
    assert.equal(image.lockRotation, true);
  });

  it("il puntatore diventa un mirino: lo dice senza scriverlo", () => {
    const image = fake({ hoverCursor: "move" });
    freezeForPixelTool([image], apply);
    assert.equal(image.hoverCursor, "crosshair");
  });
});

describe("alla chiusura si rimette com'era, non a «falso»", () => {
  it("un elemento che l'utente aveva bloccato resta bloccato", () => {
    // Il difetto che questo test esiste per impedire: rimettere tutto a falso
    // farebbe sparire in silenzio una scelta dell'utente. Nessun messaggio,
    // nessun errore, solo un elemento che di colpo si muove.
    const bloccato = fake({ lockMovementX: true, lockMovementY: true, hasControls: false });
    const libero = fake({ lockMovementX: false, lockMovementY: false, hasControls: true });

    const frozen = freezeForPixelTool([bloccato, libero], apply);
    restoreAfterPixelTool(frozen, apply);

    assert.equal(bloccato.lockMovementX, true, "resta bloccato com'era");
    assert.equal(bloccato.hasControls, false);
    assert.equal(libero.lockMovementX, false, "torna libero com'era");
    assert.equal(libero.hasControls, true);
  });

  it("anche il puntatore torna quello di prima", () => {
    const con = fake({ hoverCursor: "pointer" });
    const senza = fake();
    const frozen = freezeForPixelTool([con, senza], apply);
    restoreAfterPixelTool(frozen, apply);
    assert.equal(con.hoverCursor, "pointer");
    assert.equal(senza.hoverCursor, undefined);
  });

  it("aprire e chiudere due volte non lascia residui", () => {
    // Si confronta il COMPORTAMENTO, non le chiavi presenti: una proprietà mai
    // impostata torna `undefined`, che per Fabric vale quanto assente. Fosse
    // rimasta `true`, invece, l'elemento resterebbe immobile per sempre.
    const image = fake({ lockMovementX: false, hasControls: true, hoverCursor: "move" });
    for (let giro = 0; giro < 2; giro++) {
      restoreAfterPixelTool(freezeForPixelTool([image], apply), apply);
    }
    assert.equal(image.lockMovementX, false);
    assert.equal(image.hasControls, true);
    assert.equal(image.hoverCursor, "move");
    assert.ok(!image.lockMovementY, "mai impostata prima: non deve restare bloccata");
    assert.ok(!image.lockScalingX, "mai impostata prima: non deve restare bloccata");
    assert.ok(!image.lockRotation, "mai impostata prima: non deve restare bloccata");
  });

  it("foglio vuoto: non esplode e non ha niente da rimettere", () => {
    const frozen = freezeForPixelTool([], apply);
    assert.equal(frozen.length, 0);
    restoreAfterPixelTool(frozen, apply);
  });
});
