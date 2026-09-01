import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { JSDOM } from "jsdom";

import {
  composizioneDaRiga,
  leggiRigheDaCorpo,
  type Composizione,
  type RigaComposizione,
} from "@/features/editor/utils/composizioni";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 277 · TRANCHE 2a — LE COMPOSIZIONI ARRIVANO SUL FOGLIO.
//
// Tre criteri, tre famiglie di prova:
//  1. il generatore mette le righe con offset e rotazioni AL GRADO
//     (criterio del registro: «offset e rotazioni al grado»);
//  2. l'applicazione è UN SOLO GESTO: un object:added, un oggetto in tela —
//     un solo annulla (criterio «applicazione in un solo gesto con annulla
//     unico»), e le righe restano sue dentro il gruppo (voce 223);
//  3. il json rotto non crassa mai: riga DB o corpo API marcio → null, e chi
//     riceve salta e basta (binari 192/264).
//
// Il DOM finto va acceso PRIMA che fabric respiri (idioma di
// forme-testo-differite): fabric e il ponte sul foglio entrano con import
// dinamico nel `before`, dopo il bootstrap — tsx compila in cjs, niente
// top-level await.
// ─────────────────────────────────────────────────────────────────────────────

const dom = new JSDOM("<!doctype html><html><body></body></html>");
const domWindow = dom.window as unknown as Record<string, unknown>;
globalThis.window = dom.window as unknown as Window & typeof globalThis;
globalThis.document = dom.window.document;
for (const name of [
  "Document",
  "HTMLDocument",
  "HTMLElement",
  "HTMLCanvasElement",
  "Element",
  "Node",
] as const) {
  const value = domWindow[name];
  if (value) Object.defineProperty(globalThis, name, { value, configurable: true });
}
const contesto = new Proxy(
  { measureText: (t: string) => ({ width: t.length * 8 }) } as Record<string, unknown>,
  { get: (target, key) => (key in target ? target[key as string] : () => undefined) },
);
const CanvasElement = domWindow.HTMLCanvasElement as typeof HTMLCanvasElement;
Object.defineProperty(CanvasElement.prototype, "getContext", {
  value: () => contesto,
  configurable: true,
});

type Fabric = typeof import("fabric")["fabric"];
let fabric: Fabric;
let caselleDi: typeof import("@/features/editor/utils/composizioni-foglio").caselleDi;
let composizioneSuFoglio: typeof import("@/features/editor/utils/composizioni-foglio").composizioneSuFoglio;

before(async () => {
  fabric = (await import("fabric")).fabric;
  ({ caselleDi, composizioneSuFoglio } = await import(
    "@/features/editor/utils/composizioni-foglio"
  ));
});

const riga = (over: Partial<RigaComposizione>, i: number): RigaComposizione => ({
  testo: `riga ${i}`,
  fontFamily: "Montserrat",
  fontSize: 48,
  fill: "#1a1a2e",
  rotazione: 0,
  offset: { x: 0, y: i * 80 },
  ...over,
});

const comp3: Composizione = {
  id: "admin-test1",
  nome: "Tre righe",
  righe: [
    riga({ testo: "TITOLO", fontSize: 64, rotazione: 0, offset: { x: 0, y: 0 } }, 0),
    riga({ testo: "sottotitolo", fontSize: 32, rotazione: -8, offset: { x: 20, y: 90 } }, 1),
    riga({ testo: "VIA ROMA 12", fontSize: 24, rotazione: 12, offset: { x: -15, y: 150 } }, 2),
  ],
};

const tela = (): fabric.Canvas => {
  const canvas = new fabric.Canvas(null as unknown as HTMLCanvasElement, {
    width: 900,
    height: 700,
  });
  // Qui si misura, non si dipinge (idioma di corpo-scelto-nella-forma).
  (canvas as unknown as { renderAll: () => unknown }).renderAll = () => canvas;
  (canvas as unknown as { requestRenderAll: () => unknown }).requestRenderAll =
    () => canvas;
  return canvas;
};

describe("caselleDi — la geometria della composizione sul foglio", () => {
  it("offset e rotazioni al grado, relative alla prima riga", () => {
    const caselle = caselleDi(comp3.righe, 100, 200);
    assert.equal(caselle.length, 3);
    // Prima riga: l'origine.
    assert.equal(caselle[0].left, 100);
    assert.equal(caselle[0].top, 200);
    assert.equal(caselle[0].angle, 0);
    // Seconda: offset (20, 90), rotazione -8 AL GRADO.
    assert.equal(caselle[1].left, 120);
    assert.equal(caselle[1].top, 290);
    assert.equal(caselle[1].angle, -8);
    // Terza: offset (-15, 150), rotazione +12.
    assert.equal(caselle[2].left, 85);
    assert.equal(caselle[2].top, 350);
    assert.equal(caselle[2].angle, 12);
  });
  it("testo, font, corpo e colore arrivano alla casella", () => {
    const caselle = caselleDi(comp3.righe, 0, 0);
    assert.equal(caselle[0].text, "TITOLO");
    assert.equal(caselle[0].fontFamily, "Montserrat");
    assert.equal(caselle[0].fontSize, 64);
    assert.equal(caselle[0].fill, "#1a1a2e");
  });
  it("origine non in (0,0): gli offset restano relativi alla prima", () => {
    const righe = [
      riga({ offset: { x: 1000, y: 2000 }, rotazione: 0 }, 0),
      riga({ offset: { x: 1030, y: 2060 }, rotazione: 45 }, 1),
    ];
    const caselle = caselleDi(righe, 50, 60);
    // La prima riga sta a (50, 60) — non a (1050, 2060): l'origine è sua.
    assert.equal(caselle[0].left, 50);
    assert.equal(caselle[0].top, 60);
    assert.equal(caselle[1].left, 80);
    assert.equal(caselle[1].top, 120);
    assert.equal(caselle[1].angle, 45);
  });
});

describe("composizioneSuFoglio — un solo gesto, un solo annulla", () => {
  it("una chiamata: UN object:added, UN oggetto in tela (il gruppo)", () => {
    const canvas = tela();
    let eventi = 0;
    canvas.on("object:added", () => {
      eventi += 1;
    });
    const gruppo = composizioneSuFoglio(canvas, comp3);
    assert.ok(gruppo, "il gruppo non è nato");
    assert.equal(eventi, 1, `atteso UN object:added, arrivati ${eventi}`);
    assert.equal(canvas.getObjects().length, 1, "in tela c'è più di un oggetto");
    assert.equal(canvas.getActiveObject(), gruppo);
  });
  it("il gruppo porta tutte le righe, ognuna selezionabile (voce 223)", () => {
    const canvas = tela();
    const gruppo = composizioneSuFoglio(canvas, comp3)!;
    assert.equal(gruppo.getObjects().length, 3);
    assert.equal(
      gruppo.subTargetCheck,
      true,
      "senza subTargetCheck le righe dentro il gruppo sono morte",
    );
  });
  it("composizione vuota: niente in tela, null tornato", () => {
    const canvas = tela();
    const nulla = composizioneSuFoglio(canvas, {
      id: "x",
      nome: "vuota",
      righe: [],
    });
    assert.equal(nulla, null);
    assert.equal(canvas.getObjects().length, 0);
  });
});

describe("composizioneDaRiga e leggiRigheDaCorpo — il json rotto non crassa", () => {
  const buono = JSON.stringify({
    righe: [
      {
        testo: "A",
        fontFamily: "Lora",
        fontSize: 48,
        fill: "#000",
        rotazione: 0,
        offset: { x: 0, y: 0 },
      },
    ],
  });

  it("il corpo dell'API atteso { righe: [...] } passa", () => {
    const righe = leggiRigheDaCorpo(buono);
    assert.ok(righe && righe.length === 1 && righe[0].testo === "A");
  });
  it("json marcio, array, righe non-array: tutti null, mai una eccezione", () => {
    assert.equal(leggiRigheDaCorpo("non è json"), null);
    assert.equal(leggiRigheDaCorpo("[1,2,3]"), null);
    assert.equal(leggiRigheDaCorpo('{"righe": "x"}'), null);
    assert.equal(leggiRigheDaCorpo("{}"), null);
  });
  it("righe tutte marcce: lista vuota, non null — il rifiuto lo scrive validaComposizione", () => {
    const righe = leggiRigheDaCorpo('{"righe": [{"testo": 3}]}');
    assert.ok(righe !== null, "la forma { righe: [...] } è giusta anche se le righe sono spazzatura");
    assert.equal(righe.length, 0);
  });
  it("la riga DB marcia è null: chi riceve la salta e basta", () => {
    assert.equal(composizioneDaRiga({ id: "a", nome: "N", json: "rotta" }), null);
    assert.equal(composizioneDaRiga({ id: "a", nome: "N", json: "[1]" }), null);
    assert.equal(
      composizioneDaRiga({ id: "a", json: buono }),
      null,
      "senza nome non è una composizione",
    );
    assert.equal(composizioneDaRiga(null), null);
  });
  it("la riga DB buona torna come Composizione completa", () => {
    const comp = composizioneDaRiga({ id: "admin-x", nome: "Logo", json: buono });
    assert.ok(comp);
    assert.equal(comp.id, "admin-x");
    assert.equal(comp.nome, "Logo");
    assert.equal(comp.righe.length, 1);
  });
});
