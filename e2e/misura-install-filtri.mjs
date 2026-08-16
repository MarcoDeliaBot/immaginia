// Misura #5 (audit Work, 3ª correzione): DUE disegni di installazione a
// confronto, con la distribuzione (3 serie fresche x 20 ripetizioni).
//
//  A) putImageData: il worker rimanda il BUFFER; il main fa `new ImageData` +
//     putImageData. Alloca ~30-48 MB per giro → picchi di GC (visto: 197 ms).
//  B) drawImage di un ImageBitmap: il worker rimanda un IMAGEBITMAP
//     (`transferToImageBitmap`, trasferito); il main fa solo `drawImage`
//     (accelerato, nessuna grande allocazione JS) → niente picchi.
//
// Se B resta sotto 150 ms su TUTTE le serie e A no, il design installa via
// drawImage. Pulizia in finally; worker.onerror; timeout.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const SERIE = Number(process.env.SERIE || 3);
const REPS = Number(process.env.REPS || 20);
const BUDGET = 150;

const WORKER_A = `
  self.onmessage = (e) => {
    const { bitmap, W, H } = e.data;
    try {
      const oc = new OffscreenCanvas(W, H);
      const ctx = oc.getContext('2d');
      ctx.drawImage(bitmap, 0, 0);
      const id = ctx.getImageData(0, 0, W, H);
      const buf = id.data.buffer;
      self.postMessage({ buf }, [buf]);
    } catch (err) { self.postMessage({ errore: String(err && err.message || err) }); }
    finally { if (bitmap.close) bitmap.close(); }
  };`;

const WORKER_B = `
  self.onmessage = (e) => {
    const { bitmap, W, H } = e.data;
    try {
      const oc = new OffscreenCanvas(W, H);
      const ctx = oc.getContext('2d');
      ctx.drawImage(bitmap, 0, 0);
      // (qui, nel prodotto, girerebbe la catena filtri sull'ImageData; per la
      //  misura del COSTO DI INSTALLAZIONE basta produrre un bitmap risultato)
      const out = oc.transferToImageBitmap();
      self.postMessage({ bitmap: out }, [out]);
    } catch (err) { self.postMessage({ errore: String(err && err.message || err) }); }
    finally { if (bitmap.close) bitmap.close(); }
  };`;

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

let sforaB = false;
try {
  const pg = await browser.newPage();
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 120_000 });

  for (const disegno of ["A putImageData", "B drawImage(bitmap)"]) {
    const code = disegno[0] === "A" ? WORKER_A : WORKER_B;
    for (const [W, H] of [[3200, 2400], [4000, 3000]]) {
      for (let s = 0; s < SERIE; s++) {
        const stat = await pg.evaluate(async ({ W, H, REPS, code, modo }) => {
          const url = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
          const worker = new Worker(url);
          let erroreWorker = null;
          worker.onerror = (ev) => { erroreWorker = ev.message || "worker onerror"; };

          const src = document.createElement("canvas");
          src.width = W; src.height = H;
          const sx = src.getContext("2d");
          const g = sx.createLinearGradient(0, 0, W, H);
          g.addColorStop(0, "#f00"); g.addColorStop(1, "#00f");
          sx.fillStyle = g; sx.fillRect(0, 0, W, H);
          const dest = document.createElement("canvas");
          dest.width = W; dest.height = H;
          const dctx = dest.getContext("2d");

          const hb = { last: performance.now(), max: 0, running: true };
          const tick = () => {
            const now = performance.now();
            const gap = now - hb.last; hb.last = now;
            if (gap > hb.max) hb.max = gap;
            if (hb.running) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
          await new Promise((r) => setTimeout(r, 150));

          const unGiro = (bitmap) =>
            new Promise((ok, ko) => {
              const timer = setTimeout(() => ko(new Error("timeout worker")), 5000);
              worker.onmessage = (e) => {
                clearTimeout(timer);
                if (e.data.errore) { ko(new Error(e.data.errore)); return; }
                if (modo === "A") {
                  const vista = new Uint8ClampedArray(e.data.buf);
                  dctx.putImageData(new ImageData(vista, W, H), 0, 0);
                } else {
                  dctx.drawImage(e.data.bitmap, 0, 0);
                  e.data.bitmap.close && e.data.bitmap.close();
                }
                ok();
              };
              worker.postMessage({ bitmap, W, H }, [bitmap]);
            });

          const valori = [];
          try {
            for (let r = 0; r < REPS; r++) {
              if (erroreWorker) throw new Error(erroreWorker);
              hb.max = 0; hb.last = performance.now();
              let bmp;
              try {
                bmp = await createImageBitmap(src);
                await unGiro(bmp);
              } finally {
                try { bmp && bmp.close && bmp.close(); } catch { /* niente */ }
              }
              await new Promise((r2) => requestAnimationFrame(() => requestAnimationFrame(() => r2())));
              valori.push(Math.round(hb.max));
            }
          } finally {
            hb.running = false;
            worker.terminate();
            URL.revokeObjectURL(url);
          }
          valori.sort((a, b) => a - b);
          return {
            max: valori[valori.length - 1],
            p95: valori[Math.floor(0.95 * (valori.length - 1))],
            mediana: valori[Math.floor(0.5 * (valori.length - 1))],
          };
        }, { W, H, REPS, code, modo: disegno[0] });

        if (disegno[0] === "B" && stat.max > BUDGET) sforaB = true;
        console.log(
          `  [${disegno}] ${`${W}x${H}`.padEnd(10)} serie ${s + 1}: max ${String(stat.max).padStart(4)} · p95 ${String(stat.p95).padStart(4)} · med ${String(stat.mediana).padStart(3)} ms`,
        );
      }
    }
    console.log("");
  }
} finally {
  await browser.close();
}

console.log(sforaB
  ? `ROSSO: il disegno B (drawImage) supera ${BUDGET} ms in qualche serie.`
  : `VERDE: il disegno B (drawImage) resta sotto ${BUDGET} ms su tutte le serie.`);
process.exit(sforaB ? 1 : 0);
