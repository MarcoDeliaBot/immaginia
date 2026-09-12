// ─────────────────────────────────────────────────────────────────────────────
// STILI SENZA UNA PROPRIETÀ (voce 310 — incarico 238). Puro.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { stiliSenza } from "@/features/editor/utils/testo-stili";

describe("stiliSenza (voce 310 — 238)", () => {
  it("toglie la proprietà dai caratteri e conserva il resto intatto", () => {
    assert.deepEqual(
      stiliSenza({ 0: { 0: { underline: true, fill: "#f00" } } }, "underline"),
      { 0: { 0: { fill: "#f00" } } },
    );
  });

  it("una mappa vuota torna vuota", () => {
    assert.deepEqual(stiliSenza({}, "underline"), {});
  });

  it("una riga senza la proprietà non cambia", () => {
    const input = { 2: { 3: { fill: "#0f0", fontWeight: 700 } } };
    assert.deepEqual(stiliSenza(input, "underline"), input);
  });

  it("più righe, più caratteri, solo quella proprietà via", () => {
    const input = {
      0: {
        0: { underline: true, fill: "#111" },
        1: { fill: "#222" },
        5: { underline: true, stroke: "#333" },
      },
      1: { 2: { underline: false, fill: "#444" } },
    };
    assert.deepEqual(stiliSenza(input, "underline"), {
      0: {
        0: { fill: "#111" },
        1: { fill: "#222" },
        5: { stroke: "#333" },
      },
      1: { 2: { fill: "#444" } },
    });
  });

  it("l'input non viene mutato (esce una mappa nuova)", () => {
    const input = { 0: { 0: { underline: true, fill: "#f00" } } };
    const copia = JSON.parse(JSON.stringify(input));
    stiliSenza(input, "underline");
    assert.deepEqual(input, copia);
  });
});
