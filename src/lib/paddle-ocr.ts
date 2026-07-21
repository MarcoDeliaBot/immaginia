// ─────────────────────────────────────────────────────────────────────────────
// OCR V2 — PaddleOCR PP-OCRv4 (Apache-2.0) NEL BROWSER, tutto self-hostato.
// Nato per leggere il testo SULLE FOTO (il punto cieco di tesseract: "manca
// studio creativo", Marco 21/7). Modelli estratti dal wheel pip di RapidOCR
// (Apache-2.0, li ridistribuisce con il pacchetto) e serviti da
// /public/models/rapidocr; runtime onnxruntime-web già nostro (/public/ort).
// Il pre/post-processing è il porting 1:1 di RapidOCR (BGR, mean/std 0.5,
// det min-side 736 arrotondato a /32, DBNet thresh 0.3 + box_thresh 0.5 +
// unclip 1.6, rec 3×48×W con decodifica CTC dal dizionario nei metadata).
// ─────────────────────────────────────────────────────────────────────────────

export interface PaddleBlock {
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** 0-100, come tesseract: confronto e cancello qualità identici */
  conf: number;
}

let ortPromise: Promise<any> | null = null;
function ort(): Promise<any> {
  ortPromise ??= import("onnxruntime-web").then((m: any) => {
    m.env.wasm.wasmPaths = "/ort/";
    m.env.wasm.numThreads = 1;
    m.env.wasm.proxy = false;
    return m;
  });
  return ortPromise;
}

let enginePromise: Promise<{
  o: any;
  det: any;
  rec: any;
  chars: string[];
}> | null = null;

function engine() {
  enginePromise ??= (async () => {
    const o = await ort();
    const [det, rec, dictRes] = await Promise.all([
      o.InferenceSession.create("/models/rapidocr/ch_PP-OCRv4_det_infer.onnx"),
      o.InferenceSession.create("/models/rapidocr/ch_PP-OCRv4_rec_infer.onnx"),
      fetch("/models/rapidocr/dict.txt"),
    ]);
    if (!dictRes.ok) throw new Error("dizionario OCR non disponibile");
    const dictTxt = await dictRes.text();
    // come CTCLabelDecode di RapidOCR: ['blank'] + dizionario + [' ']
    // Il file ridistribuito da RapidOCR usa CRLF. Dividere soltanto su "\n"
    // lasciava un "\r" dopo OGNI carattere riconosciuto: "IMMAGINIA"
    // diventava "I M M A G I N I A" nel cancello qualità e veniva scartata
    // come una sequenza di parole da una lettera. splitlines equivalente al
    // loader Python originale, senza alterare gli indici del dizionario.
    const chars = ["blank", ...dictTxt.split(/\r?\n/), " "];
    return { o, det, rec, chars };
  })().catch((e) => {
    enginePromise = null; // riprovabile
    throw e;
  });
  return enginePromise;
}

// canvas → Float32Array CHW in ordine BGR, normalizzata (x/255 - .5) / .5
function toBgrChw(canvas: HTMLCanvasElement): Float32Array {
  const w = canvas.width;
  const h = canvas.height;
  const d = canvas.getContext("2d")!.getImageData(0, 0, w, h).data;
  const plane = w * h;
  const out = new Float32Array(3 * plane);
  for (let i = 0; i < plane; i++) {
    const r = d[i * 4] / 255;
    const g = d[i * 4 + 1] / 255;
    const b = d[i * 4 + 2] / 255;
    out[i] = (b - 0.5) / 0.5;
    out[plane + i] = (g - 0.5) / 0.5;
    out[2 * plane + i] = (r - 0.5) / 0.5;
  }
  return out;
}

interface DetBox {
  x: number;
  y: number;
  w: number;
  h: number;
  score: number;
}

// DBNet: mappa di probabilità → componenti connesse → box con punteggio,
// espansi con la formula di unclip (D = Area·ratio / Perimetro).
function probMapToBoxes(
  prob: Float32Array,
  rw: number,
  rh: number,
  thresh = 0.3,
  boxThresh = 0.5,
  unclip = 1.6,
): DetBox[] {
  const bin = new Uint8Array(rw * rh);
  for (let i = 0; i < rw * rh; i++) bin[i] = prob[i] > thresh ? 1 : 0;

  const labels = new Int32Array(rw * rh).fill(-1);
  const boxes: DetBox[] = [];
  const qx = new Int32Array(rw * rh);
  const qy = new Int32Array(rw * rh);
  let nextLabel = 0;

  for (let sy = 0; sy < rh; sy++) {
    for (let sx = 0; sx < rw; sx++) {
      const si = sy * rw + sx;
      if (!bin[si] || labels[si] >= 0) continue;
      // BFS
      let head = 0;
      let tail = 0;
      qx[tail] = sx;
      qy[tail] = sy;
      tail++;
      labels[si] = nextLabel;
      let minX = sx,
        maxX = sx,
        minY = sy,
        maxY = sy,
        sum = 0,
        count = 0;
      while (head < tail) {
        const cx = qx[head];
        const cy = qy[head];
        head++;
        const ci = cy * rw + cx;
        sum += prob[ci];
        count++;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;
        // 4-vicini
        if (cx > 0) {
          const n = ci - 1;
          if (bin[n] && labels[n] < 0) {
            labels[n] = nextLabel;
            qx[tail] = cx - 1;
            qy[tail] = cy;
            tail++;
          }
        }
        if (cx < rw - 1) {
          const n = ci + 1;
          if (bin[n] && labels[n] < 0) {
            labels[n] = nextLabel;
            qx[tail] = cx + 1;
            qy[tail] = cy;
            tail++;
          }
        }
        if (cy > 0) {
          const n = ci - rw;
          if (bin[n] && labels[n] < 0) {
            labels[n] = nextLabel;
            qx[tail] = cx;
            qy[tail] = cy - 1;
            tail++;
          }
        }
        if (cy < rh - 1) {
          const n = ci + rw;
          if (bin[n] && labels[n] < 0) {
            labels[n] = nextLabel;
            qx[tail] = cx;
            qy[tail] = cy + 1;
            tail++;
          }
        }
      }
      nextLabel++;
      const bw = maxX - minX + 1;
      const bh = maxY - minY + 1;
      const score = count > 0 ? sum / count : 0;
      if (bw < 3 || bh < 3 || score < boxThresh) continue;
      // unclip: quanto riallargare il box (DBNet restringe i contorni)
      const area = bw * bh;
      const perim = 2 * (bw + bh);
      const pad = Math.round((area * unclip) / perim);
      boxes.push({
        x: Math.max(0, minX - pad),
        y: Math.max(0, minY - pad),
        w: Math.min(rw - 1, maxX + pad) - Math.max(0, minX - pad) + 1,
        h: Math.min(rh - 1, maxY + pad) - Math.max(0, minY - pad) + 1,
        score,
      });
    }
  }
  return boxes;
}

// box vicini sulla stessa riga → UNA riga di testo (l'ordine di lettura
// unisce le parole con lo spazio: "studio" + "creativo" = "studio creativo")
function mergeLines(
  items: { box: DetBox; text: string; conf: number }[],
): PaddleBlock[] {
  const sorted = [...items].sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x);
  const lines: { box: DetBox; parts: { x: number; text: string; conf: number }[] }[] = [];
  for (const it of sorted) {
    const line = lines.find((l) => {
      const yOverlap =
        Math.min(l.box.y + l.box.h, it.box.y + it.box.h) -
        Math.max(l.box.y, it.box.y);
      const minH = Math.min(l.box.h, it.box.h);
      if (yOverlap < minH * 0.5) return false;
      const gap = Math.max(
        l.box.x - (it.box.x + it.box.w),
        it.box.x - (l.box.x + l.box.w),
      );
      return gap < Math.max(l.box.h, it.box.h) * 1.6;
    });
    if (!line) {
      lines.push({
        box: { ...it.box },
        parts: [{ x: it.box.x, text: it.text, conf: it.conf }],
      });
    } else {
      const x0 = Math.min(line.box.x, it.box.x);
      const y0 = Math.min(line.box.y, it.box.y);
      const x1 = Math.max(line.box.x + line.box.w, it.box.x + it.box.w);
      const y1 = Math.max(line.box.y + line.box.h, it.box.y + it.box.h);
      line.box = { x: x0, y: y0, w: x1 - x0, h: y1 - y0, score: line.box.score };
      line.parts.push({ x: it.box.x, text: it.text, conf: it.conf });
    }
  }
  return lines.map((l) => {
    const parts = l.parts.sort((a, b) => a.x - b.x);
    const text = parts.map((p) => p.text).join(" ").replace(/\s+/g, " ").trim();
    const conf = Math.round(
      (parts.reduce((s, p) => s + p.conf, 0) / parts.length) * 100,
    );
    return { text, x: l.box.x, y: l.box.y, w: l.box.w, h: l.box.h, conf };
  });
}

/** Legge il testo di un'immagine GIÀ decodificata. Box in pixel naturali. */
export async function paddleReadText(
  imgEl: HTMLImageElement | HTMLCanvasElement,
): Promise<PaddleBlock[]> {
  const { o, det, rec, chars } = await engine();
  const nw = (imgEl as HTMLImageElement).naturalWidth || imgEl.width;
  const nh = (imgEl as HTMLImageElement).naturalHeight || imgEl.height;
  if (!nw || !nh) return [];

  // ── DETECTION ── resize: lato corto ad almeno 736, multipli di 32
  let ratio = 1;
  if (Math.min(nw, nh) < 736) ratio = 736 / Math.min(nw, nh);
  const rw = Math.max(32, Math.round((nw * ratio) / 32) * 32);
  const rh = Math.max(32, Math.round((nh * ratio) / 32) * 32);
  const dc = document.createElement("canvas");
  dc.width = rw;
  dc.height = rh;
  dc.getContext("2d")!.drawImage(imgEl, 0, 0, rw, rh);
  const detInput = new o.Tensor("float32", toBgrChw(dc), [1, 3, rh, rw]);
  const detOut = await det.run({ [det.inputNames[0]]: detInput });
  const prob = detOut[det.outputNames[0]].data as Float32Array;
  const rawBoxes = probMapToBoxes(prob, rw, rh);
  if (!rawBoxes.length) return [];

  // ── RECOGNITION ── un crop per box, dal SORGENTE a piena risoluzione
  const sx = nw / rw;
  const sy = nh / rh;
  const results: { box: DetBox; text: string; conf: number }[] = [];
  for (const b of rawBoxes.slice(0, 80)) {
    const box = {
      x: Math.max(0, Math.round(b.x * sx) - 2),
      y: Math.max(0, Math.round(b.y * sy) - 2),
      w: Math.min(nw, Math.round(b.w * sx) + 4),
      h: Math.min(nh, Math.round(b.h * sy) + 4),
      score: b.score,
    };
    if (box.w < 6 || box.h < 6) continue;
    const whRatio = Math.max(320 / 48, box.w / box.h);
    const targetW = Math.min(1600, Math.round(48 * whRatio));
    const resizedW = Math.min(targetW, Math.ceil((48 * box.w) / box.h));
    const rc = document.createElement("canvas");
    rc.width = targetW;
    rc.height = 48;
    const rctx = rc.getContext("2d")!;
    rctx.fillStyle = "#000000";
    rctx.fillRect(0, 0, targetW, 48);
    rctx.drawImage(imgEl, box.x, box.y, box.w, box.h, 0, 0, resizedW, 48);
    const recInput = new o.Tensor("float32", toBgrChw(rc), [1, 3, 48, targetW]);
    const recOut = await rec.run({ [rec.inputNames[0]]: recInput });
    const t = recOut[rec.outputNames[0]];
    const [, T, C] = t.dims as number[];
    const data = t.data as Float32Array;
    // CTC greedy: argmax per passo, salta blank(0) e duplicati consecutivi
    let text = "";
    let prev = -1;
    let confSum = 0;
    let confN = 0;
    for (let step = 0; step < T; step++) {
      let best = 0;
      let bestV = -Infinity;
      const off = step * C;
      for (let c = 0; c < C; c++) {
        const v = data[off + c];
        if (v > bestV) {
          bestV = v;
          best = c;
        }
      }
      if (best !== 0 && best !== prev) {
        const ch = chars[best] ?? "";
        text += ch === "blank" ? "" : ch;
        confSum += bestV;
        confN++;
      }
      prev = best;
    }
    text = text.trim();
    if (!text) continue;
    results.push({ box, text, conf: confN ? confSum / confN : 0 });
  }
  if (!results.length) return [];
  return mergeLines(results);
}
