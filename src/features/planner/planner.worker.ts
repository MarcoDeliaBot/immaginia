/// <reference lib="webworker" />

import { buildPlannerPdf } from "./planner-pdf";
import type { PlannerSpec } from "./planner-spec";

type Request = { id: string; spec: PlannerSpec } | { id: string; cancel: true };
const cancelled = new Set<string>();

self.onmessage = async (event: MessageEvent<Request>) => {
  const request = event.data;
  if ("cancel" in request) {
    cancelled.add(request.id);
    return;
  }
  try {
    const result = await buildPlannerPdf(request.spec, {
      isCancelled: () => cancelled.has(request.id),
      onProgress: (progress) => self.postMessage({ id: request.id, type: "progress", progress }),
    });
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
