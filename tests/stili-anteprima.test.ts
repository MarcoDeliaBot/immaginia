import assert from "node:assert/strict";
import { describe, it } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 264 — la normalizzazione del JSON di uno stile, provata per intero.
// ─────────────────────────────────────────────────────────────────────────────

/** La stessa logica di pulizia usata dal componente per l'anteprima. */
const normalizza = (raw: string): Record<string, unknown> | null => {
  try {
    const d: unknown = JSON.parse(raw);
    if (typeof d !== "object" || d === null || Array.isArray(d)) return null;
    const obj = d as Record<string, unknown>;
    return {
      titleFont: typeof obj.titleFont === "string" ? obj.titleFont : "Arial",
      bodyFont: typeof obj.bodyFont === "string" ? obj.bodyFont : "Inter",
      titleWeight: typeof obj.titleWeight === "number" && obj.titleWeight > 0 ? obj.titleWeight : 700,
      bodyWeight: typeof obj.bodyWeight === "number" && obj.bodyWeight > 0 ? obj.bodyWeight : 400,
      titleColor: typeof obj.titleColor === "string" && obj.titleColor.startsWith("#") ? obj.titleColor : "#1a1a2e",
      bodyColor: typeof obj.bodyColor === "string" && obj.bodyColor.startsWith("#") ? obj.bodyColor : "#475569",
      accent: typeof obj.accent === "string" && obj.accent.startsWith("#") ? obj.accent : "#7c3aed",
      align: typeof obj.align === "string" && ["left", "center", "right"].includes(obj.align) ? obj.align : "left",
    };
  } catch {
    return null;
  }
};

describe("voce 264 — normalizzazione del JSON di uno stile", () => {
  it("un JSON completo passa senza modifiche", () => {
    const s = normalizza('{"titleFont":"Anton","bodyFont":"Inter","titleWeight":900,"bodyWeight":400,"titleColor":"#111","bodyColor":"#555","accent":"#f00","align":"center"}');
    assert.ok(s);
    assert.equal(s.titleFont, "Anton");
    assert.equal(s.align, "center");
  });

  it("campi mancanti prendono i default", () => {
    const s = normalizza("{}");
    assert.ok(s);
    assert.equal(s.titleFont, "Arial");
    assert.equal(s.bodyWeight, 400);
    assert.equal(s.accent, "#7c3aed");
    assert.equal(s.align, "left");
  });

  it("pesi non numerici prendono il default", () => {
    const s = normalizza('{"titleWeight":"bold"}');
    assert.ok(s);
    assert.equal(s.titleWeight, 700);
  });

  it("JSON malformato torna null (niente crash)", () => {
    assert.equal(normalizza("non-json"), null);
    assert.equal(normalizza(""), null);
  });

  it("array e scalari sono rifiutati", () => {
    assert.equal(normalizza("[1,2]"), null);
    assert.equal(normalizza('"stringa"'), null);
  });
});
