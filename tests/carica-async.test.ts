import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { caricaJsonSenzaCongelare } from "../src/features/editor/utils/carica-async";

// ─────────────────────────────────────────────────────────────────────────────
// IL CONFINE LEGGERO (voce 95): decide la strada senza tirare dentro il pesante.
//
// JSON senza filtri → via NATIVA (`canvas.loadFromJSON`), e il modulo pesante
// (worker, kernel) NON si tocca — cosi' il budget dell'apertura editor non si
// carica della logica dei filtri. JSON con filtri → si delega al pesante.
// ─────────────────────────────────────────────────────────────────────────────

const brightness = { type: "Brightness", brightness: 0.3 };

describe("carica-async: fast path nativo vs delega al pesante", () => {
  it("nessun filtro → via nativa, il pesante NON viene chiamato", async () => {
    let nativa = false;
    let pesante = false;
    const canvas: any = { loadFromJSON: (_j: any, cb: any) => { nativa = true; cb(); } };
    await caricaJsonSenzaCongelare(canvas, { objects: [{ type: "image" }] }, {
      caricaConFiltri: async () => { pesante = true; },
    });
    assert.equal(nativa, true, "carica in modo nativo");
    assert.equal(pesante, false, "NON tocca il modulo pesante");
  });

  it("con filtri → delega al pesante, non usa la via nativa", async () => {
    let pesante = false;
    const canvas: any = { loadFromJSON: () => { throw new Error("non deve passare di qui"); } };
    await caricaJsonSenzaCongelare(canvas, { objects: [{ type: "image", filters: [brightness] }] }, {
      caricaConFiltri: async () => { pesante = true; },
    });
    assert.equal(pesante, true);
  });

  it("filtri annidati in un gruppo → delega al pesante", async () => {
    let pesante = false;
    const canvas: any = { loadFromJSON: () => { throw new Error("non deve passare di qui"); } };
    await caricaJsonSenzaCongelare(
      canvas,
      { objects: [{ type: "group", objects: [{ type: "image", filters: [brightness] }] }] },
      { caricaConFiltri: async () => { pesante = true; } },
    );
    assert.equal(pesante, true);
  });
});
