// ─────────────────────────────────────────────────────────────────────────────
// VOCE 136, prima tranche — LA GEOMETRIA DEL LIBRO.
//
// Copertina, dorso, retro, spread, bleed, safe area, gutter, DPI e PDF devono
// condividere la stessa geometria fra schermo e stampa (dalla voce). Questo
// modulo definisce quella geometria in un file puro: nessun CSS, nessun
// Fabric, nessun jsPDF — solo numeri e le regole che li legano.
//
// Ogni misura è in millimetri, perché è il linguaggio della stampa.
// ─────────────────────────────────────────────────────────────────────────────

export interface FormatoProdotto {
  readonly id: string;
  readonly nome: string;
  /** Larghezza della pagina finita, in mm. */
  readonly larghezza: number;
  /** Altezza della pagina finita, in mm. */
  readonly altezza: number;
}

export const FORMATI: readonly FormatoProdotto[] = [
  { id: "quadrato-piccolo", nome: "Quadrato 20×20", larghezza: 210, altezza: 210 },
  { id: "quadrato-grande", nome: "Quadrato 25×25", larghezza: 250, altezza: 250 },
  { id: "orizzontale-a5", nome: "Orizzontale A5", larghezza: 210, altezza: 148 },
  { id: "verticale-a5", nome: "Verticale A5", larghezza: 148, altezza: 210 },
  { id: "orizzontale-a4", nome: "Orizzontale A4", larghezza: 297, altezza: 210 },
] as const;

/** Il sangue di taglio: quanto l'immagine deve superare il bordo perché il taglio non lasci bordi bianchi. */
export const BLEED = 3; // mm

/** Il margine di sicurezza: niente di importante dentro questa zona dal bordo. */
export const SAFE_AREA = 5; // mm

/** La canalina centrale di un spread: le due pagine non si toccano. */
export const GUTTER = 4; // mm

/** Lo spessore del dorso, calcolato dal numero di pagine e dal grammage. */
export const spessoreDorso = (pagine: number, grammiCarta: number = 120): number => {
  // stima: ogni foglio piegato ha due pagine, spessore ≈ grammi / 1000 mm
  const fogli = Math.ceil(pagine / 2);
  return Math.max(2, Math.round((fogli * grammiCarta) / 1000 * 10) / 10);
};

export interface GeometriaPagina {
  readonly formato: FormatoProdotto;
  /** L'area utile dove l'immagine vive, dopo bleed e safe area. */
  readonly areaUtil: {
    readonly x: number;
    readonly y: number;
    readonly larghezza: number;
    readonly altezza: number;
  };
  /** L'area totale della pagina con il bleed, per l'export. */
  readonly conBleed: {
    readonly larghezza: number;
    readonly altezza: number;
  };
}

export function geometriaPagina(formato: FormatoProdotto): GeometriaPagina {
  return {
    formato,
    areaUtil: {
      x: SAFE_AREA,
      y: SAFE_AREA,
      larghezza: formato.larghezza - SAFE_AREA * 2,
      altezza: formato.altezza - SAFE_AREA * 2,
    },
    conBleed: {
      larghezza: formato.larghezza + BLEED * 2,
      altezza: formato.altezza + BLEED * 2,
    },
  };
}

export interface GeometriaSpread {
  readonly formato: FormatoProdotto;
  readonly sinistra: GeometriaPagina;
  readonly destra: GeometriaPagina;
  /** La larghezza totale dello spread aperto, con il gutter. */
  readonly larghezzaTotale: number;
  readonly altezzaTotale: number;
}

export function geometriaSpread(formato: FormatoProdotto): GeometriaSpread {
  const pagina = geometriaPagina(formato);
  return {
    formato,
    sinistra: pagina,
    destra: pagina,
    larghezzaTotale: formato.larghezza * 2 + GUTTER + BLEED * 2,
    altezzaTotale: formato.altezza + BLEED * 2,
  };
}

/** I DPI di una foto su una pagina, per capire se regge la stampa. */
export function dpiSuPagina(
  pixelLato: number,
  mmLato: number,
): number {
  if (mmLato <= 0) return 0;
  return Math.round((pixelLato / mmLato) * 25.4);
}

/** Il minimo DPI per una stampa accettabile; sotto, la foto si vede sfocata. */
export const DPI_MINIMO = 150;
export const DPI_QUALITA = 300;
