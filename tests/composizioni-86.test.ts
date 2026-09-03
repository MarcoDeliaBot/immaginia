// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 86 — VOCE 277, IL RESTO: PESO, OMBRA E BORDO DI RIGA.
//
// I criteri della voce promettono per ogni riga «stile (font, peso, colore,
// effetto ombra/bordo)»: le prime tranche portavano font/corpo/colore/
// rotazione/offset, ma peso, ombra e bordo non esistevano da nessuna parte.
// Qui si prova il pezzo nuovo, tutto OPTIONAL e retrocompatibile: una
// composizione salvata prima dell'86 non porta le chiavi e resta identica.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { JSDOM } from "jsdom";

import {
  geometriaComposizione,
  leggiRigheDaCorpo,
  validaRiga,
  type RigaComposizione,
} from "@/features/editor/utils/composizioni";

const rigaBuona: RigaComposizione = {
  testo: "Ciao",
  fontFamily: "Montserrat",
  fontSize: 48,
  fill: "#000000",
  rotazione: 0,
  offset: { x: 0, y: 0 },
};

describe("peso/ombra/bordo: la validazione (incarico 86)", () => {
  it("una riga senza le chiavi nuove resta valida (retrocompatibile)", () => {
    assert.equal(validaRiga(rigaBuona), null);
  });
  it("il peso valido passa, quello fuori range è rifiutato col nome", () => {
    assert.equal(validaRiga({ ...rigaBuona, peso: 700 }), null);
    assert.match(validaRiga({ ...rigaBuona, peso: 50 }) ?? "", /peso fuori range/);
    assert.match(validaRiga({ ...rigaBuona, peso: 2000 }) ?? "", /peso fuori range/);
  });
  it("l'ombra valida passa; senza colore o con blur assurdo è rifiutata", () => {
    assert.equal(validaRiga({ ...rigaBuona, ombra: { colore: "#333333", blur: 8, offsetY: 4 } }), null);
    assert.match(validaRiga({ ...rigaBuona, ombra: { colore: "", blur: 8, offsetY: 4 } }) ?? "", /ombra senza colore/);
    assert.match(validaRiga({ ...rigaBuona, ombra: { colore: "#333333", blur: 900, offsetY: 4 } }) ?? "", /blur fuori range/);
  });
  it("il bordo valido passa; senza colore o con spessore assurdo è rifiutato", () => {
    assert.equal(validaRiga({ ...rigaBuona, bordo: { colore: "#ffffff", spessore: 3 } }), null);
    assert.match(validaRiga({ ...rigaBuona, bordo: { colore: "", spessore: 3 } }) ?? "", /bordo senza colore/);
    assert.match(validaRiga({ ...rigaBuona, bordo: { colore: "#ffffff", spessore: 400 } }) ?? "", /spessore fuori range/);
  });
});

describe("peso/ombra/bordo: attraversano JSON e geometria", () => {
  it("leggiRigheDaCorpo porta le chiavi nuove quando ci sono", () => {
    const righe = leggiRigheDaCorpo(
      JSON.stringify({ righe: [
        { ...rigaBuona, peso: 700, ombra: { colore: "#333333", blur: 8, offsetY: 4 }, bordo: { colore: "#ffffff", spessore: 2 } },
        rigaBuona,
      ] }),
    );
    assert.ok(righe);
    assert.equal(righe[0].peso, 700);
    assert.deepEqual(righe[0].ombra, { colore: "#333333", blur: 8, offsetY: 4 });
    assert.deepEqual(righe[0].bordo, { colore: "#ffffff", spessore: 2 });
    // la riga senza le chiavi non le inventa
    assert.equal(righe[1].peso, undefined);
    assert.equal(righe[1].ombra, undefined);
    assert.equal(righe[1].bordo, undefined);
  });
  it("la geometria porta gli stile opzionali alla casella giusta", () => {
    const g = geometriaComposizione(
      [
        { ...rigaBuona, peso: 700, ombra: { colore: "#333333", blur: 8, offsetY: 4 } },
        { ...rigaBuona, offset: { x: 0, y: 60 }, bordo: { colore: "#ffffff", spessore: 2 } },
      ],
      100,
      100,
    );
    assert.equal(g[0].peso, 700);
    assert.deepEqual(g[0].ombra, { colore: "#333333", blur: 8, offsetY: 4 });
    assert.equal(g[0].bordo, undefined);
    assert.equal(g[1].peso, undefined);
    assert.deepEqual(g[1].bordo, { colore: "#ffffff", spessore: 2 });
  });
});

describe("peso/ombra/bordo: la casella sul foglio li riceve", () => {
  type Fabric = typeof import("fabric")["fabric"];
  let fabric: Fabric;
  let caselleDi: typeof import("@/features/editor/utils/composizioni-foglio").caselleDi;

  before(async () => {
    const dom = new JSDOM("<!doctype html><html><body></body></html>");
    const domWindow = dom.window as unknown as Record<string, unknown>;
    globalThis.window = dom.window as unknown as Window & typeof globalThis;
    globalThis.document = dom.window.document;
    for (const name of ["Document", "HTMLDocument", "HTMLElement", "HTMLCanvasElement", "Element", "Node"] as const) {
      const value = domWindow[name];
      if (value) Object.defineProperty(globalThis, name, { value, configurable: true });
    }
    const contesto = new Proxy(
      { measureText: (t: string) => ({ width: t.length * 8 }) } as Record<string, unknown>,
      { get: (target, key) => (key in target ? target[key as string] : () => undefined) },
    );
    const CanvasElement = domWindow.HTMLCanvasElement as typeof HTMLCanvasElement;
    Object.defineProperty(CanvasElement.prototype, "getContext", {
      value: () => contesto,
      configurable: true,
    });
    ({ fabric } = await import("fabric"));
    ({ caselleDi } = await import("@/features/editor/utils/composizioni-foglio"));
  });

  it("peso, ombra e bordo arrivano alla casella; chi non li ha resta com'era", () => {
    const caselle = caselleDi(
      [
        { ...rigaBuona, peso: 700, ombra: { colore: "#333333", blur: 8, offsetY: 4 }, bordo: { colore: "#ffffff", spessore: 2 } },
        rigaBuona,
      ],
      0,
      0,
    );
    assert.equal(caselle[0].get("fontWeight"), "700");
    const ombra = caselle[0].get("shadow") as import("fabric").fabric.Shadow | undefined;
    assert.ok(ombra, "l'ombra non è arrivata alla casella");
    assert.equal(ombra.color, "#333333");
    assert.equal(ombra.blur, 8);
    assert.equal(caselle[0].get("stroke"), "#ffffff");
    assert.equal(caselle[0].get("strokeWidth"), 2);
    // la riga senza le chiavi nuove: nessuna proprietà inventata
    assert.notEqual(caselle[0].get("fontWeight"), caselle[1].get("fontWeight"));
    assert.ok(!caselle[1].get("shadow"), "la riga senza ombra non deve avere ombra");
    assert.ok(!caselle[1].get("stroke"), "la riga senza bordo non deve avere bordo");
  });
});
