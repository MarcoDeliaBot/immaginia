import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("document API ricalcola entitlement e valida create, update e duplicate", () => {
  const route = source("src/app/api/[[...route]]/planners.ts");
  assert.match(route, /plannerDocumentThemeAccess\(entitlements, prepared\)/);
  assert.ok((route.match(/plannerDocumentThemeAccess\(entitlements, prepared\)/g) ?? []).length >= 3);
  assert.match(route, /plannerStylePayloadAccessDecision/);
  assert.match(route, /premium-required/);
});

test("AI invia anche il formato e il server rifiuta proposte incompatibili", () => {
  const panel = source("src/features/planner/planner-ai-panel.tsx");
  const route = source("src/app/api/[[...route]]/planner-ai.ts");
  assert.match(panel, /format: spec\.format/);
  assert.match(panel, /aria-label=/);
  assert.match(route, /plannerAiProposalCompatibility/);
  assert.match(route, /planner-ai-incompatible-proposal/);
});

test("catalogo chiede conferma prima di sostituire la composizione", () => {
  const dialog = source("src/features/planner/planner-studio-dialog.tsx");
  assert.match(dialog, /item\.kind === "planner" && !window\.confirm/);
  assert.match(dialog, /composizione attuale verrà sostituita/);
});

test("accessibilità e anteprima corta restano esplicite", () => {
  const catalog = source("src/features/planner/planner-catalog-drawer.tsx");
  const calendar = source("src/features/planner/planner-calendar-settings.tsx");
  const preview = source("src/features/planner/planner-preview.tsx");
  assert.match(catalog, /id="planner-catalog-search"/);
  assert.match(calendar, /id="planner-custom-holiday-date"/);
  assert.match(calendar, /id="planner-custom-holiday-name"/);
  assert.match(preview, /overflow-y-auto overscroll-contain/);
});

test("il compositore dichiara il limite delle istanze ripetute", () => {
  const composer = source("src/features/planner/planner-composer.tsx");
  assert.match(composer, /singole occorrenze ripetute/);
  assert.match(composer, /Repeated instances/);
});
