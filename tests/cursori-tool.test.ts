import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  applicaCursoriTool,
  CURSORI_DI_RIPOSO,
  CURSORI_PER_TOOL,
} from "@/features/editor/utils/cursori-tool";

// ─────────────────────────────────────────────────────────────────────────────
// 144-C — IL CURSORE CONTESTUALE: la mappa e la sua applicazione, senza browser.
// Che il puntatore SIA davvero quello sullo schermo lo dice lo screenshot e2e;
// qui si prova che la regola è giusta: ogni tool ha i suoi cursori, i tool non
// mappati tornano ai valori di riposo, e la funzione scrive SOLO proprietà.
// ─────────────────────────────────────────────────────────────────────────────

type Tela = { defaultCursor: string; hoverCursor: string; freeDrawingCursor: string };

const tela = (): Tela => ({
  defaultCursor: "default",
  hoverCursor: "move",
  freeDrawingCursor: "crosshair",
});

describe("la mappa dei cursori per tool (144-C)", () => {
  it("Testo chiede il cursore di testo", () => {
    assert.equal(CURSORI_PER_TOOL.text?.default, "text");
    assert.equal(CURSORI_PER_TOOL.text?.hover, "text");
  });

  it("Forma chiede il crosshair", () => {
    assert.equal(CURSORI_PER_TOOL.shapes?.default, "crosshair");
    assert.equal(CURSORI_PER_TOOL.shapes?.hover, "crosshair");
  });

  it("Disegna chiede il pennello, anche in modalità disegno libero", () => {
    const c = CURSORI_PER_TOOL.draw;
    assert.ok(c, "manca il tool draw");
    assert.match(c.default, /^url\("data:image\/svg\+xml/);
    assert.equal(c.freeDrawing, c.default, "in disegno libero il pennello resta");
  });

  it("la penna è nella mappa col suo valore, così il ripristino non la smentisce", () => {
    // editor-pen.ts scrive crosshair da sola: se il ripristino scrivesse
    // freccia sopra, l'ordine dei due effettideciderebbe il cursore.
    assert.equal(CURSORI_PER_TOOL.pen?.default, "crosshair");
  });
});

describe("applicaCursoriTool", () => {
  it("scrive i cursori del tool attivo sulla tela", () => {
    const t = tela();
    applicaCursoriTool(t, "text");
    assert.equal(t.defaultCursor, "text");
    assert.equal(t.hoverCursor, "text");
  });

  it("a tool non mappato (select) torna il riposo — i default di fabric", () => {
    const t = tela();
    applicaCursoriTool(t, "draw");
    assert.notEqual(t.defaultCursor, CURSORI_DI_RIPOSO.default);
    applicaCursoriTool(t, "select");
    assert.equal(t.defaultCursor, "default");
    assert.equal(t.hoverCursor, "move");
    assert.equal(t.freeDrawingCursor, "crosshair");
  });

  it("con tool null ripristina: è la strada dell'effetto allo smontaggio", () => {
    const t = tela();
    applicaCursoriTool(t, "shapes");
    applicaCursoriTool(t, null);
    assert.equal(t.defaultCursor, "default");
    assert.equal(t.hoverCursor, "move");
  });
});
