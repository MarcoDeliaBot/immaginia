import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  applyPalette,
  extractPalette,
  matchPalette,
  normalizeColor,
} from "../src/features/editor/utils/palette-swap";

describe("lo stesso colore scritto in quattro modi", () => {
  it("diventa una forma sola", () => {
    // Senza questo, la tavolozza mostrerebbe quattro voci per un colore solo, e
    // cambiandone una il disegno resterebbe a chiazze.
    for (const scritto of ["#000", "#000000", "rgb(0,0,0)", "rgba(0, 0, 0, 1)", "#000000FF"]) {
      assert.equal(normalizeColor(scritto), "#000000", scritto);
    }
  });

  it("maiuscole, spazi e forma corta non contano", () => {
    assert.equal(normalizeColor("  #AbC  "), "#aabbcc");
    assert.equal(normalizeColor("RGB( 255 , 0 , 0 )"), "#ff0000");
  });

  it("l'assenza di colore NON e' un colore", () => {
    // Ricolorarla riempirebbe forme che l'utente aveva lasciato vuote apposta.
    for (const vuoto of ["", "  ", "transparent", "none", "rgba(0,0,0,0)", "#00000000"]) {
      assert.equal(normalizeColor(vuoto), null, vuoto);
    }
  });

  it("quello che non e' una stringa di colore si lascia stare", () => {
    for (const strano of [null, undefined, 42, {}, [], "chartreuse", "url(#g)"]) {
      assert.equal(normalizeColor(strano), null, String(strano));
    }
  });
});

describe("la tavolozza del disegno", () => {
  const disegno = {
    objects: [
      { fill: "#ff0000", stroke: "#ff0000" },
      { fill: "rgb(255,0,0)" },
      { fill: "#00ff00", backgroundColor: "transparent" },
      { objects: [{ fill: "#0000ff" }] },
    ],
  };

  it("conta le occorrenze, non gli oggetti", () => {
    // Una forma con riempimento e bordo dello stesso colore lo conta due volte:
    // e' quanto quel colore PESA nell'aspetto del disegno.
    const p = extractPalette(disegno);
    assert.equal(p[0].color, "#ff0000");
    assert.equal(p[0].count, 3);
  });

  it("va dal piu' usato al meno usato", () => {
    const p = extractPalette(disegno).map((c) => c.count);
    assert.deepEqual(p, [...p].sort((a, b) => b - a));
  });

  it("trova i colori anche dentro i gruppi", () => {
    assert.ok(extractPalette(disegno).some((c) => c.color === "#0000ff"));
  });

  it("l'ordine e' stabile fra due esecuzioni", () => {
    // Senza il criterio alfabetico a parita' di uso, la tavolozza «ballerebbe»
    // fra un'apertura e l'altra.
    const a = extractPalette(disegno).map((c) => c.color);
    const b = extractPalette(disegno).map((c) => c.color);
    assert.deepEqual(a, b);
  });

  it("disegno senza colori: tavolozza vuota, nessun crollo", () => {
    for (const caso of [null, {}, { objects: [] }, { objects: [{ fill: "transparent" }] }]) {
      assert.deepEqual(extractPalette(caso), []);
    }
  });
});

describe("applicare la tavolozza nuova", () => {
  it("sostituisce ovunque, anche dove il colore era scritto diverso", () => {
    const albero: Record<string, unknown> = {
      objects: [{ fill: "#F00" }, { fill: "rgb(255,0,0)" }, { objects: [{ stroke: "#ff0000" }] }],
    };
    const n = applyPalette(albero, { "#ff0000": "#123456" });
    assert.equal(n, 3);
    const objs = albero.objects as any[];
    assert.equal(objs[0].fill, "#123456");
    assert.equal(objs[1].fill, "#123456");
    assert.equal(objs[2].objects[0].stroke, "#123456");
  });

  it("non tocca cio' che non e' nella mappa", () => {
    const albero: Record<string, unknown> = { objects: [{ fill: "#00ff00" }] };
    assert.equal(applyPalette(albero, { "#ff0000": "#123456" }), 0);
    assert.equal((albero.objects as any[])[0].fill, "#00ff00");
  });

  it("non riempie di colore le forme lasciate trasparenti", () => {
    const albero: Record<string, unknown> = { objects: [{ fill: "transparent" }] };
    assert.equal(applyPalette(albero, { "#ff0000": "#123456" }), 0);
    assert.equal((albero.objects as any[])[0].fill, "transparent");
  });
});

describe("abbinare vecchia e nuova tavolozza", () => {
  const attuale = [
    { color: "#ff0000", count: 9 },
    { color: "#00ff00", count: 4 },
    { color: "#0000ff", count: 1 },
  ];

  it("il colore dominante prende il primo della tavolozza nuova", () => {
    const m = matchPalette(attuale, ["#111111", "#222222", "#333333"]);
    assert.equal(m["#ff0000"], "#111111");
    assert.equal(m["#0000ff"], "#333333");
  });

  it("tavolozza nuova piu' corta: si ricomincia da capo", () => {
    // Un disegno mezzo ricolorato e' peggio di uno ricolorato con una
    // ripetizione: il primo sembra rotto, il secondo sembra una scelta.
    const m = matchPalette(attuale, ["#111111", "#222222"]);
    assert.equal(m["#0000ff"], "#111111");
    assert.equal(Object.keys(m).length, 3);
  });

  it("tavolozza nuova vuota: nessun abbinamento, invece di colori indefiniti", () => {
    assert.deepEqual(matchPalette(attuale, []), {});
  });
});
