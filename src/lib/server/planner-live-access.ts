import type {
  PlannerLivePageReferenceV1,
} from "@/features/planner/planner-live";
import {
  plannerPaidAccessDecision,
  type PlannerEntitlements,
} from "@/features/planner/planner-entitlements";
import {
  preparePlannerDocument,
  type PreparedPlannerDocument,
} from "@/lib/server/planner-document-cloud";

export type PlannerLiveReferenceResolution =
  | { ok: true; reference: PlannerLivePageReferenceV1 }
  | { ok: false; error: "not-found" | "retired" | "reference-mismatch" };

export type PlannerLiveReferenceResolver = (
  ownerId: string,
  reference: PlannerLivePageReferenceV1,
  publicOrigin: string,
) => Promise<PlannerLiveReferenceResolution>;

export type PlannerLiveReferenceAccess =
  | { ok: true; reference?: PlannerLivePageReferenceV1 }
  | { ok: false; error: "premium-required"; requiredPlan: "ultra" }
  | { ok: false; error: "invalid-live-page" };

/**
 * L'origine pubblica non arriva mai dal browser. In produzione usiamo la
 * configurazione dell'app (o il dominio ufficiale); gli URL locali restano
 * disponibili soltanto per sviluppo e anteprime nella LAN.
 */
export const plannerLivePublicOrigin = (requestUrl: string) => {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return new URL(configured).origin;
  if (process.env.NODE_ENV === "production") return "https://www.immaginia.com";
  return new URL(requestUrl).origin;
};

/**
 * Confine commerciale e di ownership condiviso da salvataggio ed export.
 * Il resolver deve leggere il database e restituire un riferimento canonico.
 */
export const authorizePlannerLiveReference = async (
  reference: PlannerLivePageReferenceV1 | undefined,
  entitlements: PlannerEntitlements,
  ownerId: string,
  publicOrigin: string,
  resolve: PlannerLiveReferenceResolver,
): Promise<PlannerLiveReferenceAccess> => {
  if (!reference) return { ok: true };
  if (!plannerPaidAccessDecision(entitlements, "ultra").allowed) {
    return { ok: false, error: "premium-required", requiredPlan: "ultra" };
  }
  const resolution = await resolve(ownerId, reference, publicOrigin);
  return resolution.ok
    ? { ok: true, reference: resolution.reference }
    : { ok: false, error: "invalid-live-page" };
};

type PreparedDocument = { ok: true; value: PreparedPlannerDocument };

export type SecuredPlannerDocument =
  | { ok: true; prepared: PreparedDocument }
  | Exclude<PlannerLiveReferenceAccess, { ok: true }>;

/** Ricostruisce anche JSON e hash: nel cloud finisce soltanto l'URL canonico. */
export const securePlannerDocumentLiveReference = async (
  prepared: PreparedDocument,
  entitlements: PlannerEntitlements,
  ownerId: string,
  publicOrigin: string,
  resolve: PlannerLiveReferenceResolver,
): Promise<SecuredPlannerDocument> => {
  const access = await authorizePlannerLiveReference(
    prepared.value.document.spec.livePage,
    entitlements,
    ownerId,
    publicOrigin,
    resolve,
  );
  if (!access.ok) return access;
  if (!access.reference) return { ok: true, prepared };

  const canonical = preparePlannerDocument({
    ...prepared.value.document,
    spec: {
      ...prepared.value.document.spec,
      livePage: access.reference,
    },
  }, prepared.value.name);
  if (!canonical.ok) throw new Error("planner-live-canonical-document-invalid");
  return { ok: true, prepared: canonical };
};
