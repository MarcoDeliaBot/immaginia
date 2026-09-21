import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 446 — IL SELETTORE DELLE LINGUE NON SI FERMA AL LATINO.
// Collaudo: il giro it→arabo→giapponese chiesto dalla lettera era
// IRRAGGIUNGIBILE — il select della voce 156 (solo quello: data-testid
// «traduci-lingua») non proponeva arabo né giapponese. La rotta accetta
// qualunque nome di lingua (2-40 caratteri): ora il pannello li offre.
// ─────────────────────────────────────────────────────────────────────────────

const sorgente = readFileSync("src/features/editor/components/ai-sidebar.tsx", "utf8");

const bloccoDelSelettore = sorgente.split('data-testid="traduci-lingua"')[1]?.split("</select>")[0] ?? "";

test("446: il selettore della voce 156 offre arabo e giapponese", () => {
  assert.match(bloccoDelSelettore, /<option value="arabo">العربية<\/option>/);
  assert.match(bloccoDelSelettore, /<option value="giapponese">日本語<\/option>/);
});

test("446: le cinque lingue che c'erano restano", () => {
  for (const lingua of ["italiano", "inglese", "spagnolo", "francese", "tedesco"]) {
    assert.match(bloccoDelSelettore, new RegExp(`<option value="${lingua}">`));
  }
});
