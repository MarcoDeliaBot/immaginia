// ── transformers.js SELF-HOSTED (20/7, bug Livelli Magici dal live) ─────────
// Prima la libreria veniva importata a runtime dal CDN jsdelivr: la stessa
// fragilità che aveva già rotto OCR e generatore immagini (e non verificabile
// né in sandbox né in CI, dove la CDN è irraggiungibile). Ora:
//   · la LIBRERIA è nel bundle (chunk lazy di webpack: si scarica solo quando
//     serve, dal NOSTRO dominio — niente CDN, niente ad-blocker, niente CSP);
//   · il runtime WASM di onnxruntime è self-hostato in /public/ort/;
//   · solo i PESI dei modelli arrivano dall'hub Hugging Face alla prima
//     esecuzione (poi restano in cache nel browser).
// Usato da remove-bg.ts (MODNet) e upscale.ts (Swin2SR).

let libPromise: Promise<typeof import("@huggingface/transformers")> | null =
  null;

export function transformers() {
  if (!libPromise) {
    libPromise = import("@huggingface/transformers").then((m) => {
      m.env.allowLocalModels = false;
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
