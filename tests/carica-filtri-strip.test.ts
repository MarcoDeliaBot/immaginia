import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { classificaFiltri, contieneFiltri, eNeutroSerializzato, estraiFiltri } from "../src/features/editor/utils/carica-filtri-strip";

// ─────────────────────────────────────────────────────────────────────────────
// STRIP RICORSIVO DEI FILTRI PRIMA DI FABRIC (voce 95, confine di caricamento).
//
// Fabric ri-esegue applyFilters() SINCRONO a ogni loadFromJSON (setElement).
// Per non congelare, i filtri si TOLGONO dal JSON prima di darlo a Fabric, si
// tengono da parte (ordine e parametri esatti), e dopo il load si ricalcolano
// fuori dal thread. Qui si prova la parte pura: lo strip ricorsivo — piatto,
// gruppi annidati, clipPath — che preserva ordine e parametri di built-in e V2.
// ─────────────────────────────────────────────────────────────────────────────

const img = (filters?: any[], extra: any = {}) => ({ type: "image", src: "x", ...(filters ? { filters } : {}), ...extra });
const brightness = { type: "Brightness", brightness: 0.3 };
const convolute = { type: "Convolute", matrix: [1, 1, 1, 1, 0.7, -1, -1, -1, -1], opaque: false };
const halftone = { type: "ImmHalftone", amount: 6 }; // V2

const nessunFiltroInProfondita = (o: any): boolean => {
  if (Array.isArray(o?.filters) && o.filters.length) return false;
  if (Array.isArray(o?.objects) && !o.objects.every(nessunFiltroInProfondita)) return false;
  if (o?.clipPath && !nessunFiltroInProfondita(o.clipPath)) return false;
  return true;
};

describe("carica-filtri-strip: strip ricorsivo, ordine e parametri preservati", () => {
  it("JSON piatto: toglie i filtri e li conserva esatti", () => {
    const json = { objects: [img([convolute, brightness])] };
    const { pulito, catene } = estraiFiltri(json);
    assert.ok(!("filters" in pulito.objects[0]), "il JSON per Fabric non ha piu' filtri");
    assert.equal(catene.length, 1);
    assert.deepEqual(catene[0].filters, [convolute, brightness], "ordine e parametri esatti");
    assert.notEqual(json.objects[0].filters, undefined, "l'originale NON viene mutato (copia)");
  });

  it("gruppi annidati: strip in profondita', ordine di visita stabile", () => {
    const json = {
      objects: [
        img([brightness]),
        { type: "group", objects: [img([halftone]), { type: "group", objects: [img([convolute])] }] },
      ],
    };
    const { pulito, catene } = estraiFiltri(json);
    assert.ok(nessunFiltroInProfondita(pulito), "nessun filtro resta nel JSON pulito");
    assert.deepEqual(catene.map((c) => c.filters), [[brightness], [halftone], [convolute]]);
  });

  it("clipPath: anche i filtri dentro un clipPath vengono tolti e conservati", () => {
    const json = { objects: [img([convolute], { clipPath: img([halftone]) })] };
    const { pulito, catene } = estraiFiltri(json);
    assert.ok(nessunFiltroInProfondita(pulito), "ne' l'immagine ne' il suo clipPath tengono filtri");
    assert.deepEqual(catene.map((c) => c.filters), [[convolute], [halftone]], "immagine poi il suo clipPath");
  });

  it("built-in + V2 insieme: entrambi conservati con i loro parametri", () => {
    const json = { objects: [img([convolute, halftone])] };
    const { catene } = estraiFiltri(json);
    assert.deepEqual(catene[0].filters, [convolute, halftone]);
  });

  it("nessun filtro: catene vuote, e contieneFiltri e' falso", () => {
    const json = { objects: [img(undefined), { type: "group", objects: [img(undefined)] }] };
    assert.equal(contieneFiltri(json), false);
    assert.deepEqual(estraiFiltri(json).catene, []);
  });

  it("contieneFiltri vede i filtri anche annidati e nei clipPath", () => {
    assert.equal(contieneFiltri({ objects: [img([brightness])] }), true);
    assert.equal(contieneFiltri({ objects: [{ type: "group", objects: [img([halftone])] }] }), true);
    assert.equal(contieneFiltri({ objects: [img(undefined, { clipPath: img([convolute]) })] }), true);
    assert.equal(contieneFiltri({ objects: [img([])] }), false, "un array vuoto NON conta");
  });
});


describe("carica-filtri-strip: classificazione conservativa", () => {
  it("eNeutroSerializzato: solo tipi noti con parametri identita'", () => {
    assert.equal(eNeutroSerializzato({ type: "Brightness", brightness: 0 }), true);
    assert.equal(eNeutroSerializzato({ type: "Brightness", brightness: 0.1 }), false);
    assert.equal(eNeutroSerializzato({ type: "Convolute", matrix: [0, 0, 0, 0, 1, 0, 0, 0, 0] }), true);
    assert.equal(eNeutroSerializzato({ type: "Convolute", matrix: [1, 1, 1, 1, 0.7, -1, -1, -1, -1] }), false);
    assert.equal(eNeutroSerializzato({ type: "Sepia" }), false, "ColorMatrix mai neutro");
    assert.equal(eNeutroSerializzato({ type: "ImmHalftone", amount: 6 }), false, "fx mai neutro");
    assert.equal(eNeutroSerializzato({ type: "Resize", scaleX: 1 }), false, "IGNOTO mai neutro");
  });
  it("classificaFiltri: nessuno / solo-neutri / effettivi (anche annidati)", () => {
    assert.equal(classificaFiltri({ objects: [{ type: "image" }] }), "nessuno");
    assert.equal(classificaFiltri({ objects: [{ type: "image", filters: [{ type: "Brightness", brightness: 0 }] }] }), "solo-neutri");
    assert.equal(classificaFiltri({ objects: [{ type: "image", filters: [{ type: "Sepia" }] }] }), "effettivi");
    assert.equal(
      classificaFiltri({ objects: [{ type: "group", objects: [{ type: "image", filters: [{ type: "Resize" }] }] }] }),
      "effettivi",
      "un ignoto annidato → effettivi",
    );
  });
});
