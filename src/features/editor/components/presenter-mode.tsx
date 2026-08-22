"use client";

// Modalità presentatore (Presentazioni V2): schermo intero, una slide alla
// volta. → / spazio / clic = avanti · ← = indietro · Esc = esci.
// Le slide arrivano già renderizzate come PNG (editor.getPresentationImages).
import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";

import { useI18n } from "@/lib/i18n";

interface PresenterModeProps {
  images: string[];
  onClose: () => void;
}

export const PresenterMode = ({ images, onClose }: PresenterModeProps) => {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);

  const next = useCallback(
    () => setIndex((i) => Math.min(images.length - 1, i + 1)),
    [images.length],
  );
  const prev = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);

  useEffect(() => {
    // schermo intero best-effort (se il browser lo nega, resta l'overlay)
    document.documentElement.requestFullscreen?.().catch(() => {});
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") next();
      else if (e.key === "ArrowLeft" || e.key === "PageUp") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    };
  }, [next, prev, onClose]);

  if (!images.length) return null;

  return (
    <div
      className="fixed inset-0 z-[100] bg-palcoscenico flex items-center justify-center select-none"
      data-testid="presenter-mode"
      onClick={next}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={images[index]}
        alt={`Slide ${index + 1}`}
        className="max-w-full max-h-full object-contain"
        draggable={false}
      />
      <button
        type="button"
        aria-label={t("presenter.exit")}
        className="absolute top-4 right-4 text-su-palcoscenico hover:text-primary-foreground transition"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
      >
        <X className="size-7" />
      </button>
      <div className="absolute bottom-4 right-6 text-su-palcoscenico text-sm tabular-nums">
        {index + 1} / {images.length}
      </div>
      <div className="absolute bottom-4 left-6 text-su-palcoscenico text-xs">
        {t("presenter.hint")}
      </div>
    </div>
  );
};
