"use client";

import { useCallback, useState } from "react";

import { aiErrorDetail } from "@/lib/transformers-runtime";
import { conConfronto } from "@/features/editor/utils/editor-confronto";
import {
  upscaleImage,
  MAX_SIDE,
  capIngresso,
  type FattoreUpscale,
} from "@/lib/upscale";
import type { TranslationKey } from "@/lib/i18n";

// ─────────────────────────────────────────────────────────────────────────────
// L'INGRANDIMENTO, FUORI DAL PANNELLO DELLE PROPRIETÀ (7/8, voce 55)
//
// ⚠️ STA QUI PERCHÉ IL TETTO NON SI ALZA (regola 18). Cablare i tre stati
// dell'attesa portava `properties-panel.tsx` da 1108 righe a 1122, e la regola
// dice che quando una consegna sfora **si paga il posto**: si estrae. È la
// quarta volta che questo file paga così — `use-report-actions`,
// `use-feedback-actions`, `use-piani` sono nate uguali.
//
// ── PERCHÉ L'INGRANDIMENTO È IL CASO PIÙ SCOMODO DELLA VOCE ──
// È l'unica operazione lenta che **non ha un pannello suo**: parte da un
// pulsante dentro le proprietà, quindi non ha un `id` nel manifesto dei plugin
// e il controllo che deriva gli strumenti lenti non può vederla. Per questo in
// `tests/elaborazione-manifesto.test.ts` c'è una prova che la nomina a mano —
// l'unica eccezione, dichiarata invece che dimenticata.
// ─────────────────────────────────────────────────────────────────────────────

interface Opzioni {
  /** Il canvas dell'editor, per posare l'attesa sull'immagine giusta. */
  canvas: fabric.Canvas | null | undefined;
  /** Si chiama a lavoro finito: registra il passo nella cronologia. */
  commit: () => void;
  t: (k: TranslationKey, p?: Record<string, string | number>) => string;
  /** 147: chi ha il Pro manda 2x e 4x a Real-ESRGAN via /api/ingrandisci. */
  pro?: boolean;
}

export const useUpscale = ({ canvas, commit, t, pro }: Opzioni) => {
  const [upscaling, setUpscaling] = useState(false);
  const [upMsg, setUpMsg] = useState<string | null>(null);

  const onUpscale = useCallback(
    async (fattore: FattoreUpscale = 2) => {
    const obj = canvas?.getActiveObject();
    if (!obj || obj.type !== "image" || upscaling) return;
    const img = obj as unknown as {
      _originalElement?: HTMLImageElement;
      _element?: HTMLImageElement;
      getSrc: () => string;
      setSrc: (s: string, cb: () => void, o?: object) => void;
      set: (o: object) => void;
      setCoords: () => void;
      scaleX?: number;
      scaleY?: number;
    };
    const el = img._originalElement || img._element;
    // ── 147: per i Pro, 2x e 4x vanno a Real-ESRGAN via /api/ingrandisci
    // (crediti fal.ai veri, quota collegata). 8x resta locale. Se il servizio
    // non risponde, il ripiego e' il percorso locale col messaggio giusto:
    // nessuno resta senza ingrandimento per un 429.
    if (pro && (fattore === 2 || fattore === 4)) {
      const nucleoPro = await import(
        "@/features/editor/utils/editor-elaborazione"
      ).catch(() => null);
      if (nucleoPro && nucleoPro.avviaElaborazione(canvas, obj, "elab.ingrandisci")) {
        setUpscaling(true);
        try {
          const res = await fetch("/api/ingrandisci", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ image: img.getSrc(), scale: fattore }),
          });
          if (!res.ok) throw new Error("ingrandisci-" + res.status);
          const corpo = (await res.json()) as { url?: string };
          if (!corpo.url) throw new Error("ingrandisci-senza-url");
          await new Promise<void>((resolve) => {
            img.setSrc(corpo.url!, () => resolve(), { crossOrigin: "anonymous" });
          });
          img.set({ scaleX: (img.scaleX ?? 1) / 2, scaleY: (img.scaleY ?? 1) / 2 });
          img.setCoords();
          canvas?.requestRenderAll();
          commit();
          setUpMsg(t("ingrandisci.pro"));
          nucleoPro.fineElaborazione(canvas);
          setUpscaling(false);
          return;
        } catch (errPro) {
          console.error("[upscale pro]", errPro);
          nucleoPro.fineElaborazione(canvas);
          setUpscaling(false);
          setUpMsg(t("ingrandisci.riplego"));
          // e si cade nel percorso locale qui sotto: nessuno resta senza.
        }
      }
    }
    const side = Math.max(el?.naturalWidth ?? 0, el?.naturalHeight ?? 0);
    const cap = capIngresso(fattore);
    if (side > cap) {
      setUpMsg(t("props.upscale.tooLarge", { max: cap }));
      return;
    }
    // ⚠️ Prima del 7/8 questa era l'unica operazione lenta senza NESSUN segnale
    // sul foglio: lo spinner stava nel pulsante, e chi guardava l'immagine non
    // vedeva succedere niente per dieci secondi.
    const nucleo = await import(
      "@/features/editor/utils/editor-elaborazione"
    ).catch((errore) => {
      console.error("[elaborazione] core non caricato", errore);
      return null;
    });
    if (!nucleo) {
      setUpMsg(t("props.ai.failedRetryLater"));
      return;
    }
    const { avviaElaborazione, erroreElaborazione, fineElaborazione } = nucleo;
    if (!avviaElaborazione(canvas, obj, "elab.ingrandisci")) return;
    setUpscaling(true);
    // Il «prima» dell'ingrandimento (voce 114): la stessa scena con metà dei
    // pixel per lato. È il caso in cui il confronto conta di più, perché la
    // differenza si vede solo guardando i due stati nello stesso punto.
    try {
      // ⚠️ Il confronto si accende DOPO `commit()`, cioè su uno stato già
      // registrato nella cronologia: così un Annulla lo trova e lo spegne da
      // sé. È `conConfronto` a tenere l'ordine — cattura, esegue, mostra — e a
      // revocare l'istantanea se qualcosa va storto.
      await conConfronto(canvas, obj, "confronto.op.ingrandisci", async () => {
        // passa anche l'elemento GIÀ decodificato («se la vedi, ce l'hai»)
        const dataUrl = await upscaleImage(img.getSrc(), setUpMsg, el, fattore);
        await new Promise<void>((resolve) => {
          img.setSrc(dataUrl, () => resolve(), { crossOrigin: "anonymous" });
        });
        img.set({ scaleX: (img.scaleX ?? 1) / 2, scaleY: (img.scaleY ?? 1) / 2 });
        img.setCoords();
        canvas?.requestRenderAll();
        commit();
        setUpMsg(t("props.upscale.done"));
        fineElaborazione(canvas);
      });
    } catch (err) {
      console.error("[upscale]", err);
      const testo = t("props.ai.failedRetryLater") + aiErrorDetail(err);
      setUpMsg(testo);
      // Il messaggio resta sull'immagine col «Riprova»: chi ha aspettato deve
      // trovare lì la spiegazione, non in un angolo del pannello.
      erroreElaborazione(canvas, testo, () => void onUpscale());
    }
    setUpscaling(false);
    },
    [canvas, commit, t, upscaling, pro],
  );

  return { upscaling, upMsg, setUpMsg, onUpscale };
};

/** La decisione pura della via: Pro e fattore 2 o 4 → Real-ESRGAN.
 *  Il fattore 8 resta locale per tutti (tranche 0), chi non ha il Pro pure. */
export const proPerFattore = (pro: boolean | undefined, fattore: number): boolean =>
  pro === true && (fattore === 2 || fattore === 4);
