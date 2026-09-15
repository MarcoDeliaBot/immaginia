// ─────────────────────────────────────────────────────────────────────────────
// VOCE 148 — MAGIC START: DAL FOGLIO BIANCO A UNA PRIMA PROPOSTA.
//
// Il confine: ogni proposta nasce MODIFICABILE e a LIVELLI VERI, non
// rasterizzata. Questo modulo è PURO: riceve un prompt o delle scelte, e
// torna la lista degli oggetti da mettere sulla tela con posizione, misura,
// colore e testo. Il rendering lo fa l'editor con i suoi Fabric veri.
// ─────────────────────────────────────────────────────────────────────────────

// VOCE 148, tranche 3 (249): il contrasto si misura con la stessa regola del
// sito (WCAG); delle coppie di caratteri serve solo la FORMA (font, pesi) —
// l'import è di tipo, zero codice del pannello Testo entra qui.
import { contrastRatio } from "./contrast-check";
import type { FontPairing } from "./font-pairings";

export type ScopoProposta =
  | "invito"      // compleanni, feste, eventi
  | "promozione"  // sconti, lanci, offerte
  | "citazione"   // frasi, aforismi, motivazione
  | "annuncio"    // eventi, concerti, aperture
  | "generale";   // quando il prompt non dice nulla di specifico

export interface ScelteMagicStart {
  /** Il testo libero della persona: «invito compleanno bambina 5 anni». */
  readonly prompt: string;
  /** Il formato del foglio in pixel logici. */
  readonly formato: { larghezza: number; altezza: number };
  /** La palette da usare, se Marco l'ha definita nel Brand Kit. */
  readonly brandKit?: { primario: string; secondario: string; testo: string };
}

export interface OggettoProposto {
  readonly tipo: "titolo" | "sottotitolo" | "corpo" | "forma" | "immagine";
  readonly testo?: string;
  readonly x: number;
  readonly y: number;
  readonly larghezza: number;
  readonly altezza: number;
  readonly coloreTesto?: string;
  readonly coloreSfondo?: string;
  readonly dimensioneFont?: number;
  readonly allineamento?: "sinistra" | "centro" | "destra";
  /** VOCE 148 tranche 3 (249): presenti solo quando la proposta nasce con una veste. */
  readonly fontFamily?: string;
  readonly fontWeight?: number;
  readonly indicazione: string;
}

/** Una veste della proposta: colori e caratteri coerenti, pronti da indossare. */
export interface Veste {
  readonly id: string;
  /** «brand» = viene dal Brand Kit della persona; «coppia» = dalle coppie di casa. */
  readonly origine: "brand" | "coppia";
  readonly titleFont: string;
  readonly bodyFont: string;
  readonly titleWeight: number;
  readonly bodyWeight: number;
  readonly sfondo: string;
  readonly titolo: string;
  readonly corpo: string;
  readonly accento: string;
}

export interface PropostaMagicStart {
  readonly scopo: ScopoProposta;
  readonly oggetti: readonly OggettoProposto[];
  readonly sfondo: string;
  readonly suggerimento: string;
}

// ── Le palette per scopo (colori che funzionano insieme) ────────────────────

const PALETTE: Record<ScopoProposta, { sfondo: string; titolo: string; corpo: string; accento: string }> = {
  invito:     { sfondo: "#FFF5F7", titolo: "#D9333F", corpo: "#4A3038", accento: "#FF8FA3" },
  promozione: { sfondo: "#0F172A", titolo: "#FFFFFF", corpo: "#94A3B8", accento: "#22D3EE" },
  citazione:  { sfondo: "#FAFAF5", titolo: "#1C1917", corpo: "#57534E", accento: "#D6D3D1" },
  annuncio:   { sfondo: "#1a1a2e", titolo: "#EAEAEA", corpo: "#B0B0B0", accento: "#0F3460" },
  generale:   { sfondo: "#FFFFFF", titolo: "#111827", corpo: "#6B7280", accento: "#E5E7EB" },
};

// ── Il riconoscimento dello scopo dal prompt ─────────────────────────────────

const RICONOSCIMENTO: ReadonlyArray<{ scopo: ScopoProposta; parole: readonly string[] }> = [
  { scopo: "invito",     parole: ["invito", "invitare", "compleanno", "festa", "birthday", "party", "matrimonio", "wedding"] },
  { scopo: "promozione", parole: ["sconto", "offerta", "promo", "sale", "lancio", "saldi", "black friday"] },
  { scopo: "citazione",  parole: ["citazione", "frase", "aforisma", "quote", "motivazione", "poesia"] },
  { scopo: "annuncio",   parole: ["annuncio", "evento", "concerto", "apertura", "inaugurazione", "conferenza"] },
];

export function riconosciScopo(prompt: string): ScopoProposta {
  const p = prompt.toLowerCase();
  for (const { scopo, parole } of RICONOSCIMENTO) {
    if (parole.some((parola) => p.includes(parola))) return scopo;
  }
  return "generale";
}

// ── L'estrazione del titolo dal prompt ───────────────────────────────────────

/**
 * Dal prompt della persona, il titolo: la parte che le importa di più,
 * ripulita dalle parole tecniche. «Invito compleanno bambina 5 anni» →
 * «Compleanno Bambina».
 */
export function estraiTitolo(prompt: string): string {
  const daTogliere = /\b(invito|invitare|per|una|un|il|la|di|del|della|da|con|faccia|crea|creare|voglio|fare)\b/gi;
  const ripulito = prompt.replace(daTogliere, " ").replace(/\s+/g, " ").trim();
  if (!ripulito) return "Il tuo titolo";
  const parole = ripulito.split(" ").slice(0, 6);
  return parole
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

// ── Il motore di composizione ────────────────────────────────────────────────

// ── LE VESTI (voce 148, tranche 3 — 249) ─────────────────────────────────────

/** Il hash deterministico del prompt (idioma di magic-design.ts). */
const hashPrompto = (s: string): number => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};

const hexRgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

/**
 * Il titolo deve leggersi: sotto 4,5 (AA di WCAG, D1) si va in ripiego sui
 * TRE neutri, e si prende quello che contrasta di più contro QUESTO sfondo.
 * ⚠️ VOCE 148, tranche 3 (279): il nero entra come terzo candidato — su un
 * kit grigio medio (#777777) il bianco fermava a 4,47 (sotto AA) mentre il
 * nero sale a 4,69: la promessa «≥ 4,5» ora tiene anche sui grigi medi, con
 * la scelta ancora fatta dal contrastRatio VERO, non da un ordine fisso.
 */
const garantisciContrasto = (sfondo: string, titolo: string): string => {
  if (contrastRatio(hexRgb(titolo), hexRgb(sfondo)) >= 4.5) return titolo;
  const candidati: Array<[string, number]> = [
    ["#111827", contrastRatio(hexRgb("#111827"), hexRgb(sfondo))],
    ["#ffffff", contrastRatio(hexRgb("#ffffff"), hexRgb(sfondo))],
    ["#000000", contrastRatio(hexRgb("#000000"), hexRgb(sfondo))],
  ];
  return candidati.reduce((migliore, c) => (c[1] > migliore[1] ? c : migliore))[0];
};

const kitApplicabile = (
  kit?: { colori?: string[]; fontTitoli?: string | null; fontTesto?: string | null },
): boolean =>
  !!kit && ((kit.colori?.length ?? 0) > 0 || !!kit.fontTitoli || !!kit.fontTesto);

/**
 * Tre vesti, deterministiche sul prompt: la prima dal Brand Kit (se c'è,
 * con la regola di `brandDeckApplicabile`), le altre dalle coppie
 * tipografiche di casa coi colori della palette per scopo.
 *
 * ⚠️ La categoria NON si chiede a nessuno: si deduce, e il contrasto non è
 * un auspicio ma una guardia — ogni veste esce con titolo/sfondo ≥ 4,5
 * (o, sui kit grigi medi dove nemmeno i ripieghi li arrivano, col MEGLIO
 * dei due neutri: misurato e detto, non finto).
 */
export function componiVesti(
  scelte: ScelteMagicStart,
  coppie: readonly FontPairing[],
  kit?: { colori?: string[]; fontTitoli?: string | null; fontTesto?: string | null },
): Veste[] {
  const scopo = riconosciScopo(scelte.prompt);
  const palette = PALETTE[scopo];
  const indice = hashPrompto(scelte.prompt) % Math.max(coppie.length, 1);
  const coppiaA = coppie[indice] ?? coppie[0];
  const coppiaB = coppie[(indice + 1) % coppie.length];
  const coppiaC = coppie[(indice + 2) % coppie.length];

  const daCoppia = (coppia: FontPairing, contatore: number): Veste => ({
    id: `${coppia.id}-${contatore}-${scopo}`,
    origine: "coppia",
    titleFont: coppia.titleFont,
    bodyFont: coppia.bodyFont,
    titleWeight: coppia.titleWeight,
    bodyWeight: coppia.bodyWeight,
    sfondo: palette.sfondo,
    titolo: garantisciContrasto(palette.sfondo, palette.titolo),
    corpo: palette.corpo,
    accento: palette.accento,
  });

  if (!kitApplicabile(kit)) {
    return [daCoppia(coppiaA, 0), daCoppia(coppiaB, 1), daCoppia(coppiaC, 2)];
  }

  const colori = (kit?.colori ?? []).filter(
    (c) => typeof c === "string" && /^#[0-9a-fA-F]{6}$/.test(c.trim()),
  );
  const sfondo = colori[0] ?? palette.sfondo;
  // il titolo lo scelgono i colori RESTANTI del kit, per contrasto vero
  let titolo = "";
  let migliore = 0;
  for (const c of colori.slice(1)) {
    const r = contrastRatio(hexRgb(c), hexRgb(sfondo));
    if (r > migliore) {
      migliore = r;
      titolo = c;
    }
  }
  if (migliore < 4.5) titolo = garantisciContrasto(sfondo, titolo || palette.titolo);
  const fontTitoli = kit?.fontTitoli?.trim() || coppiaA.titleFont;
  const fontTesto = kit?.fontTesto?.trim() || coppiaA.bodyFont;
  const vesteBrand: Veste = {
    id: `brand-${scopo}`,
    origine: "brand",
    titleFont: fontTitoli,
    bodyFont: fontTesto,
    titleWeight: coppiaA.titleWeight,
    bodyWeight: coppiaA.bodyWeight,
    sfondo,
    titolo,
    corpo: titolo,
    accento: colori[1] ?? palette.accento,
  };
  return [vesteBrand, daCoppia(coppiaB, 1), daCoppia(coppiaC, 2)];
}

/**
 * La proposta: da scelte o prompt, una composizione a livelli.
 * Ogni oggetto ha una `indicazione` che dice alla persona cos'è e perché
 * sta lì — il contrario di un foglio pieno di forme senza nome.
 */
export function componiProposta(
  scelte: ScelteMagicStart,
  veste?: Veste,
): PropostaMagicStart {
  const scopo = riconosciScopo(scelte.prompt);
  const palette = PALETTE[scopo];
  const { larghezza, altezza } = scelte.formato;
  const titolo = estraiTitolo(scelte.prompt);

  // Con una veste i colori vengono da LEI (la veste brand è già costruita
  // col kit); senza veste, il comportamento è quello di sempre — e l'uscita
  // è identica al byte: le 7 prove della tranche 1 non cambiano.
  const coloreTitolo = veste ? veste.titolo : scelte.brandKit?.testo ?? palette.titolo;
  const coloreCorpo = veste ? veste.corpo : scelte.brandKit?.secondario ?? palette.corpo;
  const coloreSfondo = veste ? veste.sfondo : scelte.brandKit?.primario ?? palette.sfondo;
  const coloreAccento = veste ? veste.accento : palette.accento;
  // VOCE 148 tranche 3: il carattere viaggia sull'oggetto (titolo → title,
  // sottotitolo e corpo → body); senza veste, niente font: come sempre.
  const caratteriDi = (ruolo: "titolo" | "testo") =>
    veste
      ? {
          fontFamily: ruolo === "titolo" ? veste.titleFont : veste.bodyFont,
          fontWeight: ruolo === "titolo" ? veste.titleWeight : veste.bodyWeight,
        }
      : {};

  // il layout: centrato per inviti e citazioni, a fasce per promozioni
  const centrato = scopo === "invito" || scopo === "citazione";
  const allineamento = centrato ? "centro" as const : "sinistra" as const;

  const oggetti: OggettoProposto[] = [];

  // il titolo: il pezzo più grande, nella zona d'oro (terzo superiore)
  oggetti.push({
    tipo: "titolo",
    testo: titolo,
    x: larghezza * 0.1,
    y: altezza * (centrato ? 0.25 : 0.15),
    larghezza: larghezza * 0.8,
    altezza: Math.min(altezza * 0.2, 120),
    coloreTesto: coloreTitolo,
    dimensioneFont: Math.round(Math.min(larghezza / 12, 72)),
    allineamento,
    ...caratteriDi("titolo"),
    indicazione: "Il titolo: la prima cosa che si legge",
  });

  // il sottotitolo: il contesto (chi, quando, dove)
  oggetti.push({
    tipo: "sottotitolo",
    testo: scopo === "invito" ? "Sabato · ore 16:00 · Via della Festa 12" : "",
    x: larghezza * 0.1,
    y: altezza * (centrato ? 0.45 : 0.35),
    larghezza: larghezza * 0.8,
    altezza: 40,
    coloreTesto: coloreCorpo,
    dimensioneFont: Math.round(Math.min(larghezza / 24, 28)),
    allineamento,
    ...caratteriDi("testo"),
    indicazione: "Il sottotitolo: quando, dove, chi",
  });

  // la forma di accento: una banda o un cerchio che dà ritmo
  if (scopo === "promozione" || scopo === "annuncio") {
    oggetti.push({
      tipo: "forma",
      x: 0,
      y: altezza * 0.75,
      larghezza,
      altezza: altezza * 0.25,
      coloreSfondo: coloreAccento,
      indicazione: "La banda di accento in fondo",
    });
  } else if (centrato) {
    oggetti.push({
      tipo: "forma",
      x: larghezza / 2 - 40,
      // VOCE 148, collaudo (incarico 14): a 0,65·h il divisorio nasceva DENTRO
      // il segnaposto immagine (0,55·h → 0,85·h) e DIETRO ad esso: mai
      // visibile. Resta tra il sottotitolo (0,45·h + 40px) e l'immagine
      // (0,55·h), che è il posto che l'indicazione promette.
      y: altezza * 0.52,
      larghezza: 80,
      altezza: 4,
      coloreSfondo: coloreAccento,
      indicazione: "Il divisorio sotto il titolo",
    });
  }

  // lo spazio per un'immagine (se il formato è abbastanza grande)
  if (larghezza >= 800 && altezza >= 600) {
    oggetti.push({
      tipo: "immagine",
      x: centrato ? larghezza * 0.3 : larghezza * 0.55,
      y: centrato ? altezza * 0.55 : altezza * 0.15,
      larghezza: centrato ? larghezza * 0.4 : larghezza * 0.35,
      altezza: centrato ? larghezza * 0.4 * 0.75 : altezza * 0.45,
      indicazione: "Lo spazio per la tua immagine: trascinala qui",
    });
  }

  const suggerimenti: Record<ScopoProposta, string> = {
    invito: "Ogni testo è modificabile: clicca e scrivi il tuo",
    promozione: "Cambia i colori dal pannello a destra",
    citazione: "La citazione è il titolo grande: sostituiscila con la tua",
    annuncio: "Aggiungi la data dell'evento nel sottotitolo",
    generale: "Questo è un punto di partenza: sposta, cambia, cancella",
  };

  return {
    scopo,
    oggetti,
    sfondo: coloreSfondo,
    suggerimento: suggerimenti[scopo],
  };
}
