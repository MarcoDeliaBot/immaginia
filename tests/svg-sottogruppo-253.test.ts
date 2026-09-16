import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { separaSottogruppo, sottogruppiDi } from "../src/features/editor/utils/svg-sottogruppo";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 140, tranche 5 (253) — LA SEPARAZIONE DEL SOTTO-GRUPPO, sul file VERO.
//
// Il firework della collezione ha 18 gruppi `<g id>` (i raggi della scoppio)
// dentro un file da 89 `<path>`. La separazione deve partire due file SVG
// COMPLETI: stesso viewBox, la parte col suo gruppo, il resto senza — e
// insieme ridanno tutti i tracciati.
// ─────────────────────────────────────────────────────────────────────────────

const svg = readFileSync("public/stickers/day35-firework.svg", "utf8");

const ID_SCINTILLA = "XMLID_22_";

test("sottogruppiDi elenca i 18 gruppi con id del firework", () => {
  const id = sottogruppiDi(svg);
  assert.equal(id.length, 18);
  assert.ok(id.includes(ID_SCINTILLA));
});

test("separaSottogruppo produce due SVG completi con lo stesso viewBox", () => {
  const res = separaSottogruppo(svg, ID_SCINTILLA);
  assert.ok(res);
  const viewBox = svg.match(/viewBox="[^"]+"/)?.[0] ?? "";
  assert.match(res.parte, /<svg\b/);
  assert.match(res.parte, new RegExp(viewBox.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(res.resto, /<svg\b/);
  assert.match(res.resto, new RegExp(viewBox.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
});

test("i tracciati si ridividono: parte + resto = 89 path", () => {
  const res = separaSottogruppo(svg, ID_SCINTILLA);
  assert.ok(res);
  const conta = (s: string) => (s.match(/<path\b/g) ?? []).length;
  assert.equal(conta(svg), 89);
  assert.equal(conta(res.parte) + conta(res.resto), 89);
});

test("il gruppo scelto sta tutto in parte e per niente in resto", () => {
  const res = separaSottogruppo(svg, ID_SCINTILLA);
  assert.ok(res);
  const g = `<g id="${ID_SCINTILLA}"`;
  assert.equal((res.parte.match(new RegExp(g.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g")) ?? []).length, 1);
  assert.equal(res.resto.includes(g), false);
});

test("id inesistente → null", () => {
  assert.equal(separaSottogruppo(svg, "INVENTATO_99_"), null);
});

test("un </g> perso rende il file inutilizzabile → null", () => {
  // si toglie la PRIMA chiusura: i conti di profondità non tornano più
  const rotto = svg.replace("</g>", "");
  assert.equal(separaSottogruppo(rotto, ID_SCINTILLA), null);
});
