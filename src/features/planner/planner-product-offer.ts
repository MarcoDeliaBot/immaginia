import type { Piano } from "@/features/subscriptions/piani";

export const PLANNER_STANDALONE_PRODUCT_STATUS = "planned" as const;

export type PlannerStandaloneBenefit =
  | { kind: "none" }
  | { kind: "discount"; codeSource: "server"; percentage: null }
  | { kind: "included" };

export interface PlannerStandaloneOffer {
  status: typeof PLANNER_STANDALONE_PRODUCT_STATUS;
  plan: Piano;
  benefit: PlannerStandaloneBenefit;
  canClaimNow: false;
  message: string;
}

/**
 * Contratto onesto per il futuro prodotto autonomo.
 * Non inventa prezzo, percentuale o accesso attivo prima che SKU e termini esistano.
 */
export function plannerStandaloneOffer(plan: Piano): PlannerStandaloneOffer {
  if (plan === "ultra") {
    return {
      status: "planned",
      plan,
      benefit: { kind: "included" },
      canClaimNow: false,
      message: "Included access is planned for Ultra; activation awaits the standalone product and its terms.",
    };
  }
  if (plan === "pro") {
    return {
      status: "planned",
      plan,
      benefit: { kind: "discount", codeSource: "server", percentage: null },
      canClaimNow: false,
      message: "A Pro discount is planned; its value will be resolved by the server after pricing approval.",
    };
  }
  return {
    status: "planned",
    plan,
    benefit: { kind: "none" },
    canClaimNow: false,
    message: "The standalone Planner product is not yet available.",
  };
}
