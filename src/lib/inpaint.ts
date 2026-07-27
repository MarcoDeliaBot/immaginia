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

// ─────────────────────────────────────────────────────────────────────────────
// FUNZIONI PURE (27/7) — estratte per poterle MISURARE.
//
// La segnalazione di Marco («lo sfondo ricostruito conserva il fantasma del
// soggetto») non si chiude guardando l'immagine e dicendo che sembra meglio:
// un fantasma è una varianza che non dovrebbe esserci, e si conta. Il motore
// stava dentro una funzione che crea `<canvas>`, quindi nessun test poteva
// arrivarci. Ora la geometria vive qui, senza DOM, e `inpaintMasked` resta
// l'involucro che porta i pixel dentro e fuori.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Allarga una maschera binaria di `radius` pixel in ogni direzione.
 *
 * Somme prefisse su righe e colonne: costo lineare, non `raggio²` per pixel —
 * su una foto da qualche megapixel la differenza è fra un istante e un secondo.
 */
export function dilateMask(
  hole: Uint8Array,
  w: number,
  h: number,
  radius: number,
): Uint8Array {
  if (radius <= 0) return Uint8Array.from(hole);

  const orizzontale = new Uint8Array(w * h);
  const perRiga = new Int32Array(w + 1);
  for (let y = 0; y < h; y++) {
    const riga = y * w;
    for (let x = 0; x < w; x++) perRiga[x + 1] = perRiga[x] + hole[riga + x];
    for (let x = 0; x < w; x++) {
      const da = Math.max(0, x - radius);
      const a = Math.min(w, x + radius + 1);
      orizzontale[riga + x] = perRiga[a] - perRiga[da] > 0 ? 1 : 0;
    }
  }

  const out = new Uint8Array(w * h);
  const perColonna = new Int32Array(h + 1);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++)
      perColonna[y + 1] = perColonna[y] + orizzontale[y * w + x];
    for (let y = 0; y < h; y++) {
      const da = Math.max(0, y - radius);
      const a = Math.min(h, y + radius + 1);
      out[y * w + x] = perColonna[a] - perColonna[da] > 0 ? 1 : 0;
    }
  }
  return out;
}

/**
 * Di quanto allargare una maschera nata da una MATTE calcolata a bassa
 * risoluzione (BiRefNet lavora a 512 px e il risultato viene ingrandito).
 *
 * ── IL PUNTO, CHE È LA CAUSA DEL FANTASMA ──
 * La matte ingrandita ha un bordo sfumato largo `2 · lato/512` pixel. La soglia
 * che la rende binaria lo lascia FUORI dal buco: quei pixel restano
 * nell'immagine e — siccome stanno sul contorno del soggetto — hanno il COLORE
 * del soggetto. Da lì il riempimento prende i suoi valori di bordo, riga per
 * riga, e ridisegna la sagoma di ciò che è stato tolto: nella foto di Giove, il
 * disco con dentro le bande orizzontali del pianeta.
 *
 * Non è l'AI che sbaglia e non è il seme che manca: è il bordo del buco che
 * non è sfondo. Allargando il buco fin oltre l'alone, il riempimento parte da
 * pixel che il soggetto non ha mai toccato.
 */
export function matteDilationRadius(
  width: number,
  height: number,
  matteSize = 512,
): number {
  const fattore = Math.max(width, height) / Math.max(1, matteSize);
  return Math.min(16, Math.max(2, Math.ceil(2 * fattore)));
}

/**
 * Quante passate di diffusione servono per la regione da ricostruire.
 *
 * Erano 96 fisse: un numero che va bene per una pennellata e non può bastare
 * per un buco grande, qualunque immagine sia. Ogni passata sposta il colore di
 * circa un pixel, quindi per attraversare una regione larga `w` ne servono
 * ~`w/2`.
 *
 * ── PERCHÉ C'È ANCHE UN TETTO SUL TEMPO, E NON SOLO SUL NUMERO ──
 * Scalare col solo lato è la trappola opposta a quella che si sta correggendo:
 * su una foto grande la regione è grande *e* ogni passata la attraversa tutta,
 * quindi il costo cresce col CUBO del lato. Con le sole 600 passate del tetto,
 * una foto da 2000×2000 passerebbe da un paio di secondi a oltre dieci — e
 * questo motore gira nel browser di chi sta lavorando, non in un processo di
 * sfondo. Il secondo limite tiene costante il LAVORO totale: sulle immagini
 * piccole le passate abbondano perché costano poco, sulle grandi restano
 * intorno al valore storico. Nessuno aspetta più di prima.
 */
const VISITE_MASSIME = 400_000_000;

export function diffusionIterations(
  regionWidth: number,
  regionHeight: number,
  minimo = 96,
  massimo = 600,
): number {
  const lato = Math.min(regionWidth, regionHeight);
  const perAttraversare = Math.max(minimo, Math.ceil(lato / 2));
  const area = Math.max(1, regionWidth * regionHeight);
  const perNonFarAspettare = Math.max(minimo, Math.floor(VISITE_MASSIME / area));
  return Math.min(massimo, perAttraversare, perNonFarAspettare);
}

/**
 * Semina e diffonde il buco DENTRO un blocco di pixel RGBA, sul posto.
 * `hole[i] === 1` = pixel da ricostruire. Nessun DOM: si può misurare.
 */
export function inpaintPixels(
  d: Uint8ClampedArray | number[],
  hole: Uint8Array,
  CW: number,
  CH: number,
  iterations?: number,
): void {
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
  const passate = iterations ?? diffusionIterations(CW, CH);
  for (let it = 0; it < passate; it++) {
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
}

/**
 * Cancella dall'immagine l'area pennellata sulla maschera e restituisce il
 * PNG risultante come data URL.
 * @param imgEl   elemento immagine GIÀ decodificato (regola "se la vedi…")
 * @param maskEl  canvas con i TRATTI del pennello (alpha > 10 = da cancellare),
 *                di qualsiasi dimensione: viene scalato all'immagine.
 * @param iterations passate di diffusione; se omesso si ricavano dal buco.
 */
export function inpaintMasked(
  imgEl: HTMLImageElement | HTMLCanvasElement,
  maskEl: HTMLCanvasElement,
  iterations?: number,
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

  inpaintPixels(d, hole, CW, CH, iterations);

  ctx.putImageData(img, x0, y0);
  return cv.toDataURL("image/png");
}

// ─────────────────────────────────────────────────────────────────────────────
// MAGIC GRAB (#76-V2, 18/7): "Estrai oggetto" — i tratti del pennello
// diventano una selezione che CRESCE lungo i colori simili (region-grow
// alla bacchetta magica: uno scarabocchio basta), poi l'oggetto viene
// ritagliato come nuovo livello TRASPARENTE e il buco nell'originale è
// ricostruito con la stessa diffusione della Gomma. Zero reti neurali,
// zero upload. (La via SlimSAM resta la V3 quando avremo il modello.)
// ─────────────────────────────────────────────────────────────────────────────

export interface GrabResult {
  /** PNG trasparente del solo oggetto, grande quanto la sua bbox */
  cutoutDataUrl: string;
  /** immagine originale con il buco ricostruito */
  filledDataUrl: string;
  /** bbox dell'oggetto in pixel-sorgente (spazio naturale dell'immagine) */
  bbox: { x: number; y: number; w: number; h: number };
}

export function grabMasked(
  imgEl: HTMLImageElement | HTMLCanvasElement,
  maskEl: HTMLCanvasElement,
  colorTolerance = 26,
): GrabResult | null {
  const nw =
    (imgEl as HTMLImageElement).naturalWidth || (imgEl as HTMLCanvasElement).width;
  const nh =
    (imgEl as HTMLImageElement).naturalHeight || (imgEl as HTMLCanvasElement).height;
  if (!nw || !nh) throw new Error("immagine non ancora decodificata");

  // pixel dell'immagine
  const icv = document.createElement("canvas");
  icv.width = nw;
  icv.height = nh;
  const ictx = icv.getContext("2d")!;
  ictx.drawImage(imgEl, 0, 0, nw, nh);
  const idata = ictx.getImageData(0, 0, nw, nh).data;

  // maschera del pennello scalata al naturale
  const mcv = document.createElement("canvas");
  mcv.width = nw;
  mcv.height = nh;
  const mctx = mcv.getContext("2d")!;
  mctx.drawImage(maskEl, 0, 0, nw, nh);
  const mdata = mctx.getImageData(0, 0, nw, nh).data;

  const N = nw * nh;
  const sel = new Uint8Array(N); // 1 = selezionato
  const queue: number[] = [];
  let seedCount = 0;
  let mr = 0, mg = 0, mb = 0;
  for (let i = 0; i < N; i++) {
    if (mdata[i * 4 + 3] > 10) {
      sel[i] = 1;
      queue.push(i);
      seedCount++;
      mr += idata[i * 4];
      mg += idata[i * 4 + 1];
      mb += idata[i * 4 + 2];
    }
  }
  if (!seedCount) return null;
  mr /= seedCount; mg /= seedCount; mb /= seedCount;

  // MEDIA ROBUSTA (trimmata): le code del pennello che sbordano sullo
  // sfondo inquinano la media semplice (bug trovato al probe: àncora a
  // metà tra rosso e sfondo → crescita ZERO). Tre giri di trimming a
  // soglia decrescente agganciano il colore DOMINANTE dei tratti.
  for (const thr of [90, 60, 45]) {
    const thr2 = thr * thr;
    let sr = 0, sg = 0, sb = 0, sn = 0;
    for (let qi = 0; qi < seedCount; qi++) {
      const i = queue[qi] * 4;
      const dr = idata[i] - mr;
      const dg = idata[i + 1] - mg;
      const db = idata[i + 2] - mb;
      if (dr * dr + dg * dg + db * db <= thr2) {
        sr += idata[i];
        sg += idata[i + 1];
        sb += idata[i + 2];
        sn++;
      }
    }
    if (sn > 0) {
      mr = sr / sn;
      mg = sg / sn;
      mb = sb / sn;
    }
  }

  // CRESCITA ANCORATA: BFS verso i vicini il cui colore resta vicino alla
  // MEDIA dei tratti pennellati. L'àncora globale è fondamentale: il
  // confronto col solo pixel di provenienza "cammina" sulle sfumature
  // dolci dello sfondo un passettino alla volta e dilaga (bug trovato al
  // primo test pixel: mezzo sfondo selezionato). Con l'àncora, l'oggetto
  // uniforme si completa e lo sfondo — lontano dal colore dei tratti —
  // resta fuori.
  const tol = Math.max(colorTolerance, 40);
  const tol2 = tol * tol;
  const maxGrow = Math.min(N, seedCount * 10 + 8000); // guinzaglio extra
  let grown = 0;
  let head = 0;
  while (head < queue.length && grown < maxGrow) {
    const i = queue[head++];
    const x = i % nw;
    const y = (i / nw) | 0;
    const neigh = [
      x > 0 ? i - 1 : -1,
      x < nw - 1 ? i + 1 : -1,
      y > 0 ? i - nw : -1,
      y < nh - 1 ? i + nw : -1,
    ];
    for (const j of neigh) {
      if (j < 0 || sel[j]) continue;
      const dr = idata[j * 4] - mr;
      const dg = idata[j * 4 + 1] - mg;
      const db = idata[j * 4 + 2] - mb;
      if (dr * dr + dg * dg + db * db <= tol2) {
        sel[j] = 1;
        queue.push(j);
        grown++;
      }
    }
  }

  // bbox della selezione
  let x0 = nw, y0 = nh, x1 = -1, y1 = -1;
  for (let y = 0; y < nh; y++) {
    for (let x = 0; x < nw; x++) {
      if (sel[y * nw + x]) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  const pad = 2;
  x0 = Math.max(0, x0 - pad);
  y0 = Math.max(0, y0 - pad);
  x1 = Math.min(nw - 1, x1 + pad);
  y1 = Math.min(nh - 1, y1 + pad);
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;

  // RITAGLIO trasparente (bordo ammorbidito guardando i vicini)
  const ccv = document.createElement("canvas");
  ccv.width = bw;
  ccv.height = bh;
  const cctx = ccv.getContext("2d")!;
  cctx.drawImage(icv, x0, y0, bw, bh, 0, 0, bw, bh);
  const cut = cctx.getImageData(0, 0, bw, bh);
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const gi = (y + y0) * nw + (x + x0);
      const ci = (y * bw + x) * 4;
      if (!sel[gi]) {
        // fuori selezione: trasparente, ma con mezzo passo di feather
        const near =
          (x > 0 && sel[gi - 1]) ||
          (x < bw - 1 && sel[gi + 1]) ||
          (y > 0 && sel[gi - nw]) ||
          (y < bh - 1 && sel[gi + nw]);
        cut.data[ci + 3] = near ? 90 : 0;
      }
    }
  }
  cctx.putImageData(cut, 0, 0);

  // BUCO ricostruito: la selezione cresciuta diventa la maschera della Gomma
  const holeMask = document.createElement("canvas");
  holeMask.width = nw;
  holeMask.height = nh;
  const hctx = holeMask.getContext("2d")!;
  const himg = hctx.createImageData(nw, nh);
  for (let i = 0; i < N; i++) {
    if (sel[i]) himg.data[i * 4 + 3] = 255;
  }
  hctx.putImageData(himg, 0, 0);
  const filledDataUrl = inpaintMasked(imgEl, holeMask);

  return {
    cutoutDataUrl: ccv.toDataURL("image/png"),
    filledDataUrl,
    bbox: { x: x0, y: y0, w: bw, h: bh },
  };
}
