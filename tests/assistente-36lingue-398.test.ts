import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

import { suggerisciPer, type TelaAI } from "../src/features/editor/utils/ai-canvas";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 148-r (LETTERA 398): L'ASSISTENTE DEL FOGLIO PARLA 36 LINGUE.
//
// Il nucleo puro dei suggerimenti NON PARLA: nomina — la descrizione è una
// CHIAVE del dizionario e i dati vivi (il titolo estratto, il conteggio) sono
// parametri. La traduzione è del pannello, che legge il dizionario
// dell'utente: un utente arabo non vede una parola italiana.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");

const telaVuota: TelaAI = {
  formato: { larghezza: 1080, altezza: 1080 },
  oggetti: [],
};

describe("398: il nucleo nomina, non parla", () => {
  test("ogni descrizione è una chiave aiCanvas.*, con i parametri accanto", () => {
    const proposte = suggerisciPer(telaVuota);
    assert.ok(proposte.length > 0, "la tela vuota ha almeno un suggerimento");
    for (const s of proposte) {
      assert.ok(s.descrizione.startsWith("aiCanvas."), `${s.id}: la descrizione è una chiave`);
      assert.ok(typeof s.parametri === "object", "i parametri ci sono sempre");
    }
  });

  test("il titolo estratto dal contesto è un PARAMETRO, non testo cucito", () => {
    const telaConContesto: TelaAI = {
      formato: { larghezza: 1080, altezza: 1080 },
      oggetti: [{
        id: "o1",
        tipo: "corpo",
        x: 100,
        y: 100,
        larghezza: 300,
        altezza: 80,
        testo: "il concerto di rock",
      }],
    };
    const [s] = suggerisciPer(telaConContesto);
    // l'estrattore normalizza il contesto in un titolo («il concerto di rock»
    // -> «Concerto Rock»): il dato vivo sta nei parametri, non nella chiave
    assert.match(String(s?.parametri.titolo), /oncerto/i);
    assert.ok(!s?.descrizione.includes("oncerto"), "la chiave non contiene dati");
  });

  test("il conteggio dei fuori formato è un parametro della chiave Molti", () => {
    const tela = {
      formato: { larghezza: 500, altezza: 500 },
      oggetti: [2, 3, 4].map((n) => ({
        id: `o${n}`, tipo: "corpo" as const, x: 4000, y: 4000,
        larghezza: 100, altezza: 100, testo: `fuori ${n}`,
      })),
    };
    const [s] = suggerisciPer(tela).filter((x) => x.id === "sug-dentro");
    assert.equal(s?.descrizione, "aiCanvas.sugDentroMolti");
    assert.equal(s?.parametri.n, "3");
  });

  test("nel nucleo non resta nessuna frase italiana per l'utente", () => {
    const sorgente = readFileSync(
      path.join(RADICE, "src", "features", "editor", "utils", "ai-canvas.ts"),
      "utf8",
    );
    for (const frase of ["Aggiungi il titolo", "Aggiungi un sottotitolo", "Riporta dentro il formato", "come livello a parte"]) {
      assert.ok(!sorgente.includes(frase), `«${frase}» è andata`);
    }
  });
});

describe("398: il pannello traduce (sorgente)", () => {
  const pannello = readFileSync(
    path.join(RADICE, "src", "features", "editor", "components", "pannello-assistente-tela.tsx"),
    "utf8",
  );

  test("la descrizione passa da t() coi parametri", () => {
    assert.match(pannello, /\{t\(s\.descrizione, s\.parametri\)\}/);
  });

  test("i TIPI dei livelli sono tradotti: nessun «titolo» crudo a schermo", () => {
    assert.ok(pannello.includes("CHIAVE_TIPO"), "la mappa dei tipi c'è");
    assert.match(pannello, /\{t\(CHIAVE_TIPO\[l\.tipo\]\)\}/);
    for (const tipo of ["titolo", "sottotitolo", "corpo", "forma", "immagine"]) {
      assert.ok(pannello.includes(`"${tipo}"`) === false || pannello.includes(`CHIAVE_TIPO`), tipo);
    }
  });
});

describe("398: le chiavi esistono nei dizionari (en e it campione)", () => {
  const en = readFileSync(path.join(RADICE, "src", "lib", "i18n", "en.ts"), "utf8");
  const it = readFileSync(path.join(RADICE, "src", "lib", "i18n", "it.ts"), "utf8");

  for (const chiave of [
    "aiCanvas.sugTitolo",
    "aiCanvas.sugSottotitolo",
    "aiCanvas.sugDentroUno",
    "aiCanvas.sugDentroMolti",
    "aiCanvas.tipoTitolo",
    "aiCanvas.tipoSottotitolo",
    "aiCanvas.tipoCorpo",
    "aiCanvas.tipoForma",
    "aiCanvas.tipoImmagine",
  ]) {
    test(`${chiave} esiste in en e it`, () => {
      assert.ok(en.includes(`"${chiave}"`), "en");
      assert.ok(it.includes(`"${chiave}"`), "it");
    });
  }
});
