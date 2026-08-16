import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, test } from "node:test";
import { JSDOM } from "jsdom";

// ─────────────────────────────────────────────────────────────────────────────
// LA LIBRERIA CREATIVA E IL TESTO-NELLA-FORMA ARRIVANO DIFFERITI (peso editor).
//
// Questi due motori sono usciti dal pacchetto d'apertura dietro un `import()`:
// la libreria creativa (#138) e il runtime del testo-nella-forma (#43). Il
// rischio di quella scelta non e' il peso — quello scende — ma la CORSA sul
// primo gesto: un doppio clic che non trova i gestori, una prima azione che si
// perde mentre il modulo arriva, un Annulla in piu' perche' la transazione
// dello skipSave non c'e'. Queste prove esercitano i motori VERI (non una
// finzione di browser via regex) su un canvas controllato, e fissano:
//  · gli otto gestori esistono appena `initShapeText` torna, e si staccano allo
//    smontaggio (cleanup) — anche come comportamento, non solo come conteggio;
//  · il primo doppio clic apre la scrittura passando dalla transazione, cosi'
//    la casella vuota non e' un passo di cronologia a se';
//  · F2 (il guscio async) apre solo dove si puo' scrivere, e altrove risponde
//    `false` senza nemmeno caricare il motore;
//  · la prima azione creativa differita (addChart) si completa, e addTextPairing
//    resta un solo passo di Annulla (un `save`, skipSave intorno all'add);
//  · l'involucro leggero non trascina piu' i moduli pesanti nel pacchetto
//    iniziale, e `use-editor`/`editor.tsx` rispettano l'ordine e lo smontaggio.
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
let shell: typeof import("../src/features/editor/utils/shape-text");
let runtime: typeof import("../src/features/editor/utils/shape-text-runtime");
let creativa: typeof import("../src/features/editor/utils/creative-library-lazy");

// Canvas finto: implementa solo cio' che i motori toccano davvero
// (getObjects/add/remove/setActiveObject/requestRenderAll + on/off/fire).
interface FakeCanvas {
  objs: any[];
  attivo: any;
  handlers: Map<string, Set<(e: any) => void>>;
  getObjects(): any[];
  add(...o: any[]): void;
  remove(o: any): void;
  setActiveObject(o: any): void;
  requestRenderAll(): void;
  on(name: string, fn: (e: any) => void): void;
  off(name: string, fn: (e: any) => void): void;
  fire(name: string, e: any): void;
}

const NOMI_GESTORI = [
  "mouse:dblclick",
  "object:moving",
  "object:rotating",
  "object:scaling",
  "object:modified",
  "object:removed",
  "text:changed",
  "text:editing:exited",
];

const makeCanvas = (onAdd?: (o: any) => void): FakeCanvas => ({
  objs: [],
  attivo: null,
  handlers: new Map(),
  getObjects() {
    return this.objs;
  },
  add(...o: any[]) {
    for (const x of o) {
      x.canvas = this;
      this.objs.push(x);
      onAdd?.(x);
    }
  },
  remove(o: any) {
    this.objs = this.objs.filter((x) => x !== o);
  },
  setActiveObject(o: any) {
    this.attivo = o;
  },
  requestRenderAll() {},
  on(name: string, fn: (e: any) => void) {
    if (!this.handlers.has(name)) this.handlers.set(name, new Set());
    this.handlers.get(name)!.add(fn);
  },
  off(name: string, fn: (e: any) => void) {
    this.handlers.get(name)?.delete(fn);
  },
  fire(name: string, e: any) {
    for (const fn of this.handlers.get(name) ?? []) fn(e);
  },
});

const flush = () => new Promise((r) => setTimeout(r, 0));

before(async () => {
  ({ fabric } = await import("fabric"));
  // La scrittura vera (`enterEditing`) apre la textarea nascosta del browser:
  // qui interessa che il motore ci ARRIVI, non la meccanica DOM di fabric. La
  // isoliamo con uno stub che registra la chiamata e segna `isEditing`.
  (fabric as any).IText.prototype.enterEditing = function () {
    this.isEditing = true;
    (this as any).__entrato = true;
    return this;
  };
  shell = await import("../src/features/editor/utils/shape-text");
  runtime = await import("../src/features/editor/utils/shape-text-runtime");
  creativa = await import("../src/features/editor/utils/creative-library-lazy");
});

// ── 1) Gestori installati, e staccati allo smontaggio ────────────────────────
test("initShapeText installa gli otto gestori e il cleanup li stacca", () => {
  const canvas = makeCanvas();
  const cleanup = runtime.initShapeText(canvas as any, { transazione: (a) => a() });
  for (const nome of NOMI_GESTORI) {
    assert.equal(canvas.handlers.get(nome)?.size, 1, `manca il gestore ${nome}`);
  }
  cleanup();
  for (const nome of NOMI_GESTORI) {
    assert.equal(canvas.handlers.get(nome)?.size ?? 0, 0, `${nome} non staccato`);
  }
});

// ── 2) Primo doppio clic: apre passando dalla transazione (skipSave) ─────────
test("il primo doppio clic crea la casella dentro la transazione (un solo passo di Annulla)", () => {
  const skipSave = { current: false };
  let skipDuranteAdd: boolean | null = null;
  const canvas = makeCanvas(() => {
    if (skipDuranteAdd === null) skipDuranteAdd = skipSave.current;
  });
  const transazione = (azione: () => void) => {
    const prima = skipSave.current;
    skipSave.current = true;
    try {
      azione();
    } finally {
      skipSave.current = prima;
    }
  };
  runtime.initShapeText(canvas as any, { transazione });

  const forma: any = new fabric.Rect({ width: 200, height: 120, fill: "#2266cc" });
  canvas.add(forma);
  skipDuranteAdd = null; // ignora l'add della forma; guarda quello della casella

  canvas.fire("mouse:dblclick", { target: forma });

  const label = canvas.objs.find((o: any) => o.attachedTo && o.attachedTo === forma.labelAnchor);
  assert.ok(label, "la casella agganciata non e' stata creata");
  assert.equal(label.type, "textbox");
  assert.equal(skipDuranteAdd, true, "la casella vuota non e' passata dalla transazione");
  assert.equal(skipSave.current, false, "skipSave non e' stato ripristinato");
  assert.equal(canvas.attivo, label, "la casella non e' diventata l'oggetto attivo");
  assert.equal((label as any).__entrato, true, "la scrittura non e' stata aperta");
});

// ── 3) F2 (guscio async): apre solo dove si puo' scrivere ────────────────────
test("il guscio apriTestoDellaForma rispetta il cancello e delega al runtime", async () => {
  const canvas = makeCanvas();
  runtime.initShapeText(canvas as any, { transazione: (a) => a() });

  // Non si scrive su una freccia (etichetta sua) ne' su un oggetto bloccato:
  // risposta `false`, e nessuna casella creata.
  assert.equal(await shell.apriTestoDellaForma(canvas as any, { type: "path", name: "connector" }), false);
  assert.equal(await shell.apriTestoDellaForma(canvas as any, { type: "rect", locked: true }), false);
  assert.equal(canvas.objs.length, 0);

  const forma: any = new fabric.Rect({ width: 180, height: 100, fill: "#333333" });
  canvas.add(forma);
  const esito = await shell.apriTestoDellaForma(canvas as any, forma);
  assert.equal(esito, true, "F2 su una forma valida deve aprire");
  const label = canvas.objs.find((o: any) => o.attachedTo === forma.labelAnchor);
  assert.ok(label, "F2 non ha creato la casella");
});

// ── 4) Cleanup come COMPORTAMENTO: dopo lo stacco, gli eventi non agiscono ────
test("dopo il cleanup l'eliminazione della forma non tocca piu' la sua scritta", () => {
  const canvas = makeCanvas();
  const cleanup = runtime.initShapeText(canvas as any, { transazione: (a) => a() });

  const forma: any = new fabric.Rect({ width: 100, height: 100 });
  forma.labelAnchor = "anc-1";
  const label: any = new fabric.Textbox("ciao", { styles: {} });
  label.attachedTo = "anc-1";
  canvas.add(forma, label);

  // Con i gestori attivi, rimuovere la forma rimuove la scritta.
  canvas.fire("object:removed", { target: forma });
  assert.ok(!canvas.objs.includes(label), "la scritta doveva sparire con la forma");

  // Dopo il cleanup lo stesso evento non fa piu' niente.
  const forma2: any = new fabric.Rect({ width: 100, height: 100 });
  forma2.labelAnchor = "anc-2";
  const label2: any = new fabric.Textbox("due", { styles: {} });
  label2.attachedTo = "anc-2";
  canvas.add(forma2, label2);
  cleanup();
  canvas.fire("object:removed", { target: forma2 });
  assert.ok(canvas.objs.includes(label2), "dopo il cleanup il gestore non doveva agire");
});

// ── 5) Creativa differita: la prima azione non si perde, undo preservato ─────
test("la libreria creativa differita completa la prima azione e resta un solo passo di Annulla", async () => {
  const skipSave = { current: false };
  let salvataggi = 0;
  let skipDuranteCoppia: boolean | null = null;
  const canvas = makeCanvas(() => {
    if (skipDuranteCoppia === null) skipDuranteCoppia = skipSave.current;
  });
  const aggiunti: any[] = [];
  const proxy = creativa.createCreativeLibraryLazy({
    canvas: canvas as any,
    getWorkspace: () => ({ width: 900, height: 1200, getCenterPoint: () => ({ x: 450, y: 600 }) } as any),
    addToCanvas: (o: any) => aggiunti.push(o),
    skipSave,
    save: () => {
      salvataggi += 1;
    },
  });

  // addChart: import() differito del motore di disegno, poi l'azione si completa.
  await proxy.addChart("bar", { labels: ["A", "B", "C"], values: [3, 7, 5] });
  assert.equal(aggiunti.length, 1, "il grafico differito non e' stato aggiunto");
  assert.equal(aggiunti[0].type, "group");

  // addTextPairing: due Textbox, un solo salvataggio, skipSave intorno all'add
  // → un solo passo di Annulla, serializzazione dei nomi preservata.
  skipDuranteCoppia = null;
  await proxy.addTextPairing("modern", { heading: "Titolo", body: "Corpo" });
  const nomi = canvas.objs.map((o: any) => o.name);
  assert.ok(nomi.includes("font-pairing-title"), "manca il titolo della coppia");
  assert.ok(nomi.includes("font-pairing-body"), "manca il corpo della coppia");
  assert.equal(salvataggi, 1, "la coppia deve essere UN solo passo di cronologia");
  assert.equal(skipDuranteCoppia, true, "l'add della coppia doveva stare dentro skipSave");
  assert.equal(skipSave.current, false, "skipSave non ripristinato dopo la coppia");
});

// ── 6) addSvg resta una firma sincrona che si completa dopo il caricamento ───
test("addSvg (void, sincrono per il chiamante) aggiunge l'icona dopo il caricamento differito", async () => {
  const canvas = makeCanvas();
  const aggiunti: any[] = [];
  const proxy = creativa.createCreativeLibraryLazy({
    canvas: canvas as any,
    getWorkspace: () => ({ width: 900, height: 1200 } as any),
    addToCanvas: (o: any) => aggiunti.push(o),
    skipSave: { current: false },
    save: () => {},
  });
  const ritorno = proxy.addSvg('<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10"/></svg>', {
    width: 120,
  });
  assert.equal(ritorno, undefined, "addSvg deve restare void per il chiamante");
  for (let i = 0; i < 20 && aggiunti.length === 0; i++) await flush();
  assert.equal(aggiunti.length, 1, "l'icona non e' stata aggiunta dopo il caricamento");
});

// ── 7) Invarianti strutturali del differimento e dell'ordine ─────────────────
test("l'involucro non trascina i moduli pesanti; use-editor ed editor.tsx rispettano ordine e smontaggio", () => {
  const guscio = readFileSync("src/features/editor/utils/shape-text.ts", "utf8");
  // Il guscio eager NON deve importare (staticamente) i moduli pesanti: solo
  // il predicato, i tipi e il caricatore differito.
  assert.doesNotMatch(guscio, /^import\s+\{[^}]*\}\s+from\s+"@\/features\/editor\/utils\/connector-links"/m);
  assert.doesNotMatch(guscio, /^import\s+\{[^}]*\}\s+from\s+"@\/features\/editor\/utils\/testo-nella-forma"/m);
  assert.match(guscio, /import\("@\/features\/editor\/utils\/shape-text-runtime"\)/);

  const rt = readFileSync("src/features/editor/utils/shape-text-runtime.ts", "utf8");
  assert.match(rt, /from "@\/features\/editor\/utils\/connector-links"/);
  assert.match(rt, /from "@\/features\/editor\/utils\/testo-nella-forma"/);

  // La readiness/cancellazione vive ora nella porta `installShapeTextWhenReady`
  // (shape-text.ts): il canvas si espone SOLO dopo initShapeText, dentro il
  // .then e non nel .catch. Stesso invariante di prima, nella nuova sede.
  const iThen = guscio.indexOf("loadShapeTextRuntime()");
  const iInit = guscio.indexOf("initShapeText(canvas, { transazione })", iThen);
  const iReady = guscio.indexOf("onReady()", iThen);
  const iCatch = guscio.indexOf(".catch(", iThen);
  assert.ok(iThen >= 0 && iInit > iThen, "initShapeText deve stare nel then del caricamento");
  assert.ok(iReady > iInit, "onReady (esposizione canvas) deve venire DOPO initShapeText");
  assert.ok(iReady < iCatch, "onReady deve stare dentro il then, non nel catch");

  // use-editor delega alla porta e monta il canvas nel callback `onReady`, non
  // prima: nessuna chiamata sincrona residua a initShapeText/loadShapeTextRuntime.
  const ue = readFileSync("src/features/editor/hooks/use-editor.ts", "utf8");
  const iInstall = ue.indexOf("installShapeTextWhenReady(initialCanvas, {");
  const iOnReady = ue.indexOf("onReady:", iInstall);
  const iSetCanvas = ue.indexOf("setCanvas(initialCanvas)", iInstall);
  assert.ok(iInstall >= 0, "use-editor deve delegare a installShapeTextWhenReady");
  assert.ok(iOnReady > iInstall, "onReady deve far parte della chiamata alla porta");
  assert.ok(iSetCanvas > iOnReady, "setCanvas deve stare DENTRO onReady");
  assert.doesNotMatch(ue, /loadShapeTextRuntime\(\)/);
  assert.doesNotMatch(ue, /initShapeText\(/);

  // editor.tsx: lo smontaggio del testo-nella-forma precede canvas.dispose().
  const ed = readFileSync("src/features/editor/components/editor.tsx", "utf8");
  const iDisp = ed.indexOf("smontaShapeText?.()");
  const iCanvasDisp = ed.indexOf("canvas.dispose()", iDisp);
  assert.ok(iDisp >= 0 && iCanvasDisp > iDisp, "smontaShapeText deve precedere canvas.dispose()");
});
