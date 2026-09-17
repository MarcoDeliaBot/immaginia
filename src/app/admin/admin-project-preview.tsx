"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Maximize2,
  X,
} from "lucide-react";

export interface AdminPreviewTarget {
  id: string;
  name: string;
  width: number;
  height: number;
  ownerName?: string | null;
  ownerEmail?: string;
}

interface PreviewPayload {
  id: string;
  name: string;
  json: string;
  width: number;
  height: number;
  updatedAt: string;
}

const projectPages = (raw: string): string[] => {
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.v === 2 && Array.isArray(parsed.pages) && parsed.pages.length) {
      return parsed.pages.map((page: unknown) =>
        typeof (page as { json?: unknown })?.json === "string"
          ? (page as { json: string }).json
          : "",
      );
    }
  } catch {
    return [""];
  }
  return [raw];
};

export const AdminProjectPreview = ({
  target,
  adminKey,
  onClose,
}: {
  target: AdminPreviewTarget;
  adminKey: string;
  onClose: () => void;
}) => {
  const [payload, setPayload] = useState<PreviewPayload | null>(null);
  const [pages, setPages] = useState<string[]>([]);
  const [images, setImages] = useState<Record<number, string>>({});
  const [index, setIndex] = useState(0);
  const [error, setError] = useState("");

  const previous = useCallback(
    () => setIndex((current) => Math.max(0, current - 1)),
    [],
  );
  const next = useCallback(
    () => setIndex((current) => Math.min(pages.length - 1, current + 1)),
    [pages.length],
  );

  useEffect(() => {
    let cancelled = false;
    setPayload(null);
    setPages([]);
    setImages({});
    setIndex(0);
    setError("");
    fetch(`/api/admin/projects/${encodeURIComponent(target.id)}/preview`, {
      headers: adminKey ? { "X-Admin-Key": adminKey } : undefined,
    })
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok || !body?.project) {
          throw new Error(body?.error || "preview-unavailable");
        }
        return body.project as PreviewPayload;
      })
      .then((project) => {
        if (cancelled) return;
        setPayload(project);
        setPages(projectPages(project.json));
      })
      .catch(() => {
        if (!cancelled) setError("Impossibile caricare l’anteprima del progetto.");
      });
    return () => {
      cancelled = true;
    };
  }, [adminKey, target.id]);

  useEffect(() => {
    if (!payload || images[index] !== undefined || pages[index] === undefined) return;
    let cancelled = false;
    void import("@/features/editor/utils/pages")
      .then(({ renderPageThumbnail }) =>
        renderPageThumbnail(
          pages[index],
          payload.width,
          payload.height,
          2200,
        ),
      )
      .then((image) => {
        if (!cancelled) setImages((current) => ({ ...current, [index]: image }));
      })
      .catch(() => {
        if (!cancelled) setImages((current) => ({ ...current, [index]: "" }));
      });
    return () => {
      cancelled = true;
    };
  }, [images, index, pages, payload]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      else if (event.key === "ArrowLeft" || event.key === "PageUp") previous();
      else if (
        event.key === "ArrowRight" ||
        event.key === "PageDown" ||
        event.key === " "
      ) {
        next();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    if (!document.fullscreenElement) {
      document.documentElement
        .requestFullscreen?.()
        .catch(() => {});
    }
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    };
  }, [next, onClose, previous]);

  const currentImage = images[index];
  const loading = !error && (!payload || currentImage === undefined);
  const owner = target.ownerName
    ? `${target.ownerName} · ${target.ownerEmail ?? ""}`
    : target.ownerEmail;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Anteprima di ${target.name}`}
      data-testid="admin-project-preview"
      className="fixed inset-0 z-[120] flex flex-col bg-adm-bg text-adm-su-accento"
    >
      <header className="flex min-h-16 items-center gap-4 border-b border-white/10 bg-black/30 px-4 py-3 sm:px-6">
        <Maximize2 className="size-5 shrink-0 text-adm-accento-testo" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[17px] font-bold">{target.name}</h2>
          <p className="truncate text-[13px] text-white/55">
            {owner || "Proprietario non disponibile"} · {target.width} × {target.height}
          </p>
        </div>
        <button
          type="button"
          data-testid="admin-project-preview-close"
          aria-label="Chiudi anteprima"
          onClick={onClose}
          className="grid size-11 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/5 text-white/75 transition hover:bg-white/15 dark:hover:bg-white/15 hover:text-adm-su-accento"
        >
          <X className="size-5" />
        </button>
      </header>

      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-4 sm:p-8">
        {loading ? (
          <div className="flex flex-col items-center gap-3 text-white/65">
            <LoaderCircle className="size-8 animate-spin" />
            <span className="text-[15px]">Ricostruisco il progetto…</span>
          </div>
        ) : error || !currentImage ? (
          <div className="max-w-lg rounded-2xl border border-adm-guasto-bordo bg-adm-guasto-soft p-6 text-center">
            <p className="text-[17px] font-semibold">
              {error || "Questa pagina non può essere visualizzata."}
            </p>
            <p className="mt-2 text-[14px] text-white/60">
              Il progetto non è stato modificato. Puoi chiudere e riprovare.
            </p>
          </div>
        ) : (
          <Image
            src={currentImage}
            alt={`${target.name} · pagina ${index + 1}`}
            data-testid="admin-project-preview-image"
            width={payload?.width ?? target.width}
            height={payload?.height ?? target.height}
            unoptimized
            className="max-h-full max-w-full rounded-sm object-contain shadow-2xl"
            draggable={false}
          />
        )}

        {pages.length > 1 && (
          <>
            <button
              type="button"
              data-testid="admin-project-preview-previous"
              aria-label="Pagina precedente"
              disabled={index === 0}
              onClick={previous}
              className="absolute left-3 grid size-12 place-items-center rounded-full border border-white/15 bg-black/55 text-adm-su-accento transition hover:bg-black/80 disabled:opacity-25 sm:left-6"
            >
              <ChevronLeft className="size-7" />
            </button>
            <button
              type="button"
              data-testid="admin-project-preview-next"
              aria-label="Pagina successiva"
              disabled={index === pages.length - 1}
              onClick={next}
              className="absolute right-3 grid size-12 place-items-center rounded-full border border-white/15 bg-black/55 text-adm-su-accento transition hover:bg-black/80 disabled:opacity-25 sm:right-6"
            >
              <ChevronRight className="size-7" />
            </button>
          </>
        )}
      </div>

      <footer className="flex min-h-14 items-center justify-center gap-4 border-t border-white/10 bg-black/30 px-4 text-[13px] text-white/55">
        <span data-testid="admin-project-preview-counter" className="font-bold tabular-nums text-adm-su-accento">
          {pages.length ? index + 1 : 0} / {pages.length}
        </span>
        <span>Frecce ← → per cambiare pagina · Esc per uscire</span>
      </footer>
    </div>
  );
};
