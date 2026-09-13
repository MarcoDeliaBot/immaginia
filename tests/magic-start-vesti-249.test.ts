import assert from "node:assert/strict";
import test from "node:test";

import { FONT_PAIRINGS } from "../src/features/editor/utils/font-pairings";
import { contrastRatio } from "../src/features/editor/utils/contrast-check";
import {
  componiProposta,
  componiVesti,
  type ScelteMagicStart,
} from "../src/features/editor/utils/magic-start";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 148, tranche 3 (249) — LE TRE VESTI DI MAGIC START.
//
// La proposta non nasce più con UNA palette fissa e il font predefinito:
// tre vesti — la prima dal Brand Kit se c'è, le altre dalle coppie
// tipografiche di casa — deterministiche sul prompt, ognuna con il contrasto
// titolo/sfondo garantito (D1: 4,5 = AA WCAG, la soglia di contrast-check).
// ─────────────────────────────────────────────────────────────────────────────

const scelte: ScelteMagicStart = {
  prompt: "invito compleanno bambina 5 anni",
  formato: { larghezza: 1080, altezza: 1080 },
};

test("tre vesti, con id distinti", () => {
  const vesti = componiVesti(scelte, FONT_PAIRINGS);
  assert.equal(vesti.length, 3);
  assert.equal(new Set(vesti.map((v) => v.id)).size, 3);
});

test("stesso prompt → stesse vesti (deterministiche)", () => {
  const a = componiVesti(scelte, FONT_PAIRINGS);
  const b = componiVesti(scelte, FONT_PAIRINGS);
  assert.deepEqual(a, b);
});

test("con il kit applicabile la veste 0 è «brand» e porta i suoi colori", () => {
  const vesti = componiVesti(
    scelte,
    FONT_PAIRINGS,
    { colori: ["#0f172a", "#22d3ee"], fontTitoli: "Anton", fontTesto: null },
  );
  assert.equal(vesti[0].origine, "brand");
  assert.equal(vesti[0].sfondo, "#0f172a");
  assert.equal(vesti[0].titleFont, "Anton");
  // il font del corpo è in ripiego sulla coppia: non inventato
  assert.ok(
    FONT_PAIRINGS.some((p) => p.bodyFont === vesti[0].bodyFont),
    `bodyFont ${vesti[0].bodyFont} non viene da nessuna coppia`,
  );
  // l'accento è il secondo colore del kit
  assert.equal(vesti[0].accento, "#22d3ee");
});

test("kit senza contrasto: il titolo va in ripiego sul più contrastato", () => {
  const vesti = componiVesti(
    scelte,
    FONT_PAIRINGS,
    { colori: ["#777777", "#7a7a7a"], fontTitoli: null, fontTesto: null },
  );
  assert.equal(vesti[0].origine, "brand");
  assert.equal(vesti[0].sfondo, "#777777");
  // VOCE 148, tranche 3 (279): il NERO è il terzo ripiego — su un grigio
  // medio supera AA (4,69 ≥ 4,5), dove il bianco fermava a 4,47
  const candidati: Array<[string, number]> = [
    ["#111827", contrastRatio([17, 24, 39], [119, 119, 119])],
    ["#ffffff", contrastRatio([255, 255, 255], [119, 119, 119])],
    ["#000000", contrastRatio([0, 0, 0], [119, 119, 119])],
  ];
  const migliore = candidati.reduce((a, b) => (b[1] > a[1] ? b : a));
  assert.equal(vesti[0].titolo, migliore[0]);
  const rapporto = contrastRatio(
    [
      parseInt(vesti[0].titolo.slice(1, 3), 16),
      parseInt(vesti[0].titolo.slice(3, 5), 16),
      parseInt(vesti[0].titolo.slice(5, 7), 16),
    ] as [number, number, number],
    [119, 119, 119] as [number, number, number],
  );
  console.log(`    └ kit grigio medio: titolo ${vesti[0].titolo}, contrasto ${rapporto.toFixed(2)}`);
  assert.equal(rapporto, migliore[1]);
  // la promessa AA ora tiene davvero anche sui grigi medi (279)
  assert.ok(rapporto >= 4.5, `contratto AA: ${rapporto} sotto 4,5`);
});

test("ogni veste delle palette di casa tiene il contrasto AA titolo/sfondo", () => {
  const vesti = componiVesti(scelte, FONT_PAIRINGS);
  for (const v of vesti) {
    const hex = (c: string): [number, number, number] => [
      parseInt(c.slice(1, 3), 16),
      parseInt(c.slice(3, 5), 16),
      parseInt(c.slice(5, 7), 16),
    ];
    assert.ok(
      contrastRatio(hex(v.titolo), hex(v.sfondo)) >= 4.5,
      `veste ${v.id}: contrasto ${v.titolo} su ${v.sfondo} sotto 4,5`,
    );
  }
});

test("componiProposta con la veste: i testi portano carattere e i colori vengono da lei", () => {
  const vesti = componiVesti(scelte, FONT_PAIRINGS);
  const proposta = componiProposta(scelte, vesti[1]);
  const titolo = proposta.oggetti.find((o) => o.tipo === "titolo");
  const sottotitolo = proposta.oggetti.find((o) => o.tipo === "sottotitolo");
  assert.equal(titolo?.fontFamily, vesti[1].titleFont);
  assert.equal(titolo?.fontWeight, vesti[1].titleWeight);
  assert.equal(sottotitolo?.fontFamily, vesti[1].bodyFont);
  assert.equal(sottotitolo?.fontWeight, vesti[1].bodyWeight);
  assert.equal(proposta.sfondo, vesti[1].sfondo);
  assert.equal(titolo?.coloreTesto, vesti[1].titolo);
});

test("componiProposta senza veste: uscita identica a oggi", () => {
  const prima = componiProposta(scelte);
  const dopo = componiProposta(scelte, undefined);
  assert.deepEqual(prima, dopo);
  // e il contratto che le 7 prove di casa già leggono regge
  assert.equal(prima.scopo, "invito");
  assert.ok(prima.oggetti.length > 0);
});
