// ─────────────────────────────────────────────────────────────────────────────
// UNDICESIMO SPLIT DI use-editor (7/9, tetto 2110 superato dalle fusioni del
// giorno): il blocco «file-io» scende col suo concetto, come prima avevano
// fatto gli export (primo split) e i gruppi/blocco (decimo). Dentro ci sta
// TUTTO quello che entra e esce dal foglio come FILE: sfondo da immagine,
// miniatura del progetto, immagini del presentatore, salva/apri JSON, esporta
// progetto intero. Le dipendenze arrivano esplicite dall'hook, una volta: chi
// legge questo file non ha più in testa duemila righe di hook.
// ─────────────────────────────────────────────────────────────────────────────
import type { MutableRefObject } from "react";
import { type fabric } from "fabric";

import { JSON_KEYS } from "@/features/editor/serialization-keys";
import { downloadFile, transformText } from "@/features/editor/utils";
import { impostaSfondoPagina } from "@/features/editor/utils/page-background";
import { applicaVincoliPro } from "@/features/editor/utils/elementi-pro";
import { logClientActivity } from "@/lib/activity-client";
import type { PageState } from "@/features/editor/utils/pages";

/** Le dipendenze del blocco, prese dall'hook in una sola volta. */
export interface DipendenzeFileIo {
  canvas: fabric.Canvas;
  puoAprire: boolean;
  save: () => void;
  autoZoom: () => void;
  skipSave: MutableRefObject<boolean>;
  pagesRef: MutableRefObject<PageState[]>;
  activePageIdRef: MutableRefObject<string>;
  // loadJson usa solo azzerare la cache della cronologia delle pagine.
  pageHistoryCacheRef: { current: { clear(): void } };
  pageTransitionRef: MutableRefObject<boolean>;
  getWorkspace: () => fabric.Object | undefined;
  // firePagesChanged è definito più a valle nell'hook: qui arriva già avvolto.
  comunicaPagine: () => void;
}

export const createFileIo = ({
  canvas,
  puoAprire,
  save,
  autoZoom,
  skipSave,
  pagesRef,
  activePageIdRef,
  pageHistoryCacheRef,
  pageTransitionRef,
  getWorkspace,
  comunicaPagine,
}: DipendenzeFileIo) => {
  const setBackgroundImage = (url: string) => {
    const foglio = getWorkspace();
    if (foglio) impostaSfondoPagina(canvas, url, foglio, save);
  };

  // Dashboard V2: anteprima del progetto (SEMPRE pagina 1, come Canva) da
  // salvare in project.thumbnailUrl a ogni autosalvataggio. JPEG piccolo
  // (~400px, sfondo bianco) per non appesantire il DB.
  const getThumbnail = async (): Promise<string> => {
    const currentJson = JSON.stringify(canvas.toJSON(JSON_KEYS));
    const pages = pagesRef.current.map((p) =>
      p.id === activePageIdRef.current ? { ...p, json: currentJson } : p,
    );
    const first = pages[0];
    if (!first?.json) return "";
    const { renderPageToPng } = await import(
      "@/features/editor/utils/page-render"
    );
    const ws = getWorkspace();
    const w = ws?.width ?? 900;
    return renderPageToPng(first.json, {
      multiplier: Math.min(1, 420 / w),
      format: "jpeg",
      quality: 0.78,
      background: "#ffffff",
    });
  };

  // Modalità presentatore (V2): tutte le pagine come PNG per lo schermo
  // intero. La pagina attiva viene serializzata al volo (come savePptx).
  const getPresentationImages = async (): Promise<string[]> => {
    const currentJson = JSON.stringify(canvas.toJSON(JSON_KEYS));
    const pages = pagesRef.current.map((p) =>
      p.id === activePageIdRef.current ? { ...p, json: currentJson } : p,
    );
    const { renderPageToPng } = await import(
      "@/features/editor/utils/page-render"
    );
    const out: string[] = [];
    for (const p of pages) {
      out.push(await renderPageToPng(p.json, { multiplier: 1 }));
    }
    return out.filter(Boolean);
  };

  const saveJson = async (filename?: string) => {
    const dataUrl = canvas.toJSON(JSON_KEYS);

    await transformText(dataUrl.objects);
    const fileString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(dataUrl, null, "\t"),
    )}`;
    if (!downloadFile(fileString, "json", filename)) return;
    logClientActivity("export.json");
  };

  const esportaProgetto = async (filename?: string) => {
    const { esportaProgettoIntero } = await import(
      "@/features/editor/utils/project-envelope"
    );
    esportaProgettoIntero({
      canvas,
      pages: pagesRef.current,
      activePageId: activePageIdRef.current,
      filename,
    });
  };

  const loadJson = async (
    json: string,
    opzioni?: { daTemplatePro?: boolean },
  ) => {
    // VOCE 293, tranche 0 (incarico 114): i contenuti del template Pro nascono
    // Pro, e chi non ha puoAprire li trova bloccati dal JSON stesso.
    const jsonPreparato = applicaVincoliPro(
      json,
      puoAprire,
      opzioni?.daTemplatePro === true,
    );
    const { caricaJsonProgetto } = await import(
      "@/features/editor/utils/project-envelope"
    );
    caricaJsonProgetto({
      json: jsonPreparato,
      canvas,
      sostituisciPagine: (pages, activePageId) => {
        pagesRef.current = pages;
        activePageIdRef.current = activePageId;
      },
      azzeraCronologia: () => pageHistoryCacheRef.current.clear(),
      comunicaPagine,
      save,
      autoZoom,
      skipSave,
      // VOCE 229 (revisione): senza la transizione armata il sondaggio
      // fotografava la tela svuotata a metà «File → Apri» e spediva
      // elimina veri per tutta la pagina (vedi project-envelope.ts).
      transizione: pageTransitionRef,
    });
  };

  return {
    setBackgroundImage,
    getThumbnail,
    getPresentationImages,
    saveJson,
    esportaProgetto,
    loadJson,
  };
};
