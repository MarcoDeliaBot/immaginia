// Verifica che la rotellina di rotazione (controllo mtr di Fabric) sia
// posizionata SOTTO l'oggetto (Marco 23/7), non sopra. Testa il modulo VERO
// (setupRotationControl), montando un window minimo con jsdom così la guardia
// `typeof window === "undefined"` non blocca l'esecuzione in Node.
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>");
globalThis.window = dom.window;
globalThis.document = dom.window.document;
// Fabric controlla `document instanceof Document` al caricamento: servono i
// costruttori DOM di jsdom come global.
for (const name of [
  "Document",
  "HTMLDocument",
  "HTMLElement",
  "HTMLCanvasElement",
  "Element",
  "Node",
]) {
  if (dom.window[name]) globalThis[name] = dom.window[name];
}
// navigator è di sola lettura in Node 22: lo definiamo solo se manca
if (!globalThis.navigator) {
  Object.defineProperty(globalThis, "navigator", {
    value: dom.window.navigator,
    configurable: true,
  });
}

const failures = [];
const check = (cond, msg) => {
  console.log(cond ? "PASS ·" : "FAIL ·", msg);
  if (!cond) failures.push(msg);
};

const { fabric } = await import("fabric");
const { setupRotationControl } = await import(
  "../src/features/editor/utils/editor-object-helpers.ts"
);

const mtr0 = fabric.Object.prototype.controls?.mtr;
check(Boolean(mtr0), "il controllo mtr esiste sul prototipo");
// stato di partenza di Fabric: sopra l'oggetto (y negativo / offset negativo)
check(mtr0.y === -0.5, "prima: mtr.y = -0.5 (bordo superiore, default Fabric)");

setupRotationControl();

const mtr = fabric.Object.prototype.controls.mtr;
check(mtr.y === 0.5, `dopo: mtr.y = 0.5 (bordo INFERIORE) — è ${mtr.y}`);
check(mtr.offsetY === 32, `dopo: mtr.offsetY = 32 (32px sotto) — è ${mtr.offsetY}`);
check(mtr.offsetY > 0, "offsetY POSITIVO → la maniglia sta sotto, non sopra");
check(typeof mtr.render === "function", "il disegno personalizzato è ancora attivo");
check(fabric.Object.prototype.snapAngle === 15, "snap di rotazione a 15° attivo");

console.log(
  `\n${failures.length ? "✗" : "✓"} rotellina: ${
    6 - failures.length
  }/6`,
);
process.exit(failures.length ? 1 : 0);
