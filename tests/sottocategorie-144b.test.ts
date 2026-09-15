import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  ammesseIn,
  SOTTOCATEGORIE,
  testidDi,
  vistaHa,
  type VistaElementi,
} from "@/features/editor/data/sottocategorie-elementi";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 144-B — la mappa vista → sottocategorie È il contratto.
//
// Il difetto storico: un componente fuori da ogni condizione di vista compariva
// in coda a Forme, Frecce e altre viste dove non c'entrava. La cura è la mappa:
// questi test ne garantiscono la forma — nessuna vista orfana, nessun testid
// doppio, nessuna sottocategoria che compare in due viste. La prova BROWSER
// (smoke-subcategorie-144b) confronta questa mappa col DOM, vista per vista.
// ─────────────────────────────────────────────────────────────────────────────

const VISTE_ATTESSE: VistaElementi[] = [
  "shapes",
  "buttons",
  "lines",
  "icons",
  "decor",
  "stickers",
  "charts",
  "tables",
  "numbers",
  // voce 246-t2: gli emoji come sticker (censimento app, bucket 1)
  "emoji",
];

describe("la mappa vista → sottocategorie è completa", () => {
  it("ogni vista del pannello Elementi ha la sua riga nella mappa", () => {
    for (const vista of VISTE_ATTESSE) {
      assert.ok(
        Array.isArray(SOTTOCATEGORIE[vista]),
        `la vista ${vista} non è nella mappa: senza riga la sua sottocategoria sparisce`,
      );
    }
  });

  it("la mappa non contiene viste che non esistono nel pannello", () => {
    for (const vista of Object.keys(SOTTOCATEGORIE)) {
      assert.ok(
        VISTE_ATTESSE.includes(vista as VistaElementi),
        `${vista} è nella mappa ma non è una vista del pannello`,
      );
    }
  });

  it("nessuna vista è vuota: una categoria senza contenuti non si spiega", () => {
    for (const vista of VISTE_ATTESSE) {
      assert.ok(ammesseIn(vista).length >= 1, `${vista} non ha sottocategorie`);
    }
  });
});

describe("i ganci della prova sono unici e stabili", () => {
  it("ogni testid compare UNA volta sola in tutta la mappa", () => {
    const tutti = VISTE_ATTESSE.flatMap((v) => testidDi(v));
    const doppioni = tutti.filter((t, i) => tutti.indexOf(t) !== i);
    assert.deepEqual(doppioni, [], "testid duplicati: la prova per-view diventa ambigua");
  });

  it("ogni id di sottocategoria compare in UNA vista sola", () => {
    const conteggio = new Map<string, number>();
    for (const vista of VISTE_ATTESSE) {
      for (const s of ammesseIn(vista)) {
        conteggio.set(s.id, (conteggio.get(s.id) ?? 0) + 1);
      }
    }
    const duplicati = [...conteggio].filter(([, n]) => n > 1).map(([id]) => id);
    assert.deepEqual(
      duplicati,
      [],
      `una sottocategoria in due viste è il difetto 144-B in forma nuova: ${duplicati.join(", ")}`,
    );
  });
});

describe("il difetto storico resta impossibile", () => {
  it("le frecce stanno SOLO nella vista Linee e frecce", () => {
    assert.ok(vistaHa("lines", "frecce"), "le frecce sono sottocategoria di Linee e frecce");
    for (const altra of VISTE_ATTESSE.filter((v) => v !== "lines")) {
      assert.equal(
        vistaHa(altra, "frecce"),
        false,
        `le frecce comparivano anche in ${altra}: è esattamente il difetto 144-B`,
      );
    }
  });

  it("le forme non escono dalla vista Forme", () => {
    assert.ok(vistaHa("shapes", "forme"));
    for (const altra of VISTE_ATTESSE.filter((v) => v !== "shapes")) {
      assert.equal(vistaHa(altra, "forme"), false, `le forme sporcano ${altra}`);
    }
  });

  it("vista nulla (home): nessuna sottocategoria è ammessa", () => {
    for (const s of VISTE_ATTESSE.flatMap((v) => ammesseIn(v))) {
      assert.equal(vistaHa(null, s.id), false, "in home il pannello mostra le card, non le sottosezioni");
    }
  });
});

describe("i ganci che la prova browser legge", () => {
  it("testidDi elenca esattamente i contenitori attesi, in ordine", () => {
    assert.deepEqual(testidDi("lines"), ["arrows-section", "lines-section"]);
    assert.deepEqual(testidDi("shapes"), ["shapes-section"]);
  });

  it("una vista sbagliata non trova mai il gancio di un'altra", () => {
    assert.equal(testidDi("charts").includes("arrows-section"), false);
    assert.equal(testidDi("stickers").includes("shapes-section"), false);
  });
});
