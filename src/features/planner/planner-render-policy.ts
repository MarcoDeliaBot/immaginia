import type { Piano } from "@/features/subscriptions/piani";

/**
 * Regole commerciali applicate al PDF senza contaminare il contenuto salvato.
 *
 * La policy non appartiene a `PlannerSpec`: uno stesso Planner deve poter
 * essere riaperto con lo stesso tema e ricevere la firma prevista dal piano
 * attuale. Inoltre non deve finire negli snapshot dei temi condivisi.
 */
export type PlannerAttribution = "made-with-immaginia" | "none";

export interface PlannerRenderPolicy {
  attribution: PlannerAttribution;
}

export const PLANNER_FREE_POLICY: PlannerRenderPolicy = {
  attribution: "made-with-immaginia",
};

export const PLANNER_PAID_POLICY: PlannerRenderPolicy = {
  attribution: "none",
};

export const plannerPolicyKey = (policy: PlannerRenderPolicy) => policy.attribution;

export const plannerAttributionForPlan = (paidPlan: Piano): PlannerAttribution =>
  paidPlan === "gratis" ? "made-with-immaginia" : "none";
