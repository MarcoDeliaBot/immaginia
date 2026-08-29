import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { estraiColoriDominanti } from "../src/lib/palette-immagine";

// ─────────────────────────────────────────────────────────────────────────────
// L'ESTRAZIONE DEI DOMINANTI (censimento bucket 1). Pixel sintetici con una
// verita` nota: se su un'immagine costruita a mano la palette sbaglia, la
// colpa e` del quantizzatore, non della foto.
// ─────────────────────────────────────────────────────────────────────────────

/** Immagine 24×24: tre quadri pieni — rosso, verde, blu (8 pixel per canale). */
const treColori = () => {
  const w = 24, h = 24;
  const data = new Uint8ClampedArray(w * h * 4);
  const colori: [number, number, number][] = [
    [220, 40, 40],
    [30, 180, 60],
    [40, 60, 220],
  ];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const [r, g, b] = colori[Math.floor(x / 8)];
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  return { width: w, height: h, data };
};

describe("palette-immagine — l'estrazione dei dominanti", () => {
  it("i tre colori veri tornano, approssimati ma riconoscibili", () => {
    const estratti = estraiColoriDominanti(treColori());
    assert.ok(estratti.length >= 3, `estratti ${estratti.length} colori`);
    const tutti = estratti.join(" ");
    assert.ok(/#(d|c|e)/.test(tutti), `un rosso chiaro c'e: ${tutti}`);
    // il verde e` il solo con canale verde dominante
    const verde = estratti.find((c) => parseInt(c.slice(3, 5), 16) > parseInt(c.slice(5, 7), 16));
    assert.ok(verde, `c'e un verde: ${tutti}`);
  });

  it("i pixel trasparenti non votano: un'immagine di buchi non da' colori", () => {
    const w = 8, h = 8;
    const data = new Uint8ClampedArray(w * h * 4); // alpha 0
    data[0 + 3] = 0;
    assert.deepEqual(estraiColoriDominanti({ width: w, height: h, data }), []);
  });

  it("chiede cinque e non restituisce dopioni quasi identici", () => {
    const w = 40, h = 40;
    const data = new Uint8ClampedArray(w * h * 4);
    // fondo blu con righe quasi-uguali: i dopioni devono collassare in uno
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        data[i] = y < 20 ? 20 : 26;
        data[i + 1] = 60;
        data[i + 2] = 200;
        data[i + 3] = 255;
      }
    const estratti = estraiColoriDominanti({ width: w, height: h, data }, 5);
    assert.ok(estratti.length <= 2, `i quasi-dopioni collassano (${estratti.join(", ")})`);
  });
});
