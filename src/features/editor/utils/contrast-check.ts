// ─────────────────────────────────────────────────────────────────────────────
// «QUESTO TESTO SI LEGGERÀ?» — controllo contrasto sui design dell'utente
// (26/7 — voce B5 dell'analisi concorrenza).
//
// Da tempo verifichiamo l'accessibilità **del nostro sito**: venti pagine a
// ogni release, con un gate che blocca la pubblicazione. Ma di quello che
// l'utente crea non dicevamo niente — e un manifesto con scritte grigie su
// fondo bianco è illeggibile esattamente come una nostra pagina fatta male.
//
// ── LA REGOLA, E DA DOVE VIENE ──
// Il rapporto di contrasto WCAG 2.1 va da 1 (identici) a 21 (nero su bianco).
// Le soglie non sono opinioni:
// · **4,5** per il testo normale (AA);
// · **3** per il testo grande — da 18 punti, o 14 in grassetto — perché i tratti
//   più spessi si distinguono anche con meno stacco;
// · **7** è AAA, il livello che serve a chi ha una vista ridotta.
//
// ── COSA NON FA, E PERCHÉ LO DICIAMO ──
// Guarda il colore del testo contro **quello che ha dietro**: il colore pieno
// di una forma sottostante o lo sfondo della pagina. Su una **fotografia** non
// si pronuncia, perché un'immagine ha mille colori e dire «va bene» guardandone
// uno sarebbe peggio che tacere. Lo scriviamo nell'avviso invece di lasciarlo
// intuire.
//
// Modulo puro: entrano colori e misure, esce un giudizio. Nessun canvas.
// ─────────────────────────────────────────────────────────────────────────────

/** Da `#rgb`, `#rrggbb` o `rgb(...)` a tre numeri 0–255. `null` se non si capisce. */
export const parseColor = (
  input: unknown,
): [number, number, number] | null => {
  if (typeof input !== "string") return null;
  const value = input.trim().toLowerCase();

  const short = value.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/);
  if (short) {
    return [
      parseInt(short[1] + short[1], 16),
      parseInt(short[2] + short[2], 16),
      parseInt(short[3] + short[3], 16),
    ];
  }

  const long = value.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/);
  if (long) {
    return [parseInt(long[1], 16), parseInt(long[2], 16), parseInt(long[3], 16)];
  }

  const rgb = value.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/);
  if (rgb) {
    return [
      Math.min(255, Math.round(Number(rgb[1]))),
      Math.min(255, Math.round(Number(rgb[2]))),
      Math.min(255, Math.round(Number(rgb[3]))),
    ];
  }

  return null;
};

/**
 * Luminanza relativa secondo WCAG.
 *
 * La correzione gamma (il ramo `<= 0.03928`) non è un dettaglio: senza, i
 * colori scuri risultano più chiari di come l'occhio li vede, e il controllo
 * approverebbe testi che nessuno riesce a leggere.
 */
export const luminance = ([r, g, b]: [number, number, number]): number => {
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};

/** Il rapporto di contrasto: da 1 (identici) a 21 (nero su bianco). */
export const contrastRatio = (
  a: [number, number, number],
  b: [number, number, number],
): number => {
  const la = luminance(a);
  const lb = luminance(b);
  const light = Math.max(la, lb);
  const dark = Math.min(la, lb);
  return (light + 0.05) / (dark + 0.05);
};

/**
 * Un testo è «grande» secondo WCAG da 18 punti, o 14 se in grassetto.
 * In pixel: 24 e 18,66. Si arrotonda a 24 e 19 — la mezza unità non cambia
 * nulla nella pratica e un numero tondo si spiega.
 */
export const isLargeText = (fontSizePx: number, bold: boolean): boolean =>
  bold ? fontSizePx >= 19 : fontSizePx >= 24;

export type ContrastLevel = "AAA" | "AA" | "insufficiente";

export interface ContrastVerdict {
  ratio: number;
  level: ContrastLevel;
  /** La soglia che si applica a QUESTO testo, viste misura e grassetto. */
  soglia: number;
  /** Che cosa dire all'utente. Sempre in italiano, sempre azionabile. */
  messaggio: string;
}

export const checkContrast = ({
  color,
  background,
  fontSizePx,
  bold = false,
}: {
  color: unknown;
  background: unknown;
  fontSizePx: number;
  bold?: boolean;
}): ContrastVerdict | null => {
  const fg = parseColor(color);
  const bg = parseColor(background);
  // Niente colori leggibili — per esempio un testo sopra una fotografia —
  // significa nessun giudizio. Vedi la nota in testa al file.
  if (!fg || !bg) return null;

  const ratio = contrastRatio(fg, bg);
  const grande = isLargeText(fontSizePx, bold);
  const soglia = grande ? 3 : 4.5;
  const sogliaAAA = grande ? 4.5 : 7;
  const arrotondato = Math.round(ratio * 10) / 10;

  if (ratio >= sogliaAAA) {
    return {
      ratio: arrotondato,
      level: "AAA",
      soglia,
      messaggio: `Contrasto ${arrotondato}:1 — ottimo, si legge anche con una vista ridotta.`,
    };
  }
  if (ratio >= soglia) {
    return {
      ratio: arrotondato,
      level: "AA",
      soglia,
      messaggio: `Contrasto ${arrotondato}:1 — va bene. Per il massimo servirebbe ${sogliaAAA}:1.`,
    };
  }
  return {
    ratio: arrotondato,
    level: "insufficiente",
    soglia,
    messaggio: grande
      ? `Contrasto ${arrotondato}:1 — troppo poco: per un testo grande ne serve almeno ${soglia}:1. Scurisci il testo o schiarisci il fondo.`
      : `Contrasto ${arrotondato}:1 — troppo poco: ne serve almeno ${soglia}:1. Scurisci il testo, schiarisci il fondo, oppure ingrandiscilo a 24px (la soglia scende a 3:1).`,
  };
};
