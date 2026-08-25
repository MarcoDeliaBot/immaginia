"use client";

import Image from "next/image";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import {
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  FileText,
  LayoutGrid,
  ListChecks,
  Loader2,
  Sparkles,
} from "lucide-react";

import { openPdfDocument, pdfPageToDataUrl } from "@/lib/pdf-import";
import { cn } from "@/lib/utils";

import { generatePlannerPreviewBatchPdf, generatePlannerPreviewPdf } from "./planner-client";
import type { PlannerCopy } from "./planner-copy";
import { plannerPolicyKey, type PlannerRenderPolicy } from "./planner-render-policy";
import {
  getPlannerFormat,
  type PlannerPage,
  type PlannerPageKind,
  type PlannerPageMap,
  type PlannerSpec,
} from "./planner-spec";
import { resolvePlannerStyle } from "./planner-style";

const KIND_ICONS = {
  cover: BookOpen,
  year: CalendarDays,
  month: LayoutGrid,
  week: CalendarDays,
  day: ListChecks,
  module: Sparkles,
  paper: FileText,
  notes: FileText,
} as const;

const pageKindLabel = (kind: PlannerPageKind, copy: PlannerCopy) => ({
  cover: copy.previewCover,
  year: copy.previewYear,
  month: copy.previewMonth,
  week: copy.previewWeek,
  day: copy.previewDay,
  module: copy.previewModule,
  paper: copy.previewNotes,
  notes: copy.previewNotes,
})[kind];

const previewWindow = (pages: PlannerPage[], currentIndex: number) => {
  const size = Math.min(5, pages.length);
  const start = Math.min(Math.max(0, currentIndex - 2), Math.max(0, pages.length - size));
  return pages.slice(start, start + size).map((page, offset) => ({ page, index: start + offset }));
};

const bestFallback = (previous: PlannerPage | undefined, pages: PlannerPage[]) => {
  if (previous?.month) {
    const month = pages.find((page) => page.kind === "month" && page.month === previous.month);
    if (month) return month;
  }
  if (previous?.kind) {
    const sameKind = pages.find((page) => page.kind === previous.kind);
    if (sameKind) return sameKind;
  }
  return pages[0];
};

type PreviewState = "updating" | "ready" | "error";

export function PlannerPreviewNavigator({
  spec,
  map,
  copy,
  renderPolicy,
}: {
  spec: PlannerSpec;
  map: PlannerPageMap;
  copy: PlannerCopy;
  renderPolicy: PlannerRenderPolicy;
}) {
  const [activeId, setActiveId] = useState("cover");
  const [previewState, setPreviewState] = useState<PreviewState>("updating");
  const [rendered, setRendered] = useState<{ key: string; pageId: string; dataUrl: string } | null>(null);
  const pages = map.pages;
  const foundIndex = pages.findIndex((page) => page.id === activeId);
  const currentIndex = foundIndex >= 0 ? foundIndex : 0;
  const currentPage = pages[currentIndex] ?? pages[0];
  const previousPageRef = useRef<PlannerPage | undefined>(currentPage);
  const requestRef = useRef(0);
  const cacheRef = useRef(new Map<string, string>());
  const thumbCacheRef = useRef(new Map<string, string>());
  const [, setThumbVersion] = useState(0);
  const policyKey = plannerPolicyKey(renderPolicy);
  const specKey = useMemo(() => `${JSON.stringify(spec)}:${policyKey}`, [policyKey, spec]);
  const renderKey = `${specKey}:${currentPage.id}`;
  const thumbnails = useMemo(() => previewWindow(pages, currentIndex), [pages, currentIndex]);
  const format = getPlannerFormat(spec);
  const palette = resolvePlannerStyle(spec).palette;
  const landscape = format.widthPt >= format.heightPt;
  const CurrentIcon = KIND_ICONS[currentPage.kind];
  const currentImage = rendered?.key === renderKey;

  useEffect(() => {
    const exact = pages.find((page) => page.id === activeId);
    if (exact) {
      previousPageRef.current = exact;
      return;
    }
    const fallback = bestFallback(previousPageRef.current, pages);
    if (fallback) setActiveId(fallback.id);
  }, [activeId, pages]);

  useEffect(() => {
    const cached = cacheRef.current.get(renderKey);
    if (cached) {
      setRendered({ key: renderKey, pageId: currentPage.id, dataUrl: cached });
      setPreviewState("ready");
      return;
    }

    const controller = new AbortController();
    const requestId = ++requestRef.current;
    setPreviewState("updating");
    const timer = window.setTimeout(async () => {
      let document: Awaited<ReturnType<typeof openPdfDocument>> | null = null;
      try {
        const result = await generatePlannerPreviewPdf(
          spec,
          currentPage.id,
          renderPolicy,
          { signal: controller.signal },
        );
        document = await openPdfDocument(result.buffer);
        const dataUrl = await pdfPageToDataUrl(document, 1, 1800);
        if (controller.signal.aborted || requestRef.current !== requestId) return;

        cacheRef.current.set(renderKey, dataUrl);
        while (cacheRef.current.size > 6) {
          const oldest = cacheRef.current.keys().next().value;
          if (typeof oldest !== "string") break;
          cacheRef.current.delete(oldest);
        }
        setRendered({ key: renderKey, pageId: result.pageId, dataUrl });
        setPreviewState("ready");
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError") && requestRef.current === requestId) {
          setPreviewState("error");
        }
      } finally {
        await document?.destroy();
      }
    }, 240);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [currentPage.id, renderKey, renderPolicy, spec]);

  useEffect(() => {
    const missing = thumbnails.filter(({ page }) => !thumbCacheRef.current.has(`${specKey}:${page.id}`));
    if (!missing.length) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      let document: Awaited<ReturnType<typeof openPdfDocument>> | null = null;
      try {
        const result = await generatePlannerPreviewBatchPdf(
          spec,
          missing.map(({ page }) => page.id),
          renderPolicy,
          { signal: controller.signal },
        );
        document = await openPdfDocument(result.buffer);
        for (let index = 0; index < result.pageIds.length; index += 1) {
          const dataUrl = await pdfPageToDataUrl(document, index + 1, 320);
          if (controller.signal.aborted) return;
          thumbCacheRef.current.set(`${specKey}:${result.pageIds[index]}`, dataUrl);
        }
        while (thumbCacheRef.current.size > 24) {
          const oldest = thumbCacheRef.current.keys().next().value;
          if (typeof oldest !== "string") break;
          thumbCacheRef.current.delete(oldest);
        }
        setThumbVersion((value) => value + 1);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) setThumbVersion((value) => value + 1);
      } finally {
        await document?.destroy();
      }
    }, 320);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [renderPolicy, spec, specKey, thumbnails]);

  const goTo = (index: number) => {
    const next = pages[Math.min(Math.max(index, 0), pages.length - 1)];
    if (next) setActiveId(next.id);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).matches("button, select, input")) return;
    if (event.key === "ArrowLeft" || event.key === "PageUp") {
      event.preventDefault();
      goTo(currentIndex - 1);
    }
    if (event.key === "ArrowRight" || event.key === "PageDown") {
      event.preventDefault();
      goTo(currentIndex + 1);
    }
    if (event.key === "Home") {
      event.preventDefault();
      goTo(0);
    }
    if (event.key === "End") {
      event.preventDefault();
      goTo(pages.length - 1);
    }
  };

  return (
    <section
      data-testid="planner-preview"
      aria-label={copy.previewTitle}
      aria-busy={previewState === "updating"}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="relative flex h-full min-h-0 min-w-0 max-w-full flex-col overflow-x-hidden overflow-y-auto overscroll-contain rounded-[28px] border border-white/80 bg-[linear-gradient(145deg,rgba(255,255,255,.97),rgba(246,242,250,.9)_48%,rgba(236,240,248,.95))] p-3 shadow-[0_18px_60px_rgba(44,33,74,.11)] outline-none ring-primary/40 focus-visible:ring-2 sm:p-4"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-60 rounded-full bg-primary/10 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-24 size-60 rounded-full bg-fuchsia-200/30 blur-3xl" />

      <header className="relative z-10 flex items-start justify-between gap-3 px-1 pb-3">
        <div className="min-w-0">
          <div className="mb-1 flex items-center gap-2 text-[13px] font-black uppercase tracking-[0.14em] text-marchio-testo">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-45 motion-reduce:animate-none" />
              <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
            </span>
            {copy.previewLive}
          </div>
          <h3 className="truncate text-base font-black tracking-tight text-foreground">{copy.previewTitle}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-[12px] font-semibold text-muted-foreground">
            <FileCheck2 className="size-3.5 text-emerald-600" /> {copy.previewExact}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2 rounded-2xl border border-white/90 bg-card/75 px-3 py-2 shadow-sm backdrop-blur">
          <CurrentIcon className="size-4 text-marchio-testo" />
          <div className="text-right leading-tight">
            <p data-testid="planner-preview-kind" className="text-[13px] font-bold text-foreground">{pageKindLabel(currentPage.kind, copy)}</p>
            <p className="text-[12px] font-semibold text-muted-foreground">{currentIndex + 1} / {pages.length}</p>
          </div>
        </div>
      </header>

      <div className="relative z-10 grid grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2">
        <button
          type="button"
          data-testid="planner-preview-prev"
          aria-label={copy.previewPrevious}
          disabled={currentIndex === 0}
          onClick={() => goTo(currentIndex - 1)}
          style={{ width: 44, height: 44, minWidth: 44, minHeight: 44, flexShrink: 0 }}
          className="flex size-[44px] shrink-0 items-center justify-center rounded-2xl border border-white/90 bg-card/80 text-foreground shadow-sm transition hover:-translate-y-0.5 hover:bg-card hover:shadow-md disabled:cursor-not-allowed disabled:opacity-35 motion-reduce:transform-none"
        >
          <ChevronLeft className="size-5" />
        </button>
        <label className="min-w-0">
          <span className="sr-only">{copy.previewChoose}</span>
          <select
            data-testid="planner-preview-select"
            value={currentPage.id}
            onChange={(event) => setActiveId(event.target.value)}
            className="h-11 w-full truncate rounded-2xl border border-white/90 bg-card/80 px-3 text-[13px] font-bold text-foreground shadow-sm outline-none transition focus:border-primary/40 focus:ring-2 focus:ring-primary/20"
          >
            {pages.map((page, index) => (
              <option key={page.id} value={page.id}>{index + 1}. {pageKindLabel(page.kind, copy)} - {page.title}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          data-testid="planner-preview-next"
          aria-label={copy.previewNext}
          disabled={currentIndex === pages.length - 1}
          onClick={() => goTo(currentIndex + 1)}
          style={{ width: 44, height: 44, minWidth: 44, minHeight: 44, flexShrink: 0 }}
          className="flex size-[44px] shrink-0 items-center justify-center rounded-2xl border border-white/90 bg-card/80 text-foreground shadow-sm transition hover:-translate-y-0.5 hover:bg-card hover:shadow-md disabled:cursor-not-allowed disabled:opacity-35 motion-reduce:transform-none"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>

      <div className="relative z-10 my-3 flex min-h-[260px] flex-1 items-center justify-center overflow-hidden rounded-[24px] border border-white/75 bg-[radial-gradient(circle_at_top,#ffffff_0%,#f0eff5_55%,#e3e6ee_100%)] p-3 shadow-inner sm:p-5">
        <div
          data-testid="planner-preview-page"
          data-page-id={currentPage.id}
          data-page-kind={currentPage.kind}
          data-page-index={currentIndex}
          data-page-count={pages.length}
          data-preview-status={previewState}
          data-rendered-page-id={currentImage ? rendered?.pageId : undefined}
          className={cn(
            // ⚠️ Nessun colore di fondo QUI: lo dipinge lo `style` qui sotto,
            // con `backgroundColor: palette.page`. C'era una classe col bianco
            // fisso e non dipingeva niente — uno stile in linea vince sempre
            // su una classe (il nome della classe non si riscrive qui: il
            // cancello della grafica legge anche i commenti, e conterebbe la
            // spiegazione come se fosse il difetto),
            // e `palette.page` c'e' SEMPRE (`planner-style.ts:397` la passa da
            // `hex(input?.page, fallback.page)`, che torna il ripiego quando il
            // valore non e' un esadecimale). Era una classe morta che diceva
            // «bianco» sopra una carta che l'utente sceglie e che nel tema
            // «Notte» e' scura.
            "relative max-h-full max-w-full overflow-hidden rounded-[10px] border border-black/[0.06] shadow-[0_28px_70px_rgba(20,24,40,.24),0_2px_8px_rgba(20,24,40,.12)]",
            landscape ? "w-full" : "h-full",
          )}
          style={{ aspectRatio: `${format.widthPt} / ${format.heightPt}`, backgroundColor: palette.page }}
        >
          {rendered ? (
            <Image
              key={rendered.key}
              src={rendered.dataUrl}
              alt={`${pageKindLabel(currentPage.kind, copy)}: ${currentPage.title}`}
              fill
              unoptimized
              sizes="(min-width: 1024px) 42vw, 92vw"
              className={cn("object-contain transition-opacity duration-200 motion-reduce:transition-none", currentImage ? "opacity-100" : "opacity-55")}
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-[12%] text-center">
              <span className="mb-[7%] h-1 w-1/5 rounded-full" style={{ backgroundColor: palette.accent }} />
              <p className="text-[clamp(15px,2.2vw,28px)] font-black leading-tight" style={{ color: palette.ink }}>{currentPage.title}</p>
              <span className="mt-[8%] block h-px w-2/3 opacity-40" style={{ backgroundColor: palette.line }} />
            </div>
          )}
          {previewState === "updating" ? (
            <div className="absolute inset-x-3 bottom-3 flex items-center justify-center gap-2 rounded-xl border border-white/80 bg-card/90 px-3 py-2 text-[12px] font-bold text-foreground shadow-lg backdrop-blur">
              <Loader2 className="size-4 animate-spin text-marchio-testo motion-reduce:animate-none" /> {copy.previewUpdating}
            </div>
          ) : null}
          {previewState === "error" ? (
            <div className="absolute inset-x-3 bottom-3 rounded-xl border border-amber-200 bg-amber-50/95 px-3 py-2 text-center text-[12px] font-semibold text-amber-900 shadow-lg">
              {copy.previewError}
            </div>
          ) : null}
        </div>
      </div>

      <div className="relative z-10 min-h-0">
        <div className="mb-2 flex items-center justify-between gap-3 px-1">
          <p className="truncate text-[13px] font-semibold text-muted-foreground">{copy.previewHint}</p>
          <span className="shrink-0 rounded-full bg-card/75 px-2.5 py-1 text-[12px] font-bold text-muted-foreground shadow-sm">{format.label}</span>
        </div>
        <div
          data-testid="planner-preview-thumbnails"
          className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1"
          role="group"
          aria-label={copy.previewPages}
        >
          {thumbnails.map(({ page, index }) => {
            const active = page.id === currentPage.id;
            const thumbUrl = thumbCacheRef.current.get(`${specKey}:${page.id}`);
            return (
              <button
                key={page.id}
                type="button"
                data-testid={`planner-preview-thumb-${index}`}
                data-page-id={page.id}
                aria-label={`${copy.previewPage} ${index + 1}: ${pageKindLabel(page.kind, copy)}`}
                aria-current={active ? "page" : undefined}
                onClick={() => setActiveId(page.id)}
                className={cn(
                  "group relative flex h-[86px] min-w-[112px] snap-center items-end overflow-hidden rounded-xl border bg-card/70 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-md motion-reduce:transform-none",
                  active ? "border-primary ring-2 ring-primary/15" : "border-white/80",
                )}
              >
                {thumbUrl ? <Image src={thumbUrl} alt="" fill unoptimized sizes="112px" className="object-contain p-1.5 pb-6" /> : (
                  <span className="absolute inset-1.5 bottom-6 animate-pulse rounded-lg motion-reduce:animate-none" style={{ backgroundColor: palette.accentSoft }} />
                )}
                <span className="relative z-10 flex w-full min-w-0 items-center gap-1 bg-card/95 px-2 py-1 shadow-[0_-4px_12px_rgba(0,0,0,.05)]">
                  <span className="text-[10px] font-black text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
                  <span className="truncate text-[11px] font-bold text-foreground">{pageKindLabel(page.kind, copy)}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {previewState === "updating" ? copy.previewUpdating : `${copy.previewPage} ${currentIndex + 1} / ${pages.length}: ${currentPage.title}`}
      </p>
    </section>
  );
}
