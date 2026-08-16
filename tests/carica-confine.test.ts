import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { caricaEProsegui, caricaJsonSenzaCongelare } from "../src/features/editor/utils/carica-async";
import { enliveniConFiltri, type DipendenzeEnliven } from "../src/features/editor/utils/carica-con-filtri";

// ─────────────────────────────────────────────────────────────────────────────
// IL CONTRATTO DEL CONFINE, prima della migrazione dei callsite (voce 95, audit).
//
// (1) accetta JSON oggetto O stringa, e non da' MAI a Fabric un JSON con filtri;
// (2) `caricaEProsegui`: su rifiuto rilascia lo stato (busy/skipSave/pageTransition)
//     e NON prosegue; su successo prosegue (save/render/export) SOLO dopo che
//     l'installazione attesa e' riuscita — sempre nel `finally`;
// (3) enliven: payload arbitrari, immagini filtrate anche annidate/raggruppate,
//     strippati prima di Fabric, rivivificati esatti, attesi fuori dal thread,
//     e un filtro IGNOTO rifiuta visibilmente.
// ─────────────────────────────────────────────────────────────────────────────

const sepia = { type: "Sepia" };
const brightnessOn = { type: "Brightness", brightness: 0.3 };
const tick = () => new Promise((r) => setTimeout(r, 0));

describe("carica-async: (1) stringa o oggetto, mai filtri a Fabric", () => {
  it("una STRINGA con filtri non finisce grezza in Fabric: va sul percorso effettivo", async () => {
    let nativa = false;
    let pesante = false;
    const json = JSON.stringify({ objects: [{ type: "image", filters: [sepia] }] });
    const canvas: any = { loadFromJSON: (_j: any, cb: any) => { nativa = true; cb && cb(); } };
    await caricaJsonSenzaCongelare(canvas, json, { caricaConFiltri: async () => { pesante = true; } });
    assert.equal(nativa, false, "una stringa con filtri NON va grezza a Fabric");
    assert.equal(pesante, true, "viene classificata effettiva");
  });

  it("una STRINGA senza filtri va nativa (ma parsata, non passata grezza due volte)", async () => {
    let ricevuto: any = null;
    const json = JSON.stringify({ objects: [{ type: "image" }] });
    const canvas: any = { loadFromJSON: (j: any, cb: any) => { ricevuto = j; cb(); } };
    await caricaJsonSenzaCongelare(canvas, json);
    assert.equal(typeof ricevuto, "object", "Fabric riceve un oggetto gia' parsato");
  });
});

describe("carica-async: (2) caricaEProsegui rilascia sempre, prosegue solo dopo install", () => {
  it("successo: install → suSuccesso → sempre (in quest'ordine)", async () => {
    const ev: string[] = [];
    await caricaEProsegui(
      {} as any,
      { objects: [] },
      { suSuccesso: async () => { ev.push("successo"); }, sempre: () => { ev.push("rilascia"); } },
      async () => { ev.push("install"); },
    );
    assert.deepEqual(ev, ["install", "successo", "rilascia"]);
  });

  it("rifiuto: PROPAGA l'errore (niente falso successo), ordine errore→rilascio, sempre nel finally", async () => {
    const ev: string[] = [];
    let busy = true; let skip = true; let page = true;
    await assert.rejects(
      caricaEProsegui(
        {} as any,
        { objects: [] },
        {
          suSuccesso: async () => { ev.push("successo"); },
          suErrore: async () => { ev.push("errore"); }, // atteso
          sempre: () => { busy = false; skip = false; page = false; ev.push("rilascia"); },
        },
        async () => { throw new Error("install fallita"); },
      ),
      /install fallita/,
      "l'errore originale si propaga a chi attende",
    );
    assert.deepEqual(ev, ["errore", "rilascia"], "niente successo; errore poi rilascio");
    assert.equal(busy, false);
    assert.equal(skip, false);
    assert.equal(page, false);
  });
});

describe("carica-con-filtri: (3) enliven strippa/rivive/attende, ignoto rifiuta", () => {
  const deps = (over: Partial<DipendenzeEnliven>): DipendenzeEnliven => ({
    enliven: async () => [],
    raccogliInPreordine: () => [],
    rivivifica: (f) => f,
    applicaImmagine: async () => {},
    ...over,
  });

  it("payload con immagine filtrata + gruppo con immagine filtrata: strip prima, apply in ordine", async () => {
    const ev: string[] = [];
    let payloadAFabric: any = null;
    const A: any = { id: "A" };
    const GI: any = { id: "GI" };
    const G: any = { id: "G", getObjects: () => [GI] };
    const payload = [
      { type: "image", filters: [sepia] },
      { type: "group", objects: [{ type: "image", filters: [brightnessOn] }] },
    ];
    const catenaAllApply: Record<string, any> = {};
    const out = await enliveniConFiltri(payload, deps({
      enliven: async (p) => { payloadAFabric = p; ev.push("enliven"); return [A, G]; },
      raccogliInPreordine: (radici: any[]) => [radici[0], radici[1], radici[1].getObjects()[0]],
      rivivifica: (f: any[]) => f.map((x: any) => ({ ...x, __viva: true })), // "istanza" rivivificata
      applicaImmagine: async (image: any) => {
        await tick();
        // ⚠️ la catena rivivificata deve essere GIA' su image.filters PRIMA dell'apply
        catenaAllApply[image.id] = image.filters;
        ev.push("apply:" + image.id);
      },
    }));
    const senzaFiltri = (o: any): boolean =>
      !("filters" in o) && (!o.objects || o.objects.every(senzaFiltri));
    assert.ok(payloadAFabric.every(senzaFiltri), "Fabric riceve un payload SENZA filtri");
    assert.deepEqual(ev, ["enliven", "apply:A", "apply:GI"], "prima enliven, poi le apply, in ordine");
    // L'immagine A e la GI annidata ricevono la LORO catena rivivificata, esatta,
    // PRIMA di essere applicate.
    assert.deepEqual(catenaAllApply["A"], [{ type: "Sepia", __viva: true }], "A: catena rivivificata esatta");
    assert.deepEqual(
      catenaAllApply["GI"],
      [{ type: "Brightness", brightness: 0.3, __viva: true }],
      "GI (annidata nel gruppo): catena rivivificata esatta, ordine/parametri",
    );
    assert.deepEqual(out, [A, G], "torna gli oggetti vivi");
  });

  it("filtro IGNOTO (applicaImmagine solleva) → rifiuta, non sparisce", async () => {
    await assert.rejects(
      enliveniConFiltri([{ type: "image", filters: [{ type: "Resize" }] }], deps({
        enliven: async () => [{ id: "A" }],
        raccogliInPreordine: () => [{ id: "A" }],
        applicaImmagine: async () => { throw new Error("filtro ignoto"); },
      })),
      /ignoto/,
    );
  });
});


describe("carica-async: caricaEProsegui conserva l'errore originale", () => {
  it("(4) l'errore ORIGINALE si conserva anche se un `suErrore` async RIFIUTA", async () => {
    await assert.rejects(
      caricaEProsegui(
        {} as any, { objects: [] },
        {
          suSuccesso: async () => {},
          suErrore: async () => { throw new Error("suErrore rotto"); },
        },
        async () => { throw new Error("ERRORE ORIGINALE"); },
      ),
      /ERRORE ORIGINALE/,
      "chi attende vede la causa vera, non l'errore di suErrore",
    );
  });
});
