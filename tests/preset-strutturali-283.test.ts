import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

import {
  grigliaColonne,
  grigliaRighe,
  guideMargine,
} from "../src/features/editor/utils/griglie-guide";

// ─────────────────────────────────────────────────────────────────────────────
// 355/283 — I TRE PRESET STRUTTURALI: «margini», «12 colonne», «righe».
//
// La metà orfana di griglie-guide.ts sale sul pannello componenti, ma le
// linee che nascono sono GUIDE DEL MOTORE VECCHIO (`addGuide` → Line
// name:"guide"): le posizioni le calcolano le funzioni orfane, la legge che
// le governa è una sola (snap, export, PDF di grid-guides). Le prove qui:
// (a) i contegi delle tre funzioni al formato demo; (b) il pannello monta i
// tre comandi e ognuno toglie solo le proprie linee (mai clearGuides).
// ─────────────────────────────────────────────────────────────────────────────

const FORMATO = { larghezza: 1920, altezza: 1080 };

describe("preset strutturali 283: i contegi che il pannello posa", () => {
  test("«margini»: 6 guide (4 margini + 2 centri), dentro il foglio", () => {
    const margini = guideMargine(FORMATO);
    assert.equal(margini.length, 6);
    for (const g of margini) {
      const limite = g.orientamento === "verticale" ? FORMATO.larghezza : FORMATO.altezza;
      assert.ok(g.posizione >= 0 && g.posizione <= limite, `${g.id}: ${g.posizione}`);
    }
  });

  test("«12 colonne»: 24 guide, un bordo per lato di colonna", () => {
    assert.equal(grigliaColonne(FORMATO, 12).length, 24);
  });

  test("«righe»: 8 guide a 4 file, l'orfana che non aveva un comando", () => {
    const righe = grigliaRighe(FORMATO, 4);
    assert.equal(righe.length, 8);
    assert.ok(righe.every((g) => g.orientamento === "orizzontale"));
  });

  test("i tre preset insieme non si cortocircuitano: ogni gruppo è suo", () => {
    // il pannello tiene un ref per gruppo: le linee totali che entrano col
    // motore sono la SOMMA dei tre gruppi, così il secondo clic su uno di
    // essi toglie solo il suo pezzo
    const totale =
      guideMargine(FORMATO).length +
      grigliaColonne(FORMATO, 12).length +
      grigliaRighe(FORMATO, 4).length;
    assert.equal(totale, 38);
  });
});

describe("preset strutturali 283: il pannello li monta col motore vecchio", () => {
  const sorgente = readFileSync(
    "src/features/editor/components/pannello-componenti-tela.tsx",
    "utf8",
  );

  test("i tre comandi esistono, ciascuno col suo testid", () => {
    // il testid è costruito: `componenti-preset-${chiave}` — i tre gruppi
    // sono dichiarati per esteso nell'array del pannello
    assert.ok(sorgente.includes("componenti-preset-${chiave}"), "manca il testid dei preset");
    for (const chiave of ["margini", "colonne", "righe"]) {
      assert.ok(sorgente.includes(`["${chiave}"`), `manca il preset ${chiave}`);
    }
  });

  test("le linee nascono da addGuide: una sola legge per snap, export, PDF", () => {
    // il gruppo preset passa da editor.addGuide (grid-guides), non crea
    // fabric.Line per conto suo
    const nelPreset = sorgente.slice(sorgente.indexOf("commutaPreset"));
    assert.ok(nelPreset.includes("editor.addGuide("), "il preset usa il motore vecchio");
    assert.ok(!nelPreset.includes("new fabric.Line"), "il preset non fabbrica Line sue");
  });

  test("lo spegnimento toglie solo le linee del gruppo: mai clearGuides", () => {
    const nelPreset = sorgente.slice(sorgente.indexOf("commutaPreset"));
    assert.ok(nelPreset.includes("presetLineeRef"), "ogni preset ricorda le sue linee");
    // chiamata vera «clearGuides(» senza spazio: nel commento 210 la parola
    // compare citata, non chiamata
    assert.ok(!sorgente.includes("clearGuides("), "il pannello non chiama mai clearGuides");
  });

  test("le posizioni vengono dalle funzioni orfane, non da costanti", () => {
    assert.ok(sorgente.includes("grigliaRighe("), "il preset «righe» usa l'orfana");
    assert.ok(sorgente.includes("grigliaColonne("));
    assert.ok(sorgente.includes("guideMargine("));
    assert.ok(!sorgente.includes("larghezza: 1920"), "il formato resta quello del foglio vero");
  });
});
