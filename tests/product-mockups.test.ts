import assert from "node:assert/strict";
import test from "node:test";

import {
  areaSize,
  areaTransform,
  fitDesign,
  fourthCorner,
  getMockup,
  PRODUCT_MOCKUPS,
} from "../src/features/editor/utils/product-mockups";

const AREA = { origin: { x: 10, y: 20 }, right: { x: 110, y: 20 }, down: { x: 10, y: 220 } };

test("il quarto angolo chiude il parallelogramma", () => {
  assert.deepEqual(fourthCorner(AREA), { x: 110, y: 220 });
});

test("il quarto angolo funziona anche su un'area inclinata", () => {
  const obliqua = { origin: { x: 0, y: 0 }, right: { x: 100, y: -20 }, down: { x: 0, y: 200 } };
  assert.deepEqual(fourthCorner(obliqua), { x: 100, y: 180 });
});

test("la matrice porta gli angoli dell'immagine sugli angoli dell'area", () => {
  const m = areaTransform(AREA, 200, 400);
  assert.ok(m);
  const [a, b, c, d, e, f] = m;
  const porta = (x: number, y: number) => ({ x: a * x + c * y + e, y: b * x + d * y + f });
  assert.deepEqual(porta(0, 0), { x: 10, y: 20 });
  assert.deepEqual(porta(200, 0), { x: 110, y: 20 });
  assert.deepEqual(porta(0, 400), { x: 10, y: 220 });
  // il quarto angolo cade dove deve, che è ciò che rende il parallelogramma esatto
  assert.deepEqual(porta(200, 400), { x: 110, y: 220 });
});

test("un'immagine di larghezza zero non produce NaN sparsi nella matrice", () => {
  // Senza il controllo, il canvas riceverebbe sei NaN e smetterebbe di
  // disegnare senza dire niente: il mockup uscirebbe vuoto e sembrerebbe rotto.
  assert.equal(areaTransform(AREA, 0, 400), null);
  assert.equal(areaTransform(AREA, 200, 0), null);
  assert.equal(areaTransform(AREA, Number.NaN, 400), null);
});

test("il disegno riempie l'area, non ci lascia un bordo vuoto", () => {
  // area 100x200, disegno 100x100 → serve la scala 2 (il lato lungo), non 1
  const { scale } = fitDesign(100, 200, 100, 100);
  assert.equal(scale, 2);
});

test("una sola scala sui due assi: una scritta schiacciata non è un'anteprima", () => {
  const r = fitDesign(300, 100, 100, 100);
  // ciò che avanza esce dai bordi, e lo spostamento lo centra
  assert.equal(r.scale, 3);
  assert.equal(r.dx, 0);
  assert.equal(r.dy, -100);
});

test("misure impossibili non mandano in errore né restituiscono NaN", () => {
  for (const r of [fitDesign(0, 0, 0, 0), fitDesign(100, 100, 0, 50), fitDesign(-5, 10, 10, 10)]) {
    assert.ok(Number.isFinite(r.scale) && Number.isFinite(r.dx) && Number.isFinite(r.dy));
  }
});

test("areaSize misura i due lati veri, anche inclinati", () => {
  const s = areaSize({ origin: { x: 0, y: 0 }, right: { x: 3, y: 4 }, down: { x: -8, y: 6 } });
  assert.equal(s.w, 5);
  assert.equal(s.h, 10);
});

test("ogni mockup del catalogo è coerente e utilizzabile", () => {
  assert.ok(PRODUCT_MOCKUPS.length >= 5, "meno di cinque non è un catalogo");
  const visti = new Set<string>();
  for (const m of PRODUCT_MOCKUPS) {
    assert.ok(!visti.has(m.id), `id duplicato: ${m.id}`);
    visti.add(m.id);
    assert.ok(m.width > 0 && m.height > 0, `${m.id}: senza misure`);
    assert.ok(m.shapes.length > 0, `${m.id}: nessuna sagoma da disegnare`);
    assert.ok(m.faces.length > 0, `${m.id}: nessuna area di stampa`);
    assert.ok(m.labelKey.startsWith("mockup."), `${m.id}: chiave di traduzione fuori spazio`);
    for (const faccia of m.faces) {
      const s = areaSize(faccia.area);
      assert.ok(s.w > 20 && s.h > 20, `${m.id}: area di stampa troppo piccola per stamparci`);
      // L'area deve stare DENTRO il prodotto: un'area che sborda stampa nel
      // vuoto, e il difetto si vede solo guardando il risultato finito.
      for (const p of [faccia.area.origin, faccia.area.right, faccia.area.down, fourthCorner(faccia.area)]) {
        assert.ok(
          p.x >= -1 && p.y >= -1 && p.x <= m.width + 1 && p.y <= m.height + 1,
          `${m.id}: l'area di stampa esce dal prodotto (${p.x},${p.y})`,
        );
      }
      assert.ok(faccia.shade >= 0 && faccia.shade <= 1, `${m.id}: ombra fuori scala`);
    }
  }
});

test("la scatola ha più di una faccia stampabile", () => {
  const box = getMockup("box");
  assert.ok(box);
  assert.ok(box.faces.length >= 2, "una scatola con una faccia sola non sembra una scatola");
});

test("getMockup non inventa prodotti che non esistono", () => {
  assert.equal(getMockup("astronave"), undefined);
  assert.equal(getMockup("tshirt")?.id, "tshirt");
});
