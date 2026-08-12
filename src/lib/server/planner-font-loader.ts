import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

import type { PlannerFontBinaryLoader } from "@/features/planner/planner-font-loader";
import type { PlannerFontAsset } from "@/features/planner/planner-font-manifest";

export type PlannerServerFontErrorCode =
  | "planner-font-path-invalid"
  | "planner-font-size-mismatch"
  | "planner-font-integrity-mismatch"
  | "planner-font-unavailable";

export class PlannerServerFontError extends Error {
  constructor(public readonly code: PlannerServerFontErrorCode) {
    super(code);
    this.name = "PlannerServerFontError";
  }
}

const toArrayBuffer = (buffer: Buffer): ArrayBuffer =>
  buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength,
  ) as ArrayBuffer;

export const verifyPlannerFontBinary = (
  asset: PlannerFontAsset,
  data: Uint8Array,
): ArrayBuffer => {
  if (data.byteLength !== asset.bytes) {
    throw new PlannerServerFontError("planner-font-size-mismatch");
  }
  const digest = createHash("sha256").update(data).digest("hex");
  if (digest !== asset.sha256) {
    throw new PlannerServerFontError("planner-font-integrity-mismatch");
  }
  return toArrayBuffer(Buffer.from(data.buffer, data.byteOffset, data.byteLength));
};

/**
 * Carica soltanto i font elencati nel manifest incorporato. Il percorso viene
 * ricostruito sotto `public/`, quindi un valore arrivato dal browser non puo
 * scegliere un file del server. Dimensione e SHA-256 vengono verificati prima
 * che jsPDF riceva un singolo byte.
 */
export const createPlannerServerFontLoader = (
  publicRoot = path.resolve(process.cwd(), "public"),
): PlannerFontBinaryLoader => {
  const root = path.resolve(publicRoot);
  const cache = new Map<string, Promise<ArrayBuffer>>();

  return async (asset) => {
    const existing = cache.get(asset.id);
    if (existing) return existing;

    const task = (async () => {
      const relative = asset.url.replace(/^\/+/, "");
      const filePath = path.resolve(root, relative);
      if (filePath !== root && !filePath.startsWith(`${root}${path.sep}`)) {
        throw new PlannerServerFontError("planner-font-path-invalid");
      }
      try {
        return verifyPlannerFontBinary(asset, await readFile(filePath));
      } catch (error) {
        if (error instanceof PlannerServerFontError) throw error;
        throw new PlannerServerFontError("planner-font-unavailable");
      }
    })();

    cache.set(asset.id, task);
    void task.catch(() => cache.delete(asset.id));
    return task;
  };
};

export const plannerServerFontLoader = createPlannerServerFontLoader();
