import assert from "node:assert/strict";
import test, { describe } from "node:test";

import {
  contrasto,
  FORMATI,
  generaLayout,
  PALETTE_VERIFICATE,
  verificaLayout,
  type LayoutGenerato,
} from "../src/features/editor/utils/generatore-layout";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 141, TRANCHE 1 — IL GENERATORE E IL SUO CANCELLO DI RESA.
//
// Il generatore produce layout parametrici da regole (griglia, gerarchia
// tipografica, proporzioni). Il cancello di resa verifica: contrasto ≥ 4,5,
// nessuna sovrapposizione di testo, tutto dentro i bordi.
//
// La prova consegna 10 layout generati (4 formati × 5 palette × 4 pattern,
// campionati) — se il generatore è giusto, i 200 sono una corsa; se è
// sbagliato, i 200 sono 200 errori. Il cancello li filtra PRIMA.
// ─────────────────────────────────────────────────────────────────────────────

describe("la matematica del contrasto (WCAG 2.x)", () => {
  test("nero su bianco: 21", () => {
    assert.equal(contrasto("#000000", "#FFFFFF"), 21);
  });

  test("lo stesso colore: 1 (nessun contrasto)", () => {
    assert.equal(contrasto("#7C3AED", "#7C3AED"), 1);
  });

  test("il verso non conta: il rapporto è simmetrico", () => {
    const a = contrasto("#1A1533", "#FAF8F5");
    const b = contrasto("#FAF8F5", "#1A1533");
    assert.ok(Math.abs(a - b) < 0.01);
  });
});

describe("le palette verificate passano il 4,5", () => {
  test("ogni palette ha contrasto testo ≥ 4,5 e accento ≥ 4,5", () => {
    for (const p of PALETTE_VERIFICATE) {
      assert.ok(p.contrastoTesto >= 4.5, `${p.nome}: testo ${p.contrastoTesto}`);
      assert.ok(p.contrastoAccento >= 4.5, `${p.nome}: accento ${p.contrastoAccento}`);
    }
  });
});

describe("il cancello boccia le violazioni", () => {
  test("fuori bordo", () => {
    const esito = verificaLayout(
      [{ type: "textbox", left: -10, top: 0, width: 100, height: 50, fill: "#000", text: "x" }],
      1000, 1000, "#FFF",
    );
    assert.ok(!esito.passa);
    assert.ok(esito.violazioni.some(v => v.includes("fuori bordo")));
  });

  test("contrasto insufficiente", () => {
    const esito = verificaLayout(
      [{ type: "textbox", left: 10, top: 10, width: 200, height: 40, fill: "#CCCCCC", text: "leggi mi" }],
      1000, 1000, "#FFFFFF",
    );
    assert.ok(!esito.passa);
    assert.ok(esito.violazioni.some(v => v.includes("contrasto")));
  });

  test("sovrapposizione di textbox", () => {
    const esito = verificaLayout(
      [
        { type: "textbox", left: 10, top: 10, width: 200, height: 40, fill: "#000", text: "primo" },
        { type: "textbox", left: 50, top: 20, width: 200, height: 40, fill: "#000", text: "secondo" },
      ],
      1000, 1000, "#FFF",
    );
    assert.ok(!esito.passa);
    assert.ok(esito.violazioni.some(v => v.includes("sovrapposizione")));
  });
});

describe("il generatore produce layout che passano il cancello", () => {
  const formato = FORMATI[0]; // Post Instagram 1080×1080
  const palette = PALETTE_VERIFICATE[0]; // carta-e-inchiostro
  const pattern: "hero-testo" = "hero-testo";

  test("un layout generato ha: fondo, titolo, sottotitolo, contenuto", () => {
    const layout = generaLayout(formato, pattern, palette, "Il titolo", "Il sottotitolo", "Il contenuto");
    const tipi = layout.oggetti.map(o => o.name);
    assert.ok(tipi.includes("fondo"), "il fondo c'è");
    assert.ok(tipi.includes("titolo"), "il titolo c'è");
    assert.ok(tipi.includes("sottotitolo"), "il sottotitolo c'è");
    assert.ok(tipi.includes("contenuto"), "il contenuto c'è");
  });

  test("il cancello di resa passa", () => {
    const layout = generaLayout(formato, pattern, palette, "Il titolo", "Il sottotitolo", "Il contenuto");
    assert.ok(layout.cancello.passa, JSON.stringify(layout.cancello.violazioni));
  });
});

describe("la corsa di prova: 10 layout generati", () => {
  // 4 formati × 5 palette, con pattern ciclati: dieci combinazioni diverse
  const dieci: LayoutGenerato[] = [];
  const patternNames: ("hero-testo" | "centrato" | "split-alto-basso" | "tre-righe")[] = [
    "hero-testo", "centrato", "split-alto-basso", "tre-righe",
  ];

  for (let i = 0; i < 10; i++) {
    const formato = FORMATI[i % FORMATI.length];
    const palette = PALETTE_VERIFICATE[i % PALETTE_VERIFICATE.length];
    const pattern = patternNames[i % patternNames.length];
    dieci.push(
      generaLayout(formato, pattern, palette, `Layout ${i + 1}`, "Il sottotitolo del layout", "Il contenuto che accompagna"),
    );
  }

  test("dieci layout generati, tutti diversi", () => {
    const nomi = dieci.map((l) => l.nome);
    assert.equal(new Set(nomi).size, 10, "ogni layout è una combinazione diversa");
  });

  test("TUTTI e dieci passano il cancello di resa", () => {
    for (const layout of dieci) {
      assert.ok(
        layout.cancello.passa,
        `${layout.nome}: ${JSON.stringify(layout.cancello.violazioni)}`,
      );
    }
  });

  test("il cancello boccia TUTTO se il fondo è troppo simile al testo", () => {
    // una palette invented con contrasto insufficiente: il cancello la blocca
    const paletteCattiva = { nome: "cattiva", fondo: "#888888", testo: "#999999", accento: "#AAAAAA", contrastoTesto: 1.2, contrastoAccento: 1.3 };
    for (const formato of FORMATI) {
      for (const pattern of patternNames) {
        const layout = generaLayout(formato, pattern, paletteCattiva, "X", "Y", "Z");
        assert.ok(!layout.cancello.passa, `${formato.nome}/${pattern}: il cancello deve bocciare`);
      }
    }
  });
});
