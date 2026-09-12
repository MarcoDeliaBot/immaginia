// ─────────────────────────────────────────────────────────────────────────────
// LA PROMOZIONE A CORNICE SI PROVA (voce 302, tranche 1 — incarico 240). Puro.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  eChiusa,
  promuovibile,
  tracciatoDaPunti,
  unisciTracciati,
} from "@/features/editor/utils/forma-in-cornice";

// i 40 punti del sigillo (la stessa formula di shapes.ts, margine 4 incluso)
const seal40: [number, number][] = [];
for (let i = 0; i < 40; i++) {
  const r = i % 2 === 0 ? 196 : 196 * 0.84;
  const a = (Math.PI / 20) * i - Math.PI / 2;
  seal40.push([196 + r * Math.cos(a) + 4, 196 + r * Math.sin(a) + 4]);
}

describe("la promozione a cornice (voce 302 — 240)", () => {
  it("tracciatoDaPunti scala le 40 coppie del sigillo e chiude con Z", () => {
    const tracciato = tracciatoDaPunti(seal40, 0.75, 0.25);
    assert.ok(tracciato.startsWith("M"), "non comincia con M");
    assert.ok(tracciato.endsWith("Z"), "non è chiuso");
    // le coppie scalate: la punta più alta del seal (196,0)+4 → (150,1) × scala
    const coppie = tracciato
      .replace(/^[ML]/, "")
      .replace(/ Z$/, "")
      .split(/L/)
      .map((pezzo) => pezzo.split(" ").map(Number));
    assert.equal(coppie.length, 40);
    // la prima coppia scalata = (p0x*0.75, p0y*0.25)
    assert.ok(
      Math.abs(coppie[0][0] - seal40[0][0] * 0.75) < 0.05 &&
        Math.abs(coppie[0][1] - seal40[0][1] * 0.25) < 0.05,
      `prima coppia non scalata: ${coppie[0]}`,
    );
    // l'ultima è la quarantesima
    assert.ok(
      Math.abs(coppie[39][0] - seal40[39][0] * 0.75) < 0.05,
      `ultima coppia non scalata: ${coppie[39]}`,
    );
  });

  it("eChiusa distingue i tracciati chiusi dagli aperti", () => {
    assert.equal(eChiusa("M0 0L1 0L1 1Z"), true);
    assert.equal(eChiusa("M0 0L1 1"), false);
    assert.equal(eChiusa("M0 0L1 1Z M2 2L3 3Z"), true, "due sottotracciati chiusi");
    assert.equal(eChiusa("M0 0L1 1Z M2 2L3 3"), false, "uno dei due è aperto");
    assert.equal(eChiusa(""), false);
  });

  it("unisciTracciati concatena i sottotracciati con le matrici", () => {
    const unita = unisciTracciati([
      {
        coppie: [[0, 0], [10, 0], [10, 10]],
        matrice: [1, 0, 0, 1, 0, 0],
      },
      {
        coppie: [[0, 0], [10, 0], [10, 10]],
        matrice: [1, 0, 0, 1, 50, 0],
      },
    ]);
    // due sottotracciati, il secondo traslato di 50
    assert.ok(unita.includes("M0.00 0.00 L10.00 0.00"), `primo: ${unita}`);
    assert.ok(unita.includes("M50.00 0.00 L60.00 0.00"), `secondo: ${unita}`);
  });

  it("i tipi promuovibili sono quelli chiusi, gli altri no", () => {
    for (const tipo of ["polygon", "path", "rect", "ellipse", "circle"]) {
      assert.equal(promuovibile(tipo), true, tipo);
    }
    for (const tipo of ["image", "textbox", "i-text", "text", "group", "circle-stroke"]) {
      assert.equal(promuovibile(tipo), false, tipo);
    }
  });
});
