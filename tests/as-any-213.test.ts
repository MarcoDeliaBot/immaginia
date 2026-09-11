import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// IL CRICCHETTO della tranche 3 (voce 42, incarico 213): i cinque file curati
// non devono più vedere NESSUN `as any` — un cast rimesso lo fa arrossire.
//
// Dichiarato non toccato: `text-effects.ts` (1 cast vero + 3 nei commenti,
// fuori territorio di questa tranche) e i tre file della 143 (già a 1).
// ─────────────────────────────────────────────────────────────────────────────

const CINQUE = [
  "src/features/editor/components/shape-sidebar.tsx",
  "src/features/editor/components/ai-sidebar.tsx",
  "src/features/editor/components/properties-panel.tsx",
  "src/features/editor/components/page-strip.tsx",
  "src/features/editor/utils/pptx-export.ts",
];

describe("as any tranche 3 (voce 42, incarico 213)", () => {
  for (const file of CINQUE) {
    test(`zero \`as any\` in ${file.split("/").pop()}`, () => {
      const s = readFileSync(file, "utf8");
      const n = (s.match(/\bas any\b/g) ?? []).length;
      assert.equal(n, 0, `${file}: ${n} cast rimasti`);
    });
  }

  test("text-effects: dichiarato non toccato (1 vero + 3 commenti)", () => {
    const s = readFileSync("src/features/editor/utils/text-effects.ts", "utf8");
    const n = (s.match(/\bas any\b/g) ?? []).length;
    assert.equal(n, 4, `text-effects: ${n} occorrenze (attese 4: 1 vero + 3 commenti)`);
  });
});
