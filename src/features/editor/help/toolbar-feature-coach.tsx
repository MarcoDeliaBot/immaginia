"use client";

import { RefObject, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Sparkles, X } from "lucide-react";

import { useI18n } from "@/lib/i18n";

export type ImageCoachFeature =
  | "magic-layers"
  | "remove-bg"
  | "magic-eraser"
  | "filter";

export const IMAGE_COACHES: Array<{
  id: ImageCoachFeature;
  storageKey: string;
}> = [
  { id: "magic-layers", storageKey: "immaginia.ml.seen" },
  { id: "remove-bg", storageKey: "immaginia.remove-bg.seen" },
  { id: "magic-eraser", storageKey: "immaginia.magic-eraser.seen" },
  // Effetti immagine (26/7): undici filtri veri, ed erano l'unica magia
  // dell'immagine senza presentazione. L'ordine conta — i coach compaiono uno
  // alla volta, il primo non ancora visto: questo va in fondo perché è il più
  // facile da scoprire da soli (l'icona dice già che cosa fa).
  { id: "filter", storageKey: "immaginia.filter.seen" },
];

export const firstUnseenImageCoach = (): ImageCoachFeature | null => {
  try {
    return (
      IMAGE_COACHES.find(({ storageKey }) => !localStorage.getItem(storageKey))
        ?.id ?? null
    );
  } catch {
    return null;
  }
};

interface ToolbarFeatureCoachProps {
  anchorRef: RefObject<HTMLElement | null>;
  feature: ImageCoachFeature;
  title: string;
  visible: boolean;
  onDismiss?: () => void;
}

export const ToolbarFeatureCoach = ({
  anchorRef,
  feature,
  title,
  visible,
  onDismiss,
}: ToolbarFeatureCoachProps) => {
  const { lang } = useI18n();
  const [position, setPosition] = useState<{ left: number; top: number } | null>(
    null,
  );

  useEffect(() => {
    if (!visible) {
      setPosition(null);
      return;
    }
    const update = () => {
      const rect = anchorRef.current?.getBoundingClientRect();
      if (!rect) return setPosition(null);
      setPosition({
        left: Math.min(
          Math.max(rect.left + rect.width / 2, 120),
          window.innerWidth - 120,
        ),
        top: rect.bottom + 10,
      });
    };
    const frame = requestAnimationFrame(update);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [anchorRef, visible]);

  if (!visible || !position || typeof document === "undefined") return null;

  return createPortal(
    <div
      data-testid="toolbar-feature-coach"
      data-feature={feature}
      role="status"
      className="pointer-events-none fixed z-[80] w-[220px] -translate-x-1/2 rounded-2xl border border-violet-200 bg-card px-3.5 py-3 text-left shadow-2xl"
      style={position}
    >
      {onDismiss && (
        <button
          type="button"
          data-testid="coach-dismiss"
          aria-label={lang === "it" ? "Chiudi" : "Dismiss"}
          onClick={onDismiss}
          className="pointer-events-auto absolute -right-2 -top-2 grid size-6 place-items-center rounded-full border border-violet-200 bg-card text-muted-foreground shadow-md transition hover:bg-primary/10 hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      )}
      <span className="absolute -top-1.5 left-1/2 size-3 -translate-x-1/2 rotate-45 border-l border-t border-violet-200 bg-card" />
      <span className="flex items-start gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-xl grad-magia text-primary-foreground">
          <Sparkles className="size-4" />
        </span>
        <span>
          <span className="block text-[11px] font-semibold uppercase tracking-wide text-marchio-testo">
            {lang === "it" ? "Scopri una magia" : "Discover a magic tool"}
          </span>
          <span className="mt-0.5 block text-sm font-semibold text-foreground">
            {title}
          </span>
        </span>
      </span>
    </div>,
    document.body,
  );
};
