import assert from "node:assert/strict";
import test from "node:test";

import {
  PLANNER_BUILT_IN_FAMILY_MIN_PLAN,
  PLANNER_LIMITS_BY_PAID_PLAN,
  canCreatePlannerResource,
  plannerAccessDecision,
  plannerEntitlementsFromResolvedPlan,
  plannerPaidAccessDecision,
  plannerThemeAccessDecision,
} from "../src/features/planner/planner-entitlements";
import { PLANNER_FAMILY_IDS } from "../src/features/planner/planner-style";
import type { Piano, PianoRisolto } from "../src/features/subscriptions/piani";

const resolved = (piano: Piano, pagante = piano, fonte: PianoRisolto["fonte"] = "stripe"): PianoRisolto => ({
  piano,
  pagante,
  fonte,
  scadeIl: null,
});

test("quote Planner e firma dipendono dal piano pagante", () => {
  assert.deepEqual(PLANNER_LIMITS_BY_PAID_PLAN.gratis, { cloudThemes: 3, savedPlanners: 3, activeCommunityPublications: 1 });
  assert.deepEqual(PLANNER_LIMITS_BY_PAID_PLAN.pro, { cloudThemes: 24, savedPlanners: 50, activeCommunityPublications: 10 });
  assert.deepEqual(PLANNER_LIMITS_BY_PAID_PLAN.ultra, { cloudThemes: 100, savedPlanners: 250, activeCommunityPublications: 50 });
  assert.equal(plannerEntitlementsFromResolvedPlan(resolved("gratis")).attribution, "made-with-immaginia");
  assert.equal(plannerEntitlementsFromResolvedPlan(resolved("pro")).attribution, "none");
});

test("la beta apre funzioni senza regalare quote o rimuovere la firma", () => {
  const entitlements = plannerEntitlementsFromResolvedPlan(resolved("ultra", "gratis", "beta"));
  assert.equal(entitlements.hasBetaUplift, true);
  assert.equal(entitlements.attribution, "made-with-immaginia");
  assert.equal(entitlements.limits.savedPlanners, 3);
  assert.equal(plannerAccessDecision(entitlements, "ultra").allowed, true);
  assert.equal(plannerPaidAccessDecision(entitlements, "pro").allowed, false);
  assert.equal(plannerThemeAccessDecision(entitlements, "pro").allowed, false);
});

test("le dieci famiglie già consegnate restano Gratis", () => {
  assert.equal(PLANNER_FAMILY_IDS.length, 10);
  for (const family of PLANNER_FAMILY_IDS) assert.equal(PLANNER_BUILT_IN_FAMILY_MIN_PLAN[family], "gratis");
});

test("le quote bloccano al limite e chiudono su conteggi invalidi", () => {
  const free = plannerEntitlementsFromResolvedPlan(resolved("gratis"));
  assert.equal(canCreatePlannerResource(free, "savedPlanners", 2), true);
  assert.equal(canCreatePlannerResource(free, "savedPlanners", 3), false);
  assert.equal(canCreatePlannerResource(free, "savedPlanners", Number.NaN), false);
});
