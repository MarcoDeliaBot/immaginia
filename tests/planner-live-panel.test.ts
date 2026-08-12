import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { plannerEntitlementsFromResolvedPlan } from "../src/features/planner/planner-entitlements";
import {
  createPlannerDocument,
  duplicatePlannerDocumentSnapshot,
} from "../src/features/planner/planner-document";
import { resolvePlannerLivePanelState } from "../src/features/planner/planner-live-panel-state";
import type { Piano, PianoRisolto } from "../src/features/subscriptions/piani";
import { defaultPlannerSpec, normalizePlannerSpec } from "../src/features/planner/planner-spec";

const resolved = (
  accessPlan: Piano,
  paidPlan: Piano = accessPlan,
  fonte: PianoRisolto["fonte"] = "stripe",
): PianoRisolto => ({ piano: accessPlan, pagante: paidPlan, fonte, scadeIl: null });

const source = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("pannello Pagina viva: solo il piano pagante Ultra crea o modifica", () => {
  const beta = plannerEntitlementsFromResolvedPlan(resolved("ultra", "gratis", "beta"));
  const pro = plannerEntitlementsFromResolvedPlan(resolved("pro"));
  const ultra = plannerEntitlementsFromResolvedPlan(resolved("ultra"));
  assert.equal(resolvePlannerLivePanelState(beta, { documentSource: "cloud", hasReference: false }).mode, "locked");
  assert.equal(resolvePlannerLivePanelState(pro, { documentSource: "cloud", hasReference: false }).mode, "locked");
  assert.equal(resolvePlannerLivePanelState(ultra, { documentSource: "local", hasReference: false }).mode, "save-required");
  assert.equal(resolvePlannerLivePanelState(ultra, { documentSource: "cloud", hasReference: false }).mode, "create");
  assert.equal(resolvePlannerLivePanelState(ultra, { documentSource: "cloud", hasReference: true }).mode, "manage");
});

test("pannello Pagina viva: il ritiro resta disponibile anche dopo downgrade", () => {
  const free = plannerEntitlementsFromResolvedPlan(resolved("gratis"));
  const state = resolvePlannerLivePanelState(free, {
    documentSource: "cloud",
    hasReference: true,
    status: "active",
  });
  assert.equal(state.mode, "locked-active");
  assert.equal(state.canMutate, false);
  assert.equal(state.canRetire, true);
});

test("pannello Pagina viva: UI visibile, badge, URL, QR e limiti sono cablati nello Studio", () => {
  const panel = source("src/features/planner/planner-live-panel.tsx");
  const toolbar = source("src/features/planner/planner-document-toolbar.tsx");
  const dialog = source("src/features/planner/planner-studio-dialog.tsx");
  assert.match(toolbar, /<PlannerLivePanel/);
  assert.match(dialog, /entitlements={entitlements}/);
  assert.match(panel, /data-testid="planner-live-panel"/);
  assert.match(panel, />ULTRA</);
  assert.match(panel, /1 \{italian \? "pagina per Planner"/);
  assert.match(panel, /8 \{italian \? "sezioni"/);
  assert.match(panel, /URL \{italian \? "stabile"/);
  assert.match(panel, /PlannerQrPreview/);
  assert.match(panel, /createPlannerLivePage/);
  assert.match(panel, /updatePlannerLivePage/);
  assert.match(panel, /retirePlannerLivePage/);
  assert.match(dialog, /plan=\{entitlements\.paidPlan\}/);
  assert.doesNotMatch(dialog, /plan=\{entitlements\.accessPlan\}/);
});

test("Pagina viva: il server ricontrolla Ultra pagante e consente sempre il ritiro", () => {
  const api = source("src/app/api/[[...route]]/planner-live.ts");
  assert.match(api, /plannerEntitlementsForUser/);
  assert.match(api, /entitlements\.paidPlan === "ultra"/);
  assert.match(api, /premium-required/);
  const retireStart = api.indexOf("/:id/retire");
  assert.ok(retireStart >= 0);
  assert.doesNotMatch(api.slice(retireStart), /canManagePlannerLive/);
});

test("Pagina viva: duplicare un Planner non ricicla lo stesso indirizzo pubblico", () => {
  const slug = "pl_0123456789abcdef01234567";
  const sourceDocument = createPlannerDocument(normalizePlannerSpec({
    ...defaultPlannerSpec("it-IT"),
    livePage: {
      version: 1,
      livePageId: "live-page-123",
      slug,
      revision: 2,
      publicUrl: `https://www.immaginia.com/planner/live/${slug}`,
      placement: "last",
    },
  }));
  const duplicate = duplicatePlannerDocumentSnapshot(sourceDocument);
  assert.ok(sourceDocument.spec.livePage);
  assert.equal(duplicate.spec.livePage, undefined);
  assert.deepEqual(duplicate.composition, sourceDocument.composition);

  const localStorage = source("src/features/planner/planner-document-storage.ts");
  const cloudRoute = source("src/app/api/[[...route]]/planners.ts");
  assert.match(localStorage, /duplicatePlannerDocumentSnapshot\(matched\.document\)/);
  assert.match(cloudRoute, /duplicatePlannerDocumentSnapshot\(sourceDocument\.document\)/);
});
