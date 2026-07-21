// ─────────────────────────────────────────────────────────────────────────────
// MOTORE OCR UNIFICATO (18/7): ZERO CDN. tesseract.js è un pacchetto npm
// (chunk lazy del nostro bundle), worker+core WASM sono self-hostati in
// /public/tesseract e i dizionari ita/eng (variante best_int: piccola e
// accurata, dai pacchetti ufficiali @tesseract.js-data/*) stanno in
// /public/tesseract/lang. Niente più dipendenze da domini esterni: se
// qualcosa fallisce, l'errore arriva esplicito fino al toast.
// Usato da: OCR #26 (pannello destro) e Livelli Magici #76.
// ─────────────────────────────────────────────────────────────────────────────

let workerPromise: Promise<any> | null = null;

export async function getOcrWorker(): Promise<any> {
  workerPromise ??= (async () => {
    const T: any = await import("tesseract.js");
    const worker = await T.createWorker(["ita", "eng"], 1, {
      workerPath: "/tesseract/worker.min.js",
      corePath: "/tesseract/core",
      langPath: "/tesseract/lang",
    });
    return worker;
  })().catch((e) => {
    workerPromise = null; // riprovabile
    throw e instanceof Error ? e : new Error(String(e));
  });
  return workerPromise;
}

/** Riconosce e NON termina il worker (riuso tra chiamate = molto più veloce). */
export async function ocrRecognize(
  imageSrc: string,
  output?: Record<string, boolean>,
): Promise<any> {
  const worker = await getOcrWorker();
  const { data } = output
    ? await worker.recognize(imageSrc, {}, output)
    : await worker.recognize(imageSrc);
  return data;
}

/**
 * "SE LA VEDI, LA LEGGI" (18/7, segnalazione live di Marco): l'OCR non deve
 * MAI ri-scaricare l'immagine dalla rete (CORS, URL scaduti, offline…).
 * Questa funzione rasterizza l'elemento <img> GIÀ DECODIFICATO che fabric
 * tiene in memoria (caricato con crossOrigin anonymous → canvas pulito) e
 * restituisce un data URL locale pronto per il worker. Se il canvas è
 * "tainted" (immagine caricata senza CORS da progetti vecchi) l'errore
 * esplode con un messaggio chiaro e chi chiama può ripiegare sull'URL.
 */
export function rasterizeElement(
  el: HTMLImageElement | HTMLCanvasElement,
  maxSide = 2400,
): string {
  const w =
    (el as HTMLImageElement).naturalWidth || (el as HTMLCanvasElement).width;
  const h =
    (el as HTMLImageElement).naturalHeight || (el as HTMLCanvasElement).height;
  if (!w || !h) throw new Error("immagine non ancora decodificata");
  const scale = Math.min(1, maxSide / Math.max(w, h));
  const cv = document.createElement("canvas");
  cv.width = Math.max(1, Math.round(w * scale));
  cv.height = Math.max(1, Math.round(h * scale));
  const ctx = cv.getContext("2d");
  if (!ctx) throw new Error("canvas 2d non disponibile");
  ctx.drawImage(el, 0, 0, cv.width, cv.height);
  return cv.toDataURL("image/png");
}
