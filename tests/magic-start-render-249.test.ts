import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { before, describe, test } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// IL DISEGNATORE CON LA VESTE (voce 148, tranche 3 — 249). Stesso idioma
// JSDOM+fabric della 205: il DOM finto respira prima di fabric, il contesto
// 2d sa solo misurare.
//
// Quello che si prova: con una veste, la Textbox del titolo nasce con
// fontFamily/fontWeight della veste (il corpo col body), e il carattere
// SOPRAVVIVE alla serializzazione (toJSON → loadFromJSON): una proposta che
// perde il font alla riapertura non ha una veste, ha un abbaglio.
//
// CONTROLLO POSITIVO fatto a mano in consegna: tolto il fontFamily dal
// disegnatore, entrambe le prove arrossiscono (esito stampato).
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
type Pairings = typeof import("@/features/editor/utils/font-pairings");
type Render = typeof import("@/features/editor/utils/magic-start-render");

let fabric: Fabric;
let componiProposta: MagicStart["componiProposta"];
let componiVesti: MagicStart["componiVesti"];
let FONT_PAIRINGS: Pairings["FONT_PAIRINGS"];
let disegnaProposta: Render["disegnaProposta"];

const PROMPT = "invito compleanno bambina 5 anni";

const telaFresca = (): fabric.Canvas =>
  new fabric.Canvas(null as unknown as HTMLCanvasElement, { width: 1400, height: 1200 });

const editorFinto = (canvas: fabric.Canvas) => ({
  canvas,
  getWorkspace: () => ({ left: 100, top: 50, width: 1080, height: 1080, scaleX: 1, scaleY: 1 }),
  changeBackground: () => {},
});

before(async () => {
  fabric = (await import("fabric")).fabric;
  const ms = await import("@/features/editor/utils/magic-start");
  componiProposta = ms.componiProposta;
  componiVesti = ms.componiVesti;
  const fp = await import("@/features/editor/utils/font-pairings");
  FONT_PAIRINGS = fp.FONT_PAIRINGS;
  const render = await import("@/features/editor/utils/magic-start-render");
  disegnaProposta = render.disegnaProposta;
});

describe("disegnaProposta con la veste (voce 148, tranche 3, incarico 249)", () => {
  test("il titolo nasce con fontFamily/fontWeight della veste, il corpo col body", () => {
    const canvas = telaFresca();
    const editor = editorFinto(canvas) as never;
    const scelte = { prompt: PROMPT, formato: { larghezza: 1080, altezza: 1080 } };
    const vesti = componiVesti(scelte, FONT_PAIRINGS);
    const proposta = componiProposta(scelte, vesti[1]);
    disegnaProposta(editor, proposta);
    const titolo = canvas
      .getObjects()
      .find((o) => (o as { name?: string }).name === "magic-start:titolo") as fabric.Textbox;
    const sottotitolo = canvas
      .getObjects()
      .find((o) => (o as { name?: string }).name === "magic-start:sottotitolo") as fabric.Textbox;
    assert.ok(titolo && sottotitolo, "titolo o sottotitolo non sulla tela");
    assert.equal(titolo.fontFamily, vesti[1].titleFont);
    assert.equal(titolo.fontWeight, vesti[1].titleWeight);
    assert.equal(sottotitolo.fontFamily, vesti[1].bodyFont);
    assert.equal(sottotitolo.fontWeight, vesti[1].bodyWeight);
  });

  test("riapribile: toJSON → loadFromJSON conserva il carattere", async () => {
    const canvas = telaFresca();
    const editor = editorFinto(canvas) as never;
    const scelte = { prompt: PROMPT, formato: { larghezza: 1080, altezza: 1080 } };
    const vesti = componiVesti(scelte, FONT_PAIRINGS);
    const proposta = componiProposta(scelte, vesti[2]);
    disegnaProposta(editor, proposta);
    const json = canvas.toJSON(["name"]);
    const enlivened = (await new Promise<fabric.Object[]>((risolvi) => {
      fabric.util.enlivenObjects(
        json.objects as unknown as Record<string, unknown>[],
        (objs: unknown[]) => risolvi(objs as fabric.Object[]),
        "",
      );
    })) as fabric.Object[];
    const titolo2 = enlivened.find(
      (o) => (o as { name?: string }).name === "magic-start:titolo",
    ) as fabric.Textbox;
    assert.equal(titolo2.fontFamily, vesti[2].titleFont);
    assert.equal(titolo2.fontWeight, vesti[2].titleWeight);
  });
});
