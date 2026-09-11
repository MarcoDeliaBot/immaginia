import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { ORDINE_ELEMENTI } from "../src/features/editor/data/ordine-elementi";
import { SOTTOCATEGORIE, type VistaElementi } from "../src/features/editor/data/sottocategorie-elementi";

// ─────────────────────────────────────────────────────────────────────────────
// L'ORDINE DELLA COLONNA ELEMENTI È UN DATO (voce 299, incarico 202).
// La prova legge lo stesso file che legge la home a righe: scambiare due delle
// sette voci di Marco arrossisce QUI, senza aprire un browser. Controllo
// positivo fatto a mano in consegna (l'ordine di oggi, griglia, non ha un
// dato da scambiare: la smoke e2e misura l'ordine nel DOM).
// ─────────────────────────────────────────────────────────────────────────────

const SETTE_DI_MARCO = ["forme", "cornici", "tabelle", "icone", "stelle", "frecce", "nuvole"];

describe("ordine elementi (voce 299, incarico 202)", () => {
  test("i primi sette sono esattamente quelli di Marco, nell'ordine scritto", () => {
    assert.deepEqual(
      ORDINE_ELEMENTI.slice(0, 7).map((v) => v.id),
      SETTE_DI_MARCO,
    );
  });

  test("ogni «Vedi tutto» punta a una vista di VistaElementi o a uno strumento", () => {
    const viste = new Set(Object.keys(SOTTOCATEGORIE));
    const strumenti = new Set(["frames", "qr"]);
    for (const voce of ORDINE_ELEMENTI) {
      assert.ok(
        viste.has(voce.vediTutto) || strumenti.has(voce.vediTutto),
        `${voce.id}: «vediTutto» ${String(voce.vediTutto)} non è né vista né strumento`,
      );
    }
  });

  test("nessuna vista orfana: ogni vista di SOTTOCATEGORIE è raggiunta da una riga", () => {
    const viste = Object.keys(SOTTOCATEGORIE) as VistaElementi[];
    for (const vista of viste) {
      assert.ok(
        ORDINE_ELEMENTI.some((v) => v.vediTutto === vista),
        `vista orfana: ${vista}`,
      );
    }
  });

  test("testid della riga e del pulsante: i ganci della prova restano stabili", () => {
    for (const voce of ORDINE_ELEMENTI) {
      assert.equal(voce.testid, `riga-elementi-${voce.id}`);
      assert.match(voce.catCard, /^cat-card-/);
    }
    // le voci che avevano una card la conservano identica (11 prove entrano
    // da lì); le due nuove non esistevano prima e non devono collidere.
    const cheErano = ["shapes", "frames", "tables", "icons", "lines", "buttons", "decor", "stickers", "charts", "tables", "collage", "qr"];
    for (const k of cheErano) {
      assert.equal(
        ORDINE_ELEMENTI.filter((v) => v.catCard === `cat-card-${k}`).length,
        1,
        `cat-card-${k} duplicata o assente`,
      );
    }
  });

  test("stelle e nuvole dichiarano il dettaglio di atterraggio", () => {
    const stelle = ORDINE_ELEMENTI.find((v) => v.id === "stelle");
    assert.equal(stelle?.scorrimentoA, "shapes-cat-stelle-poligoni");
    const nuvole = ORDINE_ELEMENTI.find((v) => v.id === "nuvole");
    assert.equal(nuvole?.ricerca, "nuvola");
  });
});
