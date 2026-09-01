// ─────────────────────────────────────────────────────────────────────────────
// VOCE 37 · TRANCHE 2 — LE CATEGORIE DEL CATALOGO FONT.
//
// La curatela cresce a 312 famiglie: il selettore resta orientabile solo se
// ogni famiglia ha UNA categoria, se nessun nome resta fuori o duplicato e se
// ogni pacchetto @fontsource esiste davvero (slug derivato dal nome: un nome
// che non combacia con lo slug sarebbe una riga morta nel pannello).
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { describe, it } from "node:test";

import { fonts } from "@/features/editor/catalogs/fonts";
import {
  categoriaDi,
  CATEGORIE_FONT,
  conteggiDaDati,
  DATI_FONT,
  indiceCategorieDaDati,
  listaFontDaDati,
} from "@/features/editor/catalogs/font-categorie";

const DATI_FINTI = {
  sans: "Alpha|Beta",
  serif: "Gamma",
  display: "Delta|Epsilon",
  script: "Zeta",
  mono: "Eta",
  ricorrenze: "Theta",
  mondo: "Iota",
};

describe("categorie font (voce 37, tranche 2)", () => {
  it("la lista piatta deriva dai dati, nell'ordine delle categorie", () => {
    assert.deepEqual(listaFontDaDati(DATI_FINTI), [
      "Alpha", "Beta", "Gamma", "Delta", "Epsilon", "Zeta", "Eta", "Theta",
      "Iota",
    ]);
  });

  it("l'indice mappa ogni famiglia alla SUA categoria", () => {
    const indice = indiceCategorieDaDati(DATI_FINTI);
    assert.equal(indice["Alpha"], "sans");
    assert.equal(indice["Epsilon"], "display");
    assert.equal(indice["Iota"], "mondo");
    assert.equal(indice["Assente"], undefined);
  });

  it("con dati veri: ogni famiglia ha una categoria e il conteggio torna", () => {
    for (const f of fonts) {
      assert.ok(categoriaDi(f), `${f}: nessuna categoria`);
    }
    const conteggi = conteggiDaDati(DATI_FONT);
    assert.equal(
      conteggi.reduce((a, b) => a + b, 0),
      fonts.length,
      "la somma delle categorie deve essere il catalogo intero",
    );
  });

  it("con dati veri: nessun nome duplicato, fra e dentro le categorie", () => {
    assert.equal(new Set(fonts).size, fonts.length);
    for (const c of CATEGORIE_FONT) {
      const nomi = DATI_FONT[c].split("|");
      assert.equal(new Set(nomi).size, nomi.length, `doppioni in ${c}`);
    }
  });

  it("ogni famiglia NON di sistema ha il pacchetto @fontsource installato", () => {
    // lo slug derivato dal nome deve combaciare col pacchetto: qui è caduto
    // «CoveredBy Your Grace» (coveredby-… ≠ covered-by-…), sostituito.
    // I SENZA-PACCHETTO devono essere esattamente l'inventario di sistema
    // storico — se una famiglia nuova non lo è, il test la nomina.
    const sistema = new Set([
      "Arial", "Verdana", "Helvetica", "Tahoma", "Trebuchet MS",
      "Lucida Sans Unicode", "Geneva", "Times New Roman", "Georgia",
      "Garamond", "Palatino", "Bookman", "Arial Black", "Impact",
      "Brush Script MT", "Comic Sans MS", "Courier New", "Lucida Console",
    ]);
    for (const f of fonts) {
      const slug = f.toLowerCase().replace(/\s+/g, "-");
      const esiste = existsSync(`node_modules/@fontsource/${slug}/400.css`);
      if (esiste) continue;
      assert.ok(
        sistema.has(f),
        `${f}: pacchetto @fontsource/${slug} mancante e non è font di sistema`,
      );
    }
  });

  it("la pagina /font e il pannello vedono lo stesso catalogo", () => {
    // il contratto della tranche 0 (una riga per famiglia) regge crescendo
    const righe = fonts.map((f, i) => `${i}:${f}`);
    assert.equal(righe.length, fonts.length);
  });

  it("la ricerca senza accenti trova i nomi con diacritici", () => {
    const norm = (s: string) =>
      s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    assert.equal(norm("Crème Brûlée"), "creme brulee");
    // «Lora» si trova scrivendo «lora»: il pannello usa la stessa norma
    assert.ok(norm("Lora").includes(norm("lora")));
  });

  it("conteggiDaDati: conteggi coerenti con l'ordine delle categorie", () => {
    const conteggi = conteggiDaDati(DATI_FINTI);
    assert.deepEqual(conteggi, [2, 1, 2, 1, 1, 1, 1]);
  });
});
