// ─────────────────────────────────────────────────────────────────────────────
// LE CONVERSIONI FISICHE (voce 288/184 Fase 1, lettera 372).
//
// `src/lib/unita-misura.ts` risponde alla domanda dello SCHERMO (le sue
// funzioni a tavola 96 hanno chiamanti e resta intocco): questo modulo risponde
// a quella della CARTA — quanti pixel sono 21 cm a 300 DPI, e quanti cm sono
// 2480 pixel a 300 DPI. Puro: nessun import, nessuno stato.
//
// ── GLI ARROTONDAMENTI, DICHIARATI ──
// • `pixelDaFisico` arrotonda all'INTERO più vicino (il foglio è in pixel
//   interi): 21 cm a 300 DPI = 2480,31 px → 2480.
// • `fisicoDaPixel` arrotonda a 3 DECIMALI (la terza cifra serve: 1080 px a
//   96 DPI sono 28,575 cm esatti, e arrotondare a due le mentirebbe).
//   Il ritorno a 21 × 29,7 dal round-trip inverso è quindi dichiarato entro
//   ±0,05 cm, non esatto: 2480 px a 300 DPI misurano 20,997 cm.
// • Gli input non vengono mai mutati.
// ─────────────────────────────────────────────────────────────────────────────

export const UNITA_FISICHE = ["px", "mm", "cm", "in"] as const;
export type UnitaFisica = (typeof UNITA_FISICHE)[number];

/** 1 pollice = 25,4 mm, per definizione internazionale. */
export const MM_PER_IN = 25.4;

const inMm = (valore: number, unita: UnitaFisica): number => {
  if (unita === "mm") return valore;
  if (unita === "cm") return valore * 10;
  if (unita === "in") return valore * MM_PER_IN;
  return valore; // px: chi chiama ha già fatto la sua conversione
};

/** I pixel che servono per stampare una misura fisica a una data densità. */
export const pixelDaFisico = (
  fisico: { larghezza: number; altezza: number; unita: UnitaFisica },
  dpi: number,
): { width: number; height: number } => {
  // px → px è l'identità: lo schermo non ha densità da applicare.
  if (fisico.unita === "px") {
    return { width: fisico.larghezza, height: fisico.altezza };
  }
  const pixelPerMm = dpi / MM_PER_IN;
  return {
    width: Math.round(inMm(fisico.larghezza, fisico.unita) * pixelPerMm),
    height: Math.round(inMm(fisico.altezza, fisico.unita) * pixelPerMm),
  };
};

const arrotonda3 = (n: number): number => Math.round(n * 1000) / 1000;

/** La misura fisica di un foglio di pixel, a una data densità. */
export const fisicoDaPixel = (
  pixel: { larghezza: number; altezza: number },
  dpi: number,
  unita: Exclude<UnitaFisica, "px">,
): { larghezza: number; altezza: number; unita: Exclude<UnitaFisica, "px"> } => {
  // pixel → pollici (px / dpi) → unità scelta (pollice × 25,4 = mm; ÷ 10 = cm)
  const fattoreDaPollici = unita === "in" ? 1 : unita === "cm" ? MM_PER_IN / 10 : MM_PER_IN;
  return {
    larghezza: arrotonda3((pixel.larghezza / dpi) * fattoreDaPollici),
    altezza: arrotonda3((pixel.altezza / dpi) * fattoreDaPollici),
    unita,
  };
};

// ── VOCE 288/184, FASE 3 (374) — LA RESA DEL PDF ALLA QUALITÀ DEL DOCUMENTO ──
//
// Per un documento CARTA la tela è già nata alla densità del documento
// (il dialog della 372 la converte con `pixelDaFisico`): la resa vera è
// quindi SCALA 1 e la pagina jsPDF va dichiarata in MILLIMETRI fisici —
// non col `multiplier` del pannello (che è qualità dei raster) né contando
// la pagina in px. Per un documento PX nulla cambia: moltiplicatore e
// pagina px di oggi.
export interface ResaPaginaPdf {
  /** Il moltiplicatore di rasterizzazione: 1 per i documenti carta (la tela
   *  è già alla densità del documento), il moltiplicatore del pannello per
   *  gli schermo. */
  moltiplicatore: number;
  /** La pagina jsPDF: mm fisici per i documenti carta, px per gli schermo. */
  pagina: { larghezza: number; altezza: number; unita: "mm" | "px" };
}

export const resaPdfDi = (
  pixel: { larghezza: number; altezza: number },
  documento: { unita: string; dpi: number },
  moltiplicatore: number,
): ResaPaginaPdf => {
  if (documento.unita === "px" || !documento.dpi) {
    return {
      moltiplicatore,
      pagina: { larghezza: pixel.larghezza, altezza: pixel.altezza, unita: "px" },
    };
  }
  const paginaMm = fisicoDaPixel(pixel, documento.dpi, "mm");
  return {
    // la densità è quella del documento: il moltiplicatore del pannello è
    // rimasto qualità dei raster (PNG/JPG/WebP), non della pagina di stampa
    moltiplicatore: 1,
    pagina: { larghezza: paginaMm.larghezza, altezza: paginaMm.altezza, unita: "mm" },
  };
};

// ── LETTERA 373 (Fase 2): IL DPI DEL DOCUMENTO NELLE CONVERSIONI IN VIVO ──
// Le stesse tre regole di arrotondamento di sopra, ma con il DPI del progetto
// invece della tavola fissa 96. A 96 DPI i numeri coincidono ESATTAMENTE con
// la tavola CSS di `unita-misura.ts` (96/2,54 = PX_PER_CM): i progetti
// schermo non vedono differenza — la non-regressione è nella matematica.

/** Da px all'unità del documento (2 decimali, come `daPx` della tavola 96). */
export const daPxConDpi = (
  px: number,
  unità: Exclude<UnitaFisica, "px"> | "px",
  dpi: number,
): number => {
  if (unità === "px") return Math.round(px);
  // px per unità: 1 in = dpi px → 1 cm = dpi/2,54 px → 1 mm = dpi/25,4 px
  const pxPerUnita = dpi / (unità === "in" ? 1 : unità === "cm" ? 2.54 : 25.4);
  return Math.round((px / pxPerUnita) * 100) / 100;
};

/** Dall'unità del documento a px, arrotondato all'intero (come `aPx`). */
export const aPxConDpi = (
  valore: number,
  unità: Exclude<UnitaFisica, "px"> | "px",
  dpi: number,
): number => {
  if (unità === "px") return Math.round(valore);
  const pxPerUnita = dpi / (unità === "in" ? 1 : unità === "cm" ? 2.54 : 25.4);
  return Math.round(valore * pxPerUnita);
};

/** LA SEMANTICA DI CANVA: la misura fisica è la verità, i pixel seguono il
 * DPI nuovo. 2480 px a 300 → 1240 a 150: la carta A4 non sa niente. */
export const riscalaPerDpi = (px: number, dpiVecchio: number, dpiNuovo: number): number =>
  Math.round((px * dpiNuovo) / dpiVecchio);
