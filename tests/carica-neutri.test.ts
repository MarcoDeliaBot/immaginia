import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { caricaJsonSenzaCongelare } from "../src/features/editor/utils/carica-async";

// ─────────────────────────────────────────────────────────────────────────────
// LA VIA DEI FILTRI SOLO-NEUTRI (voce 95, audit Work).
//
// Una catena di filtri TUTTI NEUTRI (es. Brightness a 0, Convolute identita')
// non cambia i pixel: NON deve tirare dentro worker/kernel (il chunk pesante).
// Ma nemmeno si puo' caricare il JSON non strippato in Fabric — che
// applicherebbe i filtri in modo sincrono: si STRIPPA lo stesso, si carica il
// JSON pulito, e si RIVIVIFICANO le istanze neutre (ordine/parametri esatti)
// SENZA calcolo pixel.
//
// ⚠️ Un tipo IGNOTO non e' MAI neutro: va sul percorso effettivo, che fallisce
// visibilmente. La classificazione usa una whitelist conservativa, non indovina.
// ─────────────────────────────────────────────────────────────────────────────

const img = (filters: any[]) => ({ type: "image", filters });
const brightness0 = { type: "Brightness", brightness: 0 };       // neutro
const brightnessOn = { type: "Brightness", brightness: 0.3 };    // effettivo
const convIdent = { type: "Convolute", matrix: [0, 0, 0, 0, 1, 0, 0, 0, 0], opaque: false }; // neutro
const sepia = { type: "Sepia" };                                 // MAI neutro (mainParameter false)
const ignoto = { type: "Resize", scaleX: 0.5 };                  // MAI neutro
const halftone = { type: "ImmHalftone", amount: 6 };             // fx: MAI neutro

const rotta = async (json: any) => {
  let pesante = false;
  let neutro = false;
  const canvas = { loadFromJSON: () => { throw new Error("non deve caricare unstripped in nativo"); } };
  await caricaJsonSenzaCongelare(canvas, json, {
    caricaConFiltri: async () => { pesante = true; },
    caricaNeutri: async () => { neutro = true; },
  });
  return { pesante, neutro };
};

describe("carica-neutri: routing conservativo", () => {
  it("solo-neutri (Brightness 0) → via NEUTRA leggera, NON il pesante", async () => {
    const { pesante, neutro } = await rotta({ objects: [img([brightness0])] });
    assert.equal(pesante, false, "niente worker/kernel per filtri neutri");
    assert.equal(neutro, true, "via neutra leggera");
  });

  it("Convolute identita' e' neutro", async () => {
    const { pesante, neutro } = await rotta({ objects: [img([convIdent])] });
    assert.equal(pesante, false);
    assert.equal(neutro, true);
  });

  it("filtro EFFETTIVO (Brightness 0.3) → pesante", async () => {
    const { pesante, neutro } = await rotta({ objects: [img([brightnessOn])] });
    assert.equal(pesante, true);
    assert.equal(neutro, false);
  });

  it("sottoclasse ColorMatrix (Sepia) NON e' neutra → pesante", async () => {
    const { pesante } = await rotta({ objects: [img([sepia])] });
    assert.equal(pesante, true);
  });

  it("fx (ImmHalftone) NON e' mai neutro → pesante", async () => {
    const { pesante } = await rotta({ objects: [img([halftone])] });
    assert.equal(pesante, true);
  });

  it("tipo IGNOTO non e' MAI neutro → pesante (che fallira' visibilmente)", async () => {
    const { pesante, neutro } = await rotta({ objects: [img([ignoto])] });
    assert.equal(neutro, false, "un ignoto non finisce mai sulla via neutra");
    assert.equal(pesante, true);
  });

  it("neutro + effettivo insieme → pesante (basta un effettivo)", async () => {
    const { pesante } = await rotta({ objects: [img([brightness0, sepia])] });
    assert.equal(pesante, true);
  });

  it("neutro + ignoto insieme → pesante (l'ignoto non e' neutro)", async () => {
    const { pesante, neutro } = await rotta({ objects: [img([brightness0, ignoto])] });
    assert.equal(neutro, false);
    assert.equal(pesante, true);
  });
});


import { caricaNeutri } from "../src/features/editor/utils/carica-neutri";

describe("carica-neutri: restore LEGGERO (strip + rivivifica, senza calcolo pixel)", () => {
  it("strippa, carica pulito, rivivifica le istanze in ordine — nessun pixel", async () => {
    const eventi: string[] = [];
    let jsonAFabric: any = null;
    const a: any = { id: "A", _originalElement: { orig: true } };
    const json = {
      objects: [
        { type: "image", filters: [{ type: "Brightness", brightness: 0 }, { type: "Convolute", matrix: [0, 0, 0, 0, 1, 0, 0, 0, 0] }] },
      ],
    };
    await caricaNeutri({} as any, json, {
      loadFromJSON: async (_c: any, j: any) => { jsonAFabric = j; eventi.push("load"); },
      raccogliInPreordine: () => [a],
      rivivifica: (f: any[]) => f.map((x: any) => ({ ...x, __viva: true })),
    });
    assert.ok(jsonAFabric.objects.every((o: any) => !("filters" in o)), "Fabric riceve un JSON STRIPPATO");
    assert.deepEqual(
      a.filters,
      [{ type: "Brightness", brightness: 0, __viva: true }, { type: "Convolute", matrix: [0, 0, 0, 0, 1, 0, 0, 0, 0], __viva: true }],
      "istanze rivivificate: ordine e parametri esatti",
    );
    assert.equal(a._element, a._originalElement, "nessun calcolo pixel: _element resta l'originale");
    assert.deepEqual(eventi, ["load"], "nessun worker, solo il load");
  });

  it("oggetto (neutro) non ritrovato dopo il load → errore visibile", async () => {
    await assert.rejects(
      caricaNeutri({} as any, { objects: [{ type: "image", filters: [{ type: "Brightness", brightness: 0 }] }] }, {
        loadFromJSON: async () => {},
        raccogliInPreordine: () => [],
        rivivifica: (f: any[]) => f,
      }),
      /non ritrovato/,
    );
  });
});
