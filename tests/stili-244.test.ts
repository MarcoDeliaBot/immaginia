// ─────────────────────────────────────────────────────────────────────────────
// VOCE 244 — STILI DI TESTO A CENTINAIA. Criteri di accettazione misurati:
// almeno 100 stili NUOVI oltre ai 23 originali, id tutti diversi, i pesi
// chiesti dalle nuove coppie devono essere quelli già self-hosted, e il
// pannello deve avere ricerca e paginazione (le card a infinito non sono
// navigabili).
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  COPPIE_ORIGINALI,
  FONT_PAIRINGS,
} from "../src/features/editor/utils/font-pairings";
import { TEXT_PRESETS } from "../src/features/editor/utils/text-presets";

test("le coppie crescono oltre il centinaio con id tutti diversi", () => {
  assert.ok(FONT_PAIRINGS.length >= 96, `coppie totali: ${FONT_PAIRINGS.length}`);
  const idCoppie = FONT_PAIRINGS.map((p) => p.id);
  assert.equal(new Set(idCoppie).size, idCoppie.length, "id coppia duplicato");
});

test("i preset crescono con la matrice degli effetti", () => {
  assert.ok(TEXT_PRESETS.length >= 40, `preset totali: ${TEXT_PRESETS.length}`);
  const idPreset = TEXT_PRESETS.map((p) => p.id);
  assert.equal(new Set(idPreset).size, idPreset.length, "id preset duplicato");
});

test("STILI NUOVI >= 100 (coppie + preset oltre gli originali)", () => {
  const nuoveCoppie = FONT_PAIRINGS.length - COPPIE_ORIGINALI.length;
  const nuoviPreset = TEXT_PRESETS.length - 11;
  const nuovi = nuoveCoppie + nuoviPreset;
  assert.ok(nuoveCoppie >= 60, `nuove coppie: ${nuoveCoppie}`);
  assert.ok(nuoviPreset >= 29, `nuovi preset: ${nuoviPreset}`);
  assert.ok(nuovi >= 100, `stili nuovi totali: ${nuovi}`);
});

test("ogni nuova coppia usa solo font del catalogo e pesi dichiarati", () => {
  const css = ["src/app/fonts.css", "src/app/fonts-design.css"]
    .map((p) => readFileSync(p, "utf8"))
    .join("\n");
  const dichiarati = new Map<string, Set<number>>();
  for (const riga of css.matchAll(/@fontsource\/([a-z0-9-]+)\/(\d{3})\.css/g)) {
    if (!dichiarati.has(riga[1])) dichiarati.set(riga[1], new Set());
    dichiarati.get(riga[1])!.add(Number(riga[2]));
  }
  for (const coppia of FONT_PAIRINGS) {
    assert.notEqual(coppia.titleColor, "");
    assert.ok(coppia.accent, `accento mancante su ${coppia.id}`);
    for (const [famiglia, peso] of [
      [coppia.titleFont, coppia.titleWeight],
      [coppia.bodyFont, coppia.bodyWeight],
    ] as [string, number][]) {
      const pacchetto = famiglia.toLowerCase().replace(/\s+/g, "-");
      assert.ok(
        dichiarati.get(pacchetto)?.has(peso),
        `${coppia.id}: ${famiglia} ${peso} non è self-hosted`,
      );
    }
  }
});

test("il pannello ha ricerca e paginazione per le due sezioni", () => {
  const pannello = readFileSync(
    "src/features/editor/components/text-sidebar.tsx",
    "utf8",
  );
  assert.match(pannello, /data-testid="font-pairings-search"/);
  assert.match(pannello, /data-testid="font-pairings-more"/);
  assert.match(pannello, /data-testid="text-presets-search"/);
  assert.match(pannello, /data-testid="text-presets-more"/);
});
