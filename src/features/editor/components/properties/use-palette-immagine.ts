"use client";

import { fabric } from "fabric";
import { useCallback, useState } from "react";

import type { TranslationKey } from "@/lib/i18n";

// ─────────────────────────────────────────────────────────────────────────────
// PALETTE DALL'IMMAGINE — l'estrazione e` istantanea (niente overlay di
// elaborazione come upscale/vectorizza: un campione di ~6000 pixel si conta in
// pochi millisecondi), quindi qui bastano due stati: i colori estratti da
// mostrare come campioncino, e la nota.
// L'applicazione alla tavolozza del documento e` la MACHINERIA ESISTENTE
// (`applyDesignPalette`, voce C5): qui si estrae, si delega, si racconta.
// ─────────────────────────────────────────────────────────────────────────────

interface Opzioni {
  canvas: fabric.Canvas | null | undefined;
  applyDesignPalette: (nuova: readonly string[]) => number;
  t: (k: TranslationKey, p?: Record<string, string | number>) => string;
}

export const usePaletteImmagine = ({ canvas, applyDesignPalette, t }: Opzioni) => {
  const [colori, setColori] = useState<string[]>([]);
  const [nota, setNota] = useState<string | null>(null);
  const [salvato, setSalvato] = useState(false);

  const onPaletteImmagine = useCallback(async () => {
    const obj = canvas?.getActiveObject();
    if (!obj || obj.type !== "image") return;
    const img = obj as unknown as {
      _originalElement?: HTMLImageElement | HTMLCanvasElement;
      _element?: HTMLImageElement | HTMLCanvasElement;
    };
    const el = img._originalElement || img._element;
    if (!el) return;
    const w = (el as HTMLImageElement).naturalWidth || (el as HTMLCanvasElement).width || 0;
    const h = (el as HTMLImageElement).naturalHeight || (el as HTMLCanvasElement).height || 1;
    const tela = document.createElement("canvas");
    tela.width = Math.max(1, Math.min(w, 400));
    tela.height = Math.max(1, Math.round((h / Math.max(1, w)) * tela.width));
    const contesto = tela.getContext("2d");
    if (!contesto) return;
    contesto.drawImage(el, 0, 0, tela.width, tela.height);
    const dati = contesto.getImageData(0, 0, tela.width, tela.height);

    // Come vectorizza: il quantizzatore entra al click, non nell'apertura.
    const { estraiColoriDominanti, PALETTE_QUANTE } = await import(
      "@/lib/palette-immagine"
    );
    const estratti = estraiColoriDominanti(dati, PALETTE_QUANTE);
    setColori(estratti);
    if (!estratti.length) {
      setNota(t("props.paletteImmagine.vuota"));
      return;
    }
    const n = applyDesignPalette(estratti);
    setNota(n ? t("props.paletteImmagine.done", { n }) : t("props.paletteImmagine.vuota"));
  }, [canvas, applyDesignPalette, t]);

  // VOCE 246/Brand Kit: salva i colori estratti nel Brand Kit dell'utente
  // (persistenti fra progetti, via API brand esistente).
  const salvaNelBrandKit = useCallback(async () => {
    if (!colori.length) return;
    try {
      const r = await fetch("/api/brand", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ colori }),
      });
      setSalvato(r.ok);
    } catch {
      setSalvato(false);
    }
  }, [colori]);

  return { colori, nota, salvato, salvaNelBrandKit, onPaletteImmagine };
};
