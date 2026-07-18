// ─────────────────────────────────────────────────────────────────────────────
// MOTORE DI INPAINTING LOCALE (18/7, Fase 4 — #23 Gomma Magica "vera").
// Ricostruzione per diffusione (Gauss-Seidel) su MASCHERA ARBITRARIA:
// i pixel intorno al buco "invadono" l'area pennellata fino a richiuderla.
// È lo stesso principio già collaudato nei Livelli Magici (lì su rettangoli,
// qui generalizzato ai tratti liberi del pennello). Niente reti neurali,
// niente API, niente upload: gratis, istantaneo e 100% privato.
// Eccellente su sfondi piatti/sfumati (il caso tipico); per le texture
// complesse la V2 registrata in ROADMAP è MI-GAN onnx (MIT) in-browser,
// che potrà innestarsi QUI dietro la stessa firma.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Cancella dall'immagine l'area pennellata sulla maschera e restituisce il
 * PNG risultante come data URL.
 * @param imgEl   elemento immagine GIÀ decodificato (regola "se la vedi…")
 * @param maskEl  canvas con i TRATTI del pennello (alpha > 10 = da cancellare),
 *                di qualsiasi dimensione: viene scalato all'immagine.
 */
export function inpaintMasked(
  imgEl: HTMLImageElement | HTMLCanvasElement,
  maskEl: HTMLCanvasElement,
  iterations = 96,
): string {
  const nw =
    (imgEl as HTMLImageElement).naturalWidth || (imgEl as HTMLCanvasElement).width;
  const nh =
    (imgEl as HTMLImageElement).naturalHeight || (imgEl as HTMLCanvasElement).height;
  if (!nw || !nh) throw new Error("immagine non ancora decodificata");

  const cv = document.createElement("canvas");
  cv.width = nw;
  cv.height = nh;
  const ctx = cv.getContext("2d");
  if (!ctx) throw new Error("canvas 2d non disponibile");
  ctx.drawImage(imgEl, 0, 0, nw, nh);

  // maschera riportata alle dimensioni naturali dell'immagine
  const mcv = document.createElement("canvas");
  mcv.width = nw;
  mcv.height = nh;
  const mctx = mcv.getContext("2d")!;
  mctx.drawImage(maskEl, 0, 0, nw, nh);
  const mdata = mctx.getImageData(0, 0, nw, nh).data;

  // bounding box dei tratti
  let x0 = nw, y0 = nh, x1 = -1, y1 = -1;
  for (let y = 0; y < nh; y++) {
    for (let x = 0; x < nw; x++) {
      if (mdata[(y * nw + x) * 4 + 3] > 10) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return cv.toDataURL("image/png"); // maschera vuota

  const pad = Math.ceil(Math.max(x1 - x0, y1 - y0) * 0.4 + 16);
  x0 = Math.max(0, x0 - pad);
  y0 = Math.max(0, y0 - pad);
  x1 = Math.min(nw - 1, x1 + pad);
  y1 = Math.min(nh - 1, y1 + pad);
  const CW = x1 - x0 + 1;
  const CH = y1 - y0 + 1;

  const img = ctx.getImageData(x0, y0, CW, CH);
  const d = img.data;
  const hole = new Uint8Array(CW * CH);
  for (let y = 0; y < CH; y++) {
    for (let x = 0; x < CW; x++) {
      hole[y * CW + x] =
        mdata[((y + y0) * nw + (x + x0)) * 4 + 3] > 10 ? 1 : 0;
    }
  }

  // SEME: per ogni pixel del buco, il colore del bordo non-mascherato più
  // vicino sulla stessa riga (sinistra/destra pesati) — molto meglio della
  // media piatta sugli sfondi a sfumatura, e la diffusione poi rifinisce.
  for (let y = 0; y < CH; y++) {
    let run = -1;
    for (let x = 0; x < CW; x++) {
      const i = y * CW + x;
      if (!hole[i]) { run = -1; continue; }
      if (run < 0) run = x; // inizio del tratto di buco
      // trova fine del tratto
      let xe = x;
      while (xe < CW && hole[y * CW + xe]) xe++;
      const iL = run > 0 ? (y * CW + run - 1) * 4 : -1;
      const iR = xe < CW ? (y * CW + xe) * 4 : -1;
      for (let xx = run; xx < xe; xx++) {
        const t = (xx - run + 1) / (xe - run + 1);
        const ii = (y * CW + xx) * 4;
        for (let c = 0; c < 3; c++) {
          const L = iL >= 0 ? d[iL + c] : iR >= 0 ? d[iR + c] : 128;
          const R = iR >= 0 ? d[iR + c] : L;
          d[ii + c] = L * (1 - t) + R * t;
        }
        d[ii + 3] = 255;
      }
      x = xe;
      run = -1;
    }
  }

  // DIFFUSIONE Gauss-Seidel (verso alternato): ogni pixel del buco = media
  // dei 4 vicini; i pixel sani restano fissi e "tirano" i colori veri dentro.
  for (let it = 0; it < iterations; it++) {
    const fwd = it % 2 === 0;
    for (let r = 0; r < CH; r++) {
      const y = fwd ? r : CH - 1 - r;
      for (let c = 0; c < CW; c++) {
        const x = fwd ? c : CW - 1 - c;
        const i = y * CW + x;
        if (!hole[i]) continue;
        const iL = (y * CW + Math.max(x - 1, 0)) * 4;
        const iR = (y * CW + Math.min(x + 1, CW - 1)) * 4;
        const iU = (Math.max(y - 1, 0) * CW + x) * 4;
        const iD = (Math.min(y + 1, CH - 1) * CW + x) * 4;
        const ii = i * 4;
        d[ii] = (d[iL] + d[iR] + d[iU] + d[iD]) / 4;
        d[ii + 1] = (d[iL + 1] + d[iR + 1] + d[iU + 1] + d[iD + 1]) / 4;
        d[ii + 2] = (d[iL + 2] + d[iR + 2] + d[iU + 2] + d[iD + 2]) / 4;
      }
    }
  }

  ctx.putImageData(img, x0, y0);
  return cv.toDataURL("image/png");
}
