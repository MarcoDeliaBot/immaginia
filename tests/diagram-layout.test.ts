import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  assignRanks,
  layoutDiagram,
  pathHitsObstacle,
  midpointOf,
  polylinePath,
  routeAround,
  type LayoutNode,
} from "../src/features/editor/utils/diagram-layout";

const node = (id: string, width = 160, height = 80): LayoutNode => ({ id, width, height });

describe("livelli del flusso", () => {
  it("chi non ha frecce entranti è un inizio", () => {
    const ranks = assignRanks([node("a"), node("b")], [{ from: "a", to: "b" }]);
    assert.equal(ranks.get("a"), 0);
    assert.equal(ranks.get("b"), 1);
  });

  it("una casella sta sempre DOPO tutto ciò da cui dipende", () => {
    // a → b → d  e  a → d: `d` deve stare al livello 2, non al livello 1
    const ranks = assignRanks(
      [node("a"), node("b"), node("d")],
      [
        { from: "a", to: "b" },
        { from: "b", to: "d" },
        { from: "a", to: "d" },
      ],
    );
    assert.equal(ranks.get("d"), 2);
  });

  it("un anello non manda in tilt il calcolo", () => {
    const ranks = assignRanks(
      [node("a"), node("b"), node("c")],
      [
        { from: "a", to: "b" },
        { from: "b", to: "c" },
        { from: "c", to: "a" },
      ],
    );
    assert.equal(ranks.size, 3);
    for (const value of ranks.values()) assert.ok(Number.isFinite(value));
  });

  it("una casella isolata è un inizio, non un errore", () => {
    // Senza frecce entranti è un punto di partenza a tutti gli effetti: sta
    // accanto agli altri inizi, non relegata in fondo.
    const ranks = assignRanks(
      [node("a"), node("b"), node("sola")],
      [{ from: "a", to: "b" }],
    );
    assert.equal(ranks.get("sola"), 0);
    assert.equal(ranks.size, 3);
  });

  it("un anello staccato dal flusso finisce in fondo, ma non sparisce", () => {
    // b ⇄ c non ha ingressi dall'esterno: irraggiungibile dal flusso di `a`.
    const ranks = assignRanks(
      [node("a"), node("b"), node("c")],
      [
        { from: "b", to: "c" },
        { from: "c", to: "b" },
      ],
    );
    assert.equal(ranks.size, 3);
    for (const id of ["a", "b", "c"]) assert.ok(ranks.has(id), id);
  });

  it("le frecce verso caselle inesistenti vengono ignorate", () => {
    const ranks = assignRanks([node("a")], [{ from: "a", to: "fantasma" }]);
    assert.equal(ranks.size, 1);
    assert.equal(ranks.get("a"), 0);
  });

  it("una freccia su sé stessa non crea un livello in più", () => {
    const ranks = assignRanks([node("a")], [{ from: "a", to: "a" }]);
    assert.equal(ranks.get("a"), 0);
  });
});

describe("disposizione", () => {
  const nodes = [node("a"), node("b"), node("c")];
  const edges = [
    { from: "a", to: "b" },
    { from: "a", to: "c" },
  ];

  it("i livelli scendono, e non si sovrappongono", () => {
    const placed = layoutDiagram(nodes, edges, { originX: 0, originY: 0 });
    const a = placed.find((p) => p.id === "a")!;
    const b = placed.find((p) => p.id === "b")!;
    assert.ok(b.top >= a.top + a.height, "il secondo livello sta sotto il primo");
  });

  it("due caselle dello stesso livello non si toccano", () => {
    const placed = layoutDiagram(nodes, edges);
    const b = placed.find((p) => p.id === "b")!;
    const c = placed.find((p) => p.id === "c")!;
    const gap = Math.abs(b.left - c.left) - b.width;
    assert.ok(gap > 0, `si sovrappongono (spazio ${gap})`);
  });

  it("i livelli sono centrati fra loro, non allineati a sinistra", () => {
    const placed = layoutDiagram(nodes, edges);
    const a = placed.find((p) => p.id === "a")!;
    const b = placed.find((p) => p.id === "b")!;
    const c = placed.find((p) => p.id === "c")!;
    const centroA = a.left + a.width / 2;
    const centroFiglio = (b.left + c.left + c.width) / 2;
    assert.ok(Math.abs(centroA - centroFiglio) < 1, `${centroA} vs ${centroFiglio}`);
  });

  it("in orizzontale i livelli vanno a destra", () => {
    const placed = layoutDiagram(nodes, edges, { direction: "horizontal" });
    const a = placed.find((p) => p.id === "a")!;
    const b = placed.find((p) => p.id === "b")!;
    assert.ok(b.left >= a.left + a.width);
  });

  it("rispetta l'origine indicata", () => {
    const placed = layoutDiagram([node("a")], [], { originX: 300, originY: 200 });
    assert.equal(placed[0].left, 300);
    assert.equal(placed[0].top, 200);
  });

  it("senza caselle non inventa niente", () => {
    assert.deepEqual(layoutDiagram([], []), []);
  });

  it("ogni casella compare una volta sola", () => {
    const placed = layoutDiagram(nodes, edges);
    assert.equal(new Set(placed.map((p) => p.id)).size, nodes.length);
  });
});

describe("ostacoli", () => {
  const box = { left: 200, top: 0, width: 100, height: 100 };

  it("riconosce un tratto che attraversa una casella", () => {
    assert.equal(
      pathHitsObstacle([{ x: 0, y: 50 }, { x: 500, y: 50 }], [box]),
      true,
    );
  });

  it("un tratto che passa accanto non è un problema", () => {
    assert.equal(
      pathHitsObstacle([{ x: 0, y: 300 }, { x: 500, y: 300 }], [box]),
      false,
    );
  });

  it("controlla anche i tratti verticali", () => {
    assert.equal(
      pathHitsObstacle([{ x: 250, y: -100 }, { x: 250, y: 400 }], [box]),
      true,
    );
  });

  it("scavalca l'ostacolo spostando il tratto centrale", () => {
    const diretto = [
      { x: 0, y: 50 },
      { x: 250, y: 50 },
      { x: 250, y: 300 },
      { x: 500, y: 300 },
    ];
    assert.equal(pathHitsObstacle(diretto, [box]), true);
    const aggirato = routeAround({ points: diretto, obstacles: [box] });
    assert.equal(pathHitsObstacle(aggirato, [box]), false);
    assert.equal(aggirato.length, 4, "resta una spezzata a quattro punti");
  });

  it("le estremità restano dove sono: si sposta solo la via di mezzo", () => {
    const diretto = [
      { x: 0, y: 50 },
      { x: 250, y: 50 },
      { x: 250, y: 300 },
      { x: 500, y: 300 },
    ];
    const aggirato = routeAround({ points: diretto, obstacles: [box] });
    assert.deepEqual(aggirato[0], diretto[0]);
    assert.deepEqual(aggirato[3], diretto[3]);
  });

  it("un tracciato già libero non viene toccato", () => {
    const libero = [
      { x: 0, y: 400 },
      { x: 250, y: 400 },
      { x: 250, y: 500 },
      { x: 500, y: 500 },
    ];
    assert.deepEqual(routeAround({ points: libero, obstacles: [box] }), libero);
  });

  it("quando non c'è via d'uscita restituisce il tracciato diretto, non il nulla", () => {
    // Un muro continuo: nessuno spostamento libera il passaggio.
    const muro = Array.from({ length: 40 }, (_, i) => ({
      left: 0,
      top: i * 30,
      width: 4000,
      height: 30,
    }));
    const diretto = [
      { x: 0, y: 50 },
      { x: 250, y: 50 },
      { x: 250, y: 300 },
      { x: 500, y: 300 },
    ];
    assert.deepEqual(routeAround({ points: diretto, obstacles: muro }), diretto);
  });

  it("lo stesso ingresso dà sempre la stessa uscita", () => {
    const diretto = [
      { x: 0, y: 50 },
      { x: 250, y: 50 },
      { x: 250, y: 300 },
      { x: 500, y: 300 },
    ];
    const primo = routeAround({ points: diretto, obstacles: [box] });
    const secondo = routeAround({ points: diretto, obstacles: [box] });
    assert.deepEqual(primo, secondo);
  });
});

describe("tracciato SVG", () => {
  it("scrive una spezzata leggibile", () => {
    const d = polylinePath([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 20 },
    ]);
    assert.equal(d, "M 0 0 L 10 0 L 10 20");
  });

  it("senza punti non produce un path rotto", () => {
    assert.equal(polylinePath([]), "");
  });
});

describe("punto medio del tracciato", () => {
  it("su una linea dritta sta a metà", () => {
    assert.deepEqual(midpointOf([{ x: 0, y: 0 }, { x: 100, y: 0 }]), { x: 50, y: 0 });
  });

  it("su un gomito si misura LUNGO la linea, non fra gli estremi", () => {
    // L: 100 in orizzontale + 100 in verticale = metà è l'angolo esatto.
    const mid = midpointOf([
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
    ]);
    assert.deepEqual(mid, { x: 100, y: 0 });
    // Il punto medio fra i soli estremi sarebbe (50,50): fuori dal tracciato.
  });

  it("con tratti di lunghezza diversa cade dove deve", () => {
    const mid = midpointOf([
      { x: 0, y: 0 },
      { x: 20, y: 0 },
      { x: 20, y: 80 },
    ]);
    // totale 100, metà a 50: 20 orizzontali + 30 verticali
    assert.deepEqual(mid, { x: 20, y: 30 });
  });

  it("un tracciato degenere non produce NaN", () => {
    const mid = midpointOf([{ x: 5, y: 5 }, { x: 5, y: 5 }]);
    assert.ok(Number.isFinite(mid.x) && Number.isFinite(mid.y));
  });

  it("senza punti non esplode", () => {
    assert.deepEqual(midpointOf([]), { x: 0, y: 0 });
  });
});
