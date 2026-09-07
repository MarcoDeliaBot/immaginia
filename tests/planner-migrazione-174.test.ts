import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

import { parsePlannerDocument } from "../src/features/planner/planner-document";
import { buildPlannerPageMap } from "../src/features/planner/planner-spec";

// ─────────────────────────────────────────────────────────────────────────────
// LEGGERE UN PROGETTO PLANNER SALVATO PRIMA DELLA MIGRAZIONE (voce 119/174).
//
// `tests/fixtures/planner-legacy-v0.json` è il documento Planner VERO salvato
// prima della migrazione: `schema: "immaginia.planner-spec.fixture"`,
// `schemaVersion: 0`, dentro c'è `spec` (il PlannerSpec storico: title,
// profile, startMonth, includeDays: false, includeWeeks: true, notesPages: 12)
// e `expectedPages: { compact: 91, daily: 456 }` — l'aspettativa di pagine
// scritta da chi ha salvato la fixture.
//
// La prova: la SPEC storica dentro `parsePlannerDocument` deve migrare
// (`migrated: true`) e produrre ESATTAMENTE le pagine dell'aspettativa —
// in compatto (91, includeDays false) e in giornaliero (456, includeDays
// true). E il varco NON deve scambiare la fixture INTERA per un documento:
// il suo schema è un marcatore di fixture, non il canone.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const FIXTURE = JSON.parse(
  readFileSync(join(QUI, "..", "tests", "fixtures", "planner-legacy-v0.json"), "utf8"),
);

describe("planner dopo la migrazione (174): la fixture V0 passa da parsePlannerDocument", () => {
  test("la spec storica migra: migrated true e pagine = expectedPages.compact", () => {
    const parsed = parsePlannerDocument(
      JSON.stringify(FIXTURE.spec),
      { now: 1_700_000_000_000 },
    );
    assert.equal(parsed.ok, true, `la migrazione della fixture fallisce: ${JSON.stringify(parsed)}`);
    if (!parsed.ok) return;
    assert.equal(parsed.migrated, true, "deve dichiarare la migrazione, non fingere nativo");
    const mappa = buildPlannerPageMap(parsed.document.spec);
    const pagine = mappa.pages.length;
    assert.equal(
      pagine,
      FIXTURE.expectedPages.compact,
      `le pagine compat migrate sono ${pagine}, la fixture dichiara ${FIXTURE.expectedPages.compact}`,
    );
  });

  test("includeDays: true sulla stessa spec → la versione giornaliera (456)", () => {
    const spec = { ...FIXTURE.spec, includeDays: true };
    const parsed = parsePlannerDocument(JSON.stringify(spec), { now: 1_700_000_000_000 });
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.migrated, true);
    const mappa = buildPlannerPageMap(parsed.document.spec);
    const pagine = mappa.pages.length;
    assert.equal(
      pagine,
      FIXTURE.expectedPages.daily,
      `le pagine giornaliere migrate sono ${pagine}, la fixture dichiara ${FIXTURE.expectedPages.daily}`,
    );
  });

  test("la fixture INTERA (schema marcatore) non è un documento: viene rifiutata", () => {
    const parsed = parsePlannerDocument(JSON.stringify(FIXTURE));
    assert.equal(parsed.ok, false, "il marcatore di fixture non è un documento Planner");
  });
});
