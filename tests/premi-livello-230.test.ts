// ─────────────────────────────────────────────────────────────────────────────
// IL PREMIO DI LIVELLO SI REGGE DA SOLO (voce 35, tranche 1 — incarico 230).
//
// `premi-livello.ts` è puro e NON importa quest.ts (per non portare `en-quest`
// nel pacchetto dell'editor). Il prezzo di quella libertà sarebbe la soglia
// scritta due volte: qui la incrociamo con `QUEST_LEVELS` della rotta vera —
// se qualcuno alza `xpMinimo` a mano, questa suite arrossisce.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { BUILTIN_TEMPLATES } from "@/features/editor/data/builtin-templates";
import {
  PACCHETTI_PREMIO,
  premioDelModello,
} from "@/features/editor/utils/premi-livello";
import { QUEST_LEVELS } from "@/lib/quest";

describe("il premio di livello (voce 35, tranche 1)", () => {
  it("un modello fuori dai pacchetti non è premio, a qualunque XP", () => {
    assert.equal(premioDelModello("builtin-griglia-quadretti", 9_999), null);
    assert.equal(premioDelModello("non-esiste", 300), null);
  });

  it("a 249 XP è ancora bloccato, a 250 è tuo", () => {
    for (const pacchetto of PACCHETTI_PREMIO) {
      for (const id of pacchetto.templateIds) {
        assert.equal(premioDelModello(id, 249)?.sbloccato, false, id);
        assert.equal(premioDelModello(id, 250)?.sbloccato, true, id);
      }
    }
  });

  it("i modelli del pacchetto esistono nei built-in e sono Pro", () => {
    for (const pacchetto of PACCHETTI_PREMIO) {
      for (const id of pacchetto.templateIds) {
        const modello = BUILTIN_TEMPLATES.find((t) => t.id === id);
        assert.ok(modello, `manca nei built-in: ${id}`);
        assert.equal(modello.isPro, true, id);
      }
    }
  });

  it("la soglia è quella VERA del livello Creatore, non una copia", () => {
    const creatore = QUEST_LEVELS.find(
      (livello) => livello.name === "quest.level.creator",
    );
    assert.ok(creatore, "il livello Creatore non c'è in QUEST_LEVELS");
    for (const pacchetto of PACCHETTI_PREMIO) {
      if (pacchetto.livello === "quest.level.creator") {
        assert.equal(pacchetto.xpMinimo, creatore.xp);
      }
    }
  });
});
