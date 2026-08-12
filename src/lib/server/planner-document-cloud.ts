import { createHash } from "node:crypto";

import {
  parsePlannerDocument,
  type PlannerDocumentErrorCode,
  type PlannerDocumentV1,
} from "@/features/planner/planner-document";

export const PLANNER_DOCUMENT_CLOUD_BODY_LIMIT = 350_000;
export const PLANNER_DOCUMENT_NAME_MAX = 100;

export type PlannerDocumentCloudErrorCode = PlannerDocumentErrorCode | "invalid-name";

export interface PreparedPlannerDocument {
  name: string;
  document: PlannerDocumentV1;
  json: string;
  hash: string;
  pageCount: number;
  profile: PlannerDocumentV1["spec"]["profile"];
  format: PlannerDocumentV1["spec"]["format"];
  family: PlannerDocumentV1["spec"]["family"];
}

export const cleanPlannerDocumentCloudName = (value: unknown, fallback = "Planner") => {
  if (typeof value !== "string") return fallback;
  return value.replace(/\s+/g, " ").trim().slice(0, PLANNER_DOCUMENT_NAME_MAX) || fallback;
};

export const cleanPlannerDocumentThumbnail = (value: unknown): string | null => {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string") return null;
  const thumbnail = value.trim().slice(0, 4_000);
  return /^(?:https:\/\/|\/api\/)/.test(thumbnail) ? thumbnail : null;
};

export const plannerDocumentHash = (json: string) =>
  createHash("sha256").update(json, "utf8").digest("hex");

/** Pure: valida e prepara una scrittura senza leggere database o sessione. */
export const preparePlannerDocument = (
  input: unknown,
  name?: unknown,
  options: { now?: number } = {},
): { ok: true; value: PreparedPlannerDocument } | { ok: false; error: PlannerDocumentCloudErrorCode } => {
  const parsed = parsePlannerDocument(input, options);
  if (!parsed.ok) return { ok: false, error: parsed.code };
  const cleanName = cleanPlannerDocumentCloudName(name, parsed.document.spec.title);
  if (!cleanName) return { ok: false, error: "invalid-name" };
  return {
    ok: true,
    value: {
      name: cleanName,
      document: parsed.document,
      json: parsed.json,
      hash: plannerDocumentHash(parsed.json),
      pageCount: parsed.pageCount,
      profile: parsed.document.spec.profile,
      format: parsed.document.spec.format,
      family: parsed.document.spec.family,
    },
  };
};
