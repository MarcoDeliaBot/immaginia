"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { openPdfDocument, pdfPageToDataUrl } from "@/lib/pdf-import";

import { generatePlannerPreviewBatchPdf } from "./planner-client";
import { plannerPolicyKey, type PlannerRenderPolicy } from "./planner-render-policy";
import { buildPlannerPageMap, normalizePlannerSpec, type PlannerSpec } from "./planner-spec";
import type { PlannerCustomStyle } from "./planner-style";
import type { PlannerStylePreviewState } from "./planner-style-gallery";

const MAX_CACHE_ENTRIES = 36;
const MAX_CONCURRENT_PREVIEWS = 2;
const cache = new Map<string, string[]>();
const inflight = new Map<string, Promise<string[]>>();
const queue: Array<() => void> = [];
let active = 0;

const startNext = () => {
  while (active < MAX_CONCURRENT_PREVIEWS && queue.length) {
    active += 1;
    queue.shift()?.();
  }
};

const enqueue = <T,>(work: () => Promise<T>) => new Promise<T>((resolve, reject) => {
  queue.push(() => {
    void work().then(resolve, reject).finally(() => {
      active -= 1;
      startNext();
    });
  });
  startNext();
});

const cacheSet = (key: string, value: string[]) => {
  cache.delete(key);
  cache.set(key, value);
  while (cache.size > MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value ?? "");
};

const previewKey = (
  style: PlannerCustomStyle,
  spec: PlannerSpec,
  renderPolicy: PlannerRenderPolicy,
) => JSON.stringify({
  id: style.id,
  revision: style.revision,
  updatedAt: style.updatedAt,
  profile: spec.profile,
  format: spec.format,
  orientation: spec.orientation,
  startMonth: spec.startMonth,
  locale: spec.locale,
  system: spec.system,
  renderPolicy: plannerPolicyKey(renderPolicy),
});

const generatePreview = (
  key: string,
  style: PlannerCustomStyle,
  baseSpec: PlannerSpec,
  renderPolicy: PlannerRenderPolicy,
) => {
  const cached = cache.get(key);
  if (cached) return Promise.resolve(cached);
  const running = inflight.get(key);
  if (running) return running;

  const task = enqueue(async () => {
    const spec = normalizePlannerSpec({
      ...baseSpec,
      family: style.baseFamily,
      theme: style.baseTheme,
      customStyle: style,
    });
    const map = buildPlannerPageMap(spec);
    const samples = [
      map.pages[0],
      map.pages.find((page) => page.kind === "month"),
      map.pages.find((page) => page.kind === "week") ?? map.pages.find((page) => page.kind === "module"),
    ].filter((page): page is NonNullable<typeof page> => Boolean(page));
    const result = await generatePlannerPreviewBatchPdf(
      spec,
      samples.map((page) => page.id),
      renderPolicy,
    );
    const document = await openPdfDocument(result.buffer);
    try {
      const images = await Promise.all(
        result.pageIds.map((_, index) => pdfPageToDataUrl(document, index + 1, 280)),
      );
      cacheSet(key, images);
      return images;
    } finally {
      await document.destroy();
    }
  });
  inflight.set(key, task);
  void task.then(
    () => inflight.delete(key),
    () => inflight.delete(key),
  );
  return task;
};

export function usePlannerThemePreview(
  style: PlannerCustomStyle,
  spec: PlannerSpec,
  renderPolicy: PlannerRenderPolicy,
) {
  const targetRef = useRef<HTMLElement | null>(null);
  const [nearViewport, setNearViewport] = useState(false);
  const previewSpec = useMemo<PlannerSpec>(() => ({
    ...spec,
    family: style.baseFamily,
    theme: style.baseTheme,
    customStyle: style,
    includeWeeks: true,
    includeDays: false,
    includeTrackers: true,
    notesPages: 0,
    hyperlinks: false,
    bookmarks: false,
    calendarLinks: false,
  }), [spec, style]);
  const key = useMemo(
    () => previewKey(style, previewSpec, renderPolicy),
    [previewSpec, renderPolicy, style],
  );
  const [urls, setUrls] = useState<string[]>(() => cache.get(key) ?? []);
  const [state, setState] = useState<PlannerStylePreviewState>(() => cache.has(key) ? "ready" : "idle");

  useEffect(() => {
    const target = targetRef.current;
    if (!target || nearViewport) return;
    if (typeof IntersectionObserver === "undefined") {
      setNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "360px 0px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [nearViewport]);

  useEffect(() => {
    const cached = cache.get(key);
    if (cached) {
      setUrls(cached);
      setState("ready");
      return;
    }
    setUrls([]);
    setState("idle");
    if (!nearViewport) return;
    let live = true;
    setState("loading");
    void generatePreview(key, style, previewSpec, renderPolicy).then(
      (images) => {
        if (!live) return;
        setUrls(images);
        setState("ready");
      },
      () => {
        if (live) setState("error");
      },
    );
    return () => { live = false; };
  }, [key, nearViewport, previewSpec, renderPolicy, style]);

  return { targetRef, urls, state };
}
