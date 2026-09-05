import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

import {
  fontFamigliaDiRiga,
  stimaFontFamiglia,
  type MagicLayerBlock,
} from "../src/lib/magic-layers";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 64 — L'OCR riconosce anche il font originale.
//
// Il criterio canonico (`criteri/voce-64.mjs`, solo lettura): il blocco
// estratto (`MagicLayerBlock`) deve TRASPORTARE un fontFamily. Prima della
// cura il campo non esisteva da nessuna parte della filiera.
//
// Quello che questa prova inchioda, in Node e senza browser:
//  · la STIMA (voto di maggioranza sulle parole della riga, tesseract espone
//    `font_name`): parola per parola, riga intera, nomi vuoti o assenti;
//  · il TIPO: il blocco porta il campo, facoltativo ma valorizzato dal
//    chiamante (la filiera applica il ripiego "Arial" quando il motore non
//    dice nulla — costante canonica FONT_FAMILY in features/editor/types);
//  · la condizione testuale del criterio: «fontFamily» vive in
//    magic-layers.ts (l'unico dei tre moduli che deve portarlo).
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));

describe("voce 64 · la stima del font", () => {
  it("il voto di maggioranza sceglie il font più frequente delle parole", () => {
    assert.equal(
      stimaFontFamiglia(["Times New Roman", "Times New Roman", "Arial"]),
      "Times New Roman",
    );
    assert.equal(
      stimaFontFamiglia(["Georgia", "Georgia", "Georgia", "Arial", "Arial"]),
      "Georgia",
    );
  });

  it("nomi vuoti, spazi e assenti non votano; se nessuno vota, nessuna stima", () => {
    assert.equal(stimaFontFamiglia(["  ", "", null, undefined]), undefined);
    assert.equal(
      stimaFontFamiglia([undefined, "  ", "Inter"]),
      "Inter",
      "un solo voto valido basta",
    );
    assert.equal(
      stimaFontFamiglia(["times new roman", "Times New Roman"]),
      "times new roman",
      "il conteggio ignora le maiuscole, l'esempio resta quello letto per primo",
    );
  });

  it("fontFamigliaDiRiga: il voto sulle parole di una riga tesseract", () => {
    const words = [
      { font_name: "Times New Roman" },
      { font_name: "Times New Roman" },
      { font_name: "Arial" },
    ];
    assert.equal(fontFamigliaDiRiga(words), "Times New Roman");
    assert.equal(fontFamigliaDiRiga([]), undefined);
    assert.equal(fontFamigliaDiRiga(undefined), undefined);
    assert.equal(
      fontFamigliaDiRiga([{ font_name: "  " }]),
      undefined,
      "un font di soli spazi non è una stima",
    );
  });
});

describe("voce 64 · il blocco trasporta il font", () => {
  it("MagicLayerBlock porta fontFamily valorizzato (esempio concreto)", () => {
    // prima della cura il campo non esisteva: un testo riestratto dall'OCR
    // non sapeva di che font era. Dopo: ogni blocco esce con una famiglia —
    // stimata, o il ripiego dichiarato.
    const blocco: MagicLayerBlock = {
      text: "STUDIO CREATIVO",
      x: 120,
      y: 40,
      w: 300,
      h: 48,
      color: "rgb(20, 24, 33)",
      fontFamily: "Times New Roman",
    };
    assert.equal(blocco.fontFamily, "Times New Roman");
  });

  it("il campo è FACOLTATIVO: un blocco senza font resta valido a compile-time", () => {
    // il chiamante che non ha la stima non è obbligato: l'opzionalità è ciò
    // che rende l'aggiunta del campo a-incidete sui punti d'uso esistenti.
    const senza: MagicLayerBlock = {
      text: "Senza stima",
      x: 0,
      y: 0,
      w: 10,
      h: 10,
      color: "#fff",
    };
    assert.equal(senza.fontFamily, undefined);
  });
});

describe("voce 64 · la condizione del criterio canonico", () => {
  it("«fontFamily» vive in magic-layers.ts, come il criterio pretende", () => {
    const sorgente = readFileSync(
      join(QUI, "../src/lib/magic-layers.ts"),
      "utf8",
    );
    assert.match(sorgente, /fontFamily/);
    assert.match(
      sorgente,
      /interface MagicLayerBlock/,
      "il campo deve viaggiare nel BLOCCO, non solo in una funzione",
    );
  });
});
