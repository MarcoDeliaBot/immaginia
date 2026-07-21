// ─────────────────────────────────────────────────────────────────────────────
// Apri PDF sul foglio (#28) — PDF.js (Apache-2.0) self-hosted.
// La libreria entra in un chunk lazy dal pacchetto npm e il worker corrispondente
// è servito dal nostro dominio: niente CDN, ad-blocker o dipendenze da terzi.
// Renderizza la prima pagina ad alta risoluzione e restituisce un PNG data URL.
// ─────────────────────────────────────────────────────────────────────────────

const LOCAL_WORKER = "/pdfjs/pdf.worker.min.mjs";

let libPromise: Promise<typeof import("pdfjs-dist")> | null = null;

export async function pdfFirstPageToDataUrl(
  file: File,
  onStatus?: (msg: string) => void,
): Promise<{ dataUrl: string; pages: number }> {
  onStatus?.("Carico il motore PDF…");
  libPromise ??= import("pdfjs-dist");
  const pdfjs = await libPromise;
  pdfjs.GlobalWorkerOptions.workerSrc = LOCAL_WORKER;

  onStatus?.("Leggo il PDF…");
  const buf = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buf }).promise;
  try {
    const page = await doc.getPage(1);

    // Scala per una resa nitida (~2200px sul lato lungo, max).
    const base = page.getViewport({ scale: 1 });
    const scale = Math.min(3, 2200 / Math.max(base.width, base.height));
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no-canvas");

    onStatus?.("Disegno la pagina 1…");
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;

    return {
      dataUrl: canvas.toDataURL("image/png"),
      pages: doc.numPages as number,
    };
  } finally {
    await doc.destroy();
  }
}
