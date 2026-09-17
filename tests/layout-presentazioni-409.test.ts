import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { before, test } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 409 — LA GRIGLIA DEI LAYOUT DELLE PRESENTAZIONI (voce 141-A).
//
// Il criterio della voce si chiama «senza pagine bianche» apposta: qui si
// GENERANO tutte le combinazioni tipo × stile (con Fabric vero in Node, idioma
// JSDOM+fabric di adesivo-sottogruppo-fabric-253) e la prova cade se UNA SOLA
// produce una slide vuota, senza testo o senza lo sfondo del tema.
// ─────────────────────────────────────────────────────────────────────────────

// Lo shim del DOM va su PRIMA che fabric venga importato (dinamico, nel before).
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
type DeckMod = typeof import("../src/features/editor/utils/deck");
import type { DeckSlide, SlideType } from "../src/features/editor/utils/deck";
type DeckSpec = {
  title: string;
  subtitle: string;
  slides: DeckSlide[];
  palette: { bg: string; surface: string; primary: string; accent: string; text: string; muted: string };
  style: DeckMod["STYLES"][number];
};

let fabric: Fabric;
let mod: DeckMod;

const CONTENUTO: { [K in SlideType]: DeckSlide } = {
  title: { type: "title", heading: "Il titolo", subheading: "Il sottotitolo" },
  content: { type: "content", heading: "Contenuto", bullets: ["Primo punto", "Secondo punto"] },
  section: { type: "section", heading: "Una sezione", subheading: "Il perché" },
  closing: { type: "closing", heading: "Grazie", subheading: "Domande?" },
  "two-col": {
    type: "two-col",
    heading: "Punti chiave",
    bullets: ["Uno", "Due", "Tre", "Quattro"],
  },
  quote: { type: "quote", heading: "La citazione", subheading: "L'autore" },
  stats: {
    type: "stats",
    heading: "I numeri",
    bullets: ["3×|più veloce", "87%|al primo uso"],
  },
  timeline: {
    type: "timeline",
    heading: "La nostra storia",
    bullets: ["2024|L'idea", "2025|Il rilascio", "2026|Mille utenti"],
  },
  agenda: {
    type: "agenda",
    heading: "Agenda",
    bullets: ["Il contesto", "I risultati", "I passi prossimi"],
  },
  contatti: {
    type: "contatti",
    heading: "Restiamo in contatto",
    bullets: ["email|ciao@esempio.it", "web|www.esempio.it"],
  },
};

const editorFinto = () => {
  const canvas = new fabric.Canvas(null as unknown as HTMLCanvasElement, {
    width: 1920,
    height: 1080,
  });
  (canvas as unknown as { requestRenderAll: () => void }).requestRenderAll = () => canvas;
  const sfondi: string[] = [];
  const editor = {
    canvas,
    getWorkspace: () => ({ left: 0, top: 0, width: 1920, height: 1080 }),
    changeBackground: (colore: string) => sfondi.push(colore),
  };
  return { editor, canvas, sfondi };
};

before(async () => {
  ({ fabric } = await import("fabric"));
  mod = await import("../src/features/editor/utils/deck");
});

test("la griglia ha almeno 10 tipi × 6 stili = 60 layout", () => {
  assert.ok(mod.SLIDE_TYPES.length >= 10, `i tipi sono ${mod.SLIDE_TYPES.length}`);
  assert.ok(mod.STYLES.length >= 6, `gli stili sono ${mod.STYLES.length}`);
  assert.ok(
    mod.SLIDE_TYPES.length * mod.STYLES.length >= 60,
    `${mod.SLIDE_TYPES.length} × ${mod.STYLES.length} = ${mod.SLIDE_TYPES.length * mod.STYLES.length} layout`,
  );
  // i sette di oggi sono ancora tutti lì
  for (const vecchio of ["title", "content", "section", "closing", "two-col", "quote", "stats"]) {
    assert.ok(mod.SLIDE_TYPES.includes(vecchio as never), `«${vecchio}» resta`);
  }
  // e i tre nuovi sono quelli scelti con la lettera
  for (const nuovo of ["timeline", "agenda", "contatti"]) {
    assert.ok(mod.SLIDE_TYPES.includes(nuovo as never), `«${nuovo}» c'è`);
  }
});

test("ogni stile ha i suoi font, dai quattro già in casa", () => {
  for (const stile of mod.STYLES) {
    const f = mod.fontForStyle(stile);
    assert.ok(f.head.length > 0 && f.body.length > 0, `${stile}: head=${f.head}, body=${f.body}`);
  }
  for (const nuovo of ["notte", "carta", "minimale"] as const) {
    assert.ok(mod.STYLES.includes(nuovo), `lo stile «${nuovo}» c'è`);
  }
});

test("senza pagine bianche: tutte le combinazioni tipo × stile producono slide piena", () => {
  const combinate: string[] = [];
  let bianche = 0;
  for (const tipo of mod.SLIDE_TYPES) {
    for (const stile of mod.STYLES) {
      const { editor, canvas, sfondi } = editorFinto();
      const prima = canvas.getObjects().length;
      const spec: DeckSpec = {
        ...mod.fallbackDeck("collaudo 409"),
        palette: {
          bg: "#0E1533", surface: "#1B2450", primary: "#6C8CFF",
          accent: "#FFC24B", text: "#F5F7FF", muted: "#AEB8E8",
        },
        style: stile,
      };
      mod.buildSlide(editor as never, CONTENUTO[tipo], spec, 1, 10);
      const objs = canvas.getObjects().slice(prima);
      const testi = objs.filter(
        (o) => typeof (o as unknown as { text?: string }).text === "string" &&
          String((o as unknown as { text?: string }).text).trim().length > 0,
      );
      const piena = objs.length >= 3 && testi.length >= 1;
      if (!piena) bianche += 1;
      // la pagina non è bianca nemmeno nello sfondo: è il token bg della palette
      assert.ok(sfondi.every((c) => c === "#0E1533"), `${tipo}×${stile}: lo sfondo è il token del tema`);
      combinate.push(`${tipo}×${stile}: ${objs.length} oggetti, ${testi.length} testi`);
    }
  }
  assert.equal(bianche, 0, `pagine bianche: ${bianche}\n${combinate.join("\n")}`);
  assert.equal(combinate.length, mod.SLIDE_TYPES.length * mod.STYLES.length, "tutte le combinazioni generate");
});

test("il deck deterministico mostra i tre tipi nuovi, e il sanitizer non li butta via", () => {
  const deck = mod.fallbackDeck("collaudo 409");
  for (const tipo of ["timeline", "agenda", "contatti"] as const) {
    const slide = deck.slides.find((s) => s.type === tipo);
    assert.ok(slide, `il deck d'esempio contiene «${tipo}»`);
    assert.ok(slide!.heading.length > 0, `«${tipo}» ha un titolo`);
    assert.ok((slide!.bullets ?? []).length > 0, `«${tipo}» ha contenuto d'esempio`);
  }
  // il sanitizer riconosce i tipi nuovi e non li butta via (il titolo resta
  // in testa per contratto: timeline alla seconda posizione)
  const riciclato = mod.sanitizeDeck(
    {
      slides: [
        { type: "title", heading: "Il titolo" },
        { type: "timeline", heading: "X", bullets: ["2024|Y"] },
      ],
    },
    "prova",
  );
  assert.equal(riciclato.slides[1].type, "timeline", "timeline sopravvive al sanitizer");
});
