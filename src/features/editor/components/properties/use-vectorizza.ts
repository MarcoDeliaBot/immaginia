"use client";

import { fabric } from "fabric";
import { useCallback, useState } from "react";

import { aiErrorDetail } from "@/lib/transformers-runtime";
import type { PresetVectorizza } from "@/lib/vectorizza";
import type { TranslationKey } from "@/lib/i18n";

// ─────────────────────────────────────────────────────────────────────────────
// LA VECTORIZZAZIONE, FUORI DAL PANNELLO DELLE PROPRIETÀ (censimento bucket 1).
//
// Stessa strada di `use-upscale` (voce 55, regola 18): un'operazione lenta che
// nasce dentro le proprietà non ci resta dentro — i tre stati dell'attesa
// costano righe al pannello, e il tetto non si alza. Quinta estrazione.
//
// ── COSA SUCCEDE ALL'IMMAGINE ──
// Viene SOSTITUITA dal suo disegno vettoriale: gruppo di tracciati alla STESSA
// posizione, STESSA angle, STESSA larghezza a schermo. Non è un duplicato che
// sporca il foglio: è la stessa figura cambiata sostanza. Il passo resta
// nella cronologia — un Annulla ridà l'immagine originale.
// ─────────────────────────────────────────────────────────────────────────────

/** Sopra questo lato il tracciamento diventa lungo più della persona che aspetta. */
const LATO_MASSIMO = 1000;

interface Opzioni {
  canvas: fabric.Canvas | null | undefined;
  /** Si chiama a lavoro finito: registra il passo nella cronologia. */
  commit: () => void;
  t: (k: TranslationKey, p?: Record<string, string | number>) => string;
}

export const useVectorizza = ({ canvas, commit, t }: Opzioni) => {
  const [vectorizzando, setVectorizzando] = useState(false);
  const [vecMsg, setVecMsg] = useState<string | null>(null);
  const [preset, setPreset] = useState<PresetVectorizza>("disegno");

  const onVectorizza = useCallback(async () => {
    const obj = canvas?.getActiveObject();
    if (!obj || obj.type !== "image" || vectorizzando) return;
    if (!canvas) return;
    // Il riferimento RESTA fabric.Image per la tela (remove/add vogliono
    // Object): il cast largo serve solo per gli elementi DOM interni.
    const immagine = obj as fabric.Image;
    const img = immagine as unknown as {
      _originalElement?: HTMLImageElement | HTMLCanvasElement;
      _element?: HTMLImageElement | HTMLCanvasElement;
      getSrc: () => string;
      left?: number;
      top?: number;
      angle?: number;
      originX?: string;
      originY?: string;
      width?: number;
      scaleX?: number;
    };
    const nucleo = await import(
      "@/features/editor/utils/editor-elaborazione"
    ).catch((errore) => {
      console.error("[elaborazione] core non caricato", errore);
      return null;
    });
    if (!nucleo) {
      setVecMsg(t("props.ai.failedRetryLater"));
      return;
    }
    const { avviaElaborazione, erroreElaborazione, fineElaborazione } = nucleo;
    if (!avviaElaborazione(canvas, obj, "elab.vectorizza")) return;
    setVectorizzando(true);
    try {
      // ── I PIXEL, «SE LA VEDI, CE L'HAI» (stessa regola dell'upscale) ──
      // Si disegna l'elemento già decodificato su una tela di lavoro; le foto
      // grandi si riducono: il tracciato poi è vettoriale, non perde qualità
      // per la riduzione, e la quantizzazione su più di 1000px è solo tempo.
      const el = img._originalElement || img._element;
      const w = (el as HTMLImageElement)?.naturalWidth || (el as HTMLCanvasElement)?.width || 0;
      const h = (el as HTMLImageElement)?.naturalHeight || (el as HTMLCanvasElement)?.height || 1;
      const scala = Math.min(1, LATO_MASSIMO / Math.max(w, h));
      const tela = document.createElement("canvas");
      tela.width = Math.max(1, Math.round(w * scala));
      tela.height = Math.max(1, Math.round(h * scala));
      const contesto = tela.getContext("2d");
      if (!contesto || !el) throw new Error("tela-mancante");
      contesto.drawImage(el, 0, 0, tela.width, tela.height);
      const dati = contesto.getImageData(0, 0, tela.width, tela.height);

      // ⚠️ IL MOTORE ENTRA AL CLICK, NON ALL'APERTURA (regola 18): il
      // budget gzip dell'editor non paga imagetracerjs per chi vectorizza
      // mai — si carica alla prima pressione del pulsante, e solo lì.
      const { traccia } = await import("@/lib/vectorizza");
      const svg = traccia(dati, preset);

      const nuovo = await new Promise<fabric.Object>((resolve, reject) => {
        fabric.loadSVGFromString(svg, (objects, options) => {
          if (!objects?.length) return reject(new Error("svg-vuoto"));
          resolve(fabric.util.groupSVGElements(objects, options));
        });
      });
      // Stessa identità visiva dell'immagine che sostituisce
      nuovo.set({
        left: img.left,
        top: img.top,
        angle: img.angle ?? 0,
        originX: (img.originX as "left") ?? "left",
        originY: (img.originY as "top") ?? "top",
      });
      const larghezzaASchermo = (img.width ?? 1) * (img.scaleX ?? 1);
      nuovo.scaleToWidth(Math.max(1, larghezzaASchermo));
      canvas.remove(immagine);
      canvas.add(nuovo);
      canvas.setActiveObject(nuovo);
      nuovo.setCoords();
      canvas.requestRenderAll();
      commit();
      setVecMsg(t("props.vectorizza.done"));
      fineElaborazione(canvas);
    } catch (err) {
      console.error("[vectorizza]", err);
      const testo = t("props.ai.failedRetryLater") + aiErrorDetail(err);
      setVecMsg(testo);
      erroreElaborazione(canvas, testo, () => void onVectorizza());
    }
    setVectorizzando(false);
  }, [canvas, commit, t, vectorizzando, preset]);

  return { vectorizzando, vecMsg, setVecMsg, preset, setPreset, onVectorizza };
};
