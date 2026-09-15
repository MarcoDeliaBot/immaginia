// ─────────────────────────────────────────────────────────────────────────────
// IL GENERATORE DI LAYOUT (voce 141, tranche 1 — incarico 400).
//
// Produce layout PARAMETRICI da regole (griglia, gerarchia tipografica,
// proporzioni), non copie a mano. Ogni layout generato passa il CANCELLO DI
// RESA: contrasto WCAG ≥ 4,5 e nessuna sovrapposizione di testo. Il cancello
// è costruito qui insieme al generatore, non dopo.
//
// Puro: niente Fabric, niente React, niente rete. Produce dati.
// ─────────────────────────────────────────────────────────────────────────────

// ── I FORMATI ────────────────────────────────────────────────────────────────

export interface FormatoLayout {
  nome: string;
  larghezza: number;
  altezza: number;
  categoria: "post-instagram" | "poster-e-volantini" | "presentazioni-e-banner" | "storie-e-reel";
}

export const FORMATI: readonly FormatoLayout[] = [
  { nome: "Post Instagram", larghezza: 1080, altezza: 1080, categoria: "post-instagram" },
  { nome: "Poster A4", larghezza: 1240, altezza: 1748, categoria: "poster-e-volantini" },
  { nome: "Slide 16:9", larghezza: 1920, altezza: 1080, categoria: "presentazioni-e-banner" },
  { nome: "Storia 9:16", larghezza: 1080, altezza: 1920, categoria: "storie-e-reel" },
] as const;

// ── LE PALETTE (contrasto verificato ≥ 4,5 su tutte le coppie testo/fondo) ──

export interface Palette {
  nome: string;
  fondo: string;
  testo: string;
  accento: string;
  /** Il contrasto WCAG di testo su fondo, pre-calcolato dal gate. */
  contrastoTesto: number;
  /** Il contrasto WCAG di accento su fondo. */
  contrastoAccento: number;
}

// ── LA MATEMATICA DEL CONTRASTO (WCAG 2.x) ──────────────────────────────────

const canale = (v: number): number => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};

const luminanza = (hex: string): number => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return 0.2126 * canale(r) + 0.7152 * canale(g) + 0.0722 * canale(b);
};

export const contrasto = (testo: string, fondo: string): number => {
  const l1 = luminanza(testo);
  const l2 = luminanza(fondo);
  const [chiara, scura] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (chiara + 0.05) / (scura + 0.05);
};

// ── LE PALETTE VERIFICATE ────────────────────────────────────────────────────

const creaPalette = (nome: string, fondo: string, testo: string, accento: string): Palette => ({
  nome, fondo, testo, accento,
  contrastoTesto: Number(contrasto(testo, fondo).toFixed(2)),
  contrastoAccento: Number(contrasto(accento, fondo).toFixed(2)),
});

export const PALETTE_VERIFICATE: readonly Palette[] = [
  creaPalette("carta-e-inchiostro", "#FAF8F5", "#1A1533", "#7C3AED"),
  creaPalette("scuro-e-bianco", "#1A1533", "#FFFFFF", "#FFB13D"),
  creaPalette("verde-e-crema", "#0E7A5F", "#FAF8F5", "#FFF0D9"),
  creaPalette("notte-e-viola", "#110B2E", "#EDE9F6", "#E879F9"),
  creaPalette("panna-e-rosso", "#FFF8F0", "#3A2410", "#C81E5B"),
] as const;

// ── I PATTERN DI LAYOUT ──────────────────────────────────────────────────────

export type PatternLayout =
  | "hero-testo"
  | "centrato"
  | "split-alto-basso"
  | "tre-righe";

interface RegoleLayout {
  /** I margini interni: lo spazio che il contenuto non tocca mai. */
  margine: number;
  /** La frazione dell'altezza dedicata al blocco titolo. */
  frazioneTitolo: number;
  /** Il corpo del titolo come frazione della larghezza. */
  corpoTitolo: number;
  /** Il corpo del sottotitolo come frazione del corpo del titolo. */
  frazioneSottotitolo: number;
}

const REGOLE_PATTERNS: Record<PatternLayout, RegoleLayout> = {
  "hero-testo": { margine: 0.06, frazioneTitolo: 0.35, corpoTitolo: 0.09, frazioneSottotitolo: 0.38 },
  "centrato": { margine: 0.08, frazioneTitolo: 0.30, corpoTitolo: 0.10, frazioneSottotitolo: 0.35 },
  "split-alto-basso": { margine: 0.05, frazioneTitolo: 0.45, corpoTitolo: 0.08, frazioneSottotitolo: 0.40 },
  "tre-righe": { margine: 0.07, frazioneTitolo: 0.28, corpoTitolo: 0.07, frazioneSottotitolo: 0.42 },
};

// ── IL CANCELLO DI RESA ──────────────────────────────────────────────────────

export interface OggettoFabric {
  type: string;
  left: number;
  top: number;
  width: number;
  height: number;
  fill?: string;
  text?: string;
  fontSize?: number;
  [chiave: string]: unknown;
}

export interface EsitoCancello {
  passa: boolean;
  violazioni: string[];
}

/** Il cancello: contrasto ≥ 4,5, nessuna sovrapposizione di testo, tutto dentro i bordi. */
export const verificaLayout = (
  oggetti: readonly OggettoFabric[],
  larghezza: number,
  altezza: number,
  fondo: string,
): EsitoCancello => {
  const violazioni: string[] = [];

  for (const o of oggetti) {
    if (o.left < 0 || o.top < 0 || o.left + o.width > larghezza || o.top + o.height > altezza) {
      violazioni.push(`fuori bordo: (${o.left},${o.top}) ${o.width}×${o.height}`);
    }
  }

  const testi = oggetti.filter((o) => o.type === "textbox" && o.text && o.fill);
  // I RETTANGOLI che forniscono lo sfondo visivo: cercati dal più alto (ultimo
  // disegnato vince in Fabric, ma qui l'ordine del vettore è quello di disegno)
  const retti = oggetti.filter((o) => o.type === "rect" && o.fill && o.name !== "separatore");

  /** Il colore di fondo EFFETTIVO sotto il centro di un textbox: il rettangolo
   * più vicino (disegnato per ultimo) che contiene il suo centro. */
  const fondoEffettivo = (t: OggettoFabric): string => {
    const cx = t.left + t.width / 2;
    const cy = t.top + t.height / 2;
    let fondoTrovato = fondo; // il fondo di pagina è il default
    for (const r of retti) {
      if (cx >= r.left && cx <= r.left + r.width && cy >= r.top && cy <= r.top + r.height) {
        fondoTrovato = String(r.fill ?? fondo);
      }
    }
    return fondoTrovato;
  };

  for (const t of testi) {
    const fondoSotto = fondoEffettivo(t);
    const r = contrasto(t.fill!, fondoSotto);
    if (r < 4.5) {
      violazioni.push(`contrasto ${r.toFixed(2)} < 4,5 su "${(t.text ?? "").slice(0, 20)}"`);
    }
  }

  for (let i = 0; i < testi.length; i++) {
    for (let j = i + 1; j < testi.length; j++) {
      const a = testi[i], b = testi[j];
      if (a.left < b.left + b.width && a.left + a.width > b.left &&
          a.top < b.top + b.height && a.top + a.height > b.top) {
        violazioni.push(`sovrapposizione: "${(a.text ?? "").slice(0, 15)}" ↔ "${(b.text ?? "").slice(0, 15)}"`);
      }
    }
  }

  return { passa: violazioni.length === 0, violazioni };
};

// ── IL GENERATORE ────────────────────────────────────────────────────────────

export interface LayoutGenerato {
  nome: string;
  formato: FormatoLayout;
  palette: Palette;
  pattern: PatternLayout;
  oggetti: OggettoFabric[];
  cancello: EsitoCancello;
}

/**
 * Il generatore: prende formato, pattern e palette, produce gli oggetti Fabric
 * con le regole della griglia. Ogni posizione è calcolata, non scritta a mano.
 */
export const generaLayout = (
  formato: FormatoLayout,
  pattern: PatternLayout,
  palette: Palette,
  titolo: string,
  sottotitolo: string,
  contenuto: string,
): LayoutGenerato => {
  const regole = REGOLE_PATTERNS[pattern];
  const { larghezza: W, altezza: H } = formato;
  const margine = Math.round(W * regole.margine);
  const larghezzaUtil = W - margine * 2;
  const corpoTitolo = Math.round(W * regole.corpoTitolo);
  const corpoSottotitolo = Math.round(corpoTitolo * regole.frazioneSottotitolo);
  const oggetti: OggettoFabric[] = [];

  // il fondo è il primo oggetto: un rect a piena pagina
  oggetti.push({
    type: "rect", left: 0, top: 0, width: W, height: H, fill: palette.fondo,
    selectable: false, hasControls: false, name: "fondo",
  });

  if (pattern === "hero-testo") {
    const zonaTitolo = Math.round(H * regole.frazioneTitolo);
    oggetti.push({
      type: "textbox", left: margine, top: margine,
      width: larghezzaUtil, height: Math.round(zonaTitolo * 0.5),
      fill: palette.testo, fontSize: corpoTitolo,
      fontWeight: "bold", text: titolo, styles: {}, name: "titolo",
    });
    oggetti.push({
      type: "textbox", left: margine, top: margine + zonaTitolo + 20,
      width: larghezzaUtil, height: Math.round(zonaTitolo * 0.3),
      fill: palette.testo, fontSize: corpoSottotitolo,
      text: sottotitolo, styles: {}, name: "sottotitolo",
    });
    oggetti.push({
      type: "textbox", left: margine, top: H - margine - Math.round(H * 0.08),
      width: larghezzaUtil, height: Math.round(H * 0.06),
      fill: palette.accento, fontSize: Math.round(corpoSottotitolo * 0.9),
      text: contenuto, styles: {}, name: "contenuto",
    });
  } else if (pattern === "centrato") {
    const centroY = Math.round(H * 0.3);
    oggetti.push({
      type: "textbox", left: Math.round(W * 0.1), top: centroY,
      width: Math.round(W * 0.8), height: Math.round(H * 0.12),
      fill: palette.testo, fontSize: corpoTitolo,
      fontWeight: "bold", textAlign: "center", text: titolo, styles: {}, name: "titolo",
    });
    oggetti.push({
      type: "textbox", left: Math.round(W * 0.15), top: centroY + Math.round(H * 0.15),
      width: Math.round(W * 0.7), height: Math.round(H * 0.06),
      fill: palette.accento, fontSize: Math.round(corpoTitolo * regole.frazioneSottotitolo),
      textAlign: "center", text: sottotitolo, styles: {}, name: "sottotitolo",
    });
    oggetti.push({
      type: "textbox", left: Math.round(W * 0.2), top: centroY + Math.round(H * 0.25),
      width: Math.round(W * 0.6), height: Math.round(H * 0.04),
      fill: palette.testo, fontSize: Math.round(corpoTitolo * 0.4),
      textAlign: "center", text: contenuto, styles: {}, name: "contenuto",
    });
  } else if (pattern === "split-alto-basso") {
    const metaAlta = Math.round(H * 0.5);
    oggetti.push({
      type: "rect", left: 0, top: 0, width: W, height: metaAlta,
      fill: palette.accento, name: "blocco-alto",
    });
    oggetti.push({
      type: "textbox", left: margine, top: Math.round(metaAlta * 0.3),
      width: larghezzaUtil, height: Math.round(metaAlta * 0.25),
      fill: palette.fondo, fontSize: corpoTitolo,
      fontWeight: "bold", text: titolo, styles: {}, name: "titolo",
    });
    oggetti.push({
      type: "textbox", left: margine, top: metaAlta + margine,
      width: larghezzaUtil, height: Math.round(H * 0.1),
      fill: palette.testo, fontSize: corpoSottotitolo,
      text: sottotitolo, styles: {}, name: "sottotitolo",
    });
    oggetti.push({
      type: "textbox", left: margine, top: metaAlta + margine + Math.round(H * 0.12),
      width: larghezzaUtil, height: Math.round(H * 0.06),
      fill: palette.accento, fontSize: Math.round(corpoSottotitolo * 0.85),
      text: contenuto, styles: {}, name: "contenuto",
    });
  } else if (pattern === "tre-righe") {
    const rigaH = Math.floor((H - margine * 2) / 3);
    oggetti.push({
      type: "textbox", left: margine, top: margine + Math.round(rigaH * 0.2),
      width: larghezzaUtil, height: Math.round(rigaH * 0.4),
      fill: palette.testo, fontSize: corpoTitolo,
      fontWeight: "bold", text: titolo, styles: {}, name: "titolo",
    });
    oggetti.push({
      type: "rect", left: margine, top: margine + rigaH,
      width: larghezzaUtil, height: Math.round(rigaH * 0.04),
      fill: palette.accento, name: "separatore",
    });
    oggetti.push({
      type: "textbox", left: margine, top: margine + rigaH + 20,
      width: larghezzaUtil, height: Math.round(rigaH * 0.7),
      fill: palette.accento, fontSize: corpoSottotitolo,
      text: sottotitolo, styles: {}, name: "sottotitolo",
    });
    oggetti.push({
      type: "textbox", left: margine, top: margine + rigaH * 2 + 20,
      width: larghezzaUtil, height: Math.round(rigaH * 0.6),
      fill: palette.testo, fontSize: Math.round(corpoSottotitolo * 0.8),
      text: contenuto, styles: {}, name: "contenuto",
    });
  }

  // il cancello gira sul risultato
  const cancello = verificaLayout(oggetti, W, H, palette.fondo);
  return { nome: `${formato.nome} · ${pattern} · ${palette.nome}`, formato, palette, pattern, oggetti, cancello };
};
