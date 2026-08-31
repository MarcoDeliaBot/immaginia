// ─────────────────────────────────────────────────────────────────────────────
// LE IMMAGINI DEL DOCUMENTO, FUORI DALL'HOOK (voce 266, igiene del tetto).
//
// Miniatura e pagine del presentatore sono due letture dello stesso documento
// e condividono il passo che prima era duplicato riga per riga: fissare la
// pagina corrente — viva sulla tela, non ancora nell'elenco — dentro una
// copia dell'elenco stesso. Un solo posto per quella regola, e `use-editor`
// paga il tetto di righe meno due funzioni.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import { JSON_KEYS } from "@/features/editor/serialization-keys";

interface PresentazioneDeps {
  canvas: fabric.Canvas;
  pagesRef: { current: { id: string; json: string }[] };
  activePageIdRef: { current: string };
  getWorkspace: () => fabric.Object | undefined;
}

export const createPresentazioneTools = ({
  canvas,
  pagesRef,
  activePageIdRef,
  getWorkspace,
}: PresentazioneDeps) => {
  const pagineConLaCorrente = () => {
    const currentJson = JSON.stringify(canvas.toJSON(JSON_KEYS));
    return pagesRef.current.map((p) =>
      p.id === activePageIdRef.current ? { ...p, json: currentJson } : p,
    );
  };

  return {
    /** La prima pagina in JPEG bianco, per le miniature del dashboard. */
    getThumbnail: async (): Promise<string> => {
      const first = pagineConLaCorrente()[0];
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
    },

    // Modalità presentatore (V2): tutte le pagine come PNG per lo schermo
    // intero. La pagina attiva viene serializzata al volo (come savePptx).
    getPresentationImages: async (): Promise<string[]> => {
      const { renderPageToPng } = await import(
        "@/features/editor/utils/page-render"
      );
      const out: string[] = [];
      for (const p of pagineConLaCorrente()) {
        out.push(await renderPageToPng(p.json, { multiplier: 1 }));
      }
      return out.filter(Boolean);
    },
  };
};
