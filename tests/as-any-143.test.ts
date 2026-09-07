// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 143 — GLI «AS ANY», SECONDA PASSATA DEI GEMELLI (voce 42).
//
// Cricchetto locale sui tre file curati: si pretende che gli `as any` restino
// ≤ 5 IN TOTALE (consegna vera: 1 — vedi sotto). Il cancello generale del
// `test:budgets` non vede ancora questo numero: sarà ZCode ad abbassarlo alla
// fusione, come ha fatto per i 155 dell'84.
//
// L'UNO rimasto è dichiarato, non dimenticato: editor-context-menu.tsx passa
// «centerV» ad alignObjects, che vuole «middleV» (AlignDir) — quel pulsante di
// centratura verticale del menu contestuale oggi è un no-op silenzioso, e
// togliere il cast senza correggere la stringa nasconderebbe il bug sotto un
// tipo sbagliato. Correggerlo è cambiare la logica: arresto 2 della lettera,
// resta il cast col commento sul posto.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { it } from "node:test";

const FILE = (rel: string) => readFileSync(join(process.cwd(), rel), "utf8");

const BERSAGLI = [
  "src/features/editor/utils/grid-guides.ts",
  "src/features/editor/utils/editor-object-helpers.ts",
  "src/features/editor/components/editor-context-menu.tsx",
];

it("gli as any nei tre file curati restano ≤ 5 in totale (consegna 143: 1)", () => {
  let totale = 0;
  for (const rel of BERSAGLI) {
    const n = FILE(rel).match(/as any/g)?.length ?? 0;
    totale += n;
  }
  assert.ok(totale <= 5, `as any nei tre file: ${totale} (attesi ≤ 5)`);
  assert.equal(totale, 1, "se cambiano i numeri, si riscrive questo cricchetto col numero vero");
});

it("l'unico as any rimasto è quello dichiarato: il no-op centerV del menu contestuale", () => {
  for (const rel of BERSAGLI) {
    if (rel.includes("grid-guides") || rel.includes("editor-object-helpers")) {
      const n = FILE(rel).match(/as any/g)?.length ?? 0;
      assert.equal(n, 0, `${rel}: doveva restare a zero`);
    }
  }
  const menu = FILE(BERSAGLI[2]);
  const riga = menu.split("\n").find((l) => l.includes("alignObjects(dir as any)"));
  assert.ok(riga, "il cast dichiarato non si tocca: o sparito il bug o sparito il commento");
  assert.ok(menu.includes("BUG VISTO TYPIZLANDO"), "manca la dichiarazione del bug sul posto");
});
