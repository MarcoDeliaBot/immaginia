import {
  plannerLiveReferenceFromPage,
  type PlannerLiveContentV1,
  type PlannerLivePageReferenceV1,
  type PlannerLivePlacement,
  type PlannerLivePrivatePage,
} from "./planner-live";

export class PlannerLiveApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
  ) {
    super(code);
    this.name = "PlannerLiveApiError";
  }
}

const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(path, {
    ...init,
    credentials: "same-origin",
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  const payload = await response.json().catch(() => ({})) as { data?: T; error?: string };
  if (!response.ok || !payload.data) {
    throw new PlannerLiveApiError(response.status, payload.error ?? "unavailable");
  }
  return payload.data;
};

export const listPlannerLivePages = () =>
  request<PlannerLivePrivatePage[]>("/api/planner-live");

export const createPlannerLivePage = (
  plannerDocumentId: string,
  content: PlannerLiveContentV1,
) => request<PlannerLivePrivatePage>("/api/planner-live", {
  method: "POST",
  body: JSON.stringify({ plannerDocumentId, content }),
});

export const updatePlannerLivePage = (
  id: string,
  expectedRevision: number,
  content: PlannerLiveContentV1,
) => request<PlannerLivePrivatePage>(`/api/planner-live/${encodeURIComponent(id)}`, {
  method: "PATCH",
  body: JSON.stringify({ expectedRevision, content }),
});

export const retirePlannerLivePage = (
  id: string,
  expectedRevision: number,
) => request<PlannerLivePrivatePage>(`/api/planner-live/${encodeURIComponent(id)}/retire`, {
  method: "POST",
  body: JSON.stringify({ expectedRevision }),
});

/** Il ponte minimo fra la risposta account e lo snapshot salvato nel Planner. */
export const attachPlannerLivePage = (
  page: PlannerLivePrivatePage,
  placement: PlannerLivePlacement = "last",
): PlannerLivePageReferenceV1 => plannerLiveReferenceFromPage(page, placement);
