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
export async function ocrRecognize(imageSrc: string): Promise<any> {
  const worker = await getOcrWorker();
  const { data } = await worker.recognize(imageSrc);
  return data;
}
