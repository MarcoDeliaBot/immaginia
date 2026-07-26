import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  canBeMask,
  canReceiveMask,
  checkMask,
  defaultMaskBounds,
  maskStateOf,
  MASK_DEFAULT_RATIO,
} from "../src/features/editor/utils/layer-mask";

describe("la maschera che nasce da sola", () => {
  const box = { left: 100, top: 50, width: 400, height: 200 };

  it("è centrata sul livello", () => {
    const mask = defaultMaskBounds(box);
    assert.equal(mask.left + mask.width / 2, box.left + box.width / 2);
    assert.equal(mask.top + mask.height / 2, box.top + box.height / 2);
  });

  it("è più piccola: una che copre tutto sembrerebbe non aver fatto niente", () => {
    const mask = defaultMaskBounds(box);
    assert.ok(mask.width < box.width && mask.height < box.height);
    assert.equal(mask.width, box.width * MASK_DEFAULT_RATIO);
  });

  it("resta dentro il livello su tutti e quattro i lati", () => {
    const mask = defaultMaskBounds(box);
    assert.ok(mask.left >= box.left);
    assert.ok(mask.top >= box.top);
    assert.ok(mask.left + mask.width <= box.left + box.width);
    assert.ok(mask.top + mask.height <= box.top + box.height);
  });

  it("un rapporto assurdo non produce una maschera di larghezza zero", () => {
    // Larghezza zero significa livello interamente nascosto e nessun modo di
    // riafferrare la maschera per riaprirla: un vicolo cieco.
    for (const ratio of [0, -3, Number.NaN]) {
      const mask = defaultMaskBounds(box, ratio);
      assert.ok(mask.width >= 1 && mask.height >= 1, `rapporto ${ratio}`);
    }
  });

  it("un livello sottilissimo resta afferrabile", () => {
    const mask = defaultMaskBounds({ left: 0, top: 0, width: 2, height: 900 });
    assert.ok(mask.width >= 1);
  });
});

describe("che cosa può fare da maschera", () => {
  it("forme e tracciati sì", () => {
    for (const type of ["rect", "circle", "ellipse", "path", "polygon", "group"]) {
      assert.equal(canBeMask({ type }), true, type);
    }
  });

  it("un'immagine no: userebbe il suo rettangolo e sembrerebbe rotta", () => {
    assert.equal(canBeMask({ type: "image" }), false);
  });

  it("il testo no: le lettere come ritaglio sono un altro effetto", () => {
    assert.equal(canBeMask({ type: "textbox" }), false);
    assert.equal(canBeMask({ type: "i-text" }), false);
  });

  it("una cornice porta-foto no: sarebbero due ritagli sullo stesso oggetto", () => {
    assert.equal(canBeMask({ type: "rect", isFrame: true }), false);
  });

  it("niente selezionato no", () => {
    assert.equal(canBeMask(null), false);
    assert.equal(canBeMask({}), false);
  });
});

describe("chi può ricevere una maschera", () => {
  it("un'immagine, una forma, un gruppo sì", () => {
    for (const type of ["image", "rect", "group", "textbox"]) {
      assert.equal(canReceiveMask({ type }), true, type);
    }
  });

  it("uno bloccato no: il blocco è una decisione dell'utente", () => {
    assert.equal(canReceiveMask({ type: "image", locked: true }), false);
  });

  it("una selezione multipla no: la maschera sta su un livello solo", () => {
    assert.equal(canReceiveMask({ type: "activeSelection" }), false);
  });
});

describe("il controllo dice sempre PERCHÉ", () => {
  it("forma su immagine: si può", () => {
    assert.deepEqual(
      checkMask({ type: "rect", id: "a" }, { type: "image", id: "b" }),
      { ok: true },
    );
  });

  it("se stesso: si ritaglierebbe con sé e resterebbe una maschera invisibile", () => {
    const esito = checkMask({ type: "rect", id: "a" }, { type: "rect", id: "a" });
    assert.deepEqual(esito, { ok: false, motivo: "e-se-stesso" });
  });

  it("due immagini: manca la forma", () => {
    assert.deepEqual(
      checkMask({ type: "image", id: "a" }, { type: "image", id: "b" }),
      { ok: false, motivo: "serve-una-forma" },
    );
  });

  it("forma su livello bloccato: il livello non è adatto", () => {
    assert.deepEqual(
      checkMask({ type: "rect", id: "a" }, { type: "image", id: "b", locked: true }),
      { ok: false, motivo: "livello-non-adatto" },
    );
  });

  it("niente selezionato: lo dice, invece di non fare niente", () => {
    assert.deepEqual(checkMask(null, null), { ok: false, motivo: "niente-selezione" });
    assert.deepEqual(
      checkMask({ type: "rect" }, null),
      { ok: false, motivo: "niente-selezione" },
    );
  });
});

describe("lo stato del livello", () => {
  it("senza maschera", () => {
    assert.equal(maskStateOf({}), "senza");
    assert.equal(maskStateOf(null), "senza");
  });

  it("mascherato", () => {
    assert.equal(maskStateOf({ clipPath: {} }), "mascherato");
  });

  it("in modifica vince sul resto: in quel momento il livello si vede intero", () => {
    // Se dicesse «mascherato» mentre la sagoma è tornata sul foglio, l'utente
    // vedrebbe il livello completo e un'etichetta che dice il contrario.
    assert.equal(maskStateOf({ maskEditing: true }), "in-modifica");
    assert.equal(maskStateOf({ clipPath: {}, maskEditing: true }), "in-modifica");
  });
});
