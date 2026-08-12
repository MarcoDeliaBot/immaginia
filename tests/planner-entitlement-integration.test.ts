import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import {
  PLANNER_CATALOG,
  applyPlannerCatalogTheme,
  plannerCatalogAccessDecision,
  requiredPlanForPlannerStyle,
} from "@/features/planner/planner-catalog";
import { plannerEntitlementsFromResolvedPlan } from "@/features/planner/planner-entitlements";
import { defaultPlannerSpec } from "@/features/planner/planner-spec";
import { createPlannerCustomStyle } from "@/features/planner/planner-style";
import type { FontePiano, Piano, PianoRisolto } from "@/features/subscriptions/piani";
import { parsePlannerStyleCloudInput } from "@/lib/server/planner-style-cloud";

const resolved = (
  accessPlan: Piano,
  paidPlan: Piano = accessPlan,
  fonte: FontePiano = accessPlan === "gratis" ? "nessuna" : "stripe",
): PianoRisolto => ({ piano: accessPlan, pagante: paidPlan, fonte, scadeIl: null });

describe("catalogo Planner e protezione premium", () => {
  it("un Gratis vede la CTA, un Pro usa i contenuti Pro e non quelli Ultra", () => {
    const proItem = PLANNER_CATALOG.find((item) => item.minimumPlan === "pro")!;
    const ultraItem = PLANNER_CATALOG.find((item) => item.minimumPlan === "ultra")!;
    const free = plannerEntitlementsFromResolvedPlan(resolved("gratis"));
    const pro = plannerEntitlementsFromResolvedPlan(resolved("pro"));

    assert.deepEqual(plannerCatalogAccessDecision(free, proItem), {
      allowed: false,
      currentPlan: "gratis",
      requiredPlan: "pro",
      upgradeTo: "pro",
    });
    assert.equal(plannerCatalogAccessDecision(pro, proItem).allowed, true);
    assert.equal(plannerCatalogAccessDecision(pro, ultraItem).allowed, false);
  });

  it("la beta non sblocca contenuti commerciali premium", () => {
    const proItem = PLANNER_CATALOG.find((item) => item.minimumPlan === "pro")!;
    const betaFree = plannerEntitlementsFromResolvedPlan(resolved("ultra", "gratis", "beta"));
    assert.deepEqual(plannerCatalogAccessDecision(betaFree, proItem), {
      allowed: false,
      currentPlan: "gratis",
      requiredPlan: "pro",
      upgradeTo: "pro",
    });
  });

  it("conserva la provenienza premium anche dopo la normalizzazione server", () => {
    const item = PLANNER_CATALOG.find((candidate) => candidate.id === "theme-editorial-noir-pro")!;
    assert.equal(item.kind, "theme");
    const applied = applyPlannerCatalogTheme(defaultPlannerSpec("it"), item);
    assert.equal(applied.customStyle?.catalogItemId, item.id);

    const parsed = parsePlannerStyleCloudInput(applied.customStyle, {
      id: "server-id",
      revision: 1,
      createdAt: 100,
      updatedAt: 100,
    });
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.style.catalogItemId, item.id);
    assert.equal(requiredPlanForPlannerStyle(parsed.style), "pro");
  });

  it("riconosce un tema premium esatto anche se il browser cancella la provenienza", () => {
    const item = PLANNER_CATALOG.find((candidate) => candidate.id === "theme-neon-studio-ultra")!;
    assert.equal(item.kind, "theme");
    const forged = structuredClone(item.payload.style);
    forged.id = "id-cambiato";
    delete forged.catalogItemId;
    delete forged.catalogItemVersion;
    assert.equal(requiredPlanForPlannerStyle(forged), "ultra");
  });

  it("non promuove a premium un tema creato da una famiglia gratuita", () => {
    const custom = createPlannerCustomStyle("botanical", "botanical", "Mio", "mio-tema");
    assert.equal(requiredPlanForPlannerStyle(custom), "gratis");
  });
});

describe("cablaggio entitlement sul server", () => {
  const source = (path: string) =>
    readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

  it("Dashboard e Cestino passano gli entitlement completi", () => {
    for (const page of [
      "src/app/(dashboard)/dashboard/page.tsx",
      "src/app/(dashboard)/cestino/page.tsx",
    ]) {
      const code = source(page);
      assert.match(code, /plannerEntitlementsForUser/);
      assert.match(code, /plannerEntitlements=\{plannerEntitlements\}/);
      assert.doesNotMatch(code, /plannerAttributionForPlan|pianoDi\(/);
    }
  });

  it("le API derivano quote e piano per create, copy, update e publish", () => {
    const route = source("src/app/api/[[...route]]/planner-styles.ts");
    assert.match(route, /plannerEntitlementsForUser\(/);
    assert.match(route, /assertPlannerStyleAccess\(entitlements, input\)/);
    assert.match(route, /assertPlannerStyleAccess\(entitlements, snapshot\)/);
    assert.match(route, /entitlements\.limits\.cloudThemes/);
    assert.match(route, /entitlements\.limits\.activeCommunityPublications/);
    assert.match(route, /planner-style-publication:\$\{userId\}/);
    assert.match(route, /premium-required/);
  });

  it("la route planner-styles si inizializza senza costanti mancanti", async () => {
    const route = await import("../src/app/api/[[...route]]/planner-styles");
    assert.equal(typeof route.default?.fetch, "function");
  });

  it("preserva toolbar documenti, AI, commerce, composer e calendario", () => {
    const dialog = source("src/features/planner/planner-studio-dialog.tsx");
    for (const integration of [
      "PlannerDocumentToolbar",
      "PlannerAiPanel",
      "PlannerCommercePanel",
      "PlannerComposer",
      "PlannerCalendarSettings",
    ]) assert.match(dialog, new RegExp(integration));
    assert.match(dialog, /plan=\{entitlements\.paidPlan\}/);
    assert.match(dialog, /usePlannerStyles\(open, entitlements\.limits\.cloudThemes\)/);
  });

  it("Ultra informa senza puntare a un acquisto inesistente", () => {
    const dialog = source("src/features/planner/planner-studio-dialog.tsx");
    const drawer = source("src/features/planner/planner-catalog-drawer.tsx");
    assert.match(dialog, /requiredPlan === "ultra"/);
    assert.match(dialog, /Ultra non e ancora acquistabile/);
    assert.match(drawer, /Ultra: in arrivo/);
    assert.doesNotMatch(drawer, /avvisami|notify me/i);
    assert.doesNotMatch(drawer, /ultraPurchasable/);
  });
});
