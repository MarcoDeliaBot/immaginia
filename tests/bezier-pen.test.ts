import assert from "node:assert/strict";
import test from "node:test";

import {
  canCommit,
  closesPath,
  handlesOf,
  isCorner,
  isDrag,
  moveNode,
  nodeAt,
  pathData,
  penBounds,
  removeNode,
  toggleNodeKind,
  type PenNode,
} from "../src/features/editor/utils/bezier-pen";

const angolo = (x: number, y: number): PenNode => ({ x, y });
const morbido = (x: number, y: number, hx: number, hy: number): PenNode => ({ x, y, hx, hy });

test("un punto solo non è un tracciato: stringa vuota, non una riga fantasma", () => {
  assert.equal(pathData([angolo(10, 10)], false), "");
  assert.equal(pathData([], false), "");
});

test("due punti d'angolo danno L, non una cubica degenere", () => {
  const d = pathData([angolo(0, 0), angolo(10, 20)], false);
  assert.equal(d, "M 0 0 L 10 20");
  assert.ok(!d.includes("C"), "una C qui triplicherebbe i numeri salvati per niente");
});

test("un punto morbido produce una cubica con i controlli giusti", () => {
  // maniglia (5,0) su (0,0) → controllo uscente (5,0); l'entrante di (20,0) con
  // maniglia (5,0) è il RIFLESSO, quindi (15,0).
  const d = pathData([morbido(0, 0, 5, 0), morbido(20, 0, 5, 0)], false);
  assert.equal(d, "M 0 0 C 5 0 15 0 20 0");
});

test("la maniglia in entrata è il riflesso di quella in uscita", () => {
  const h = handlesOf(morbido(10, 10, 4, -2));
  assert.deepEqual(h.out, { x: 14, y: 8 });
  assert.deepEqual(h.in, { x: 6, y: 12 });
});

test("su un punto d'angolo le due maniglie coincidono con l'ancora", () => {
  const h = handlesOf(angolo(7, 9));
  assert.deepEqual(h.in, { x: 7, y: 9 });
  assert.deepEqual(h.out, { x: 7, y: 9 });
});

test("zero è una maniglia vera, non un punto d'angolo", () => {
  // Il difetto classico: `if (!node.hx)` tratterebbe 0 come «assente» e
  // trasformerebbe di nascosto un punto morbido in uno spigolo.
  assert.equal(isCorner({ x: 1, y: 1, hx: 0, hy: 0 }), false);
  assert.equal(isCorner({ x: 1, y: 1 }), true);
});

test("chiudere aggiunge il segmento di ritorno e la Z", () => {
  const d = pathData([angolo(0, 0), angolo(10, 0), angolo(10, 10)], true);
  assert.equal(d, "M 0 0 L 10 0 L 10 10 L 0 0 Z");
});

test("non si chiude con meno di tre punti: un segmento riempito non ha area", () => {
  assert.equal(closesPath([angolo(0, 0), angolo(5, 5)], { x: 0, y: 0 }), false);
  assert.equal(closesPath([angolo(0, 0), angolo(9, 0), angolo(9, 9)], { x: 2, y: 2 }), true);
  assert.equal(closesPath([angolo(0, 0), angolo(9, 0), angolo(9, 9)], { x: 40, y: 40 }), false);
});

test("chiedere di chiudere un tracciato di due punti non produce comunque la Z", () => {
  const d = pathData([angolo(0, 0), angolo(10, 0)], true);
  assert.equal(d, "M 0 0 L 10 0");
});

test("un trascinamento breve è la mano che trema, non un punto morbido", () => {
  assert.equal(isDrag({ x: 0, y: 0 }, { x: 2, y: 1 }), false);
  assert.equal(isDrag({ x: 0, y: 0 }, { x: 12, y: 0 }), true);
});

test("il rettangolo comprende le maniglie, perché la curva può uscirne", () => {
  // Ancore fra 0 e 10, ma la maniglia arriva a 30: un riquadro fermo a 10
  // taglierebbe il disegno.
  const b = penBounds([morbido(0, 0, 30, 0), angolo(10, 10)]);
  assert.equal(b.left, -30);
  assert.equal(b.top, 0);
  assert.equal(b.width, 60);
  assert.equal(b.height, 10);
});

test("il rettangolo di zero punti non manda in errore né produce NaN", () => {
  const b = penBounds([]);
  assert.deepEqual(b, { left: 0, top: 0, width: 0, height: 0 });
});

test("nodeAt guarda dall'ultimo: sopra c'è quello aggiunto dopo", () => {
  const nodi = [angolo(10, 10), angolo(11, 11)];
  assert.equal(nodeAt(nodi, { x: 10, y: 10 }), 1);
  assert.equal(nodeAt(nodi, { x: 200, y: 200 }), null);
});

test("spostare un punto si porta dietro le maniglie", () => {
  const nodi = [morbido(0, 0, 5, 5)];
  const dopo = moveNode(nodi, 0, { x: 100, y: 100 });
  assert.deepEqual(dopo[0], { x: 100, y: 100, hx: 5, hy: 5 });
});

test("da angolo a morbido la maniglia nasce lungo la tangente, non a zero", () => {
  const nodi = [angolo(0, 0), angolo(10, 0), angolo(20, 0)];
  const dopo = toggleNodeKind(nodi, 1);
  assert.equal(isCorner(dopo[1]), false);
  assert.equal(dopo[1].hx, 5); // (20-0)/4
  assert.equal(dopo[1].hy, 0);
});

test("una tangente nulla non produce un morbido indistinguibile da un angolo", () => {
  const nodi = [angolo(5, 5), angolo(10, 0), angolo(5, 5)];
  const dopo = toggleNodeKind(nodi, 1);
  assert.equal(isCorner(dopo[1]), false);
  assert.ok(Math.hypot(dopo[1].hx!, dopo[1].hy!) > 1, "una maniglia a zero non si afferra");
});

test("da morbido torna angolo, e le maniglie spariscono davvero", () => {
  const dopo = toggleNodeKind([morbido(0, 0, 9, 9)], 0);
  assert.equal(isCorner(dopo[0]), true);
  assert.equal(dopo[0].hx, undefined);
});

test("togliere un punto non tocca gli altri", () => {
  const dopo = removeNode([angolo(0, 0), angolo(1, 1), angolo(2, 2)], 1);
  assert.deepEqual(dopo, [angolo(0, 0), angolo(2, 2)]);
});

test("un tracciato senza misura non diventa un oggetto sul foglio", () => {
  // Due punti sovrapposti: `d` esiste, ma l'oggetto sarebbe invisibile e
  // impossibile da afferrare — e comparirebbe lo stesso nel pannello Livelli.
  assert.equal(canCommit([angolo(5, 5), angolo(5, 5)], false), false);
  assert.equal(canCommit([angolo(5, 5)], false), false);
  assert.equal(canCommit([angolo(0, 0), angolo(40, 0)], false), true);
});

test("i numeri sono arrotondati: la d finisce nel JSON di ogni salvataggio", () => {
  const d = pathData([angolo(0.123456, 0), angolo(10.987654, 0)], false);
  assert.equal(d, "M 0.12 0 L 10.99 0");
});

test("il tracciato chiuso di punti morbidi curva anche nel segmento di ritorno", () => {
  const d = pathData(
    [morbido(0, 0, 5, 0), morbido(20, 0, 0, 5), morbido(10, 20, -5, 0)],
    true,
  );
  assert.ok(d.endsWith("Z"));
  // quattro comandi C: tre segmenti in avanti + il ritorno
  assert.equal((d.match(/C /g) ?? []).length, 3);
  assert.ok(d.includes("C 5 0"), "il primo controllo esce dalla maniglia del primo punto");
});
