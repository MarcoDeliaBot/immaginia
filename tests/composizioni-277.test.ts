import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  geometriaComposizione,
  leggiComposizione,
  LIMITI,
  validaComposizione,
  validaRiga,
  type RigaComposizione,
} from "@/features/editor/utils/composizioni";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 277 · TRANCHE 1 — IL MODELLO DELLE COMPOSIZIONI.
//
// Nessun browser, nessun fabric: validazione, lettura JSON e geometria sono
// pure. Il contratto: una composizione valida produce righe posizionate con
// offset RELATIVI alla prima, e un JSON rotto non crassa mai.
// ─────────────────────────────────────────────────────────────────────────────

const rigaBuona = (over: Partial<RigaComposizione> = {}): RigaComposizione => ({
  testo: "IL TUO NOME",
  fontFamily: "Montserrat",
  fontSize: 72,
  fill: "#1a1a2e",
  rotazione: 0,
  offset: { x: 0, y: 0 },
  ...over,
});

describe("validaRiga", () => {
  it("una riga buona passa", () => {
    assert.equal(validaRiga(rigaBuona()), null);
  });
  it("testo vuoto: rifiutato", () => {
    assert.ok(validaRiga(rigaBuona({ testo: "  " })));
  });
  it("fontSize fuori range: rifiutato", () => {
    assert.ok(validaRiga(rigaBuona({ fontSize: 2 })));
    assert.ok(validaRiga(rigaBuona({ fontSize: 999 })));
  });
  it("rotazione fuori ±180: rifiutata", () => {
    assert.ok(validaRiga(rigaBuona({ rotazione: 200 })));
  });
  it("rotazione -180 e +180: accettate (bordo incluso)", () => {
    assert.equal(validaRiga(rigaBuona({ rotazione: -180 })), null);
    assert.equal(validaRiga(rigaBuona({ rotazione: 180 })), null);
  });
});

describe("validaComposizione", () => {
  it("tre righe valide: zero errori", () => {
    const righe = [0, 1, 2].map((i) =>
      rigaBuona({ testo: `riga ${i}`, offset: { x: 0, y: i * 80 } }),
    );
    assert.deepEqual(validaComposizione(righe), []);
  });
  it("una riga rotta in mezzo: l'errore la nomina", () => {
    const righe = [
      rigaBuona(),
      rigaBuona({ testo: "" }),
      rigaBuona({ rotazione: 500 }),
    ];
    const errori = validaComposizione(righe);
    assert.equal(errori.length, 2);
    assert.ok(errori[0].includes("riga 2"));
    assert.ok(errori[1].includes("riga 3"));
  });
  it("zero righe: errore", () => {
    assert.ok(validaComposizione([]).length > 0);
  });
});

describe("leggiComposizione (JSON → righe)", () => {
  it("un JSON valido torna come righe tipizzate", () => {
    const json = JSON.stringify([
      { testo: "A", fontFamily: "Lora", fontSize: 48, fill: "#000", rotazione: 0, offset: { x: 0, y: 0 } },
    ]);
    const righe = leggiComposizione(json);
    assert.ok(righe && righe.length === 1 && righe[0].testo === "A");
  });
  it("un JSON rotto torna null, mai un crash", () => {
    assert.equal(leggiComposizione("non è json"), null);
    assert.equal(leggiComposizione(""), null);
  });
  it("un JSON non-array (numero, stringa) torna null", () => {
    assert.equal(leggiComposizione('"42"'), null);
    assert.equal(leggiComposizione("42"), null);
  });
});

describe("geometriaComposizione", () => {
  it("la prima riga sta a (x0, y0), le altre si sommano", () => {
    const righe = [
      rigaBuona({ offset: { x: 0, y: 0 } }),
      rigaBuona({ offset: { x: 20, y: 80 } }),
      rigaBuona({ offset: { x: -10, y: 160 } }),
    ];
    const geo = geometriaComposizione(righe, 300, 200);
    assert.equal(geo.length, 3);
    assert.equal(geo[0].left, 300);
    assert.equal(geo[0].top, 200);
    assert.equal(geo[1].left, 320);
    assert.equal(geo[1].top, 280);
    assert.equal(geo[2].left, 290);
    assert.equal(geo[2].top, 360);
  });

  it("l'angolo è la rotazione della riga", () => {
    const righe = [rigaBuona({ rotazione: -8 })];
    const geo = geometriaComposizione(righe, 100, 100);
    assert.equal(geo[0].angle, -8);
  });

  it("lista vuota → geometria vuota", () => {
    assert.deepEqual(geometriaComposizione([], 0, 0), []);
  });

  it("tutte le righe hanno le stesse proprietà tipografiche della riga di partenza", () => {
    const righe = [
      rigaBuona({ fontFamily: "Lora", fontSize: 48, fill: "#000" }),
      rigaBuona({ fontFamily: "Anton", fontSize: 96, fill: "#e11d48", offset: { x: 50, y: 50 } }),
    ];
    const geo = geometriaComposizione(righe, 0, 0);
    assert.equal(geo[0].fontFamily, "Lora");
    assert.equal(geo[0].fontSize, 48);
    assert.equal(geo[0].fill, "#000");
    assert.equal(geo[1].fontFamily, "Anton");
    assert.equal(geo[1].fontSize, 96);
    assert.equal(geo[1].fill, "#e11d48");
  });
});

describe("LIMITI sono coerenti fra loro", () => {
  it("il range di rotazione è simmetrico", () => {
    assert.equal(LIMITI.rotazioneMin, -LIMITI.rotazioneMax);
  });
});
