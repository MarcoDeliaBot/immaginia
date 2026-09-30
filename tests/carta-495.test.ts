import assert from "node:assert/strict";
import test from "node:test";

import { fabric } from "fabric";

import {
  generaCarta,
  risolviComuni,
  TIPI_CARTA,
  type ParametriCarta,
} from "../src/features/carta/generatori-carta";
import { dlToFabric } from "../src/features/carta/dl-to-fabric";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 495 — LA CARTA STAMPABILE, PRIMA PARTE (voce 56).
//
// Le prove della lettera: dlToFabric traduce ognuna delle SETTE primitive;
// una pagina di quadretti ha il numero di linee giusto per il passo scelto;
// la puntinata ha il numero di punti giusto. I numeri della pagina A4
// (595,44 × 841,68 pt) vengono ricalcolati qui dalla stessa geometria del
// motore: niente numeri a mente fissa senza conto.
// ─────────────────────────────────────────────────────────────────────────────

const A4 = { w: 8.27, h: 11.69 }; // pollici

// ── FABRIC È VERO, LE METRICHE SONO FINTE (idioma corpo-scelto-nella-forma) ──
// Misurare una lettera per davvero vuole node-canvas, che qui non c'è: il
// contesto 2D finto risponde a measureText con una larghezza proporzionale al
// corpo. Il testo della carta non vive di misure: vive della posizione e
// dell'allineamento, che sono quelli che queste prove pretendono.
const contesto2D = (elemento: unknown) => {
  let font = "40px Inter";
  const corpo = () => parseFloat(String(font).match(/(\d+(\.\d+)?)px/)?.[1] ?? "40");
  const niente = () => undefined;
  const base: Record<string, unknown> = {
    set font(v: string) {
      font = v;
    },
    get font() {
      return font;
    },
    canvas: elemento,
    measureText: (s: string) => ({ width: String(s).length * corpo() * 0.55 }),
  };
  return new Proxy(base, { get: (o, k) => (k in o ? (o as Record<string | symbol, unknown>)[k] : niente) });
};
const fabbrica = fabric as unknown as {
  window: { HTMLCanvasElement: { prototype: { getContext: (this: unknown) => unknown } } };
};
fabbrica.window.HTMLCanvasElement.prototype.getContext = function (this: unknown) {
  return contesto2D(this);
};

/** I passi della griglia che il motore deve trovare su una pagina: floor della
 *  dimensione in punti diviso il passo. Stessa geometria di gridLayout. */
const passiDi = (paginaPollici: { w: number; h: number }, passoMm: number) => {
  const p = risolviComuni({
    width: paginaPollici.w,
    height: paginaPollici.h,
    margin: 0,
    sMode: "size",
    spacing: passoMm / 10,
    spacing_units: "cm",
    weight: 0.5,
  });
  return { nx: Math.floor(p.width / p.offset), ny: Math.floor(p.height / p.offset), p };
};

test("le quattro famiglie della prima parte sono nel registro", () => {
  assert.deepEqual(TIPI_CARTA, ["quadretti", "puntinata", "righe", "cornell"]);
});

test("i quadretti hanno il numero di linee giusto per il passo scelto", () => {
  for (const passoMm of [5, 10, 12.7]) {
    const disegno = generaCarta("quadretti", { paginaPollici: A4, passoMm });
    const verticali = disegno.dl.filter((pr) => pr[0] === "L" && pr[1] === pr[3]).length;
    const orizzontali = disegno.dl.filter((pr) => pr[0] === "L" && pr[2] === pr[4]).length;
    const { nx, ny } = passiDi(A4, passoMm);
    assert.equal(verticali, nx + 1, `${passoMm} mm: una linea per colonna, più i bordi`);
    assert.equal(orizzontali, ny + 1, `${passoMm} mm: una linea per riga, più i bordi`);
  }
  // il conto dell'esempio A4 a 5 mm, detto a voce: 43 colonne e 60 righe
  const cinque = generaCarta("quadretti", { paginaPollici: A4, passoMm: 5 });
  assert.equal(cinque.dl.length, 103);
});

test("la puntinata ha il numero di punti giusto", () => {
  for (const passoMm of [5, 10]) {
    const disegno = generaCarta("puntinata", { paginaPollici: A4, passoMm });
    const punti = disegno.dl.filter((pr) => pr[0] === "D").length;
    const { nx, ny } = passiDi(A4, passoMm);
    assert.equal(punti, (nx + 1) * (ny + 1), `${passoMm} mm: un punto per incrocio`);
  }
  const cinque = generaCarta("puntinata", { paginaPollici: A4, passoMm: 5 });
  assert.equal(cinque.dl.filter((pr) => pr[0] === "D").length, 2580, "43 × 60 incroci su A4");
});

test("le righe sono orizzontali e la Cornell porta la scrittura più i separatori", () => {
  const righe = generaCarta("righe", { paginaPollici: A4, passoMm: 8 });
  assert.ok(righe.dl.every((pr) => pr[0] === "L" && pr[2] === pr[4]), "tutte orizzontali");
  const cornell = generaCarta("cornell", { paginaPollici: A4, passoMm: 9 });
  const stile = cornell.dl.filter((pr) => pr[0] === "S").length;
  assert.ok(stile >= 2, "il bordo e il divisore hanno pesi loro");
  assert.ok(cornell.dl.some((pr) => pr[0] === "L" && pr[1] === pr[3]), "c'è la colonna verticale");
});

const P: ParametriCarta = {
  width: 100,
  height: 200,
  margin: 0,
  offset: 10,
  weight: 0.5,
  gridColor: "000000",
  bgColor: "ffffff",
  x: {},
};

test("dlToFabric traduce la LINEA, col verso delle y girato", () => {
  const oggetti = dlToFabric(P, [["L", 0, 0, 100, 200]]);
  assert.equal(oggetti.length, 1);
  const linea = oggetti[0] as fabric.Line;
  assert.ok(linea instanceof fabric.Line);
  // origine PDF in basso-sinistra → Fabric in alto-sinistra: y diventa 200-y
  assert.deepEqual([linea.x1, linea.y1, linea.x2, linea.y2], [0, 200, 100, 0]);
  assert.equal(linea.stroke, "#000000", "lo stile iniziale è il gridColor della pagina");
  assert.equal(linea.strokeWidth, P.weight);
});

test("dlToFabric traduce la POLILINEA, aperta e chiusa, sempre a tratto", () => {
  const aperta = dlToFabric(P, [["P", [0, 0, 50, 0, 50, 50]]])[0];
  assert.ok(aperta instanceof fabric.Polyline, "non chiusa: Polyline");
  const chiusa = dlToFabric(P, [["P", [0, 0, 50, 0, 50, 50], true]])[0];
  assert.ok(chiusa instanceof fabric.Polygon, "chiusa: Polygon");
  assert.equal((aperta as fabric.Object).fill, "", "nella fonte la P è tratto senza riempimento");
});

test("dlToFabric traduce il DISCO (pieno) e il CERCHIO (solo tratto)", () => {
  const disco = dlToFabric(P, [["D", 10, 10, 3]])[0] as fabric.Circle;
  assert.ok(disco instanceof fabric.Circle);
  assert.equal(disco.radius, 3);
  assert.equal(disco.fill, "#000000", "il disco è pieno del colore corrente");
  assert.equal(disco.top, 200 - 10 - 3, "il verso delle y gira anche per i cerchi");
  const cerchio = dlToFabric(P, [["C", 20, 20, 5]])[0] as fabric.Circle;
  assert.ok(cerchio instanceof fabric.Circle);
  assert.equal(cerchio.fill, "");
  assert.equal(cerchio.stroke, "#000000");
});

test("dlToFabric traduce il TESTO: base riga, allineamento, colore corrente", () => {
  const centrato = dlToFabric(P, [["T", 50, 100, 14, "Ciao", "c", "h"]])[0] as fabric.Text;
  assert.ok(centrato instanceof fabric.Text);
  assert.equal(centrato.fontSize, 14);
  assert.equal(centrato.originX, "center", "l'allineamento «c» diventa ancoraggio al centro");
  assert.equal(centrato.top, 200 - 100 - 14, "y è la base della riga: il top sale col font");
  const destra = dlToFabric(P, [["T", 50, 100, 14, "Ciao", "r", "h"]])[0] as fabric.Text;
  assert.equal(destra.originX, "right");
});

test("dlToFabric traduce il RETTANGOLO come nella fonte: PIENO del colore corrente", () => {
  const rettangolo = dlToFabric(P, [["R", 0, 190, 100, 10]])[0] as fabric.Rect;
  assert.ok(rettangolo instanceof fabric.Rect);
  assert.equal(rettangolo.fill, "#000000");
  assert.equal(rettangolo.top, 200 - 190 - 10, "y del rettangolo è il lato in basso: il top sale dell'altezza");
});

test("dlToFabric fa FILARE lo stile: la S non è un oggetto, cambia ciò che viene dopo", () => {
  const oggetti = dlToFabric(P, [
    ["L", 0, 0, 10, 10],
    ["S", "ff0000", 2],
    ["L", 0, 20, 10, 30],
    ["D", 50, 50, 4],
  ]);
  assert.equal(oggetti.length, 3, "la S non produce un oggetto");
  const prima = oggetti[0] as fabric.Line;
  const dopo = oggetti[1] as fabric.Line;
  const disco = oggetti[2] as fabric.Circle;
  assert.equal(prima.stroke, "#000000");
  assert.equal(prima.strokeWidth, P.weight);
  assert.equal(dopo.stroke, "#ff0000", "dalla S in avanti il colore è rosso");
  assert.equal(dopo.strokeWidth, 2, "e lo spessore è quello della S");
  assert.equal(disco.fill, "#ff0000", "anche il riempimento segue lo stile corrente");
});
