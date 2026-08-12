"use client";

import { useEffect, useMemo, useState } from "react";

import { openPdfDocument, pdfPageToDataUrl } from "@/lib/pdf-import";

import { generatePlannerPreviewBatchPdf } from "./planner-client";
import { plannerPolicyKey, type PlannerRenderPolicy } from "./planner-render-policy";
import { buildPlannerPageMap, type PlannerFamily, type PlannerSpec } from "./planner-spec";
import { PLANNER_FAMILIES, PLANNER_FAMILY_ORDER } from "./planner-style";
import type { PlannerStylePreviewState } from "./planner-style-gallery";

const cache = new Map<string, string[]>();

export function usePlannerFamilyPreviews(
  spec: PlannerSpec,
  renderPolicy: PlannerRenderPolicy,
  enabled: boolean,
) {
  const families = useMemo(
    () => PLANNER_FAMILY_ORDER.filter((family) => PLANNER_FAMILIES[family].profiles.includes(spec.profile)),
    [spec.profile],
  );
  const [urls, setUrls] = useState<Partial<Record<PlannerFamily, string[]>>>({});
  const [states, setStates] = useState<Partial<Record<PlannerFamily, PlannerStylePreviewState>>>({});
  const previewSpec = useMemo<PlannerSpec>(() => ({
    title: spec.title, locale: spec.locale, startMonth: spec.startMonth, profile: spec.profile,
    format: spec.format, orientation: spec.orientation, family: "studio", theme: "botanical",
    system: spec.system, weekStartsOn: spec.weekStartsOn, includeWeeks: spec.includeWeeks,
    includeDays: spec.includeDays, includeTrackers: spec.includeTrackers, notesPages: spec.notesPages,
    hyperlinks: spec.hyperlinks, bookmarks: spec.bookmarks, calendarLinks: spec.calendarLinks,
    bleed: spec.bleed,
  }), [spec.bleed, spec.bookmarks, spec.calendarLinks, spec.format, spec.hyperlinks, spec.includeDays, spec.includeTrackers, spec.includeWeeks, spec.locale, spec.notesPages, spec.orientation, spec.profile, spec.startMonth, spec.system, spec.title, spec.weekStartsOn]);
  const policyKey = plannerPolicyKey(renderPolicy);
  const baseKey = useMemo(
    () => `${JSON.stringify(previewSpec)}:${policyKey}`,
    [policyKey, previewSpec],
  );

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const run = async () => {
      for (const family of families) {
        if (controller.signal.aborted) return;
        const key = `${baseKey}:${family}`;
        const cached = cache.get(key);
        if (cached) {
          setUrls((current) => ({ ...current, [family]: cached }));
          setStates((current) => ({ ...current, [family]: "ready" }));
          continue;
        }
        setStates((current) => ({ ...current, [family]: "loading" }));
        let document: Awaited<ReturnType<typeof openPdfDocument>> | null = null;
        try {
          const familySpec: PlannerSpec = { ...previewSpec, family, theme: PLANNER_FAMILIES[family].defaultTheme };
          const map = buildPlannerPageMap(familySpec);
          const samples = [map.pages[0], map.pages.find((page) => page.kind === "month"), map.pages.find((page) => page.kind === "week") ?? map.pages.find((page) => page.kind === "module")].filter((page): page is NonNullable<typeof page> => Boolean(page));
          const result = await generatePlannerPreviewBatchPdf(
            familySpec,
            samples.map((page) => page.id),
            renderPolicy,
            { signal: controller.signal },
          );
          document = await openPdfDocument(result.buffer);
          const images: string[] = [];
          for (let page = 1; page <= result.pageIds.length; page += 1) images.push(await pdfPageToDataUrl(document, page, 280));
          if (controller.signal.aborted) return;
          cache.set(key, images);
          while (cache.size > 27) cache.delete(cache.keys().next().value ?? "");
          setUrls((current) => ({ ...current, [family]: images }));
          setStates((current) => ({ ...current, [family]: "ready" }));
        } catch (error) {
          if (!(error instanceof DOMException && error.name === "AbortError")) setStates((current) => ({ ...current, [family]: "error" }));
        } finally {
          await document?.destroy();
        }
      }
    };
    void run();
    return () => controller.abort();
  }, [baseKey, enabled, families, previewSpec, renderPolicy]);

  return { urls, states };
}
