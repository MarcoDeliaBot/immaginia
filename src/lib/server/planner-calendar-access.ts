import type { PlannerEntitlements } from "@/features/planner/planner-entitlements";
import { plannerPaidAccessDecision } from "@/features/planner/planner-entitlements";

export const PLANNER_CALENDAR_SOURCE_LIMITS = Object.freeze({
  gratis: 0,
  pro: 5,
  ultra: 20,
} as const);

export const PLANNER_CALENDAR_CONNECTION_LIMITS = Object.freeze({
  gratis: 0,
  pro: 2,
  ultra: 5,
} as const);

export class PlannerCalendarAccessError extends Error {
  readonly requiredPlan = "pro" as const;

  constructor(public readonly code: "planner-plan-required" | "calendar-source-limit") {
    super(code);
    this.name = "PlannerCalendarAccessError";
  }
}

export const plannerCalendarCapability = (entitlements: PlannerEntitlements) => {
  const access = plannerPaidAccessDecision(entitlements, "pro");
  return {
    allowed: access.allowed,
    currentPlan: entitlements.paidPlan,
    requiredPlan: "pro" as const,
    sourceLimit: PLANNER_CALENDAR_SOURCE_LIMITS[entitlements.paidPlan],
    connectionLimit: PLANNER_CALENDAR_CONNECTION_LIMITS[entitlements.paidPlan],
  };
};

export const assertPlannerCalendarPaidAccess = (entitlements: PlannerEntitlements) => {
  const capability = plannerCalendarCapability(entitlements);
  if (!capability.allowed) throw new PlannerCalendarAccessError("planner-plan-required");
  return capability;
};

const hasItems = (value: unknown) => Array.isArray(value)
  ? value.length > 0
  : value !== undefined && value !== null;

/**
 * Da chiamare sul server prima di salvare o esportare un Planner. Il browser
 * può mostrare un lucchetto, ma non decide mai se uno snapshot Pro è lecito.
 */
export const assertPlannerCalendarSnapshotAccess = (
  entitlements: PlannerEntitlements,
  value: unknown,
) => {
  if (!value || typeof value !== "object") return;
  const snapshot = value as { calendarSources?: unknown; calendarEvents?: unknown };
  if (hasItems(snapshot.calendarSources) || hasItems(snapshot.calendarEvents)) {
    assertPlannerCalendarPaidAccess(entitlements);
  }
};

/**
 * Redige i dettagli sul server per le fonti configurate come "solo occupato".
 * In questo modo il browser non riceve mai il titolo originale dell'evento.
 */
export const redactPlannerCalendarEvents = <T extends { title: string }>(
  events: T[],
  privacy: "details" | "busy",
) => privacy === "busy"
  ? events.map((event) => ({ ...event, title: "", busyOnly: true as const }))
  : events;

export const plannerCalendarPatchNeedsPaidAccess = (patch: {
  name?: string;
  enabled?: boolean;
  privacy?: "details" | "busy";
}) => !(patch.enabled === false && Object.keys(patch).length === 1);
