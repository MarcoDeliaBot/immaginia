/// <reference lib="webworker" />

import { buildPlannerPdf, buildPlannerPreviewBatchPdf, buildPlannerPreviewPdf } from "./planner-pdf";
import type { PlannerRenderPolicy } from "./planner-render-policy";
import type { PlannerSpec } from "./planner-spec";

type Request =
  | { id: string; cancel: true }
  | { id: string; mode: "export"; spec: PlannerSpec; renderPolicy: PlannerRenderPolicy }
  | { id: string; mode: "preview"; spec: PlannerSpec; pageId: string; renderPolicy: PlannerRenderPolicy }
  | { id: string; mode: "preview-batch"; spec: PlannerSpec; pageIds: string[]; renderPolicy: PlannerRenderPolicy };
const cancelled = new Set<string>();

self.onmessage = async (event: MessageEvent<Request>) => {
  const request = event.data;
  if ("cancel" in request) {
    cancelled.add(request.id);
    return;
  }
  try {
    const result = request.mode === "preview"
      ? await buildPlannerPreviewPdf(request.spec, request.pageId, request.renderPolicy)
      : request.mode === "preview-batch"
        ? await buildPlannerPreviewBatchPdf(request.spec, request.pageIds, request.renderPolicy)
        : await buildPlannerPdf(request.spec, {
        renderPolicy: request.renderPolicy,
        isCancelled: () => cancelled.has(request.id),
        onProgress: (progress) => self.postMessage({ id: request.id, type: "progress", progress }),
      });
    if (cancelled.has(request.id)) throw new DOMException("Planner generation cancelled", "AbortError");
    self.postMessage({ id: request.id, type: "done", result }, [result.buffer]);
  } catch (error) {
    self.postMessage({
      id: request.id,
      type: "error",
      error: error instanceof Error ? error.message : "Planner generation failed",
      cancelled: cancelled.has(request.id),
    });
  } finally {
    cancelled.delete(request.id);
  }
};

export {};
