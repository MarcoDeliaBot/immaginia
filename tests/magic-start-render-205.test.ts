import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { before, describe, test } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// IL DISEGNATORE DI MAGIC START (voce 148, tranche 2, incarico 205), con
// l'idioma JSDOM+fabric della 277: il DOM finto si accende PRIMA che fabric
// respiri (import dinamico nel `before`), il contesto 2d è uno stub che sa
// solo misurare il testo.
//
// L'editor è FINTO ma onesto: una tela fabric vera e un workspace
// 100/50 di 1080×1080. La proposta viene da `componiProposta` (il modulo
// puro della prima tranche, intoccato).
//
// CONTROLLO POSITIVO fatto a mano in consegna: tolta la traslazione `+ L` nel
// disegnatore, l'asserzione sul `left` del titolo arrossisce (esito stampato).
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
type MagicStart = typeof import("@/features/editor/utils/magic-start");
type Render = typeof import("@/features/editor/utils/magic-start-render");

let fabric: Fabric;
let componiProposta: MagicStart["componiProposta"];
let estraiTitolo: MagicStart["estraiTitolo"];
let disegnaProposta: Render["disegnaProposta"];

const PROMPT = "invito compleanno bambina 5 anni";

const telaFresca = (): fabric.Canvas =>
  new fabric.Canvas(null as unknown as HTMLCanvasElement, { width: 1400, height: 1200 });

const editorFinto = (
  canvas: fabric.Canvas,
  sfondi: string[],
) => ({
  canvas,
  getWorkspace: () => ({ left: 100, top: 50, width: 1080, height: 1080, scaleX: 1, scaleY: 1 }),
  changeBackground: (colore: string) => {
    sfondi.push(colore);
  },
});

before(async () => {
  fabric = (await import("fabric")).fabric;
  const ms = await import("@/features/editor/utils/magic-start");
  componiProposta = ms.componiProposta;
  estraiTitolo = ms.estraiTitolo;
  const render = await import("@/features/editor/utils/magic-start-render");
  disegnaProposta = render.disegnaProposta;
});

describe("disegnaProposta (voce 148, tranche 2, incarico 205)", () => {
  test("la proposta diventa tanti oggetti sulla tela quanti sono i livelli", () => {
    const canvas = telaFresca();
    const sfondi: string[] = [];
    const editor = editorFinto(canvas, sfondi) as never;
    const proposta = componiProposta({
      prompt: PROMPT,
      formato: { larghezza: 1080, altezza: 1080 },
    });
    disegnaProposta(editor, proposta);
    assert.equal(canvas.getObjects().length, proposta.oggetti.length);
  });

  test("il titolo è una textbox col testo estratto, traslata sul workspace (+100)", () => {
    const canvas = telaFresca();
    const editor = editorFinto(canvas, []) as never;
    const proposta = componiProposta({
      prompt: PROMPT,
      formato: { larghezza: 1080, altezza: 1080 },
    });
    disegnaProposta(editor, proposta);
    const titolo = canvas
      .getObjects()
      .find((o) => (o as { name?: string }).name === "magic-start:titolo") as fabric.Textbox;
    assert.ok(titolo, "il titolo non è sulla tela");
    assert.equal(titolo.type, "textbox");
    assert.equal(titolo.text, estraiTitolo(PROMPT));
    assert.equal(titolo.left, 100 + 108);
  });

  test("lo sfondo del foglio cambia con quello della proposta", () => {
    const canvas = telaFresca();
    const sfondi: string[] = [];
    const editor = editorFinto(canvas, sfondi) as never;
    const proposta = componiProposta({
      prompt: PROMPT,
      formato: { larghezza: 1080, altezza: 1080 },
    });
    disegnaProposta(editor, proposta);
    assert.deepEqual(sfondi, [proposta.sfondo]);
  });

  test("la proposta è RIAPRIBILE: toJSON → loadFromJSON, stessi count e stessi name", async () => {
    const canvas = telaFresca();
    const editor = editorFinto(canvas, []) as never;
    const proposta = componiProposta({
      prompt: PROMPT,
      formato: { larghezza: 1080, altezza: 1080 },
    });
    disegnaProposta(editor, proposta);
    // con propertiesToInclude anche il `name` sopravvive alla serializzazione
    const json = canvas.toJSON(["name"]);
    const enlivened = (await new Promise<fabric.Object[]>((risolvi) => {
      fabric.util.enlivenObjects(
        json.objects as unknown as Record<string, unknown>[],
        (objs: unknown[]) => risolvi(objs as fabric.Object[]),
        "",
      );
    })) as fabric.Object[];
    const nomi1 = canvas
      .getObjects()
      .map((o) => (o as { name?: string }).name ?? "")
      .sort();
    const nomi2 = enlivened
      .map((o) => (o as { name?: string }).name ?? "")
      .sort();
    assert.equal(enlivened.length, canvas.getObjects().length);
    assert.deepEqual(nomi2, nomi1);
    assert.ok(nomi2.every((n) => n.startsWith("magic-start:")), "ogni livello porta il suo name");
  });
});
