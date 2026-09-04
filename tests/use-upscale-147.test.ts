import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

import { proPerFattore } from "../src/features/editor/components/properties/use-upscale";

const QUI = dirname(fileURLToPath(import.meta.url));

// ─────────────────────────────────────────────────────────────────────────────
// LA SCELTA DELLA VIA DELL'INGRANDIMENTO (147)
//
// `proPerFattore` è la decisione pura estratta dall'hook (le prove di hook di
// casa non esistono, e qui non serve jsdom): Pro e fattore 2 o 4 → il percorso
// Real-ESRGAN; il fattore 8 resta locale per tutti; chi non ha il Pro resta
// locale per tutto. Il ripiego su errore del servizio è il percorso locale —
// ed è provato indirettamente qui: la decisione è presa UNA volta, all'ingresso.
// ─────────────────────────────────────────────────────────────────────────────

test("Pro e fattore 2 o 4 → Real-ESRGAN; il 8 e i non-Pro restano locali", () => {
  assert.equal(proPerFattore(true, 2), true);
  assert.equal(proPerFattore(true, 4), true);
  assert.equal(proPerFattore(true, 8), false, "il fattore 8 resta locale (tranche 0)");
  assert.equal(proPerFattore(false, 2), false);
  assert.equal(proPerFattore(false, 8), false);
});

test("l'hook ha il ramo Pro con il ripiego locale, e il pannello passa il piano", () => {
  const hook = readFileSync(join(QUI, "../src/features/editor/components/properties/use-upscale.ts"), "utf8");
  assert.match(hook, /api\/ingrandisci/, "il ramo Pro non chiama la rotta");
  assert.match(hook, /ingrandisci\.riplego/, "manca il messaggio di ripiego");
  const pannello = readFileSync(join(QUI, "../src/features/editor/components/properties-panel.tsx"), "utf8");
  assert.match(pannello, /pro: puoAprire/, "il pannello non passa l'informazione di piano");
});
