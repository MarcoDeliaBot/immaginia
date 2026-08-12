import assert from "node:assert/strict";
import test from "node:test";

import { plannerStandaloneOffer } from "../src/features/planner/planner-product-offer";

test("il prodotto separato promette solo ciò che è stato deciso", () => {
  assert.deepEqual(plannerStandaloneOffer("gratis").benefit, { kind: "none" });
  assert.deepEqual(plannerStandaloneOffer("pro").benefit, { kind: "discount", codeSource: "server", percentage: null });
  assert.deepEqual(plannerStandaloneOffer("ultra").benefit, { kind: "included" });
  for (const plan of ["gratis", "pro", "ultra"] as const) {
    assert.equal(plannerStandaloneOffer(plan).status, "planned");
    assert.equal(plannerStandaloneOffer(plan).canClaimNow, false);
  }
});
