import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { JSDOM } from "jsdom";

// ─────────────────────────────────────────────────────────────────────────────
// L'IDENTITA' DEL GRAFICO DURANTE LA SOSTITUZIONE (#139)
//
// `updateChart` non modifica il grafico: ne costruisce uno nuovo e scambia il
// vecchio col nuovo. Perche' il pannello di modifica non se ne accorga, il
// grafico nuovo deve portare l'`objectId` del vecchio GIA' NELL'ISTANTE in cui
// scatta `selection:updated` — non un momento dopo.
//
// ⚠️ QUESTA E' UNA PROVA DI TEMPO, NON DI RISULTATO, e la differenza e' tutta.
// Guardando solo lo stato finale il difetto NON si vede: alla fine l'`objectId`
// e' quello giusto in entrambi i casi. Il danno succede a meta' strada, quando
// il pannello — che riconosce «di quale grafico sto parlando» dall'`objectId` —
// legge l'id provvisorio che `ensureAddedObjectId` ha appena inventato per non
// litigare col vecchio ancora sul foglio. Il pannello crede di essere passato a
// un ALTRO grafico e ricarica il campo dei dati, cancellando quello che la
// persona stava scrivendo. Percio' qui si REGISTRA l'evento mentre passa.
//
// Difetto vero, trovato in questo commit: l'identita' si rimetteva DOPO
// `setActiveObject` invece che PRIMA.
// ─────────────────────────────────────────────────────────────────────────────

const dom = new JSDOM(
  "<!doctype html><html><body><canvas id='c' width='900' height='600'></canvas></body></html>",
);
const domWindow = dom.window as unknown as Record<string, unknown>;
globalThis.window = dom.window as unknown as Window & typeof globalThis;
globalThis.document = dom.window.document;
Object.defineProperty(globalThis, "navigator", {
  value: dom.window.navigator,
  configurable: true,
});
for (const name of [
  "Document",
  "HTMLDocument",
  "HTMLElement",
  "HTMLCanvasElement",
  "Element",
  "Node",
  "Event",
  "MouseEvent",
] as const) {
  const value = domWindow[name];
  if (value) Object.defineProperty(globalThis, name, { value, configurable: true });
}
// Fabric misura il testo anche senza disegnare: a Node serve solo una misura
// deterministica. `canvas` sul contesto serve perche' il render del testo legge
// la direzione di scrittura dall'elemento.
const contesto = new Proxy(
  {
    measureText: (text: string) => ({ width: text.length * 8 }),
    canvas: { getAttribute: () => "ltr", style: {}, width: 900, height: 600 },
  } as Record<string, unknown>,
  {
    get: (target, key) =>
      key in target ? target[key as string] : () => undefined,
  },
);
Object.defineProperty(
  (domWindow.HTMLCanvasElement as typeof HTMLCanvasElement).prototype,
  "getContext",
  { value: () => contesto, configurable: true },
);

let fabric: typeof import("fabric")["fabric"];
let buildChart: typeof import("../src/features/editor/utils/chart-render")["buildChart"];
let createChartEditTools: typeof import("../src/features/editor/utils/editor-chart-tools")["createChartEditTools"];
let ensureAddedObjectId: typeof import("../src/features/editor/utils/object-id")["ensureAddedObjectId"];
let opzioniGrafico: typeof import("../src/features/editor/utils/charts")["opzioniGrafico"];

before(async () => {
  ({ fabric } = await import("fabric"));
  ({ buildChart } = await import("../src/features/editor/utils/chart-render"));
  ({ createChartEditTools } = await import(
    "../src/features/editor/utils/editor-chart-tools"
  ));
  ({ ensureAddedObjectId } = await import(
    "../src/features/editor/utils/object-id"
  ));
  ({ opzioniGrafico } = await import("../src/features/editor/utils/charts"));
});

const DATI = { labels: ["Gen", "Feb", "Mar"], values: [40, 65, 52] };

/** Un foglio con lo stesso cablaggio dell'editor vero (`use-canvas-events`). */
const foglio = () => {
  const canvas = new fabric.Canvas(
    document.getElementById("c") as HTMLCanvasElement,
    { width: 900, height: 600, renderOnAddRemove: false },
  );
  // use-canvas-events.ts: ogni oggetto aggiunto riceve un'identita' unica.
  canvas.on("object:added", (e: fabric.IEvent) => {
    if (e.target) ensureAddedObjectId(canvas, e.target);
  });
  const salvataggi: string[] = [];
  const skipSave = { current: false };
  const tools = createChartEditTools({
    canvas,
    skipSave,
    save: () => salvataggi.push(skipSave.current ? "saltato" : "salva"),
  });
  return { canvas, tools, salvataggi };
};

describe("il grafico sostituito non cambia identita' nemmeno per un istante", () => {
  it("a `selection:updated` l'objectId e' gia' quello di prima", async () => {
    const { canvas, tools } = foglio();
    const grafico = buildChart("bar", DATI);
    assert.ok(grafico);
    canvas.add(grafico);
    canvas.setActiveObject(grafico);
    const identita = (grafico as unknown as { objectId?: string }).objectId;
    assert.ok(identita, "il foglio assegna un'identita' a chi entra");

    // Si registra CIO' CHE IL PANNELLO VEDREBBE, nell'istante in cui lo vede.
    const visti: (string | undefined)[] = [];
    canvas.on("selection:updated", () => {
      visti.push(
        (canvas.getActiveObject() as unknown as { objectId?: string })?.objectId,
      );
    });

    const fatto = await tools.updateChart({
      type: "bar",
      data: { labels: ["Gen", "Feb", "Mar"], values: [1, 2, 3] },
      options: opzioniGrafico({ legend: false }),
    });

    assert.equal(fatto, true);
    assert.ok(visti.length > 0, "la sostituzione riseleziona il grafico nuovo");
    for (const visto of visti) {
      assert.equal(
        visto,
        identita,
        "chi ascolta la selezione deve vedere SEMPRE la stessa identita': " +
          "un id diverso vuol dire, per il pannello, «e' un altro grafico», " +
          "e il campo dei dati verrebbe ricaricato sopra a quel che si scriveva",
      );
    }
  });

  it("alla fine il foglio ha un solo grafico, con l'identita' di partenza", async () => {
    const { canvas, tools, salvataggi } = foglio();
    const grafico = buildChart("bar", DATI);
    assert.ok(grafico);
    canvas.add(grafico);
    canvas.setActiveObject(grafico);
    const identita = (grafico as unknown as { objectId?: string }).objectId;

    await tools.updateChart({
      type: "bar",
      data: DATI,
      options: opzioniGrafico({ axes: false }),
    });

    const rimasti = canvas.getObjects();
    assert.equal(rimasti.length, 1, "il vecchio esce, non restano doppioni");
    assert.equal(
      (rimasti[0] as unknown as { objectId?: string }).objectId,
      identita,
    );
    // Un solo passo di cronologia: due farebbero tornare Annulla su un foglio
    // senza il grafico, uno stato che nessuno ha mai creato.
    assert.deepEqual(salvataggi, ["salva"]);
  });
});
