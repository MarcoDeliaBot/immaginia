import {
  type PlannerEntitlements,
} from "./planner-entitlements";
import type { PlannerLiveStatus } from "./planner-live";

export type PlannerLiveDocumentSource = "cloud" | "local" | null;
export type PlannerLivePanelMode =
  | "locked"
  | "locked-active"
  | "save-required"
  | "create"
  | "manage"
  | "retired";

export interface PlannerLivePanelState {
  mode: PlannerLivePanelMode;
  allowed: boolean;
  canMutate: boolean;
  canRetire: boolean;
  requiredPlan: "ultra";
}

/**
 * Stato puro condiviso dalla UI e dai test. Il ritiro non viene mai venduto:
 * chi perde Ultra deve comunque poter togliere dalla rete una pagina esistente.
 */
export const resolvePlannerLivePanelState = (
  entitlements: PlannerEntitlements,
  input: {
    documentSource: PlannerLiveDocumentSource;
    hasReference: boolean;
    status?: PlannerLiveStatus;
  },
): PlannerLivePanelState => {
  // Funzione commerciale: l'accesso beta non sostituisce un abbonamento Ultra.
  const allowed = entitlements.paidPlan === "ultra";
  const cloudDocument = input.documentSource === "cloud";
  if (!allowed) {
    const canRetire = cloudDocument && input.hasReference && input.status !== "retired";
    return {
      mode: canRetire ? "locked-active" : "locked",
      allowed: false,
      canMutate: false,
      canRetire,
      requiredPlan: "ultra",
    };
  }
  if (!cloudDocument) {
    return {
      mode: "save-required",
      allowed: true,
      canMutate: false,
      canRetire: false,
      requiredPlan: "ultra",
    };
  }
  if (input.status === "retired") {
    return {
      mode: "retired",
      allowed: true,
      canMutate: false,
      canRetire: false,
      requiredPlan: "ultra",
    };
  }
  if (input.hasReference) {
    return {
      mode: "manage",
      allowed: true,
      canMutate: true,
      canRetire: true,
      requiredPlan: "ultra",
    };
  }
  return {
    mode: "create",
    allowed: true,
    canMutate: true,
    canRetire: false,
    requiredPlan: "ultra",
  };
};
