import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test, { describe } from "node:test";

import {
  creaPhotobook,
  libroDeterministico,
  type FotoUtente,
} from "../src/features/video/photobook";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 136, TRANCHE 1 — IL PHOTOBOOK: IL PRIMO STADIO.
//
// La prova principale è il DETERMINISMO: due corse sulle stesse foto danno un
// risultato identico. È questa la prova che dice che il generatore funziona —
// non il gusto, non l'intelligenza, la ripetibilità.
// ─────────────────────────────────────────────────────────────────────────────

const foto = (id: string, rapporto = 1): FotoUtente => ({ id, rapporto });
const FORMATO = { larghezza: 1240, altezza: 1748 };
const fotoSet = [
  foto("a"), foto("b"), foto("c"), foto("d"),
  foto("e"), foto("f"), foto("g"),
];

describe("photobook: il determinismo è la prova principale", () => {
  test("due corse sugli stessi dati: byte identici", () => {
    assert.ok(libroDeterministico(fotoSet, FORMATO), "stesso libro, sempre");
  });

  test("l'ordine delle foto è quello scelto dall'utente: nessun riordino", () => {
    const pagine = creaPhotobook([foto("prima"), foto("seconda"), foto("terza")], FORMATO);
    const tutte = pagine.flatMap((p) => p.foto.map((f) => f.id));
    assert.deepEqual(tutte, ["prima", "seconda", "terza"], "l'ordine è quello dell'utente");
  });
});

describe("photobook: la paginazione", () => {
  test("sette foto → due pagine (4 + 3)", () => {
    const pagine = creaPhotobook(fotoSet.slice(0, 7), FORMATO);
    assert.equal(pagine.length, 2);
    assert.equal(pagine[0].foto.length, 4, "la prima pagina ha 4 foto");
    assert.equal(pagine[1].foto.length, 3, "la seconda ha le 3 rimaste");
  });

  test("una foto sola: una pagina, un riquadro", () => {
    const pagine = creaPhotobook([foto("sola")], FORMATO);
    assert.equal(pagine.length, 1);
    assert.equal(pagine[0].foto.length, 1);
    assert.ok(pagine[0].riquadri.length >= 1);
  });

  test("zero foto: libro vuoto (non un errore)", () => {
    const pagine = creaPhotobook([], FORMATO);
    assert.equal(pagine.length, 0);
  });

  test("trenta foto: otto pagine (4 per pagina, l'ultima ne ha 2)", () => {
    const trenta = Array.from({ length: 30 }, (_, i) => foto(`f${i}`));
    const pagine = creaPhotobook(trenta, FORMATO);
    assert.equal(pagine.length, 8);
    assert.ok(pagine.slice(0, -1).every((p) => p.foto.length === 4), "le pagine piene hanno 4 foto");
    assert.equal(pagine[pagine.length - 1].foto.length, 2, "l'ultima ha le 2 rimaste");
  });
});

describe("photobook: il riuso del collage (dichiarato dalla proposta)", () => {
  test("i riquadri sono calcolati da collageRects: dentro i bordi del collage", () => {
    const pagine = creaPhotobook(fotoSet.slice(0, 4), FORMATO);
    for (const p of pagine) {
      for (const r of p.riquadri) {
        assert.ok(r.left >= 0 && r.top >= 0, `riquadro dentro: ${r.left},${r.top}`);
        assert.ok(r.width > 0 && r.height > 0, "riquadro non vuoto");
      }
    }
  });

  test("il layout scelto ha abbastanza slot per le foto della pagina", () => {
    const pagine = creaPhotobook(fotoSet.slice(0, 7), FORMATO);
    for (const p of pagine) {
      assert.ok(p.layout.slots >= p.foto.length, `layout ${p.layout.id} ha ${p.layout.slots} slot per ${p.foto.length} foto`);
    }
  });
});

describe("photobook: il sorgente riusa il collage (strutturale)", () => {
  const sorgente = require("fs").readFileSync(
    "src/features/video/photobook.ts",
    "utf8",
  );

  test("importa il motore di collage: il riuso è dichiarato, non inventato", () => {
    assert.ok(sorgente.includes('from "../editor/utils/collage"'), "l'import del collage c'è");
    assert.ok(sorgente.includes("collageRects"), "usa collageRects per i riquadri");
    assert.ok(sorgente.includes("fitCollage"), "usa fitCollage per il formato");
  });

  test("non importa Fabric, React, AI o rete: puro", () => {
    assert.ok(!sorgente.includes("from \"fabric\""), "niente Fabric");
    assert.ok(!sorgente.includes("from \"react\""), "niente React");
    assert.ok(!sorgente.includes("fetch("), "niente rete");
    assert.ok(!sorgente.includes("openrouterChat"), "niente AI");
  });
});
