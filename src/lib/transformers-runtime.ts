// ── transformers.js SELF-HOSTED (20/7, bug Livelli Magici dal live) ─────────
// Prima la libreria veniva importata a runtime dal CDN jsdelivr: la stessa
// fragilità che aveva già rotto OCR e generatore immagini (e non verificabile
// né in sandbox né in CI, dove la CDN è irraggiungibile). Ora:
//   · la LIBRERIA è nel bundle (chunk lazy di webpack: si scarica solo quando
//     serve, dal NOSTRO dominio — niente CDN, niente ad-blocker, niente CSP);
//   · il runtime WASM di onnxruntime è self-hostato in /public/ort/;
//   · solo i PESI dei modelli arrivano dall'hub Hugging Face alla prima
//     esecuzione (poi restano in cache nel browser).
// Usato da remove-bg.ts (BiRefNet_lite, general-purpose) e upscale.ts (Swin2SR).

let libPromise: Promise<typeof import("@huggingface/transformers")> | null =
  null;

export function transformers() {
  if (!libPromise) {
    libPromise = import("@huggingface/transformers").then((m) => {
      // Modelli LOCALE-PRIMA (21/7): se i pesi sono self-hostati in
      // /public/models (es. Xenova/modnet quantizzato, ~6.6MB) si usano
      // quelli — zero dipendenze esterne, testabile ovunque; per i file
      // mancanti si ripiega sull'hub HF come prima.
      m.env.allowLocalModels = true;
      m.env.localModelPath = "/models";
      m.env.allowRemoteModels = true;
      // WASM dal nostro dominio (i file copiati in public/ort/ dalla stessa
      // versione di onnxruntime-web dichiarata da @huggingface/transformers).
      const onnx = (m.env.backends as any)?.onnx;
      if (onnx?.wasm) {
        onnx.wasm.wasmPaths = "/ort/";
        // Un solo thread, niente proxy-worker: senza COOP/COEP i thread
        // sarebbero comunque 1, e così ort non tenta mai di auto-caricarsi
        // via URL (riferimenti che nel bundle webpack non esistono).
        onnx.wasm.numThreads = 1;
        onnx.wasm.proxy = false;
      }
      return m;
    });
  }
  return libPromise;
}

// Dettaglio errore da mostrare all'utente accanto al messaggio tradotto
// (stessa lezione del generatore immagini: l'errore VERO in chiaro, mai
// inghiottito — altrimenti dal live arriva solo "non funziona").
export const aiErrorDetail = (err: unknown): string =>
  err instanceof Error && err.message
    ? ` — ${err.message.slice(0, 160)}`
    : "";

// ── "Se la vedi, ce l'hai" (fix live 21/7: "The source image could not be
// decoded") ─────────────────────────────────────────────────────────────────
// RawImage.fromURL ri-scarica e RI-DECODIFICA l'URL: fallisce su sorgenti che
// il browser mostra benissimo ma createImageBitmap rifiuta (es. SVG senza
// width/height, blob revocati, URL remoti capricciosi). L'elemento sul canvas
// è GIÀ decodificato: ne leggiamo i pixel direttamente — zero rete, zero
// nuova decodifica, zero CORS (fabric carica con crossOrigin anonymous).
export async function rawImageFromElement(
  el: HTMLImageElement | HTMLCanvasElement,
): Promise<any> {
  const { RawImage } = await transformers();
  const w = (el as HTMLImageElement).naturalWidth || el.width;
  const h = (el as HTMLImageElement).naturalHeight || el.height;
  if (!w || !h) throw new Error("empty-image");
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("no-canvas");
  ctx.drawImage(el, 0, 0, w, h);
  return (RawImage as any).fromCanvas(c);
}
