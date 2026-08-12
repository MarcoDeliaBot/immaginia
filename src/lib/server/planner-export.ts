import {
  plannerStylePayloadAccessDecision,
  requiredPlanForPlannerStyle,
} from "@/features/planner/planner-catalog";
import {
  parsePlannerDocument,
} from "@/features/planner/planner-document";
import {
  plannerPaidAccessDecision,
  type PlannerEntitlements,
} from "@/features/planner/planner-entitlements";
import { buildPlannerPdf, type PlannerPdfResult } from "@/features/planner/planner-pdf";
import type { PlannerRenderPolicy } from "@/features/planner/planner-render-policy";
import type { PlannerSpec } from "@/features/planner/planner-spec";
import {
  PlannerCalendarAccessError,
  assertPlannerCalendarSnapshotAccess,
} from "./planner-calendar-access";

import { plannerServerFontLoader } from "./planner-font-loader";

export const PLANNER_EXPORT_BODY_LIMIT = 340_000;
export const PLANNER_EXPORT_RATE_LIMIT_UNITS = 20;
export const PLANNER_EXPORT_RATE_LIMIT_WINDOW_MS = 15 * 60_000;
export const PLANNER_EXPORT_BUSY_RETRY_SECONDS = 10;

let activePlannerExports = 0;
const activePlannerExportOwners = new Set<string>();

/**
 * Un PDF da 500 pagine puo occupare centinaia di MB mentre viene composto.
 * Ogni istanza ne genera quindi uno alla volta e mai due per lo stesso account.
 * Non crea code nascoste: chi trova il worker occupato puo riprovare.
 */
export const acquirePlannerExportSlot = (ownerId: string): (() => void) | null => {
  if (activePlannerExports >= 1 || activePlannerExportOwners.has(ownerId)) return null;
  activePlannerExports += 1;
  activePlannerExportOwners.add(ownerId);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    activePlannerExports = Math.max(0, activePlannerExports - 1);
    activePlannerExportOwners.delete(ownerId);
  };
};

/** I Planner grandi consumano piu quota senza iterare sulle singole pagine. */
export const plannerExportRateUnits = (pageCount: number) =>
  Math.max(1, Math.ceil(pageCount / 100));

export type PlannerExportPreparation =
  | {
      ok: true;
      spec: PlannerSpec;
      pageCount: number;
      renderPolicy: PlannerRenderPolicy;
    }
  | {
      ok: false;
      error: "invalid-planner" | "too-many-pages" | "premium-required";
      requiredPlan?: "pro" | "ultra";
    };

/**
 * Confine di fiducia dell'export: il server ricostruisce lo spec e decide sia
 * il livello premium sia la firma. Non accetta una renderPolicy dal browser.
 */
export const preparePlannerServerExport = (
  input: unknown,
  entitlements: PlannerEntitlements,
): PlannerExportPreparation => {
  const parsed = parsePlannerDocument(input);
  if (!parsed.ok) {
    if (parsed.code === "too-many-pages") return { ok: false, error: "too-many-pages" };
    return { ok: false, error: "invalid-planner" };
  }
  const spec = parsed.document.spec;
  const pageCount = parsed.pageCount;

  try {
    assertPlannerCalendarSnapshotAccess(entitlements, spec);
  } catch (error) {
    if (error instanceof PlannerCalendarAccessError) {
      return { ok: false, error: "premium-required", requiredPlan: "pro" };
    }
    throw error;
  }

  if (spec.livePage && !plannerPaidAccessDecision(entitlements, "ultra").allowed) {
    return { ok: false, error: "premium-required", requiredPlan: "ultra" };
  }

  const access = plannerStylePayloadAccessDecision(entitlements, spec.customStyle);
  if (!access.allowed) {
    const requiredPlan = requiredPlanForPlannerStyle(spec.customStyle);
    return {
      ok: false,
      error: "premium-required",
      requiredPlan: requiredPlan === "gratis" ? "pro" : requiredPlan,
    };
  }

  return {
    ok: true,
    spec,
    pageCount,
    renderPolicy: { attribution: entitlements.attribution },
  };
};

export const renderPlannerPdfOnServer = async (
  spec: PlannerSpec,
  renderPolicy: PlannerRenderPolicy,
): Promise<PlannerPdfResult> => buildPlannerPdf(spec, {
  renderPolicy,
  fontLoader: plannerServerFontLoader,
  yieldEvery: 16,
});
