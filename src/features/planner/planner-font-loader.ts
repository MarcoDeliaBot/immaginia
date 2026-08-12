import type { jsPDF } from "jspdf";

import { PLANNER_FONT_ASSETS, type PlannerEmbeddedFontId } from "./planner-font-manifest";
import type { PlannerResolvedStyle, PlannerPdfFont } from "./planner-style";

export type PlannerPdfFontStyle = "normal" | "bold" | "italic" | "bolditalic";

export type PlannerFontBinaryLoader = (asset: (typeof PLANNER_FONT_ASSETS)[PlannerEmbeddedFontId]) => Promise<ArrayBuffer>;

const binaryCache = new Map<PlannerEmbeddedFontId, Promise<ArrayBuffer>>();

const sha256 = async (data: ArrayBuffer) => {
  if (!globalThis.crypto?.subtle) throw new Error("planner-font-integrity-unavailable");
  const digest = await globalThis.crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
};

export const defaultPlannerFontBinaryLoader: PlannerFontBinaryLoader = async (asset) => {
  const existing = binaryCache.get(asset.id);
  if (existing) return existing;
  const task = fetch(asset.url, { cache: "force-cache" }).then(async (response) => {
    if (!response.ok) throw new Error(`planner-font-${response.status}`);
    const data = await response.arrayBuffer();
    if (data.byteLength !== asset.bytes) throw new Error("planner-font-size-mismatch");
    if (await sha256(data) !== asset.sha256) throw new Error("planner-font-integrity-mismatch");
    return data;
  });
  binaryCache.set(asset.id, task);
  void task.catch(() => binaryCache.delete(asset.id));
  return task;
};

const toBase64 = (data: ArrayBuffer) => {
  const bytes = new Uint8Array(data);
  const parts: string[] = [];
  const size = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += size) {
    parts.push(String.fromCharCode(...bytes.subarray(offset, Math.min(offset + size, bytes.length))));
  }
  return btoa(parts.join(""));
};

const coreText = /^[\u0000-\u00ff\u20ac\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u017d\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u017e\u0178]*$/;

export const plannerTextNeedsEmbeddedFont = (texts: readonly string[]) => texts.some((text) => !coreText.test(text));

/**
 * The bundled Noto files are upright variable fonts. Asking jsPDF for an
 * italic face that is not registered can make it silently switch family and
 * lose Unicode glyphs. Keep the requested weight, but use the corresponding
 * registered upright face for unsupported slanted styles.
 */
export const resolvePlannerPdfFontStyle = (
  font: PlannerPdfFont,
  style: PlannerPdfFontStyle,
): PlannerPdfFontStyle => {
  if (!(font in PLANNER_FONT_ASSETS)) return style;
  if (style === "italic") return "normal";
  if (style === "bolditalic") return "bold";
  return style;
};

export function plannerFontForLocale(
  requested: PlannerPdfFont,
  locale: string,
  countryCode: string | undefined,
  needsUnicode: boolean,
): PlannerPdfFont {
  if (requested in PLANNER_FONT_ASSETS) return requested;
  if (!needsUnicode) return requested;
  const language = locale.toLowerCase().slice(0, 2);
  if (language === "ar") return "noto-sans-arabic";
  if (language === "ja") return "noto-sans-jp";
  if (language === "ko") return "noto-sans-kr";
  if (language === "zh") {
    const traditional = /(?:hant|tw|hk|mo)/i.test(locale) || ["TW", "HK", "MO"].includes(countryCode ?? "");
    return traditional ? "noto-sans-tc" : "noto-sans-sc";
  }
  return requested === "times" ? "noto-serif" : "noto-sans";
}

export function resolvePlannerDocumentFonts(
  style: PlannerResolvedStyle,
  locale: string,
  countryCode: string | undefined,
  texts: readonly string[],
  forceEmbedded = false,
) {
  const needsUnicode = forceEmbedded
    || plannerTextNeedsEmbeddedFont(texts)
    || style.displayFont in PLANNER_FONT_ASSETS
    || style.bodyFont in PLANNER_FONT_ASSETS;
  return {
    ...style,
    displayFont: plannerFontForLocale(style.displayFont, locale, countryCode, needsUnicode),
    bodyFont: plannerFontForLocale(style.bodyFont, locale, countryCode, needsUnicode),
  } satisfies PlannerResolvedStyle;
}

export async function registerPlannerDocumentFonts(
  pdf: jsPDF,
  style: PlannerResolvedStyle,
  load: PlannerFontBinaryLoader = defaultPlannerFontBinaryLoader,
) {
  const ids = [...new Set([style.displayFont, style.bodyFont])]
    .filter((id): id is PlannerEmbeddedFontId => id in PLANNER_FONT_ASSETS);
  for (const id of ids) {
    const asset = PLANNER_FONT_ASSETS[id];
    const data = await load(asset);
    pdf.addFileToVFS(asset.file, toBase64(data));
    pdf.addFont(asset.file, id, "normal");
    pdf.addFont(asset.file, id, "bold");
  }
}
