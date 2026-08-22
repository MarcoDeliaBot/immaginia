"use client";

import { useEffect, useRef, useState } from "react";
import { Images, LoaderCircle } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { enDash } from "@/lib/i18n/en-dash";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enDash);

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
// Durata di ogni pagina nello slideshow automatico (richiesta Marco: ~1,2s).
const SLIDE_MS = 1200;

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

// ── SLIDESHOW AUTOMATICO AL FOCUS (Marco 21/7) ───────────────────────────
// Prima: una griglia/pila di mini-card (bocciata). Ora: al passaggio del
// mouse (o al focus) la card fa partire da sola uno slideshow — una pagina
// INTERA alla volta, avanza ogni ~1,2s, cicla in loop, con dissolvenza.
// Al mouse-out torna alla copertina (pagina 1). Su touch il chip fissa/apre.
// Nota test: teniamo TUTTE le miniature nel DOM (impilate, crossfade per
// opacità) così i controlli esistenti (N item, N img, ordine) restano validi.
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
  const [playing, setPlaying] = useState(false);
  const [idx, setIdx] = useState(0);
  const requestRef = useRef(0);
  const loadingRef = useRef(false);

  useEffect(() => {
    requestRef.current += 1;
    loadingRef.current = false;
    setLoading(false);
    setPlaying(false);
    setPinned(false);
    setIdx(0);
    const current = previewCache.get(project.id);
    setThumbnails(current?.version === version ? current.thumbnails : []);
  }, [project.id, version]);

  // Motore dello slideshow: avanza di una pagina ogni SLIDE_MS mentre è attivo.
  useEffect(() => {
    if ((!playing && !pinned) || count <= 1) return;
    const timer = window.setInterval(() => {
      setIdx((i) => (i + 1) % count);
    }, SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [playing, pinned, count]);

  // Fermandosi (mouse fuori, non fissato) si torna alla copertina.
  useEffect(() => {
    if (!playing && !pinned) setIdx(0);
  }, [playing, pinned]);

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
      for (let start = 0; start < pages.length; start += 3) {
        const batch = pages.slice(start, start + 3);
        const rendered = await Promise.all(
          batch.map((json) =>
            renderPageThumbnail(json, project.width, project.height, 200),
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

  const start = () => {
    setPlaying(true);
    void load();
  };
  const stop = () => setPlaying(false);
  const ready = !loading && thumbnails.some(Boolean);

  return (
    <>
      <button
        type="button"
        data-testid="page-preview-toggle"
        aria-label={t("dash.card.pages", { n: count })}
        title={t("dash.card.pages", { n: count })}
        className="absolute right-2 top-2 z-30 inline-flex h-7 items-center gap-1 rounded-full border border-white/40 bg-palcoscenico/75 px-2 text-[11px] font-semibold text-primary-foreground shadow-sm backdrop-blur transition hover:bg-palcoscenico focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        onPointerEnter={start}
        onFocus={start}
        onClick={(event) => {
          event.stopPropagation();
          const next = !pinned;
          setPinned(next);
          setPlaying(next);
          if (next) void load();
          else event.currentTarget.blur();
        }}
      >
        <Images className="size-3" />
        {count}
      </button>

      <div
        data-testid="page-preview"
        data-ready={ready ? "true" : "false"}
        className={cn(
          "absolute inset-0 z-20 overflow-hidden rounded-t-xl bg-gradient-to-br from-slate-100 to-slate-200/90 ring-1 ring-inset ring-slate-300/40 opacity-0 pointer-events-none transition-all duration-300 group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto",
          pinned && "opacity-100 pointer-events-auto",
        )}
        onPointerEnter={start}
        onPointerLeave={stop}
        onFocus={start}
      >
        {loading && !ready ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
            <LoaderCircle className="size-5 animate-spin" />
            <span className="text-[11px] font-medium">
              {t("dash.card.pages", { n: count })}
            </span>
          </div>
        ) : (
          <div className="relative h-full w-full">
            {/* Tutte le pagine impilate: solo quella attiva è visibile
                (crossfade). Così lo slideshow scorre una pagina alla volta. */}
            {Array.from({ length: count }, (_, index) => {
              const url = thumbnails[index];
              return (
                <figure
                  key={index}
                  data-testid="page-preview-item"
                  data-active={index === idx ? "true" : "false"}
                  className={cn(
                    "absolute inset-0 flex items-center justify-center p-2 transition-opacity duration-500 ease-in-out",
                    index === idx ? "opacity-100" : "opacity-0",
                  )}
                >
                  {url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={url}
                      alt={`${project.name} · ${index + 1}`}
                      className="max-h-full max-w-full object-contain rounded-sm shadow-lg"
                    />
                  ) : (
                    <span className="size-6 animate-pulse rounded bg-card/15" />
                  )}
                  <figcaption className="absolute bottom-2 left-2 rounded bg-palcoscenico/80 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-primary-foreground shadow">
                    {index + 1}
                  </figcaption>
                </figure>
              );
            })}

            {/* Indicatore posizione (pallini) — dolce, non invasivo. */}
            {count <= 12 && (
              <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1">
                {Array.from({ length: count }, (_, i) => (
                  <span
                    key={i}
                    className={cn(
                      "h-1.5 rounded-full bg-muted-foreground/60 transition-all duration-300",
                      i === idx ? "w-3.5 bg-muted-foreground" : "w-1.5",
                    )}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
};
