import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  estraiRighe,
  ocrARigheEditabili,
  posizioneDaOggetto,
  type RigaOcr,
} from "../src/features/editor/utils/slide-editabile";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 115 — LA DIAPOSITIVA TORNA MODIFICABILE: la conversione da OCR a
// textbox fabric è matematica pura, e qui si prova con dati finti (niente
// OCR vero, niente browser). Il flusso completo (image → OCR → textbox) lo
// copre la UI nel pannello proprietà.
// ─────────────────────────────────────────────────────────────────────────────

const rigaOcr = (
  testo: string,
  confidenza: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): RigaOcr => ({ testo, confidenza, x0, y0, x1, y1 });

describe("estraiRighe", () => {
  it("estrae le righe dalla gerarchia tesseract (blocks → lines)", () => {
    const blocks = [
      {
        paragraphs: [
          { lines: [
            { text: "Titolo slide", confidence: 90, bbox: { x0: 10, y0: 20, x1: 200, y1: 50 } },
            { text: "Primo punto", confidence: 85, bbox: { x0: 10, y0: 60, x1: 150, y1: 80 } },
          ]},
        ],
      },
      {
        paragraphs: [
          { lines: [
            { text: "Seconda sezione", confidence: 75, bbox: { x0: 10, y0: 100, x1: 180, y1: 125 } },
          ]},
        ],
      },
    ];
    const righe = estraiRighe(blocks);
    assert.equal(righe.length, 3);
    assert.equal(righe[0].testo, "Titolo slide");
    assert.equal(righe[1].testo, "Primo punto");
    assert.equal(righe[2].testo, "Seconda sezione");
  });

  it("salta righe vuote e senza bbox", () => {
    const blocks = [
      { paragraphs: [{ lines: [
        { text: "", confidence: 90, bbox: {} },
        { text: "ok", confidence: 80, bbox: { x0: 1, y0: 1, x1: 10, y1: 10 } },
      ]}]},
    ];
    assert.equal(estraiRighe(blocks).length, 1);
  });

  it("input vuoto o non valido: zero righe, nessun crash", () => {
    assert.deepEqual(estraiRighe([]), []);
    assert.deepEqual(estraiRighe(undefined), []);
    assert.deepEqual(estraiRighe(null), []);
  });
});

describe("ocrARigheEditabili", () => {
  const immagine = { left: 100, top: 50, width: 480, height: 270 };
  const rasterW = 960;
  const rasterH = 540;

  it("scala le coordinate dal raster al foglio", () => {
    // bbox a (100, 50) sul raster 960×540 → sul foglio: 100 * 480/960 + 100
    const righe = [rigaOcr("Titolo", 90, 100, 50, 300, 80)];
    const [r] = ocrARigheEditabili(righe, rasterW, rasterH, immagine);
    assert.equal(r.testo, "Titolo");
    // scalaX = 480/960 = 0.5
    assert.ok(Math.abs(r.left - (100 + 100 * 0.5)) < 1, `left ${r.left}`);
    assert.ok(Math.abs(r.top - (50 + 50 * 0.5)) < 1, `top ${r.top}`);
  });

  it("filtra per confidenza: sotto 60 non passa", () => {
    const righe = [
      rigaOcr("chiara", 85, 10, 10, 100, 30),
      rigaOcr("inventata", 40, 10, 50, 100, 70),
    ];
    const out = ocrARigheEditabili(righe, 960, 540, { left: 0, top: 0, width: 960, height: 540 });
    assert.equal(out.length, 1);
    assert.equal(out[0].testo, "chiara");
  });

  it("dimensione font proporzionata all'altezza della riga", () => {
    const righe = [rigaOcr("Titolo grande", 85, 0, 0, 400, 60)];
    const out = ocrARigheEditabili(righe, 960, 540, { left: 0, top: 0, width: 960, height: 540 });
    assert.ok(out[0].fontSize > 20, `fontSize troppo piccolo: ${out[0].fontSize}`);
  });
});

describe("posizioneDaOggetto", () => {
  it("estrae left/top/width/height scalati da un oggetto fabric", () => {
    const obj = { left: 50, top: 25, width: 200, height: 100, scaleX: 2, scaleY: 1.5 };
    const pos = posizioneDaOggetto(obj);
    assert.equal(pos.left, 50);
    assert.equal(pos.top, 25);
    assert.equal(pos.width, 400);
    assert.equal(pos.height, 150);
  });
});
