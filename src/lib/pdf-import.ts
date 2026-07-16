// ─────────────────────────────────────────────────────────────────────────────
// Apri PDF sul foglio (#28) — pdf.js (Apache-2.0) caricato dal CDN a runtime
// (stesso pattern webpackIgnore di remove-bg/upscale: niente bundle, niente
// problemi di build). Renderizza la prima pagina ad alta risoluzione e la
// restituisce come dataURL PNG da mettere sul canvas.
// ─────────────────────────────────────────────────────────────────────────────

const CDN_LIB =
  "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.6.82/build/pdf.min.mjs";
const CDN_WORKER =
  "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.6.82/build/pdf.worker.min.mjs";

let libPromise: Promise<any> | null = null;

export async function pdfFirstPageToDataUrl(
  file: File,
  onStatus?: (msg: string) => void,
): Promise<{ dataUrl: string; pages: number }> {
  onStatus?.("Carico il motore PDF…");
  // @ts-ignore — modulo caricato dal CDN a runtime, non da webpack
  libPromise ??= import(/* webpackIgnore: true */ CDN_LIB);
  const pdfjs = await libPromise;
  pdfjs.GlobalWorkerOptions.workerSrc = CDN_WORKER;

  onStatus?.("Leggo il PDF…");
  const buf = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buf }).promise;
  const page = await doc.getPage(1);

  // scala per una resa nitida (~2200px sul lato lungo, max)
  const base = page.getViewport({ scale: 1 });
  const scale = Math.min(3, 2200 / Math.max(base.width, base.height));
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext("2d")!;

  onStatus?.("Disegno la pagina 1…");
  await page.render({ canvasContext: ctx, viewport }).promise;

  const pages = doc.numPages as number;
  await doc.destroy();

  return { dataUrl: canvas.toDataURL("image/png"), pages };
}
