import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { caricaConFiltri, type DipendenzeCaricamento } from "../src/features/editor/utils/carica-con-filtri";

// ─────────────────────────────────────────────────────────────────────────────
// L'ORCHESTRAZIONE DEL CARICAMENTO SENZA CONGELARE (voce 95).
//
// Contratto, provato con dipendenze iniettate (niente Fabric, niente worker):
//  · si STRIPPANO i filtri PRIMA di darli a Fabric (niente applyFilters sincrono);
//  · dopo il load si rivivificano le istanze e si calcola FUORI dal thread, e la
//    promise risolve SOLO quando tutte le immagini sono installate — cosi'
//    callback/render/export/save proseguono dopo, non prima;
//  · un oggetto filtrato non ritrovato, o un filtro ignoto, FALLISCE visibilmente
//    (la promise rifiuta), non sparisce in silenzio.
// ─────────────────────────────────────────────────────────────────────────────

const brightness = { type: "Brightness", brightness: 0.3 };
const sepia = { type: "Sepia" };
const tick = () => new Promise((r) => setTimeout(r, 0));

const deps = (over: Partial<DipendenzeCaricamento>): DipendenzeCaricamento => ({
  loadFromJSON: async () => {},
  raccogliInPreordine: () => [],
  rivivifica: (f) => f,
  applicaImmagine: async () => {},
  ...over,
});

describe("carica-con-filtri: orchestrazione", () => {
  it("strip PRIMA del load; off-thread FINITO prima di risolvere; ordine di pre-ordine", async () => {
    const eventi: string[] = [];
    let jsonAFabric: any = null;
    const json = { objects: [{ type: "image", filters: [brightness] }, { type: "image", filters: [sepia] }] };
    await caricaConFiltri({} as any, json, deps({
      loadFromJSON: async (_c, j) => { jsonAFabric = j; eventi.push("load"); },
      raccogliInPreordine: () => [{ id: "A" }, { id: "B" }] as any,
      applicaImmagine: async (_c, image: any) => { await tick(); eventi.push("apply:" + image.id); },
    }));
    assert.ok(jsonAFabric.objects.every((o: any) => !("filters" in o)), "Fabric riceve un JSON SENZA filtri");
    assert.deepEqual(eventi, ["load", "apply:A", "apply:B"], "prima il load, poi TUTTE le apply, in ordine");
  });

  it("rivivifica le istanze e le mette su image.filters PRIMA dell'apply", async () => {
    const json = { objects: [{ type: "image", filters: [brightness] }] };
    const a: any = { id: "A" };
    let filtriSuA: any = null;
    await caricaConFiltri({} as any, json, deps({
      raccogliInPreordine: () => [a],
      rivivifica: (f) => f.map((x: any) => ({ ...x, __viva: true })),
      applicaImmagine: async (_c, image: any) => { filtriSuA = image.filters; },
    }));
    assert.deepEqual(filtriSuA, [{ ...brightness, __viva: true }], "istanze rivivificate su image.filters");
  });

  it("oggetto filtrato non ritrovato dopo il load → errore visibile", async () => {
    const json = { objects: [{ type: "image", filters: [brightness] }] };
    await assert.rejects(
      caricaConFiltri({} as any, json, deps({ raccogliInPreordine: () => [] })),
      /non ritrovato/,
    );
  });

  it("filtro ignoto (applicaImmagine solleva) → si propaga, non sparisce", async () => {
    const json = { objects: [{ type: "image", filters: [{ type: "Resize", scaleX: 0.5 }] }] };
    await assert.rejects(
      caricaConFiltri({} as any, json, deps({
        raccogliInPreordine: () => [{ id: "A" }] as any,
        applicaImmagine: async () => { throw new Error("filtro ignoto fuori thread"); },
      })),
      /ignoto/,
    );
  });

  it("JSON senza filtri: solo il load, nessuna apply", async () => {
    const eventi: string[] = [];
    await caricaConFiltri({} as any, { objects: [{ type: "image" }] }, deps({
      loadFromJSON: async () => { eventi.push("load"); },
      applicaImmagine: async () => { eventi.push("apply"); },
    }));
    assert.deepEqual(eventi, ["load"]);
  });
});
