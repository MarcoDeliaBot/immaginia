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
