// ─────────────────────────────────────────────────────────────────────────────
// L'ESTRAZIONE DELLA DIAPOSITIVA, FUORI DALL'APERTURA (voce 115).
//
// OCR + conversione righe→textbox sono un uso raro: il pannello porta solo il
// bottone, e questo modulo arriva pigro al momento del gesto. Aggrega i tre
// passi già provati — raster "se la vedi la leggi" (ocr-engine), gerarchia
// tesseract v5 e conversione posa (slide-editabile, puro 7/7).
// ─────────────────────────────────────────────────────────────────────────────

export type EsitoEstrazione =
  | { motivo: "cropped" }
  | { motivo: "errore"; detail: string }
  | { motivo: "ok"; righe: import("@/features/editor/utils/slide-editabile").RigaEditabile[] };

export const estraiRigheDiapositiva = async (obj: any): Promise<EsitoEstrazione> => {
  // come per i Livelli Magici: se l'immagine è ritagliata i pixel-sorgente
  // dell'OCR non corrispondono più alle coordinate sul foglio
  const el = obj._originalElement || obj._element;
  const naturalW = el?.naturalWidth ?? obj.width ?? 0;
  const naturalH = el?.naturalHeight ?? obj.height ?? 0;
  const ritagliata =
    (obj.cropX ?? 0) !== 0 ||
    (obj.cropY ?? 0) !== 0 ||
    Math.round(obj.width ?? 0) !== Math.round(naturalW) ||
    Math.round(obj.height ?? 0) !== Math.round(naturalH);
  if (ritagliata) return { motivo: "cropped" };

  try {
    const { getOcrWorker, rasterizeElement } = await import("@/lib/ocr-engine");
    const worker = await getOcrWorker();
    let src: string;
    try {
      src = rasterizeElement(el);
    } catch {
      src = obj.getSrc();
    }
    // le coordinate dell'OCR vivono sul RASTER, che rasterizeElement porta
    // a lato massimo 2400: la conversione pura le riscala alla vista
    const scalaRaster = Math.min(1, 2400 / Math.max(naturalW || 1, naturalH || 1));
    const rasterW = Math.max(1, Math.round(naturalW * scalaRaster));
    const rasterH = Math.max(1, Math.round(naturalH * scalaRaster));
    // ⚠️ tesseract.js v5: recognize torna { jobId, data } — il risultato
    // vero sta in `.data` (l'OCR #26 già lo destrutturava così).
    const { data } = await worker.recognize(src, {}, { blocks: true });
    // la conversione righe→textbox è il modulo PURO della voce (7/7)
    const { estraiRighe, ocrARigheEditabili, posizioneDaOggetto } = await import(
      "@/features/editor/utils/slide-editabile"
    );
    const righeOcr = estraiRighe(data?.blocks ?? null);
    const righe = ocrARigheEditabili(
      righeOcr,
      rasterW,
      rasterH,
      posizioneDaOggetto(obj),
    );
    return { motivo: "ok", righe };
  } catch (err) {
    return {
      motivo: "errore",
      detail: err instanceof Error ? err.message.slice(0, 160) : "",
    };
  }
};
