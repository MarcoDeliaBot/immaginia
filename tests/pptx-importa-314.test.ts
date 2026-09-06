import assert from "node:assert/strict";
import test from "node:test";

import { JSDOM } from "jsdom";

import {
  dimensioniImmagine,
  importaPptx,
  slideAPaginaJson,
} from "../src/features/editor/utils/pptx-import";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 115 — L'ALTRO VERSO DEL PPTX, PROVATO CON UN FILE VERO.
//
// Il file di prova NON è un finto: viene costruito con pptxgenjs (la STESSA
// libreria dell'export — nessuna seconda libreria OOXML) e poi letto dal
// l'importer, che deve riconoscere testo, forme semplici, immagini e CONTARE
// ciò che non sa convertire. DOMParser non esiste in node: lo dà jsdom, come
// già fa il test del tema admin. Lo scarso JSON prodotto viene aperto e le
// pagine risultanti devono avere gli oggetti attesi, sul foglio scalato.
// ─────────────────────────────────────────────────────────────────────────────

// PNG 1×1 legittimo (header IHDR che `dimensioniImmagine` sa leggere)
const PNG_1PX =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

test("dimensioniImmagine legge l'header di un PNG da un byte", () => {
  const dati = Uint8Array.from(atob(PNG_1PX), (c) => c.charCodeAt(0));
  assert.deepEqual(dimensioniImmagine(dati), { w: 1, h: 1 });
  assert.equal(dimensioniImmagine(new Uint8Array(10)), null);
});

test("un .pptx di 3 slide entra come 3 slide: testo, forme, immagini e scarti contati", async () => {
  // DOMParser per il percorso XML (nel browser è nativo)
  const dom = new JSDOM("<!doctype html><html><body></body></html>");
  const globale = globalThis as unknown as { DOMParser?: typeof DOMParser };
  const parserPrecedente = globale.DOMParser;
  globale.DOMParser = dom.window.DOMParser;

  try {
    const PptxGenJS = (await import("pptxgenjs")).default;
    const pptx = new PptxGenJS();

    // slide 1: titolo + rettangolo + ellisse
    const s1 = pptx.addSlide();
    s1.addText("Benvenuti", {
      x: 1, y: 0.5, w: 4, h: 1, fontSize: 32, color: "363636", bold: true,
    });
    s1.addShape(pptx.ShapeType.rect, { x: 1, y: 2, w: 2, h: 1, fill: { color: "CC0000" } });
    s1.addShape(pptx.ShapeType.ellipse, { x: 4, y: 2, w: 1.5, h: 1.5, fill: { color: "3366CC" } });

    // slide 2: testo + immagine raster
    const s2 = pptx.addSlide();
    s2.addText("Seconda pagina", { x: 0.5, y: 0.5, w: 5, h: 0.8, fontSize: 24 });
    s2.addImage({ data: `image/png;base64,${PNG_1PX}`, x: 2, y: 2, w: 1, h: 1 });

    // slide 3: una TABELLA — elemento che la tranche dichiara di non convertire
    const s3 = pptx.addSlide();
    s3.addText("Tabella non convertibile", { x: 0.5, y: 0.5, w: 4, h: 0.6 });
    s3.addTable([[{ text: "a", options: {} }]], { x: 1, y: 2, w: 3 });

    const buffer = (await pptx.write({ outputType: "nodebuffer" })) as Buffer;

    const esito = await importaPptx(new Uint8Array(buffer));
    assert.equal(esito.slide.length, 3, "tre slide devono entrare");
    assert.equal(esito.slide[0].larghezzaPx, 960, "layout 16:9 di pptxgenjs = 10in × 96dpi");
    assert.equal(esito.slide[0].altezzaPx, 540);

    // ── slide 1: il testo è testo, le forme sono forme con il loro colore
    const s1o = esito.slide[0].oggetti;
    const titolo = s1o.find((o) => o.tipo === "testo");
    assert.ok(titolo && titolo.testo === "Benvenuti");
    assert.equal(titolo.grassetto, true);
    assert.equal(titolo.colore, "#363636");
    assert.equal(titolo.x, 96, "1 pollice = 96 pixel");
    const rettangoli = s1o.filter((o) => o.tipo === "forma" && o.forma === "rettangolo");
    assert.equal(rettangoli.length, 1);
    assert.equal(rettangoli[0].riempimento, "#cc0000");
    assert.ok(s1o.some((o) => o.forma === "ellisse" && o.riempimento === "#3366cc"));

    // ── slide 2: l'immagine entra con il suo data URL
    const immagine = esito.slide[1].oggetti.find((o) => o.tipo === "immagine");
    assert.ok(immagine, "l'immagine della slide 2 deve arrivare");
    assert.ok(immagine.src, "l'immagine deve portare il suo src");
    assert.ok(immagine.src.startsWith("data:image/png;base64,"));
    assert.ok(immagine.src.includes(PNG_1PX.slice(0, 20)));

    // ── la tabella della slide 3 è SCARTATA E CONTATA, non silenziosa
    assert.equal(esito.slide[2].scartati, 1);
    assert.ok(esito.scartati >= 1);
    assert.ok(esito.avvisi.some((a) => a.includes("non supportati")));

    // ── la conversione a pagina: oggetti sul foglio 1920×1080, clip in testa
    const json = await slideAPaginaJson(esito.slide[0], 1920, 1080);
    const pagina = JSON.parse(json) as { objects: Record<string, unknown>[] };
    const clip = pagina.objects[0];
    assert.equal(clip.name, "clip");
    assert.equal(clip.width, 1920);
    const testoPagina = pagina.objects.find((o) => o.type === "textbox") as Record<string, unknown>;
    assert.equal(testoPagina.text, "Benvenuti");
    // scala = min(1920/960, 1080/540) = 2 → corpo 43px ≈ 86px sul foglio
    assert.equal(testoPagina.fontSize, Math.round(43 * 2));
    assert.equal(testoPagina.fontWeight, "bold");
  } finally {
    globale.DOMParser = parserPrecedente;
  }
});
