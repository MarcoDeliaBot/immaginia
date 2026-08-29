import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  COLORI_PRESET,
  PRESET_VECTORIZZA,
  traccia,
} from "../src/lib/vectorizza";

// ─────────────────────────────────────────────────────────────────────────────
// IL MOTORE DI TRACCIAMENTO (censimento bucket 1). La promessa da provare non
// e` «la funzione non lancia»: e` che pixel veri escano con tracciati veri —
// e che i tre preset siano DAVVERO tre calibrature diverse (il logo deve
// quantizzare meno colori della foto: se i numeri nei commenti mentissero,
// l'utente sceglierebbe stili identici con tre nomi diversi).
// Il motore e` puro: gira in node senza tela ne` DOM, quindi la prova qui
// sotto traccia PIXEL VERI, non mock.
// ─────────────────────────────────────────────────────────────────────────────

/** Un'immagine 4×4: meta` rossa, meta` blu, righe opache. */
const dama = (w = 4, h = 4) => {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      data[i] = x < w / 2 ? 255 : 0;
      data[i + 1] = 0;
      data[i + 2] = x < w / 2 ? 0 : 255;
      data[i + 3] = 255;
    }
  return { width: w, height: h, data };
};

/** Una sfumatura 64×8: abbastanza grande che il pre-blur del preset foto non
 *  la appiattisca (su una riga 1px di altezza il blur radius 2 la spalma in
 *  un colore solo — difetto dell'immagine di prova, non del preset). */
const sfumatura = () => {
  const w = 64, h = 8;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      data[i] = x * 4;
      data[i + 1] = 255 - x * 4;
      data[i + 2] = (x * 13 + y * 29) % 256;
      data[i + 3] = 255;
    }
  return { width: w, height: h, data };
};

describe("vectorizza — i preset sono tre calibrature", () => {
  it("i tre stili esistono e dichiarano colori crescenti", () => {
    assert.deepEqual([...PRESET_VECTORIZZA], ["logo", "disegno", "foto"]);
    assert.ok(COLORI_PRESET.logo < COLORI_PRESET.disegno);
    assert.ok(COLORI_PRESET.disegno < COLORI_PRESET.foto);
  });

  it("su una sfumatura il logo quantizza MENO colori della foto", () => {
    const conta = (svg: string) => new Set(svg.match(/rgb\([^)]*\)/g)).size;
    const logo = conta(traccia(sfumatura(), "logo"));
    const foto = conta(traccia(sfumatura(), "foto"));
    assert.ok(logo <= COLORI_PRESET.logo + 2, `logo usa ${logo} colori`);
    assert.ok(foto > logo, `la foto ne usa ${foto}, il logo ${logo}`);
  });
});

describe("vectorizza — il tracciamento e` vero", () => {
  it("pixel rosso/blu diventano un SVG con tracciati e viewBox", () => {
    const svg = traccia(dama(), "disegno");
    assert.ok(svg.includes("<path"), "ci sono tracciati");
    assert.ok(svg.includes("viewBox"), "il viewBox rende l'SVG scalabile");
    assert.ok(svg.includes("rgb(255,0,0)"), "il rosso e` dentro");
    assert.ok(svg.includes("rgb(0,0,255)"), "il blu e` dentro");
  });

  it("un'immagine tutta trasparente viene RIFIUTATA, non diventa un fantasma", () => {
    const w = 4, h = 4;
    const data = new Uint8ClampedArray(w * h * 4); // alpha 0 ovunque
    assert.throws(
      () => traccia({ width: w, height: h, data }, "disegno"),
      /immagine-senza-pixel-visibili/,
    );
  });

  it("la trasparenza parziale non e` un difetto: i pixel visibili vincono", () => {
    const w = 2, h = 2;
    const data = new Uint8ClampedArray(w * h * 4);
    // primo pixel trasparente, gli altri verdi
    for (let p = 1; p < 4; p++) {
      data[p * 4] = 0;
      data[p * 4 + 1] = 200;
      data[p * 4 + 2] = 0;
      data[p * 4 + 3] = 255;
    }
    const svg = traccia({ width: w, height: h, data }, "logo");
    assert.ok(svg.includes("<path"), "il visibile genera tracciati");
  });
});
