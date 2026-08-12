import { plannerAttributionForPlan, type PlannerAttribution } from "./planner-render-policy";
import { PLANNER_FAMILY_IDS } from "./planner-style";
import { livelloDi, type FontePiano, type Piano, type PianoRisolto } from "@/features/subscriptions/piani";

export interface PlannerLimits {
  cloudThemes: number;
  savedPlanners: number;
  activeCommunityPublications: number;
}

export type PlannerLimitKey = keyof PlannerLimits;

export const PLANNER_LIMITS_BY_PAID_PLAN: Readonly<Record<Piano, Readonly<PlannerLimits>>> = Object.freeze({
  gratis: Object.freeze({ cloudThemes: 3, savedPlanners: 3, activeCommunityPublications: 1 }),
  pro: Object.freeze({ cloudThemes: 24, savedPlanners: 50, activeCommunityPublications: 10 }),
  ultra: Object.freeze({ cloudThemes: 100, savedPlanners: 250, activeCommunityPublications: 50 }),
});

export const PLANNER_BUILT_IN_FAMILY_MIN_PLAN = Object.freeze(
  Object.fromEntries(PLANNER_FAMILY_IDS.map((family) => [family, "gratis" as const])),
) as Readonly<Record<(typeof PLANNER_FAMILY_IDS)[number], "gratis">>;

export interface PlannerEntitlements {
  accessPlan: Piano;
  paidPlan: Piano;
  accessSource: FontePiano;
  hasBetaUplift: boolean;
  attribution: PlannerAttribution;
  limits: Readonly<PlannerLimits>;
}

export interface PlannerAccessDecision {
  allowed: boolean;
  currentPlan: Piano;
  requiredPlan: Piano;
  upgradeTo: Exclude<Piano, "gratis"> | null;
}

export const plannerEntitlementsFromResolvedPlan = (resolved: PianoRisolto): PlannerEntitlements => Object.freeze({
  accessPlan: resolved.piano,
  paidPlan: resolved.pagante,
  accessSource: resolved.fonte,
  hasBetaUplift: resolved.fonte === "beta" && livelloDi(resolved.piano) > livelloDi(resolved.pagante),
  attribution: plannerAttributionForPlan(resolved.pagante),
  limits: PLANNER_LIMITS_BY_PAID_PLAN[resolved.pagante],
});

export const plannerAccessDecision = (
  entitlements: PlannerEntitlements,
  requiredPlan: Piano,
): PlannerAccessDecision => {
  const allowed = livelloDi(entitlements.accessPlan) >= livelloDi(requiredPlan);
  return {
    allowed,
    currentPlan: entitlements.accessPlan,
    requiredPlan,
    upgradeTo: allowed || requiredPlan === "gratis" ? null : requiredPlan,
  };
};

/**
 * Le funzioni commerciali del Planner seguono il piano realmente pagato.
 * La beta puo aprire strumenti di prova, ma non deve rimuovere firme,
 * aumentare quote o sbloccare catalogo premium, AI e kit di vendita.
 */
export const plannerPaidAccessDecision = (
  entitlements: PlannerEntitlements,
  requiredPlan: Piano,
): PlannerAccessDecision => {
  const allowed = livelloDi(entitlements.paidPlan) >= livelloDi(requiredPlan);
  return {
    allowed,
    currentPlan: entitlements.paidPlan,
    requiredPlan,
    upgradeTo: allowed || requiredPlan === "gratis" ? null : requiredPlan,
  };
};

export const plannerThemeAccessDecision = (
  entitlements: PlannerEntitlements,
  minimumPlan: Piano,
): PlannerAccessDecision => plannerPaidAccessDecision(entitlements, minimumPlan);

export const plannerLimit = (entitlements: PlannerEntitlements, key: PlannerLimitKey) => entitlements.limits[key];

export const remainingPlannerCapacity = (
  entitlements: PlannerEntitlements,
  key: PlannerLimitKey,
  used: number,
) => Number.isSafeInteger(used) && used >= 0 ? Math.max(0, plannerLimit(entitlements, key) - used) : 0;

export const canCreatePlannerResource = (
  entitlements: PlannerEntitlements,
  key: PlannerLimitKey,
  used: number,
) => remainingPlannerCapacity(entitlements, key, used) > 0;

export type PlannerPlanReader = (userId: string, email?: string | null, now?: number) => Promise<PianoRisolto>;

export const createPlannerEntitlementsResolver = (readPlan: PlannerPlanReader) =>
  async (userId: string, email?: string | null, now?: number) =>
    plannerEntitlementsFromResolvedPlan(await readPlan(userId, email, now));
