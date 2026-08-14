import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { fonts } from "../src/features/editor/types";
import {
  FONT_PAIRINGS,
  fontPairingById,
} from "../src/features/editor/utils/font-pairings";

test("dodici coppie curate usano soltanto font gia disponibili", () => {
  assert.equal(FONT_PAIRINGS.length, 12);
  assert.equal(new Set(FONT_PAIRINGS.map((pairing) => pairing.id)).size, 12);
  for (const pairing of FONT_PAIRINGS) {
    assert.ok(fonts.includes(pairing.titleFont), `${pairing.titleFont} non disponibile`);
    assert.ok(fonts.includes(pairing.bodyFont), `${pairing.bodyFont} non disponibile`);
    assert.notEqual(pairing.titleFont, pairing.bodyFont);
    assert.equal(fontPairingById(pairing.id), pairing);
  }
});

test("il pannello rende le coppie visibili e le inserisce con testo localizzato", () => {
  const pannello = readFileSync(
    "src/features/editor/components/text-sidebar.tsx",
    "utf8",
  );
  assert.match(pannello, /data-testid="font-pairings"/);
  assert.match(pannello, /font-pairing-\$\{pairing\.id\}/);
  assert.match(pannello, /heading: t\("text\.heading"\)/);
  assert.match(pannello, /body: t\("text\.body"\)/);
});

test("titolo e corpo restano oggetti indipendenti e serializzabili", () => {
  const editor = readFileSync("src/features/editor/hooks/use-editor.ts", "utf8");
  const tipi = readFileSync("src/features/editor/types.ts", "utf8");
  assert.match(editor, /name: "font-pairing-title"/);
  assert.match(editor, /name: "font-pairing-body"/);
  assert.match(editor, /new fabric\.ActiveSelection\(\[title, body\]/);
  assert.match(tipi, /"fontPairingId"/);
  assert.match(tipi, /"fontPairingRole"/);
  assert.match(tipi, /addTextPairing:/);
});
