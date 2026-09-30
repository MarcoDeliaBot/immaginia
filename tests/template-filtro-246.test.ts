import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { BUILTIN_TEMPLATES } from "../src/features/editor/data/builtin-templates";
import {
  contaPerCategoria,
  filtraTemplate,
  SLUG_TUTTI,
} from "../src/features/editor/utils/template-filtro";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 141, tranche 1 (246) — LA RICERCA E LE CATEGORIE DEL PANNELLO MODELLI.
//
// Il catalogo del pannello (28 built-in + 20 dal database) non aveva né
// ricerca né categorie: qui sta la matematica, pura. La categoria NON è un
// campo nuovo — si deduce dal formato con la stessa funzione di /modelli
// (categorySlugOf), una sola regola per sito ed editor (D1).
// ─────────────────────────────────────────────────────────────────────────────

const voce = (id: string, name: string, width: number, height: number) => ({
  id,
  name,
  width,
  height,
});

// 6 voci, i 4 formati: due quadrati 1080² (post), uno 1080×1920 (storie),
// uno A4 2480×3508 (poster), due 1920×1080 (banner/presentazioni)
const lista = [
  voce("m1", "Menu del giorno", 1080, 1080),
  voce("s1", "Storia fitness", 1080, 1920),
  voce("v1", "Volantino Centrogrosso", 2480, 3508),
  voce("b1", "Banner oro", 1920, 1080),
  voce("m2", "Menu cena degustazione", 1080, 1080),
  voce("b2", "Presentazione stagione", 1920, 1080),
];

describe("filtraTemplate: la ricerca nel pannello Modelli (246)", () => {
  it("«MENÙ» trova «Menu…»: senza maiuscole e senza accenti", () => {
    const trovati = filtraTemplate(lista, { q: "MENÙ", categoria: SLUG_TUTTI });
    assert.deepEqual(
      trovati.map((v) => v.id),
      ["m1", "m2"],
    );
  });

  it("senza testo e senza categoria torna tutto, nello stesso ordine", () => {
    assert.deepEqual(filtraTemplate(lista, {}), lista);
  });

  it("la categoria «storie-e-reel» lascia solo i 1080×1920", () => {
    const solo = filtraTemplate(lista, { categoria: "storie-e-reel" });
    assert.deepEqual(
      solo.map((v) => v.id),
      ["s1"],
    );
  });

  it("ricerca e categoria si sommano (E logica)", () => {
    const pochi = filtraTemplate(lista, { q: "menu", categoria: "post-instagram" });
    assert.deepEqual(
      pochi.map((v) => v.id),
      ["m1", "m2"],
    );
    const vuoti = filtraTemplate(lista, { q: "menu", categoria: "storie-e-reel" });
    assert.deepEqual(vuoti, []);
  });

  it("la ricerca dice anche il nome della categoria («storie» trova il verticale)", () => {
    const trovati = filtraTemplate(lista, { q: "poster", categoria: SLUG_TUTTI });
    assert.deepEqual(
      trovati.map((v) => v.id),
      ["v1"],
    );
  });
});

describe("contaPerCategoria: i numeri dei chip", () => {
  it("conteggia ogni formato e la somma fa il totale", () => {
    const conteggio = contaPerCategoria(lista);
    assert.equal(conteggio["post-instagram"], 2);
    assert.equal(conteggio["storie-e-reel"], 1);
    assert.equal(conteggio["poster-e-volantini"], 1);
    assert.equal(conteggio["presentazioni-e-banner"], 2);
    assert.equal(
      Object.values(conteggio).reduce((a, b) => a + b, 0),
      lista.length,
    );
  });
});

// (480) Il ramo pretendeva 28 built-in: dal 12/9 il registro è cresciuto a
// 214 voci (i modelli di /modelli sono entrati nel registro). Le due prove
// sotto non scrivono più il numero a mano — lo leggono dal registro — ma la
// garanzia è la stessa: «tutti» non perde nessuno e ognuno cade in una delle
// quattro categorie.
describe("sul registro vero: il filtro non perde nessuno", () => {
  it("«tutti» restituisce TUTTI i built-in", () => {
    const tutti = filtraTemplate(BUILTIN_TEMPLATES, { categoria: SLUG_TUTTI });
    assert.ok(BUILTIN_TEMPLATES.length > 0);
    assert.equal(tutti.length, BUILTIN_TEMPLATES.length);
  });

  it("ogni built-in cade in una delle quattro categorie", () => {
    const conteggio = contaPerCategoria(BUILTIN_TEMPLATES);
    const somma = Object.values(conteggio).reduce((a, b) => a + b, 0);
    assert.equal(somma, BUILTIN_TEMPLATES.length);
    for (const slug of Object.keys(conteggio)) {
      assert.ok(
        ["post-instagram", "storie-e-reel", "poster-e-volantini", "presentazioni-e-banner"].includes(slug),
        `slug inatteso: ${slug}`,
      );
    }
  });
});
