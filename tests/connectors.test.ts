import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  CONNECTOR_STYLES,
  DIAGRAM_SHAPES,
  anchorPoint,
  arrowHeadPath,
  boxCenter,
  connectorGeometry,
  partiDaTogliere,
  pickAnchors,
  type Box,
} from "../src/features/editor/utils/connectors";

const box = (left: number, top: number, width = 100, height = 60): Box => ({
  left,
  top,
  width,
  height,
});

describe("agganci", () => {
  it("il centro è il centro", () => {
    assert.deepEqual(boxCenter(box(0, 0, 100, 60)), { x: 50, y: 30 });
  });

  it("ogni lato dà il punto giusto sul bordo", () => {
    const b = box(10, 20, 100, 60);
    assert.deepEqual(anchorPoint(b, "top"), { x: 60, y: 20 });
    assert.deepEqual(anchorPoint(b, "bottom"), { x: 60, y: 80 });
    assert.deepEqual(anchorPoint(b, "left"), { x: 10, y: 50 });
    assert.deepEqual(anchorPoint(b, "right"), { x: 110, y: 50 });
  });

  it("chi sta a destra si aggancia a destra, e riceve a sinistra", () => {
    assert.deepEqual(pickAnchors(box(0, 0), box(400, 0)), ["right", "left"]);
    assert.deepEqual(pickAnchors(box(400, 0), box(0, 0)), ["left", "right"]);
  });

  it("chi sta sotto si aggancia sotto", () => {
    assert.deepEqual(pickAnchors(box(0, 0), box(0, 400)), ["bottom", "top"]);
    assert.deepEqual(pickAnchors(box(0, 400), box(0, 0)), ["top", "bottom"]);
  });

  it("in diagonale vince l'asse con il salto più grande", () => {
    assert.deepEqual(pickAnchors(box(0, 0), box(500, 100)), ["right", "left"]);
    assert.deepEqual(pickAnchors(box(0, 0), box(100, 500)), ["bottom", "top"]);
  });
});

describe("tracciato del connettore", () => {
  const from = box(0, 0);
  const to = box(400, 0);

  it("ogni stile produce un tracciato valido", () => {
    for (const style of CONNECTOR_STYLES) {
      const geometry = connectorGeometry({ from, to, style });
      assert.ok(geometry.d.startsWith("M "), style);
      assert.ok(geometry.d.length > 10, style);
      assert.ok(Number.isFinite(geometry.angle), style);
    }
  });

  it("il dritto è due punti soli", () => {
    assert.equal(connectorGeometry({ from, to, style: "diritto" }).points.length, 2);
  });

  it("lo squadrato gira ad angolo retto: ogni tratto è orizzontale o verticale", () => {
    const { points } = connectorGeometry({ from, to, style: "spezzato" });
    for (let i = 1; i < points.length; i++) {
      const dx = Math.abs(points[i].x - points[i - 1].x);
      const dy = Math.abs(points[i].y - points[i - 1].y);
      assert.ok(dx < 0.01 || dy < 0.01, `tratto ${i} obliquo: ${dx}/${dy}`);
    }
  });

  it("il curvo è una Bézier, non una spezzata", () => {
    assert.ok(connectorGeometry({ from, to, style: "curvo" }).d.includes(" C "));
  });

  it("la linea si stacca dal bordo: la punta non entra nella casella", () => {
    const geometry = connectorGeometry({ from, to, style: "diritto", gap: 6 });
    // parte 6px oltre il bordo destro di `from` e arriva 6px prima di `to`
    assert.equal(geometry.points[0].x, 106);
    assert.equal(geometry.tip.x, 394);
  });

  it("spostando una casella il tracciato cambia: è un legame, non un disegno", () => {
    const prima = connectorGeometry({ from, to, style: "spezzato" }).d;
    const dopo = connectorGeometry({ from, to: box(400, 300), style: "spezzato" }).d;
    assert.notEqual(prima, dopo);
  });

  it("ingrandire una casella riattacca la linea al bordo nuovo", () => {
    const stretta = connectorGeometry({ from: box(0, 0, 100, 60), to, style: "diritto" });
    const larga = connectorGeometry({ from: box(0, 0, 200, 60), to, style: "diritto" });
    assert.equal(larga.points[0].x - stretta.points[0].x, 100);
  });

  it("la punta guarda dalla parte giusta", () => {
    const destra = connectorGeometry({ from, to, style: "diritto" });
    assert.ok(Math.abs(destra.angle) < 0.01, `${destra.angle}`); // verso destra ≈ 0
    const giu = connectorGeometry({ from, to: box(0, 400), style: "diritto" });
    assert.ok(Math.abs(giu.angle - Math.PI / 2) < 0.01, `${giu.angle}`);
  });

  it("due caselle sovrapposte non producono numeri impossibili", () => {
    const geometry = connectorGeometry({ from: box(0, 0), to: box(0, 0), style: "curvo" });
    for (const point of geometry.points) {
      assert.ok(Number.isFinite(point.x) && Number.isFinite(point.y));
    }
    assert.ok(!geometry.d.includes("NaN"));
  });
});

describe("punta della freccia", () => {
  it("è un triangolo chiuso", () => {
    const path = arrowHeadPath({ x: 100, y: 50 }, 0, 12);
    assert.ok(path.startsWith("M 100 50"));
    assert.equal((path.match(/L /g) ?? []).length, 2);
    assert.ok(path.trim().endsWith("Z"));
  });

  it("ruota con l'inclinazione della linea", () => {
    const orizzontale = arrowHeadPath({ x: 0, y: 0 }, 0);
    const verticale = arrowHeadPath({ x: 0, y: 0 }, Math.PI / 2);
    assert.notEqual(orizzontale, verticale);
  });
});

describe("forme del diagramma", () => {
  it("ci sono le forme che servono davvero a un diagramma di flusso", () => {
    const ids = DIAGRAM_SHAPES.map((shape) => shape.id);
    for (const required of ["processo", "decisione", "inizio", "dati"]) {
      assert.ok(ids.includes(required), required);
    }
  });

  it("ogni forma è un path chiuso e ha misure sensate", () => {
    for (const shape of DIAGRAM_SHAPES) {
      assert.ok(shape.d.startsWith("M "), shape.id);
      assert.ok(shape.d.includes("Z"), shape.id);
      assert.ok(shape.w > 0 && shape.h > 0, shape.id);
      assert.ok(!shape.d.includes("NaN"), shape.id);
    }
  });

  it("ogni forma spiega a che cosa serve: il diagramma si impara usandolo", () => {
    for (const shape of DIAGRAM_SHAPES) {
      assert.ok(shape.hint.length > 15, `${shape.id}: ${shape.hint}`);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// UNA FRECCIA È UNA COSA SOLA, ANCHE SE SUL FOGLIO SONO TRE OGGETTI.
//
// ⚠️ PERCHÉ QUESTA REGOLA NASCE ADESSO. Un connettore è sempre stato linea +
// punta (+ etichetta), ma fino al 13/8 **non si poteva selezionare**: la pagina
// si prendeva il clic. Rendendolo selezionabile — che è ciò che serviva per
// potergli scrivere sopra — si è aperta una strada che prima non esisteva:
// **Canc su una freccia**. Fabric toglie l'oggetto selezionato e basta, quindi
// resta sul foglio una punta di freccia che non appartiene più a niente, con la
// sua etichetta, appesa al vuoto.
//
// Il riaggancio non se ne accorge, e non è un suo difetto: `refreshConnectors`
// toglie i legami a cui manca una CASELLA, e qui le caselle ci sono entrambe.
// ─────────────────────────────────────────────────────────────────────────────
describe("togliere una freccia la toglie tutta", () => {
  const pezzi = [
    { objectId: "l1", connectorId: "c1", kind: "line" },
    { objectId: "h1", connectorId: "c1", kind: "head" },
    { objectId: "t1", connectorId: "c1", kind: "label" },
    { objectId: "l2", connectorId: "c2", kind: "line" },
    { objectId: "h2", connectorId: "c2", kind: "head" },
  ] as const;

  it("cancellando la linea se ne vanno anche punta ed etichetta", () => {
    assert.deepEqual(partiDaTogliere(pezzi, "l1").sort(), ["h1", "t1"]);
  });

  it("vale anche partendo dalla punta: non c'è un pezzo privilegiato", () => {
    // Fabric dà la selezione a chi sta sopra: cliccando vicino all'estremità si
    // prende la PUNTA, non la linea. Se la regola valesse solo per la linea,
    // metà delle cancellazioni lascerebbe il residuo.
    assert.deepEqual(partiDaTogliere(pezzi, "h1").sort(), ["l1", "t1"]);
  });

  it("cancellando la sola etichetta la freccia resta", () => {
    // È il verso opposto, e conta altrettanto: togliere la scritta da una
    // biforcazione non deve portarsi via la freccia.
    assert.deepEqual(partiDaTogliere(pezzi, "t1"), []);
  });

  it("non tocca le altre frecce del foglio", () => {
    // ⚠️ Il controllo che smaschera un filtro che guarda `kind` e dimentica
    // `connectorId`: con due frecce sul foglio si porterebbe via tutto.
    const via = partiDaTogliere(pezzi, "l1");
    assert.ok(!via.includes("l2") && !via.includes("h2"), "ha toccato l'altra freccia");
  });

  it("un oggetto che non è una freccia non porta via niente", () => {
    assert.deepEqual(partiDaTogliere(pezzi, "una-casella"), []);
    assert.deepEqual(partiDaTogliere([], "l1"), []);
  });

  it("non chiede di togliere due volte lo stesso pezzo", () => {
    // Chi chiama passa la lista a `canvas.remove`: un doppione diventa una
    // rimozione su un oggetto già tolto, cioè un evento in più e uno stato
    // incoerente nella cronologia.
    const via = partiDaTogliere(pezzi, "l1");
    assert.equal(new Set(via).size, via.length);
  });
});
