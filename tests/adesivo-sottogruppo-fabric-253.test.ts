import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { before, describe, test } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// IL CARICAMENTO COL SOTTO-GRUPPO ANIMATO (voce 140, tranche 5 — 253), con
// l'idioma JSDOM+fabric di composizioni-86.
//
// addSvg con `animation.gruppo`: la cima è UN gruppo con DUE figli (resto +
// parte), `raccogliBersagli` vede UN solo bersaglio e lo dice FIGLIO, e
// l'animazione sopravvive alla serializzazione.
//
// CONTROLLO POSITIVO fatto a mano in consegna: senza `gruppo` il bersaglio è
// la cima (`figlio: false`) — esito stampato.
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
type Tools = ReturnType<typeof import("@/features/editor/utils/creative-library-tools").createCreativeLibraryTools>;
type Gruppi = typeof import("@/features/editor/utils/animation-gruppi");

let fabric: Fabric;
let tools: Tools;
let raccogliBersagli: Gruppi["raccogliBersagli"];
let canvas: import("fabric").fabric.Canvas;

const leggiFirework = (): string => readFileSync("public/stickers/day35-firework.svg", "utf8");

const aspetta = async (quando: () => boolean): Promise<void> => {
  for (let i = 0; i < 50 && !quando(); i++) {
    await new Promise((r) => setTimeout(r, 20));
  }
};

before(async () => {
  ({ fabric } = await import("fabric"));
  const gr = await import("@/features/editor/utils/animation-gruppi");
  raccogliBersagli = gr.raccogliBersagli;
  const ct = await import("@/features/editor/utils/creative-library-tools");
  canvas = new fabric.Canvas(null as unknown as HTMLCanvasElement, { width: 800, height: 800 });
  tools = ct.createCreativeLibraryTools({
    canvas,
    getWorkspace: () => undefined,
    addToCanvas: (o) => {
      canvas.add(o);
    },
    skipSave: { current: false },
    save: () => {},
  }) as Tools;
});

describe("addSvg con animation.gruppo (voce 140, tranche 5, incarico 253)", () => {
  test("la cima è un gruppo con DUE figli e uno porta l'animazione", async () => {
    tools.addSvg(leggiFirework(), {
      animation: { loop: "pulsa", duration: 1.1, gruppo: "XMLID_22_" },
    });
    await aspetta(() => canvas.getObjects().length === 1);
    const cima = canvas.getObjects()[0] as unknown as {
      getObjects?: () => unknown[];
    };
    assert.ok(cima, "il gruppo non è sul canvas");
    const figli = (cima.getObjects?.() ?? []) as Array<{
      objectId?: string;
      anim?: { loop?: string };
    }>;
    assert.equal(figli.length, 2);
    const animati = figli.filter((f) => Boolean(f.anim));
    assert.equal(animati.length, 1);
    assert.equal(animati[0].anim?.loop, "pulsa");
  });

  test("raccogliBersagli dà UN bersaglio, figlio, con l'id di parte", async () => {
    const bersagli = raccogliBersagli(canvas.getObjects() as never[]);
    const veri = bersagli.filter((b) => b.figlio);
    assert.equal(veri.length, 1);
    assert.equal(veri[0].figlio, true);
    const figli = (
      (canvas.getObjects()[0] as unknown as { getObjects: () => unknown[] }).getObjects() ?? []
    ) as Array<{ objectId?: string; anim?: { loop?: string } }>;
    assert.equal(veri[0].objectId, figli.find((f) => f.anim)?.objectId);
  });

  test("senza `gruppo` il bersaglio è la CIMA, come oggi (controllo positivo)", async () => {
    const ct = await import("@/features/editor/utils/creative-library-tools");
    const canvas2 = new fabric.Canvas(null as unknown as HTMLCanvasElement, { width: 800, height: 800 });
    const tools2 = ct.createCreativeLibraryTools({
      canvas: canvas2,
      getWorkspace: () => undefined,
      addToCanvas: (o) => {
        canvas2.add(o);
      },
      skipSave: { current: false },
      save: () => {},
    }) as Tools;
    tools2.addSvg(leggiFirework(), { animation: { loop: "pulsa", duration: 1.1 } });
    await aspetta(() => canvas2.getObjects().length === 1);
    const bersagli = raccogliBersagli(canvas2.getObjects() as never[]);
    assert.equal(bersagli.length, 1);
    assert.equal(bersagli[0].figlio, false);
  });

  test("il figlio con anim sopravvive a toJSON → enliven", async () => {
    const json = canvas.toJSON(["name", "objectId", "anim"]);
    const enlivened = (await new Promise<fabric.Object[]>((risolvi) => {
      fabric.util.enlivenObjects(
        json.objects as unknown as Record<string, unknown>[],
        (objs: unknown[]) => risolvi(objs as fabric.Object[]),
        "",
      );
    })) as fabric.Object[];
    const cima = enlivened[0] as unknown as { getObjects: () => unknown[] };
    const figli = cima.getObjects() as Array<{ anim?: { loop?: string }; objectId?: string }>;
    assert.equal(figli.filter((f) => f.anim?.loop === "pulsa").length, 1);
    assert.ok(figli.find((f) => f.anim)?.objectId, "il figlio animato conserva la sua identità");
  });
});
