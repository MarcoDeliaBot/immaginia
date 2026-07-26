import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  eraseSelection,
  keepSelection,
  magicWandSelect,
  toleranceToThreshold,
} from "../src/features/editor/utils/magic-wand";

/** Costruisce un'immagine da una mappa di caratteri: si legge come un disegno. */
const image = (rows: string[], palette: Record<string, [number, number, number, number]>) => {
  const height = rows.length;
  const width = rows[0].length;
  const data = new Uint8ClampedArray(width * height * 4);
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const [r, g, b, a] = palette[ch];
      const p = (y * width + x) * 4;
      data[p] = r;
      data[p + 1] = g;
      data[p + 2] = b;
      data[p + 3] = a;
    });
  });
  return { data, width, height };
};

const P = {
  B: [255, 255, 255, 255] as [number, number, number, number], // bianco
  N: [0, 0, 0, 255] as [number, number, number, number], // nero
  b: [250, 250, 250, 255] as [number, number, number, number], // bianco sporco
  T: [0, 0, 0, 0] as [number, number, number, number], // trasparente
};

describe("bacchetta magica — selezione collegata", () => {
  const { data, width, height } = image(
    [
      "BBBBB",
      "BNNNB",
      "BNNNB",
      "BBBBB",
    ],
    P,
  );

  it("cliccando sul bordo prende la cornice bianca, non il centro nero", () => {
    const out = magicWandSelect(data, { width, height, x: 0, y: 0, tolerance: 10 });
    assert.equal(out.selected, 20 - 6); // 20 pixel, 6 neri
    assert.equal(out.mask[0], 255);
    assert.equal(out.mask[1 * width + 1], 0); // un nero non è entrato
  });

  it("cliccando sul nero prende solo il nero", () => {
    const out = magicWandSelect(data, { width, height, x: 2, y: 1, tolerance: 10 });
    assert.equal(out.selected, 6);
    assert.deepEqual(out.bounds, { x: 1, y: 1, w: 3, h: 2 });
  });

  it("il riquadro contiene esattamente la selezione", () => {
    const out = magicWandSelect(data, { width, height, x: 0, y: 0, tolerance: 10 });
    assert.deepEqual(out.bounds, { x: 0, y: 0, w: 5, h: 4 });
  });
});

describe("collegata contro sparsa", () => {
  // Due macchie bianche separate da una barra nera.
  const { data, width, height } = image(["BBNBB", "BBNBB"], P);

  it("collegata: prende solo la macchia cliccata", () => {
    const out = magicWandSelect(data, { width, height, x: 0, y: 0, tolerance: 10 });
    assert.equal(out.selected, 4);
    assert.equal(out.mask[3], 0, "la macchia di destra NON deve entrare");
  });

  it("sparsa: prende tutto il bianco, ovunque sia", () => {
    const out = magicWandSelect(data, {
      width,
      height,
      x: 0,
      y: 0,
      tolerance: 10,
      contiguous: false,
    });
    assert.equal(out.selected, 8);
    assert.equal(out.mask[3], 255);
  });
});

describe("tolleranza", () => {
  const { data, width, height } = image(["Bb", "bB"], P); // bianco e bianco sporco

  it("a zero prende solo il colore identico", () => {
    const out = magicWandSelect(data, { width, height, x: 0, y: 0, tolerance: 0 });
    assert.equal(out.selected, 1);
  });

  it("alzandola, il quasi-uguale entra", () => {
    const out = magicWandSelect(data, { width, height, x: 0, y: 0, tolerance: 5 });
    assert.equal(out.selected, 4);
  });

  it("la scala è monotona e limitata agli estremi", () => {
    assert.equal(toleranceToThreshold(0), 0);
    assert.ok(toleranceToThreshold(50) < toleranceToThreshold(100));
    // Fuori scala non esplode: si taglia.
    assert.equal(toleranceToThreshold(-40), toleranceToThreshold(0));
    assert.equal(toleranceToThreshold(999), toleranceToThreshold(100));
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Il difetto classico della bacchetta: confrontare ogni pixel col PRECEDENTE
// invece che con quello cliccato. Su un gradiente la selezione «scivola» e si
// mangia tutta l'immagine — si parte dal cielo e si finisce col prato.
// ─────────────────────────────────────────────────────────────────────────────
describe("un gradiente non fa scivolare la selezione", () => {
  const width = 40;
  const height = 1;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let x = 0; x < width; x++) {
    const v = Math.round((x / (width - 1)) * 255); // da 0 a 255, un passo per pixel
    const p = x * 4;
    data[p] = v;
    data[p + 1] = v;
    data[p + 2] = v;
    data[p + 3] = 255;
  }

  it("con tolleranza bassa si ferma vicino al punto cliccato", () => {
    const out = magicWandSelect(data, { width, height, x: 0, y: 0, tolerance: 10 });
    assert.ok(out.selected < width / 2, `presi ${out.selected} di ${width}`);
    assert.equal(out.mask[width - 1], 0, "l'altro capo del gradiente NON deve entrare");
  });

  it("con tolleranza massima prende tutto, come deve", () => {
    const out = magicWandSelect(data, { width, height, x: 0, y: 0, tolerance: 100 });
    assert.equal(out.selected, width);
  });
});

describe("trasparenza", () => {
  const { data, width, height } = image(["TT", "NN"], P);

  it("due pixel invisibili sono uguali, qualunque colore abbiano sotto", () => {
    const out = magicWandSelect(data, { width, height, x: 0, y: 0, tolerance: 0 });
    assert.equal(out.selected, 2);
  });
});

describe("robustezza", () => {
  const { data, width, height } = image(["BB", "BB"], P);

  it("un clic fuori dall'immagine non seleziona niente e non lancia", () => {
    for (const [x, y] of [[-1, 0], [0, -1], [2, 0], [0, 2]]) {
      const out = magicWandSelect(data, { width, height, x, y, tolerance: 50 });
      assert.equal(out.selected, 0);
      assert.equal(out.bounds, null);
    }
  });

  it("dati troncati non fanno esplodere niente", () => {
    const out = magicWandSelect(new Uint8ClampedArray(4), {
      width: 10,
      height: 10,
      x: 0,
      y: 0,
      tolerance: 50,
    });
    assert.equal(out.selected, 0);
  });

  it("un'immagine grande non manda in overflow lo stack", () => {
    // 600×600 = 360.000 pixel tutti uguali: con la ricorsione il browser
    // chiuderebbe la scheda. È il motivo per cui la visita è in ampiezza.
    const w = 600;
    const h = 600;
    const big = new Uint8ClampedArray(w * h * 4).fill(255);
    const out = magicWandSelect(big, { width: w, height: h, x: 0, y: 0, tolerance: 5 });
    assert.equal(out.selected, w * h);
  });
});

describe("applicazione della selezione", () => {
  const { data, width, height } = image(["BN"], P);
  const sel = magicWandSelect(data, { width, height, x: 0, y: 0, tolerance: 10 });

  it("cancella i pixel scelti e lascia gli altri", () => {
    const out = eraseSelection(data, sel.mask);
    assert.equal(out[3], 0, "il bianco selezionato diventa trasparente");
    assert.equal(out[7], 255, "il nero resta");
  });

  it("«tieni solo questo» fa l'opposto", () => {
    const out = keepSelection(data, sel.mask);
    assert.equal(out[3], 255);
    assert.equal(out[7], 0);
  });

  it("la sorgente non viene toccata: l'annulla deve poter tornare indietro", () => {
    const before = Array.from(data);
    eraseSelection(data, sel.mask);
    keepSelection(data, sel.mask);
    assert.deepEqual(Array.from(data), before);
  });
});
