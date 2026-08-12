import type {
  PlannerBuildProgress,
  PlannerPdfResult,
  PlannerPreviewBatchPdfResult,
  PlannerPreviewPdfResult,
} from "./planner-pdf";
import type { PlannerRenderPolicy } from "./planner-render-policy";
import type { PlannerSpec } from "./planner-spec";

export interface GeneratePlannerOptions {
  signal?: AbortSignal;
  onProgress?: (progress: PlannerBuildProgress) => void;
}

type WorkerPayload =
  | { mode: "export"; spec: PlannerSpec; renderPolicy: PlannerRenderPolicy }
  | { mode: "preview"; spec: PlannerSpec; pageId: string; renderPolicy: PlannerRenderPolicy }
  | { mode: "preview-batch"; spec: PlannerSpec; pageIds: string[]; renderPolicy: PlannerRenderPolicy };

const runPlannerWorker = <Result>(payload: WorkerPayload, options: GeneratePlannerOptions) =>
  new Promise<Result>((resolve, reject) => {
    if (options.signal?.aborted) {
      reject(new DOMException("Planner generation cancelled", "AbortError"));
      return;
    }

    const worker = new Worker(new URL("./planner.worker.ts", import.meta.url), { type: "module" });
    const id = crypto.randomUUID();
    const cleanup = () => {
      options.signal?.removeEventListener("abort", onAbort);
      worker.terminate();
    };
    const onAbort = () => {
      worker.postMessage({ id, cancel: true });
      cleanup();
      reject(new DOMException("Planner generation cancelled", "AbortError"));
    };

    worker.onmessage = (event) => {
      if (event.data?.id !== id) return;
      if (event.data.type === "progress") options.onProgress?.(event.data.progress);
      if (event.data.type === "done") {
        cleanup();
        resolve(event.data.result as Result);
      }
      if (event.data.type === "error") {
        cleanup();
        reject(event.data.cancelled ? new DOMException(event.data.error, "AbortError") : new Error(event.data.error));
      }
    };
    worker.onerror = (event) => {
      cleanup();
      reject(new Error(event.message || "Planner worker failed"));
    };
    options.signal?.addEventListener("abort", onAbort, { once: true });
    worker.postMessage({ id, ...payload });
  });

export async function generatePlannerPdf(
  spec: PlannerSpec,
  renderPolicy: PlannerRenderPolicy,
  options: GeneratePlannerOptions = {},
): Promise<PlannerPdfResult> {
  if (typeof Worker === "undefined") {
    const { buildPlannerPdf } = await import("./planner-pdf");
    return buildPlannerPdf(spec, {
      onProgress: options.onProgress,
      isCancelled: () => options.signal?.aborted ?? false,
      renderPolicy,
    });
  }

  return runPlannerWorker<PlannerPdfResult>({ mode: "export", spec, renderPolicy }, options);
}

export async function generatePlannerPreviewPdf(
  spec: PlannerSpec,
  pageId: string,
  renderPolicy: PlannerRenderPolicy,
  options: Pick<GeneratePlannerOptions, "signal"> = {},
): Promise<PlannerPreviewPdfResult> {
  if (typeof Worker === "undefined") {
    const { buildPlannerPreviewPdf } = await import("./planner-pdf");
    return buildPlannerPreviewPdf(spec, pageId, renderPolicy);
  }

  return runPlannerWorker<PlannerPreviewPdfResult>({ mode: "preview", spec, pageId, renderPolicy }, options);
}

export async function generatePlannerPreviewBatchPdf(
  spec: PlannerSpec,
  pageIds: string[],
  renderPolicy: PlannerRenderPolicy,
  options: Pick<GeneratePlannerOptions, "signal"> = {},
): Promise<PlannerPreviewBatchPdfResult> {
  if (typeof Worker === "undefined") {
    const { buildPlannerPreviewBatchPdf } = await import("./planner-pdf");
    return buildPlannerPreviewBatchPdf(spec, pageIds, renderPolicy);
  }
  return runPlannerWorker<PlannerPreviewBatchPdfResult>({ mode: "preview-batch", spec, pageIds, renderPolicy }, options);
}
