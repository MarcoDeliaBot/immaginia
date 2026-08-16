// ─────────────────────────────────────────────────────────────────────────────
// COLLAGE: riempire le celle e scambiarle — estratti da use-editor (26/7).
//
// Erano nati dentro il hook e l'hanno fatto crescere di 75 righe: il budget
// l'ha segnalato subito ed è finito qui. È esattamente il lavoro che un tetto
// deve provocare, invece di essere alzato.
//
// Ricevono canvas e save in modo esplicito: si leggono senza avere in testa
// tremila righe di contesto.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import {
  riempiCelle,
  type EsitoCollage,
} from "@/features/editor/utils/frame-fill-run";

export const createFrameFillTools = ({
  canvas,
  save,
}: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
}) => {
  // ── COLLAGE: riempimento in un colpo solo (26/7) ──
  // Riempire otto celle una per una, ogni volta selezionando e cercando il
  // file, è il momento in cui si smette di usare un collage. Qui si scelgono
  // le foto tutte insieme e vanno nelle celle vuote in ordine, dall'alto a
  // sinistra: è l'ordine in cui uno le ha scelte.
  // ⚠️ TORNA QUANTE NE SONO ENTRATE DAVVERO (voce 95). Prima tornava
  // `Math.min(celle, urls)` — un numero deciso PRIMA che partisse un solo
  // caricamento — e il pannello lo stampava come «{n} foto inserite». Una foto
  // illeggibile faceva `finish(); return;`, cioe' contava lo stesso: con tre
  // foto di cui due rotte si leggeva «3 foto inserite» davanti a un collage con
  // una foto sola. La contabilita' — quante, e quando si salva — vive in
  // `frame-fill-run.ts', pura e provata per comportamento.
  const fillEmptyFrames = (urls: (string | null)[]): Promise<EsitoCollage> => {
    const empty = canvas
      .getObjects()
      .filter(
        (object) =>
          (object as { isFrame?: boolean }).isFrame === true &&
          !(object as { frameImageSrc?: string }).frameImageSrc,
      )
      // Ordine di lettura: prima la riga, poi la colonna. Con una tolleranza
      // di 8px, altrimenti due celle sulla stessa riga ma disallineate di un
      // pixel finirebbero in righe diverse.
      .sort((a, b) => {
        const ay = a.top ?? 0;
        const by = b.top ?? 0;
        if (Math.abs(ay - by) > 8) return ay - by;
        return (a.left ?? 0) - (b.left ?? 0);
      });

    return riempiCelle({
      celle: empty,
      urls,
      dipingi: (frame, url) =>
        new Promise<boolean>((resolve) => {
          fabric.util.loadImage(
            url,
            (img: HTMLImageElement | null) => {
              // Una foto illeggibile non ferma le altre — era gia' cosi' — ma
              // adesso non conta come entrata.
              if (!img?.width || !img.height) return resolve(false);
              const pw = frame.width ?? 1;
              const ph = frame.height ?? 1;
              const scale = Math.max(pw / img.width, ph / img.height);
              frame.set({
                fill: new fabric.Pattern({
                  source: img,
                  repeat: "no-repeat",
                  patternTransform: [
                    scale,
                    0,
                    0,
                    scale,
                    (pw - img.width * scale) / 2,
                    (ph - img.height * scale) / 2,
                  ],
                }) as unknown as string,
                dirty: true,
              });
              (frame as unknown as { frameImageSrc: string }).frameImageSrc = url;
              // Ogni foto compare appena e' pronta: aspettare tutte renderebbe
              // il collage immobile finche' l'ultima non rientra.
              canvas.requestRenderAll();
              resolve(true);
            },
            null,
            "anonymous",
          );
        }),
      // Un solo salvataggio per tutte — altrimenti otto foto diventano otto
      // passi di Annulla — e DOPO che tutti i caricamenti sono rientrati.
      salva: () => {
        canvas.requestRenderAll();
        save();
      },
    });
  };
  /** Scambia le immagini di due cornici: è il «trascina fra celle». */
  const swapFrameImages = (a: fabric.Object, b: fabric.Object): boolean => {
    const srcA = (a as { frameImageSrc?: string }).frameImageSrc;
    const srcB = (b as { frameImageSrc?: string }).frameImageSrc;
    const fillA = a.fill;
    a.set({ fill: b.fill as string, dirty: true });
    b.set({ fill: fillA as string, dirty: true });
    (a as unknown as { frameImageSrc?: string }).frameImageSrc = srcB;
    (b as unknown as { frameImageSrc?: string }).frameImageSrc = srcA;
    canvas.requestRenderAll();
    save();
    return true;
  };

  return { fillEmptyFrames, swapFrameImages };
};
