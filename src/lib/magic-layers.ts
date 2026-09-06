// ─────────────────────────────────────────────────────────────────────────────
// Livelli Magici (#76) V1 — un'immagine piatta (es. un post fatto da ChatGPT)
// viene smontata in livelli: il testo diventa una casella modificabile (stesso
// motore OCR del #26, tesseract.js da CDN) e lo sfondo sotto ogni scritta viene
// ricostruito con un riempimento per diffusione (i pixel vicini "invadono" il
// buco: un principio simile alla Gomma Magica, ma senza rete neurale). Tutto
// gira nel browser, gratis, nessuna chiave API richiesta.
//
// V2 (in arrivo, vedi CONTINUA.md #76): separazione dei singoli OGGETTI con
// SlimSAM in-browser + motore di inpainting condiviso col #23 Gomma Magica.
// ─────────────────────────────────────────────────────────────────────────────

import { getOcrWorker, rasterizeElement } from "@/lib/ocr-engine";

export interface MagicLayerBlock {
  text: string;
  /** pixel-sorgente (spazio naturale dell'immagine, origine in alto a sx) */
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  /** Voce 64: la famiglia del font STIMATA dalla filiera OCR. Valorizzata
      sempre: stima tesseract (maggioranza delle parole) o il ripiego
      dichiarato (la famiglia predefinita di casa) quando il motore non
      espone nulla. */
  fontFamily?: string;
}

export interface MagicLayersResult {
  backgroundDataUrl: string;
  naturalWidth: number;
  naturalHeight: number;
  blocks: MagicLayerBlock[];
}

export interface RawOcrBlock {
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
  conf: number;
  /** motore/passata di provenienza (paddle = OCR V2, ink = binarizzata) */
  src?: "plain" | "ink" | "paddle";
  /** Voce 64: la stima del font (tesseract espone font_name per riga e
      parola; PaddleOCR no). Assente = il motore non l'ha detta. */
  fontFamily?: string;
}

// ── CANCELLO DI QUALITÀ OCR (21/7, poster fotografico di Marco) ─────────────
// Sulle FOTO tesseract inventa blocchi spazzatura ("a. LY i # PR j l: 5 Ci #",
// confidenza ~40, box grande quasi quanto l'immagine) che col vecchio filtro
// debole (conf>30) passavano — e il rammendo dello sfondo SPALMAVA l'intera
// immagine in una sfumatura. Regola d'oro: MEGLIO nessuna scritta che una
// scritta inventata che danneggia l'immagine. Regole:
//   1. confidenza ≥ 60 (il testo vero sta di solito a 70-95);
//   2. almeno METÀ delle parole deve essere "vera" (≥2 caratteri
//      alfanumerici e quasi solo quelli — niente "#", "l:", "j");
//   3. un singolo blocco non può coprire più del 50% dell'area né più del
//      60% dell'altezza (i titoli grandi delle grafiche social arrivano al
//      40-50%: LEGITTIMI; "un paragrafo = quasi tutta l'immagine" no);
//   4. se i blocchi sopravvissuti coprono sommati oltre il 60% dell'immagine,
//      l'OCR sta delirando: si scarta TUTTO (niente estrazione testo).
export function filterOcrBlocks(
  blocks: RawOcrBlock[],
  nw: number,
  nh: number,
): RawOcrBlock[] {
  const alnumOf = (s: string) => s.replace(/[^A-Za-z0-9À-ÖØ-öø-ÿ]/g, "");
  const wordOk = (w: string) => {
    // lettere latine (con accenti) e cifre: l'OCR carica ita+eng, quindi il
    // testo vero è sempre in questo alfabeto
    const alnum = alnumOf(w);
    return alnum.length >= 2 && alnum.length / Math.max(1, w.length) >= 0.6;
  };
  const textOk = (t: string) => {
    const words = t.split(/\s+/).filter(Boolean);
    if (!words.length) return false;
    return words.filter(wordOk).length / words.length >= 0.5;
  };
  const out = blocks.filter(
    (b) =>
      b.text.trim().length >= 2 &&
      b.conf >= 60 &&
      // 5. testo CORTISSIMO (≤3 alfanumerici): sulle foto è quasi sempre
      //    rumore promosso a parola ("Vi", "SA", "AL", "TY", "Li" sul poster
      //    reale di Marco, 21/7) → serve confidenza ALTISSIMA per passare
      (alnumOf(b.text.trim()).length > 3 || b.conf >= 88) &&
      b.w > 4 &&
      b.h > 4 &&
      b.w * b.h <= nw * nh * 0.5 &&
      b.h <= nh * 0.6 &&
      textOk(b.text.trim()),
  );
  const totalArea = out.reduce((s, b) => s + b.w * b.h, 0);
  if (totalArea > nw * nh * 0.6) return [];
  return out;
}

// ── VOCE 64: la stima del font ──────────────────────────────────────────────
// tesseract espone `font_name` per riga e per parola; PaddleOCR (PP-OCRv4)
// espone solo testo e confidenza, niente stile. La stima onesta è il voto di
// maggioranza delle parole della riga; se nessuna parola dichiara un font il
// chiamante applica il ripiego dichiarato (la famiglia predefinita di casa,
// "Arial" — la costante canonica sta in features/editor/types, che qui non si
// importa per non trascinare fabric nel grafo di questo modulo).
export const stimaFontFamiglia = (
  nomi: (string | undefined | null)[],
): string | undefined => {
  const conteggi = new Map<string, { n: number; esempio: string }>();
  for (const nome of nomi) {
    const v = nome?.trim();
    if (!v) continue;
    const chiave = v.toLowerCase();
    const voce = conteggi.get(chiave) ?? { n: 0, esempio: v };
    voce.n++;
    conteggi.set(chiave, voce);
  }
  let migliore: { n: number; esempio: string } | undefined;
  for (const voce of conteggi.values())
    if (!migliore || voce.n > migliore.n) migliore = voce;
  return migliore?.esempio;
};

/** Il font di una RIGA tesseract: voto di maggioranza sulle sue parole. */
export const fontFamigliaDiRiga = (
  words: { font_name?: string }[] | undefined,
): string | undefined => stimaFontFamiglia((words ?? []).map((w) => w?.font_name));

// ── Passata "INCHIOSTRO BIANCO" (21/7, provata empiricamente sul poster di
// Marco): tesseract è quasi cieco davanti al testo BIANCO su fotografia
// (sul poster replica leggeva "i"; binarizzato leggeva "IMMAGINIA…IMMAGINIA").
// Isoliamo i pixel quasi-bianchi e quasi-grigi → testo NERO su bianco, il
// terreno di casa dell'OCR. Se l'"inchiostro" copre troppa immagine (foto
// chiarissima, neve ovunque) la passata non è informativa → null.
function binarizeWhiteInk(
  imgEl: HTMLImageElement | HTMLCanvasElement,
  nw: number,
  nh: number,
): HTMLCanvasElement | null {
  const c = document.createElement("canvas");
  c.width = nw;
  c.height = nh;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(imgEl, 0, 0, nw, nh);
  const img = ctx.getImageData(0, 0, nw, nh);
  const d = img.data;
  let ink = 0;
  for (let i = 0; i < nw * nh; i++) {
    const r = d[i * 4],
      g = d[i * 4 + 1],
      b = d[i * 4 + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    // 246: il testo bianco VERO sta a 250-255; le superfici chiare delle foto
    // (neve, cieli pallidi) si fermano sotto anche col rumore — provato sul
    // poster replica, dove a 238 il campo di neve diventava "inchiostro"
    const isInk = lum >= 246 && chroma <= 14;
    if (isInk) ink++;
    const v = isInk ? 0 : 255;
    d[i * 4] = v;
    d[i * 4 + 1] = v;
    d[i * 4 + 2] = v;
    d[i * 4 + 3] = 255;
  }
  if (ink === 0 || ink / (nw * nh) > 0.35) return null;
  ctx.putImageData(img, 0, 0);
  return c;
}

// Per i blocchi della passata "inchiostro": stringe il box al perimetro VERO
// delle lettere (i box di riga di tesseract portano code e simboli → buchi
// d'inpaint più grandi del necessario e corpi testo gonfiati) e campiona il
// colore reale del testo dai pixel-inchiostro (la vecchia stima su testo
// bianco/neve sceglieva il GRIGIO SCURO delle ombre — visto sullo screenshot).
function refineInkBlock(
  b: RawOcrBlock,
  binCanvas: HTMLCanvasElement,
  origCtx: CanvasRenderingContext2D,
  nw: number,
  nh: number,
): RawOcrBlock & { color?: string } {
  const bx = Math.max(0, Math.floor(b.x));
  const by = Math.max(0, Math.floor(b.y));
  const bw = Math.min(nw - bx, Math.ceil(b.w));
  const bh = Math.min(nh - by, Math.ceil(b.h));
  if (bw <= 0 || bh <= 0) return b;
  const bctx = binCanvas.getContext("2d")!;
  const bin = bctx.getImageData(bx, by, bw, bh).data;
  // Perimetro per DENSITÀ, non per singolo pixel: i granelli quasi-bianchi
  // delle foto (neve!) contano come inchiostro sparso e gonfierebbero il box.
  // Le lettere hanno decine di pixel per riga/colonna; i granelli 1-2.
  const rows = new Array(bh).fill(0);
  const cols = new Array(bw).fill(0);
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      if (bin[(y * bw + x) * 4] < 128) {
        rows[y]++;
        cols[x]++;
      }
    }
  }
  const rowMin = Math.max(4, Math.round(bw * 0.02));
  const colMin = Math.max(2, Math.round(bh * 0.02));
  let y0 = -1,
    y1 = -1,
    x0 = -1,
    x1 = -1;
  for (let y = 0; y < bh; y++) if (rows[y] >= rowMin) { y0 = y0 < 0 ? y : y0; y1 = y; }
  for (let x = 0; x < bw; x++) if (cols[x] >= colMin) { x0 = x0 < 0 ? x : x0; x1 = x; }
  if (x1 < 0 || y1 < 0) return b; // niente inchiostro denso: lascia com'è

  // colore reale del testo: media dei pixel ORIGINALI nelle posizioni-inchiostro
  const orig = origCtx.getImageData(bx, by, bw, bh).data;
  let sr = 0,
    sg = 0,
    sb = 0,
    sn = 0;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = (y * bw + x) * 4;
      if (bin[i] < 128) {
        sr += orig[i];
        sg += orig[i + 1];
        sb += orig[i + 2];
        sn++;
      }
    }
  }
  const color =
    sn > 0
      ? `rgb(${Math.round(sr / sn)}, ${Math.round(sg / sn)}, ${Math.round(sb / sn)})`
      : undefined;

  return {
    ...b,
    x: bx + x0,
    y: by + y0,
    w: x1 - x0 + 1,
    h: y1 - y0 + 1,
    color,
  };
}

// Fusione dei blocchi delle due passate: se due box si sovrappongono per
// oltre metà (del più piccolo), resta quello con confidenza maggiore.
function mergeOcrPasses(a: RawOcrBlock[], b: RawOcrBlock[]): RawOcrBlock[] {
  const all = [...a, ...b].sort((p, q) => q.conf - p.conf);
  const kept: RawOcrBlock[] = [];
  const overlap = (p: RawOcrBlock, q: RawOcrBlock) => {
    const ix = Math.max(0, Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x));
    const iy = Math.max(0, Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y));
    const amin = Math.min(p.w * p.h, q.w * q.h);
    return amin > 0 ? (ix * iy) / amin : 0;
  };
  for (const cand of all) {
    if (kept.some((k) => overlap(k, cand) > 0.5)) continue;
    kept.push(cand);
  }
  return kept;
}

function loadImageEl(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("immagine non caricabile"));
    img.src = src;
  });
}

/** Colore medio del testo dentro al box, separato dal colore di sfondo. */
function estimateTextColor(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  bw: number,
  bh: number,
): string {
  if (bw <= 0 || bh <= 0) return "#111111";
  const { data } = ctx.getImageData(bx, by, bw, bh);
  const n = bw * bh;
  const lum = new Float32Array(n);
  let sumL = 0;
  for (let i = 0; i < n; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    lum[i] = l;
    sumL += l;
  }
  const meanL = sumL / n;

  // il testo è l'estremo (scuro o chiaro) più marcato rispetto alla media:
  // su uno sfondo pieno i pixel del testo sono in minoranza nel riquadro
  let dr = 0, dg = 0, db = 0, dn = 0;
  let lr = 0, lg = 0, lb = 0, ln = 0;
  for (let i = 0; i < n; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
    if (lum[i] < meanL - 18) { dr += r; dg += g; db += b; dn++; }
    else if (lum[i] > meanL + 18) { lr += r; lg += g; lb += b; ln++; }
  }

  let pick: [number, number, number];
  if (dn > 0 && (ln === 0 || dn <= ln)) pick = [dr / dn, dg / dn, db / dn];
  else if (ln > 0) pick = [lr / ln, lg / ln, lb / ln];
  else pick = meanL > 128 ? [20, 20, 20] : [245, 245, 245];

  const [r, g, b] = pick.map((v) => Math.max(0, Math.min(255, Math.round(v))));
  return `rgb(${r}, ${g}, ${b})`;
}

// Colore testo per i box del motore V2 (Paddle): Otsu sulla luminanza divide
// il box in DUE classi (sfondo maggioranza, testo minoranza) → il colore è la
// media della classe MINORITARIA. Sui fondi fotografici la vecchia stima
// (estremi vs media) si faceva ingannare dalla varianza dello sfondo:
// "studio creativo" usciva azzurro-cielo, la IMMAGINIA in basso nera.
function estimateTextColorOtsu(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  bw: number,
  bh: number,
): string {
  if (bw <= 0 || bh <= 0) return "#111111";
  const { data } = ctx.getImageData(bx, by, bw, bh);
  const n = bw * bh;
  const hist = new Array(256).fill(0);
  const lum = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const l =
      0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
    lum[i] = l;
    hist[Math.min(255, Math.round(l))]++;
  }
  // soglia di Otsu
  let sumAll = 0;
  for (let t = 0; t < 256; t++) sumAll += t * hist[t];
  let sumB = 0,
    wB = 0,
    best = 127,
    bestVar = -1;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (!wB) continue;
    const wF = n - wB;
    if (!wF) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sumAll - sumB) / wF;
    const v = wB * wF * (mB - mF) * (mB - mF);
    if (v > bestVar) {
      bestVar = v;
      best = t;
    }
  }
  // media RGB della classe MINORITARIA (= il testo)
  let loN = 0;
  for (let i = 0; i < n; i++) if (lum[i] <= best) loN++;
  const wantLow = loN <= n - loN;
  let sr = 0,
    sg = 0,
    sb = 0,
    sn = 0;
  for (let i = 0; i < n; i++) {
    const isLow = lum[i] <= best;
    if (isLow === wantLow) {
      sr += data[i * 4];
      sg += data[i * 4 + 1];
      sb += data[i * 4 + 2];
      sn++;
    }
  }
  if (!sn) return "#111111";
  return `rgb(${Math.round(sr / sn)}, ${Math.round(sg / sn)}, ${Math.round(sb / sn)})`;
}

/**
 * Riempimento per diffusione (Gauss-Seidel) del rettangolo [rx,ry,rw,rh]:
 * i pixel del bordo "invadono" il buco fino a riempirlo in modo morbido.
 * Niente reti neurali, ma è gratis, istantaneo e funziona bene su sfondi
 * piatti o sfumati — il caso tipico dei post social generati da un'AI.
 */
function diffusionFill(
  ctx: CanvasRenderingContext2D,
  cw: number,
  ch: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  iterations = 64,
) {
  const pad = Math.ceil(Math.max(rw, rh) * 0.5 + 14);
  const cx0 = Math.max(0, Math.floor(rx - pad));
  const cy0 = Math.max(0, Math.floor(ry - pad));
  const cx1 = Math.min(cw, Math.ceil(rx + rw + pad));
  const cy1 = Math.min(ch, Math.ceil(ry + rh + pad));
  const CW = cx1 - cx0;
  const CH = cy1 - cy0;
  if (CW <= 1 || CH <= 1) return;

  const imgData = ctx.getImageData(cx0, cy0, CW, CH);
  const data = imgData.data;
  const idx = (x: number, y: number) => (y * CW + x) * 4;

  const hx0 = Math.max(0, Math.min(CW - 1, Math.round(rx - cx0)));
  const hy0 = Math.max(0, Math.min(CH - 1, Math.round(ry - cy0)));
  const hx1 = Math.max(hx0 + 1, Math.min(CW, Math.round(rx + rw - cx0)));
  const hy1 = Math.max(hy0 + 1, Math.min(CH, Math.round(ry + rh - cy0)));

  const sampleAround = (cx: number, cy: number): [number, number, number] => {
    const r = 3;
    let sr = 0, sg = 0, sb = 0, sn = 0;
    for (let y = Math.max(0, cy - r); y < Math.min(CH, cy + r + 1); y++) {
      for (let x = Math.max(0, cx - r); x < Math.min(CW, cx + r + 1); x++) {
        const i = idx(x, y);
        sr += data[i]; sg += data[i + 1]; sb += data[i + 2]; sn++;
      }
    }
    return sn > 0 ? [sr / sn, sg / sn, sb / sn] : [255, 255, 255];
  };

  // seme iniziale: interpolazione bilineare dei QUATTRO angoli appena fuori
  // dal buco. Molto meglio di una media piatta sugli sfondi a sfumatura
  // (il caso tipico dei post social generati da un'AI) — la diffusione che
  // segue serve solo a rifinire la continuità sul bordo reale.
  const cTL = sampleAround(hx0 - 2, hy0 - 2);
  const cTR = sampleAround(hx1 + 1, hy0 - 2);
  const cBL = sampleAround(hx0 - 2, hy1 + 1);
  const cBR = sampleAround(hx1 + 1, hy1 + 1);
  const hw = Math.max(1, hx1 - hx0);
  const hh = Math.max(1, hy1 - hy0);

  for (let y = hy0; y < hy1; y++) {
    const v = (y - hy0 + 0.5) / hh;
    for (let x = hx0; x < hx1; x++) {
      const u = (x - hx0 + 0.5) / hw;
      const i = idx(x, y);
      for (let c = 0; c < 3; c++) {
        const top = cTL[c] * (1 - u) + cTR[c] * u;
        const bot = cBL[c] * (1 - u) + cBR[c] * u;
        data[i + c] = top * (1 - v) + bot * v;
      }
      data[i + 3] = 255;
    }
  }

  // diffusione Gauss-Seidel: ogni pixel del buco = media dei 4 vicini;
  // alterna il verso di scansione per una convergenza più uniforme
  for (let it = 0; it < iterations; it++) {
    const fwd = it % 2 === 0;
    for (let row = 0; row < hy1 - hy0; row++) {
      const y = fwd ? hy0 + row : hy1 - 1 - row;
      for (let col = 0; col < hx1 - hx0; col++) {
        const x = fwd ? hx0 + col : hx1 - 1 - col;
        const i = idx(x, y);
        const iL = idx(Math.max(x - 1, 0), y);
        const iR = idx(Math.min(x + 1, CW - 1), y);
        const iU = idx(x, Math.max(y - 1, 0));
        const iD = idx(x, Math.min(y + 1, CH - 1));
        data[i] = (data[iL] + data[iR] + data[iU] + data[iD]) / 4;
        data[i + 1] = (data[iL + 1] + data[iR + 1] + data[iU + 1] + data[iD + 1]) / 4;
        data[i + 2] = (data[iL + 2] + data[iR + 2] + data[iU + 2] + data[iD + 2]) / 4;
      }
    }
  }

  ctx.putImageData(imgData, cx0, cy0);
}

/**
 * Analizza un'immagine piatta: trova le scritte (OCR), stima il loro colore e
 * restituisce uno sfondo "pulito" (senza testo) più la lista dei blocchi di
 * testo con la loro posizione in pixel-sorgente. Torna null se non trova
 * testo leggibile nell'immagine.
 */
export async function decomposeFlatImage(
  src: string,
  onStatus?: (msg: string) => void,
  // "Se la vedi, la legge" (18/7): elemento GIÀ decodificato dall'editor —
  // se c'è, niente ri-scaricamento dalla rete (CORS/URL scaduti eliminati)
  element?: HTMLImageElement,
): Promise<MagicLayersResult | null> {
  // elemento e dimensioni PRIMA: servono a tutti i motori
  const imgEl =
    element && (element.naturalWidth || 0) > 0
      ? element
      : await loadImageEl(src);
  const nw = imgEl.naturalWidth || imgEl.width;
  const nh = imgEl.naturalHeight || imgEl.height;

  onStatus?.("Carico il motore di lettura testo (solo la prima volta)…");

  // ── MOTORE V2: PaddleOCR self-hostato (21/7) — nato per il testo sulle
  // FOTO, il punto cieco di tesseract ("manca studio creativo", Marco).
  // Se legge qualcosa, si usa SOLO lui; tesseract resta la riserva.
  let candidates: RawOcrBlock[] | null = null;
  try {
    const { paddleReadText } = await import("@/lib/paddle-ocr");
    onStatus?.("Cerco le scritte nell'immagine…");
    const blocks = await paddleReadText(imgEl);
    if (blocks.length) {
      candidates = blocks.map((b) => ({ ...b, src: "paddle" as const }));
    }
  } catch (e) {
    console.warn("[livelli-magici] OCR V2 non disponibile, riserva tesseract:", e);
  }

  const worker = candidates ? null : await getOcrWorker();

  onStatus?.("Cerco le scritte nell'immagine…");
  let ocrInput = src;
  if (!candidates && element && (element.naturalWidth || 0) > 0) {
    try {
      // ATTENZIONE: niente downscale qui — le coordinate dei blocchi OCR
      // devono combaciare 1:1 con lo sfondo ricostruito a taglia naturale
      ocrInput = rasterizeElement(
        element,
        Math.max(element.naturalWidth, element.naturalHeight),
      );
    } catch {
      /* canvas tainted (progetti vecchi senza CORS) → si tenta con l'URL */
    }
  }

  // Granularità: RIGHE + PAROLE, mai i paragrafi (21/7, diagnosi sul poster:
  // tesseract fondeva le tre scritte in UN paragrafo grande quanto la pagina,
  // conf 57 → il cancello lo uccideva e non restava nulla). La riga ha box e
  // confidenza propri ("IMMAGINIA" conf 92); la parola recupera i titoli le
  // cui righe sono sporcate da simboli ("| IMMAGINIA" conf 45, ma la parola
  // IMMAGINIA da sola è pulita). I doppioni li risolve mergeOcrPasses.
  const extractCandidates = (data: any): RawOcrBlock[] => {
    const hier: any[] = [];
    for (const block of data?.blocks ?? []) {
      for (const para of block?.paragraphs ?? []) {
        for (const line of para?.lines ?? []) {
          hier.push(line);
          for (const word of line?.words ?? []) hier.push(word);
        }
      }
    }
    const fromFlat = (arr: any) => (Array.isArray(arr) && arr.length ? arr : null);
    const raw: any[] =
      (hier.length ? hier : null) ||
      fromFlat(data?.lines) ||
      fromFlat(data?.words) ||
      fromFlat(data?.paragraphs) ||
      [];
    return raw.map((b) => ({
      text: (b?.text ?? "").trim(),
      x: b?.bbox?.x0 ?? 0,
      y: b?.bbox?.y0 ?? 0,
      w: (b?.bbox?.x1 ?? 0) - (b?.bbox?.x0 ?? 0),
      h: (b?.bbox?.y1 ?? 0) - (b?.bbox?.y0 ?? 0),
      conf: b?.confidence ?? 100,
      // voce 64: il font della riga (voto sulle parole) o della parola stessa
      fontFamily:
        fontFamigliaDiRiga(
          Array.isArray(b?.words) ? (b.words as { font_name?: string }[]) : [],
        ) ??
        (typeof b?.font_name === "string" && b.font_name.trim()
          ? b.font_name.trim()
          : undefined),
    }));
  };

  // ── RISERVA V1 (tesseract, doppia passata) — solo se la V2 non ha letto ──
  let binCanvas: HTMLCanvasElement | null = null;
  if (!candidates && worker) {
    // PASSATA 1: immagine così com'è (testo scuro su fondo chiaro e simili)
    let pass1: RawOcrBlock[] = [];
    try {
      const res = await worker.recognize(ocrInput, {}, { blocks: true, text: true });
      pass1 = extractCandidates(res?.data);
    } catch {
      pass1 = [];
    }

    // PASSATA 2: "inchiostro bianco" — il testo bianco sulle FOTO che la
    // passata normale non vede (provato sul poster di Marco, 21/7)
    let pass2: RawOcrBlock[] = [];
    try {
      binCanvas = binarizeWhiteInk(imgEl, nw, nh);
      if (binCanvas) {
        const res2 = await worker.recognize(
          binCanvas.toDataURL("image/png"),
          {},
          { blocks: true, text: true },
        );
        pass2 = extractCandidates(res2?.data).map((b) => ({
          ...b,
          src: "ink" as const,
        }));
      }
    } catch {
      pass2 = [];
    }

    candidates = mergeOcrPasses(pass1, pass2);
  }
  if (!candidates) candidates = [];

  // il cancello di qualità DEVE stare prima di ogni modifica ai pixel:
  // un blocco inventato non tocca mai l'immagine
  const rawBlocks = filterOcrBlocks(candidates, nw, nh);
  if (!rawBlocks.length) return null;

  onStatus?.("Ricostruisco lo sfondo sotto al testo…");

  const canvas = document.createElement("canvas");
  canvas.width = nw;
  canvas.height = nh;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(imgEl, 0, 0, nw, nh);

  // blocchi "inchiostro": box stretto al perimetro vero delle lettere +
  // colore campionato dai pixel reali del testo (niente più grigi sbagliati)
  const refined = rawBlocks.map((b) =>
    b.src === "ink" && binCanvas
      ? refineInkBlock(b, binCanvas, ctx, nw, nh)
      : b,
  );

  // box leggermente allargati: prendono anche ombre e codine delle lettere
  const padded = refined.map((b) => {
    const padX = b.w * 0.06;
    const padY = b.h * 0.18;
    const x = Math.max(0, Math.round(b.x - padX));
    const y = Math.max(0, Math.round(b.y - padY));
    const w = Math.min(nw - x, Math.round(b.w + padX * 2));
    const h = Math.min(nh - y, Math.round(b.h + padY * 2));
    return { ...b, x, y, w, h };
  });

  // il colore va stimato PRIMA di toccare i pixel dello sfondo
  const blocks: MagicLayerBlock[] = padded.map((b) => ({
    text: b.text,
    x: b.x,
    y: b.y,
    w: b.w,
    h: b.h,
    fontFamily: b.fontFamily ?? "Arial",
    color:
      (b as RawOcrBlock & { color?: string }).color ??
      (b.src === "paddle"
        ? estimateTextColorOtsu(ctx, b.x, b.y, b.w, b.h)
        : estimateTextColor(ctx, b.x, b.y, b.w, b.h)),
  }));

  // rammenda lo sfondo dall'alto in basso: buchi più prevedibili
  const order = [...padded].sort((a, b) => a.y - b.y);
  order.forEach((b) => diffusionFill(ctx, nw, nh, b.x, b.y, b.w, b.h));

  return {
    backgroundDataUrl: canvas.toDataURL("image/png"),
    naturalWidth: nw,
    naturalHeight: nh,
    blocks,
  };
}
