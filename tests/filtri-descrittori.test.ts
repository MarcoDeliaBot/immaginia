import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { descrittore, descrittoriDa } from "../src/features/editor/utils/filtri-descrittori";

// ─────────────────────────────────────────────────────────────────────────────
// L'ESTRAZIONE DEI DESCRITTORI E' FEDELE — E ONESTA SUGLI IGNOTI (voce 95).
//
// ⚠️ IL PUNTO CHE L'AUDIT HA CHIESTO: un filtro NON-NEUTRO che non sappiamo
// riprodurre NON si salta in silenzio. Saltarlo darebbe un'immagine diversa da
// Fabric, senza quel filtro, e nessuno lo direbbe. Deve SOLLEVARE, cosi' diventa
// uno stato di errore invece di un risultato sbagliato dichiarato giusto.
//
// I filtri qui sono oggetti finti con la sola forma che l'estrattore legge
// (`type`, i parametri, `isNeutralState`): non serve Fabric per provare la
// logica di smistamento e la guardia sugli ignoti.
// ─────────────────────────────────────────────────────────────────────────────

describe("filtri-descrittori: smistamento fedele", () => {
  it("Convolute → matrice e opaque letti dall'istanza", () => {
    const d = descrittore({ type: "Convolute", matrix: [0, -1, 0, -1, 5, -1, 0, -1, 0], opaque: false });
    assert.deepEqual(d, { k: "convolute", matrix: [0, -1, 0, -1, 5, -1, 0, -1, 0], opaque: false });
  });

  it("una sottoclasse ColorMatrix → matrice e colorsOnly letti dall'istanza", () => {
    const m = [0.393, 0.769, 0.189, 0, 0, 0.349, 0.686, 0.168, 0, 0, 0.272, 0.534, 0.131, 0, 0, 0, 0, 0, 1, 0];
    const d = descrittore({ type: "Sepia", matrix: m, colorsOnly: true });
    assert.deepEqual(d, { k: "colorMatrix", m, colorsOnly: true });
  });

  it("Pixelate → blocksize", () => {
    assert.deepEqual(descrittore({ type: "Pixelate", blocksize: 8 }), { k: "pixelate", blocksize: 8 });
  });
});

describe("filtri-descrittori: onesta' sugli ignoti e sui neutri", () => {
  it("un tipo NON supportato SOLLEVA (non si salta in silenzio)", () => {
    assert.throws(
      () => descrittore({ type: "Resize", scaleX: 0.5, scaleY: 0.5 }),
      /non supportato fuori dal thread: Resize/,
    );
  });

  it("descrittoriDa SALTA i neutri e TIENE i non-neutri", () => {
    const image = {
      filters: [
        { type: "Brightness", brightness: 0.3, isNeutralState: () => false },
        { type: "Contrast", contrast: 0, isNeutralState: () => true }, // neutro → saltato
      ],
    };
    assert.deepEqual(descrittoriDa(image), [{ k: "brightness", brightness: 0.3 }]);
  });

  it("descrittoriDa SOLLEVA se un filtro NON-NEUTRO e' ignoto (niente risultato parziale)", () => {
    const image = {
      filters: [
        { type: "Brightness", brightness: 0.3, isNeutralState: () => false },
        { type: "Resize", scaleX: 0.5, isNeutralState: () => false }, // ignoto e non-neutro
      ],
    };
    assert.throws(() => descrittoriDa(image), /non supportato fuori dal thread: Resize/);
  });

  it("un Resize NEUTRO (scala 1) invece si salta, come farebbe Fabric", () => {
    const image = {
      filters: [{ type: "Resize", scaleX: 1, scaleY: 1, isNeutralState: () => true }],
    };
    assert.deepEqual(descrittoriDa(image), []);
  });
});
