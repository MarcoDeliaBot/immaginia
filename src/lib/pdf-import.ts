// ─────────────────────────────────────────────────────────────────────────────
// Apri PDF sul foglio (#28) — PDF.js (Apache-2.0) self-hosted.
// Libreria e worker corrispondente sono serviti dal nostro dominio: niente CDN,
// ad-blocker o dipendenze da terzi. Il modulo ESM precompilato resta esterno al
// bundle Next: evita che webpack trasformi PDF.js in modo diverso tra dev e
// produzione e viene comunque scaricato soltanto quando l'utente apre un PDF.
// Renderizza la prima pagina ad alta risoluzione e restituisce un PNG data URL.
// ─────────────────────────────────────────────────────────────────────────────

import type { PDFDocumentProxy } from "pdfjs-dist";

const LOCAL_LIBRARY = "/pdfjs/pdf.min.mjs";
const LOCAL_WORKER = "/pdfjs/pdf.worker.min.mjs";

let libPromise: Promise<typeof import("pdfjs-dist")> | null = null;

const loadPdfJs = () =>
  // Il file è copiato dal medesimo pacchetto npm tramite postinstall. Next non
  // deve risolvere una risorsa pubblica come se fosse un modulo sorgente.
  import(/* webpackIgnore: true */ LOCAL_LIBRARY) as Promise<
    typeof import("pdfjs-dist")
  >;

export async function openPdfDocument(data: ArrayBuffer): Promise<PDFDocumentProxy> {
  libPromise ??= loadPdfJs();
  const pdfjs = await libPromise;
  pdfjs.GlobalWorkerOptions.workerSrc = LOCAL_WORKER;
  return pdfjs.getDocument({ data }).promise;
}

export async function pdfPageToDataUrl(
  doc: PDFDocumentProxy,
  pageNumber: number,
  maxDimension = 2200,
): Promise<string> {
  const page = await doc.getPage(pageNumber);
  const base = page.getViewport({ scale: 1 });
  const scale = Math.min(3, maxDimension / Math.max(base.width, base.height));
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no-canvas");

  await page.render({ canvas, canvasContext: ctx, viewport }).promise;
  const dataUrl = canvas.toDataURL("image/png");
  page.cleanup();
  canvas.width = 1;
  canvas.height = 1;
  return dataUrl;
}

export async function pdfFirstPageToDataUrl(
  file: File,
  onStatus?: (msg: string) => void,
): Promise<{ dataUrl: string; pages: number }> {
  onStatus?.("Carico il motore PDF…");
  onStatus?.("Leggo il PDF…");
  const buf = await file.arrayBuffer();
  const doc = await openPdfDocument(buf);
  try {
    onStatus?.("Disegno la pagina 1…");
    return {
      dataUrl: await pdfPageToDataUrl(doc, 1),
      pages: doc.numPages as number,
    };
  } finally {
    await doc.destroy();
  }
}
