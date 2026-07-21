"use client";

import { useEffect, useRef, useState } from "react";
import { Images, LoaderCircle } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface PreviewProject {
  id: string;
  name: string;
  json?: string | null;
  width: number;
  height: number;
  pagesCount?: number;
  updatedAt: string | Date;
}

type CacheEntry = {
  version: string;
  thumbnails: string[];
};

const previewCache = new Map<string, CacheEntry>();
const MAX_CACHED_PROJECTS = 12;
const MAX_PREVIEW_PAGES = 30;

const projectVersion = (project: PreviewProject) =>
  `${new Date(project.updatedAt).getTime()}:${project.json?.length ?? 0}`;

const pageJsonList = (raw: string | null | undefined): string[] => {
  if (!raw?.trim()) return [""];
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.v === 2 && Array.isArray(parsed.pages) && parsed.pages.length) {
      return parsed.pages
        .slice(0, MAX_PREVIEW_PAGES)
        .map((page: unknown) =>
          typeof (page as { json?: unknown })?.json === "string"
            ? ((page as { json: string }).json)
            : "",
        );
    }
  } catch {
    return [""];
  }
  return [raw];
};

const remember = (projectId: string, entry: CacheEntry) => {
  previewCache.delete(projectId);
  previewCache.set(projectId, entry);
  while (previewCache.size > MAX_CACHED_PROJECTS) {
    const oldest = previewCache.keys().next().value as string | undefined;
    if (!oldest) break;
    previewCache.delete(oldest);
  }
};

export const ProjectPagePreview = ({ project }: { project: PreviewProject }) => {
  const { t } = useI18n();
  const count = Math.max(1, project.pagesCount ?? 1);
  const version = projectVersion(project);
  const cached = previewCache.get(project.id);
  const [thumbnails, setThumbnails] = useState<string[]>(
    cached?.version === version ? cached.thumbnails : [],
  );
  const [loading, setLoading] = useState(false);
  const [pinned, setPinned] = useState(false);
  const requestRef = useRef(0);
  const loadingRef = useRef(false);

  useEffect(() => {
    requestRef.current += 1;
    loadingRef.current = false;
    setLoading(false);
    const current = previewCache.get(project.id);
    setThumbnails(
      current?.version === version ? current.thumbnails : [],
    );
  }, [project.id, version]);

  if (count <= 1) return null;

  const load = async () => {
    const current = previewCache.get(project.id);
    if (current?.version === version) {
      setThumbnails(current.thumbnails);
      return;
    }
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    const request = ++requestRef.current;
    try {
      // Fabric pesa: il chunk viene scaricato soltanto al primo hover/tap su
      // un progetto multi-pagina, mai nel caricamento iniziale dashboard.
      const { renderPageThumbnail } = await import(
        "@/features/editor/utils/pages"
      );
      const pages = pageJsonList(project.json);
      const output = new Array<string>(pages.length).fill("");
      // Tre miniature alla volta: abbastanza rapido, senza congelare il main
      // thread quando un progetto arriva al limite di 30 pagine.
      for (let start = 0; start < pages.length; start += 3) {
        const batch = pages.slice(start, start + 3);
        const rendered = await Promise.all(
          batch.map((json) =>
            renderPageThumbnail(json, project.width, project.height, 120),
          ),
        );
        rendered.forEach((url, index) => {
          output[start + index] = url;
        });
        if (requestRef.current !== request) return;
        setThumbnails([...output]);
      }
      remember(project.id, { version, thumbnails: output });
    } catch {
      if (requestRef.current === request) setThumbnails([]);
    } finally {
      if (requestRef.current === request) {
        loadingRef.current = false;
        setLoading(false);
      }
    }
  };

  return (
    <>
      <button
        type="button"
        data-testid="page-preview-toggle"
        aria-label={t("dash.card.pages", { n: count })}
        title={t("dash.card.pages", { n: count })}
        className="absolute bottom-2 right-2 z-30 inline-flex h-7 items-center gap-1 rounded-full border border-white/40 bg-slate-950/75 px-2 text-[11px] font-semibold text-white shadow-sm backdrop-blur transition hover:bg-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        onPointerEnter={() => void load()}
        onFocus={() => void load()}
        onClick={(event) => {
          event.stopPropagation();
          const next = !pinned;
          setPinned(next);
          if (!next) event.currentTarget.blur();
          void load();
        }}
      >
        <Images className="size-3" />
        {count}
      </button>

      <div
        data-testid="page-preview"
        data-ready={!loading && thumbnails.length > 0 ? "true" : "false"}
        className={cn(
          "absolute inset-0 z-20 overflow-hidden rounded-t-xl bg-slate-950/88 opacity-0 pointer-events-none transition-all duration-300 group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto",
          pinned && "opacity-100 pointer-events-auto",
        )}
        onPointerEnter={() => void load()}
      >
        {loading && thumbnails.every((item) => !item) ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-white/85">
            <LoaderCircle className="size-5 animate-spin" />
            <span className="text-[11px] font-medium">
              {t("dash.card.pages", { n: count })}
            </span>
          </div>
        ) : (
          <div className="grid h-full auto-cols-[30%] grid-flow-col grid-rows-2 gap-2 overflow-x-auto overscroll-contain p-3 pr-12 scrollbar-thin">
            {Array.from({ length: count }, (_, index) => {
              const url = thumbnails[index];
              return (
                <figure
                  key={index}
                  data-testid="page-preview-item"
                  className="relative flex min-w-0 items-center justify-center overflow-hidden rounded-md border border-white/25 bg-white/10 shadow-sm"
                >
                  {url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={url}
                      alt={`${project.name} · ${index + 1}`}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <span className="size-5 animate-pulse rounded bg-white/15" />
                  )}
                  <figcaption className="absolute bottom-1 left-1 rounded bg-slate-950/75 px-1.5 py-0.5 text-[9px] font-bold tabular-nums text-white">
                    {index + 1}
                  </figcaption>
                </figure>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
};
