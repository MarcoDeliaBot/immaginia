import type {
  PlannerBuildProgress,
  PlannerPdfResult,
  PlannerPreviewBatchPdfResult,
  PlannerPreviewPdfResult,
} from "./planner-pdf";
import type { PlannerRenderPolicy } from "./planner-render-policy";
import { PLANNER_FREE_POLICY } from "./planner-render-policy";
import type { PlannerSpec } from "./planner-spec";

export interface GeneratePlannerOptions {
  signal?: AbortSignal;
  onProgress?: (progress: PlannerBuildProgress) => void;
}

export class PlannerExportRequestError extends Error {
  constructor(
    public readonly code: string,
    public readonly status: number,
    public readonly requiredPlan?: "pro" | "ultra",
  ) {
    super(code);
    this.name = "PlannerExportRequestError";
  }
}

const plannerHasAuthenticatedAccount = () =>
  typeof document !== "undefined" && document.body?.dataset.auth === "1";

const plannerExportError = async (response: Response) => {
  let payload: { error?: unknown; requiredPlan?: unknown } = {};
  try {
    payload = await response.json() as typeof payload;
  } catch {
    // Una risposta interrotta resta un errore controllato, senza testo grezzo.
  }
  const code = typeof payload.error === "string" ? payload.error : "planner-export-failed";
  const requiredPlan = payload.requiredPlan === "pro" || payload.requiredPlan === "ultra"
    ? payload.requiredPlan
    : undefined;
  return new PlannerExportRequestError(code, response.status, requiredPlan);
};

export async function generatePlannerPdfOnServer(
  spec: PlannerSpec,
  options: GeneratePlannerOptions = {},
): Promise<PlannerPdfResult> {
  if (options.signal?.aborted) throw new DOMException("Planner generation cancelled", "AbortError");
  options.onProgress?.({ completed: 0, total: 1, stage: "mapping" });
  const response = await fetch("/api/planner-export", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ spec }),
    signal: options.signal,
  });
  if (!response.ok) throw await plannerExportError(response);
  const buffer = await response.arrayBuffer();
  const pageCount = Number(response.headers.get("X-Planner-Page-Count"));
  const widthPt = Number(response.headers.get("X-Planner-Width-Pt"));
  const heightPt = Number(response.headers.get("X-Planner-Height-Pt"));
  if (!Number.isSafeInteger(pageCount) || pageCount < 1 || buffer.byteLength < 5) {
    throw new PlannerExportRequestError("planner-export-invalid-response", 502);
  }
  options.onProgress?.({ completed: 1, total: 1, stage: "finalizing" });
  return {
    buffer,
    pageCount,
    widthPt: Number.isFinite(widthPt) && widthPt > 0 ? widthPt : 0,
    heightPt: Number.isFinite(heightPt) && heightPt > 0 ? heightPt : 0,
  };
}

/**
 * Gli account esportano dal server, dove piano, tema premium e firma vengono
 * ricalcolati. La demo anonima conserva l'export locale, sempre con policy Free.
 */
export async function generatePlannerExportPdf(
  spec: PlannerSpec,
  options: GeneratePlannerOptions = {},
): Promise<PlannerPdfResult> {
  if (plannerHasAuthenticatedAccount()) return generatePlannerPdfOnServer(spec, options);
  return generatePlannerPdf(spec, PLANNER_FREE_POLICY, options);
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
