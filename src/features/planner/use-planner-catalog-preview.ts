"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { openPdfDocument, pdfPageToDataUrl } from "@/lib/pdf-import";

import {
  applyPlannerCatalogItem,
  applyPlannerCatalogTheme,
  type PlannerCatalogItem,
} from "./planner-catalog";
import { generatePlannerPreviewBatchPdf } from "./planner-client";
import { createLegacyPlannerComposition } from "./planner-composition";
import { plannerPolicyKey, type PlannerRenderPolicy } from "./planner-render-policy";
import { buildPlannerPageMap, normalizePlannerSpec, PLANNER_FORMATS, type PlannerSpec } from "./planner-spec";

type State = "idle" | "loading" | "ready" | "error";
const cache = new Map<string, string[]>();
const inflight = new Map<string, Promise<string[]>>();
const queue: Array<() => void> = [];
let active = 0;

const next = () => {
  while (active < 2 && queue.length > 0) {
    active += 1;
    queue.shift()?.();
  }
};

const enqueue = <T,>(work: () => Promise<T>) => new Promise<T>((resolve, reject) => {
  queue.push(() => {
    void work().then(resolve, reject).then(() => {
      active -= 1;
      next();
    });
  });
  next();
});

const previewSpec = (base: PlannerSpec, item: PlannerCatalogItem) => {
  const profile = item.profiles.includes(base.profile) ? base.profile : (item.profiles[0] ?? base.profile);
  const compatibleFormats = PLANNER_FORMATS.filter((format) =>
    format.profiles.includes(profile) && (!item.formats || item.formats.includes(format.id)),
  );
  const format = compatibleFormats.some((candidate) => candidate.id === base.format)
    ? base.format
    : (compatibleFormats[0]?.id ?? base.format);
  let spec = normalizePlannerSpec({ ...base, profile, format, includeDays: false, hyperlinks: false, bookmarks: false, calendarLinks: false });
  if (item.kind === "theme" || item.kind === "pattern") spec = normalizePlannerSpec(applyPlannerCatalogTheme(spec, item));
  if (item.kind === "planner") spec = normalizePlannerSpec({ ...spec, system: item.payload.system, composition: item.payload.composition });
  if (item.kind === "tracker" || item.kind === "paper") {
    const composition = spec.composition ?? createLegacyPlannerComposition({
      system: spec.system,
      includeWeeks: true,
      includeDays: false,
      includeTrackers: true,
      notesPages: 2,
    });
    spec = normalizePlannerSpec({ ...spec, composition: applyPlannerCatalogItem(composition, item, { spec, count: 2 }) });
  }
  return spec;
};

const keyFor = (item: PlannerCatalogItem, spec: PlannerSpec, policy: PlannerRenderPolicy) => JSON.stringify({
  item: `${item.id}@${item.version}`,
  spec,
  policy: plannerPolicyKey(policy),
});

const load = (key: string, item: PlannerCatalogItem, base: PlannerSpec, policy: PlannerRenderPolicy) => {
  const cached = cache.get(key);
  if (cached) return Promise.resolve(cached);
  const existing = inflight.get(key);
  if (existing) return existing;
  const task = enqueue(async () => {
    const spec = previewSpec(base, item);
    const map = buildPlannerPageMap(spec);
    const pages = [
      map.pages[0],
      map.pages.find((page) => page.kind === "month") ?? map.pages[1],
      item.kind === "paper"
        ? map.pages.find((page) => page.kind === "paper")
        : map.pages.find((page) => page.kind === "module") ?? map.pages.find((page) => page.kind === "week"),
    ].filter((page, index, values) => page && values.findIndex((candidate) => candidate?.id === page.id) === index);
    const result = await generatePlannerPreviewBatchPdf(spec, pages.map((page) => page!.id), policy);
    const pdf = await openPdfDocument(result.buffer);
    try {
      const images = await Promise.all(result.pageIds.map((_, index) => pdfPageToDataUrl(pdf, index + 1, 260)));
      cache.set(key, images);
      while (cache.size > 40) cache.delete(cache.keys().next().value ?? "");
      return images;
    } finally {
      await pdf.destroy();
    }
  });
  inflight.set(key, task);
  void task.then(() => inflight.delete(key), () => inflight.delete(key));
  return task;
};

export function usePlannerCatalogPreview(item: PlannerCatalogItem, base: PlannerSpec, policy: PlannerRenderPolicy) {
  const targetRef = useRef<HTMLElement | null>(null);
  const [near, setNear] = useState(false);
  const key = useMemo(() => keyFor(item, base, policy), [base, item, policy]);
  const [urls, setUrls] = useState<string[]>(() => cache.get(key) ?? []);
  const [state, setState] = useState<State>(() => cache.has(key) ? "ready" : "idle");

  useEffect(() => {
    const target = targetRef.current;
    if (!target || near) return;
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setNear(true);
        observer.disconnect();
      }
    }, { rootMargin: "360px 0px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [near]);

  useEffect(() => {
    const cached = cache.get(key);
    if (cached) {
      setUrls(cached);
      setState("ready");
      return;
    }
    setUrls([]);
    setState("idle");
    if (!near) return;
    let live = true;
    setState("loading");
    void load(key, item, base, policy).then(
      (images) => { if (live) { setUrls(images); setState("ready"); } },
      () => { if (live) setState("error"); },
    );
    return () => { live = false; };
  }, [base, item, key, near, policy]);

  return { targetRef, urls, state };
}
