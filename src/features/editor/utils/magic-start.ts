// ─────────────────────────────────────────────────────────────────────────────
// VOCE 148 — MAGIC START: DAL FOGLIO BIANCO A UNA PRIMA PROPOSTA.
//
// Il confine: ogni proposta nasce MODIFICABILE e a LIVELLI VERI, non
// rasterizzata. Questo modulo è PURO: riceve un prompt o delle scelte, e
// torna la lista degli oggetti da mettere sulla tela con posizione, misura,
// colore e testo. Il rendering lo fa l'editor con i suoi Fabric veri.
// ─────────────────────────────────────────────────────────────────────────────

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
  readonly indicazione: string;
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

/**
 * La proposta: da scelte o prompt, una composizione a livelli.
 * Ogni oggetto ha una `indicazione` che dice alla persona cos'è e perché
 * sta lì — il contrario di un foglio pieno di forme senza nome.
 */
export function componiProposta(scelte: ScelteMagicStart): PropostaMagicStart {
  const scopo = riconosciScopo(scelte.prompt);
  const palette = PALETTE[scopo];
  const { larghezza, altezza } = scelte.formato;
  const titolo = estraiTitolo(scelte.prompt);

  // se il Brand Kit esiste, i suoi colori vincono sulla palette
  const coloreTitolo = scelte.brandKit?.testo ?? palette.titolo;
  const coloreCorpo = scelte.brandKit?.secondario ?? palette.corpo;
  const coloreSfondo = scelte.brandKit?.primario ?? palette.sfondo;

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
      coloreSfondo: palette.accento,
      indicazione: "La banda di accento in fondo",
    });
  } else if (centrato) {
    oggetti.push({
      tipo: "forma",
      x: larghezza / 2 - 40,
      y: altezza * 0.65,
      larghezza: 80,
      altezza: 4,
      coloreSfondo: palette.accento,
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
