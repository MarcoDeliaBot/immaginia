import {
  createPlannerLiveSnapshot,
  parsePlannerLiveSnapshot,
  type PlannerLiveContentV1,
  type PlannerLivePublicPage,
  type PlannerLiveRevisionSnapshotV1,
  type PlannerLiveStatus,
} from "@/features/planner/planner-live";

export type PlannerLiveMutationDecision =
  | "append"
  | "not-found"
  | "revision-conflict"
  | "retired";

export interface PlannerLiveMutableState {
  ownerId: string;
  slug: string;
  status: PlannerLiveStatus;
  currentRevision: number;
  snapshot: PlannerLiveRevisionSnapshotV1;
  updatedAt: string;
}

/**
 * Gli intrusi ricevono lo stesso risultato di una pagina inesistente: non
 * confermiamo l'esistenza di contenuti di un altro account.
 */
export const decidePlannerLiveMutation = (
  state: Pick<PlannerLiveMutableState, "ownerId" | "status" | "currentRevision"> | null,
  actorId: string,
  expectedRevision: number,
): PlannerLiveMutationDecision => {
  if (!state || state.ownerId !== actorId) return "not-found";
  if (state.status === "retired") return "retired";
  if (state.currentRevision !== expectedRevision) return "revision-conflict";
  return "append";
};

export const appendPlannerLiveRevision = (
  state: PlannerLiveMutableState,
  actorId: string,
  expectedRevision: number,
  operation: { kind: "update"; content: unknown } | { kind: "retire" },
  now = Date.now(),
): PlannerLiveMutableState | null => {
  if (decidePlannerLiveMutation(state, actorId, expectedRevision) !== "append") return null;
  const status: PlannerLiveStatus = operation.kind === "retire" ? "retired" : "active";
  const content: PlannerLiveContentV1 = operation.kind === "retire"
    ? state.snapshot.content
    : operation.content as PlannerLiveContentV1;
  const snapshot = createPlannerLiveSnapshot(content, status, now);
  return {
    ...state,
    status,
    currentRevision: state.currentRevision + 1,
    snapshot,
    updatedAt: snapshot.createdAt,
  };
};

export const serializePlannerLiveSnapshot = (snapshot: PlannerLiveRevisionSnapshotV1) =>
  JSON.stringify(snapshot);

export const parseRequiredPlannerLiveSnapshot = (value: unknown) => {
  const snapshot = parsePlannerLiveSnapshot(value);
  if (!snapshot) throw new Error("planner-live-corrupt-snapshot");
  return snapshot;
};

/** La proiezione pubblica non contiene ownerId o plannerDocumentId. */
export const projectPlannerLivePublicPage = (input: {
  slug: string;
  status: PlannerLiveStatus;
  currentRevision: number;
  snapshot: PlannerLiveRevisionSnapshotV1;
  updatedAt: Date | string;
}): PlannerLivePublicPage => {
  const updatedAt = new Date(input.updatedAt).toISOString();
  if (input.status === "retired" || input.snapshot.status === "retired") {
    return {
      slug: input.slug,
      status: "retired",
      currentRevision: input.currentRevision,
      updatedAt,
    };
  }
  return {
    slug: input.slug,
    status: "active",
    currentRevision: input.currentRevision,
    snapshot: structuredClone(input.snapshot),
    updatedAt,
  };
};
