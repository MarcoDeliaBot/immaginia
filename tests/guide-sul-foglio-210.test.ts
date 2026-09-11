import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

import { guideStrutturali } from "../src/features/editor/utils/griglie-guide";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 155 (tranche 2, incarico 210): le guide strutturali = margini + colonne
// SENZA doppioni. Per 1920×1080 a 12 colonne: 6 + 24 − 2 = 28, perché il
// margine sinistro È `colonna-1-inizio` e il destro È `colonna-12-fine`
// (stesso 6% di default).
// CONTROLLO POSITIVO fatto a mano in consegna: senza il filtro dei doppioni
// la lista dà 30 e la prova arrossisce (esito stampato in ricevuta).
// ─────────────────────────────────────────────────────────────────────────────

describe("guideStrutturali (voce 155, tranche 2, incarico 210)", () => {
  test("1920×1080 a 12 colonne: 28 guide", () => {
    const guide = guideStrutturali({ larghezza: 1920, altezza: 1080 }, 12);
    assert.equal(guide.length, 28);
  });

  test("nessuna coppia (orientamento, posizione) ripetuta", () => {
    const guide = guideStrutturali({ larghezza: 1920, altezza: 1080 }, 12);
    const chiavi = guide.map((g) => `${g.orientamento}:${g.posizione}`);
    assert.equal(new Set(chiavi).size, chiavi.length);
  });

  test("tutte le guide stanno dentro il foglio", () => {
    for (const g of guideStrutturali({ larghezza: 1920, altezza: 1080 }, 12)) {
      assert.ok(g.posizione >= 0 && g.posizione <= 1920, `${g.id}: ${g.posizione}`);
    }
  });

  test("con 1080×1080 le posizioni cambiano: il formato conta", () => {
    const largo = guideStrutturali({ larghezza: 1920, altezza: 1080 }, 12).map((g) => g.posizione);
    const quadro = guideStrutturali({ larghezza: 1080, altezza: 1080 }, 12).map((g) => g.posizione);
    assert.notDeepEqual(largo, quadro);
  });
});

describe("prova strutturale del pannello (idioma 318)", () => {
  const sorgente = readFileSync(
    "src/features/editor/components/pannello-componenti-tela.tsx",
    "utf8",
  );

  test("il formato viene dal workspace, non dalla costante", () => {
    assert.ok(sorgente.includes("getWorkspace"), "il pannello legge il workspace");
    assert.ok(!sorgente.includes("larghezza: 1920"), "il 1920 fisso è andato");
  });
});
