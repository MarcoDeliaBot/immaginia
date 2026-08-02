import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  ALT_MAX,
  NOME_MAX,
  foglioSeo,
  inSlug,
  osservazioniSeo,
  proponiNomeFile,
  proponiTestoAlternativo,
} from "@/features/hero/seo-hero";

const motivi = (nome: string, alt: string) =>
  osservazioniSeo(nome, alt).map((o) => o.motivo);

describe("il nome del file proposto", () => {
  it("toglie accenti, maiuscole e punteggiatura", () => {
    assert.equal(inSlug("Città d'Arte: Perugia!"), "citta-d-arte-perugia");
  });

  it("non lascia trattini appesi, nemmeno dopo il taglio", () => {
    const lungo = inSlug("a".repeat(NOME_MAX - 1) + " parola");
    assert.equal(lungo.endsWith("-"), false, `finisce con un trattino: ${lungo}`);
    assert.ok(lungo.length <= NOME_MAX);
  });

  it("da' stringa vuota quando non c'e' niente da cui costruirlo", () => {
    // ⚠️ NON «immagine-senza-titolo»: un nome generico finirebbe identico su
    // ogni esportazione, e due file con lo stesso nome sono peggio di un campo
    // vuoto che si vede e si riempie.
    assert.equal(proponiNomeFile(""), "");
    assert.equal(proponiNomeFile("   "), "");
    assert.equal(proponiNomeFile("!!!"), "");
  });
});

describe("il testo alternativo proposto", () => {
  it("usa i testi del disegno, al massimo due", () => {
    assert.equal(
      proponiTestoAlternativo(["Saldi di primavera", "Fino al 40%", "terzo testo"]),
      "Saldi di primavera — Fino al 40%",
    );
  });

  it("e' vuoto quando nel disegno non c'e' testo: non si inventa una descrizione", () => {
    assert.equal(proponiTestoAlternativo([]), "");
    assert.equal(proponiTestoAlternativo(["", " ", "a"]), "");
  });

  it("non supera il limite degli screen reader", () => {
    const proposta = proponiTestoAlternativo(["x".repeat(200)]);
    assert.ok(proposta.length <= ALT_MAX, `${proposta.length} caratteri`);
  });

  it("normalizza gli spazi, che nei testi del canvas arrivano a capo", () => {
    assert.equal(proponiTestoAlternativo(["Saldi\n  di   primavera"]), "Saldi di primavera");
  });
});

describe("le osservazioni sui campi SEO", () => {
  it("il campo vuoto e' un'osservazione, non un errore che blocca", () => {
    assert.deepEqual(motivi("", ""), ["nome-vuoto", "alt-vuoto"]);
  });

  it("tace quando i campi vanno bene", () => {
    assert.deepEqual(motivi("saldi-primavera-perugia", "Saldi di primavera in centro a Perugia"), []);
  });

  it("segnala il nome troppo lungo, col numero", () => {
    const nome = "a".repeat(NOME_MAX + 5);
    const trovate = osservazioniSeo(nome, "Un testo alternativo sufficiente");
    assert.equal(trovate[0].motivo, "nome-lungo");
    assert.equal(trovate[0].valore, NOME_MAX + 5);
  });

  it("segnala l'alt troppo corto e quello troppo lungo", () => {
    assert.deepEqual(motivi("nome-ok", "foto"), ["alt-corto"]);
    assert.deepEqual(motivi("nome-ok", "x".repeat(ALT_MAX + 1)), ["alt-lungo"]);
  });

  // ── LA REGOLA CHE LA RICHIESTA NOMINAVA ─────────────────────────────────
  it("prende la sequenza innaturale di parole chiave, e dice QUALE parola", () => {
    const trovate = osservazioniSeo(
      "scarpe-online-scarpe-economiche-scarpe-uomo",
      "Un testo alternativo sufficientemente descrittivo",
    );
    assert.equal(trovate[0].motivo, "nome-ripetitivo");
    assert.equal(trovate[0].parola, "scarpe");
    assert.equal(trovate[0].valore, 3);
  });

  it("la stessa regola vale sull'alt, che viene letto ad alta voce", () => {
    assert.deepEqual(
      motivi("nome-ok", "Scarpe da corsa, scarpe da running, scarpe sportive"),
      ["alt-ripetitivo"],
    );
  });

  it("due ripetizioni NON bastano: capitano scrivendo normalmente", () => {
    assert.deepEqual(motivi("scarpe-da-corsa-scarpe-rosse", "Scarpe rosse e scarpe blu in vetrina"), []);
  });

  it("le paroline corte non contano: «di», «e», «la» si ripetono per costruzione", () => {
    assert.deepEqual(
      motivi("la-casa-di-carta-e-di-legno-e-di-pietra", "La casa di carta e di legno e di pietra"),
      [],
    );
  });
});

describe("il foglietto che accompagna lo zip", () => {
  it("porta i due campi e la misura, cosi' non si perdono per strada", () => {
    const testo = foglioSeo({
      nome: "saldi-primavera",
      alt: "Saldi di primavera",
      misura: { w: 1600, h: 500 },
      formati: ["saldi-primavera.webp", "saldi-primavera.png"],
    });
    assert.match(testo, /saldi-primavera/);
    assert.match(testo, /Saldi di primavera/);
    assert.match(testo, /1600 × 500/);
    assert.match(testo, /\.webp/);
  });

  it("dice «(vuoto)» invece di lasciare una riga a meta'", () => {
    const testo = foglioSeo({
      nome: "",
      alt: "",
      misura: { w: 800, h: 1200 },
      formati: [],
    });
    assert.match(testo, /Nome del file: \(vuoto\)/);
    assert.match(testo, /alt\): \(vuoto\)/);
  });
});
