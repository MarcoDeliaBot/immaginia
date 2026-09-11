// ─────────────────────────────────────────────────────────────────────────────
// VOCE 155 — STRUMENTI CREATIVI STRUTTURALI: GRIGLIE, GUIDE, COMPONENTI.
//
// Il confine: l'allineamento e la distribuzione esistono già
// (`align-distribute.ts`, voce 138) e qui non si rifanno — si costruiscono
// i pezzi che mancano: le GUIDE che dicono dove le cose si agganciano
// (margini, colonne, righe) e i COMPONENTI RIUSABILI che si aggiornano in
// un posto solo: chi cambia la definizione, cambia tutte le istanze, e
// l'override di chi ha personalizzato resta suo. Tutto deterministico,
// tutto reversibile: ogni funzione torna valori nuovi, niente si muta.
// ─────────────────────────────────────────────────────────────────────────────

export interface FormatoReticolo {
  readonly larghezza: number;
  readonly altezza: number;
}

export type OrigineGuida = "margine" | "colonna" | "riga" | "centro";

export interface Guida {
  readonly id: string;
  readonly orientamento: "verticale" | "orizzontale";
  /** La coordinata x (verticale) o y (orizzontale) della guida, in px logici. */
  readonly posizione: number;
  readonly origine: OrigineGuida;
}

// ── Le guide: margini, colonne, righe ────────────────────────────────────────

/** Le quattro guide del margine, simmetriche: dentro si sta, fuori si esce. */
export function guideMargine(formato: FormatoReticolo, percentuale = 6): Guida[] {
  const mx = Math.round(formato.larghezza * (percentuale / 100));
  const my = Math.round(formato.altezza * (percentuale / 100));
  return [
    { id: "margine-sinistra", orientamento: "verticale", posizione: mx, origine: "margine" },
    { id: "margine-destra", orientamento: "verticale", posizione: formato.larghezza - mx, origine: "margine" },
    { id: "margine-alto", orientamento: "orizzontale", posizione: my, origine: "margine" },
    { id: "margine-basso", orientamento: "orizzontale", posizione: formato.altezza - my, origine: "margine" },
    { id: "centro-x", orientamento: "verticale", posizione: Math.round(formato.larghezza / 2), origine: "centro" },
    { id: "centro-y", orientamento: "orizzontale", posizione: Math.round(formato.altezza / 2), origine: "centro" },
  ];
}

/**
 * La griglia a colonne: una guida per OGNI bordo di colonna, gutter compreso.
 * Il sistema che leggono i giornali: le cose cominciano dove cominciano le
 * colonne, non dove capita il mouse.
 */
export function grigliaColonne(
  formato: FormatoReticolo,
  colonne: number,
  opzioni: { readonly margine?: number; readonly gutter?: number } = {},
): Guida[] {
  const margine = opzioni.margine ?? Math.round(formato.larghezza * 0.06);
  const gutter = opzioni.gutter ?? Math.round(formato.larghezza * 0.02);
  const utilizzabile = formato.larghezza - margine * 2 - gutter * (colonne - 1);
  const colonna = utilizzabile / colonne;
  const guide: Guida[] = [];
  for (let c = 0; c < colonne; c++) {
    const inizio = margine + c * (colonna + gutter);
    guide.push({ id: `colonna-${c + 1}-inizio`, orientamento: "verticale", posizione: Math.round(inizio), origine: "colonna" });
    guide.push({ id: `colonna-${c + 1}-fine`, orientamento: "verticale", posizione: Math.round(inizio + colonna), origine: "colonna" });
  }
  return guide;
}


/**
 * VOCE 155 (tranche 2, incarico 210) — LE GUIDE STRUTTURALI: margini e
 * colonne INSIEME, senza doppioni per (orientamento, posizione). Il margine
 * sinistro coincide con `colonna-1-inizio` e il destro con `colonna-12-fine`
 * (stesso 6% di default): per 1920×1080 a 12 colonne escono 28 guide
 * (6 margini/centri + 24 bordi colonna − 2 doppioni). Per 1080×1080 le
 * posizioni cambiano: il formato conta, non la costante.
 */
export function guideStrutturali(
  formato: FormatoReticolo,
  colonne = 12,
): Guida[] {
  const viste = new Set<string>();
  const out: Guida[] = [];
  for (const g of [...guideMargine(formato), ...grigliaColonne(formato, colonne)]) {
    const chiave = `${g.orientamento}:${g.posizione}`;
    if (viste.has(chiave)) continue;
    viste.add(chiave);
    out.push(g);
  }
  return out;
}

/** Le righe orizzontali della griglia regolare, bordo per bordo. */
export function grigliaRighe(
  formato: FormatoReticolo,
  righe: number,
  opzioni: { readonly margine?: number; readonly distacco?: number } = {},
): Guida[] {
  const margine = opzioni.margine ?? Math.round(formato.altezza * 0.06);
  const distacco = opzioni.distacco ?? Math.round(formato.altezza * 0.02);
  const utilizzabile = formato.altezza - margine * 2 - distacco * (righe - 1);
  const riga = utilizzabile / righe;
  const guide: Guida[] = [];
  for (let r = 0; r < righe; r++) {
    const inizio = margine + r * (riga + distacco);
    guide.push({ id: `riga-${r + 1}-inizio`, orientamento: "orizzontale", posizione: Math.round(inizio), origine: "riga" });
    guide.push({ id: `riga-${r + 1}-fine`, orientamento: "orizzontale", posizione: Math.round(inizio + riga), origine: "riga" });
  }
  return guide;
}

// ── Lo snap: la guida attira, ma solo finché è vicina ────────────────────────

export interface PuntoAgganciato {
  readonly valore: number;
  readonly guidaId: string | null;
}

/**
 * Il valore più vicino fra le guide del verso richiesto, se sta entro la
 * soglia; altrimenti il valore resta quello che era. Chi trascina sente
 * l'aggancio, non lo subisce a distanza.
 */
export function aggancia(
  valore: number,
  guide: readonly Guida[],
  orientamento: "verticale" | "orizzontale",
  soglia = 8,
): PuntoAgganciato {
  let migliore: Guida | null = null;
  let distanzaMinima = soglia;
  for (const g of guide) {
    if (g.orientamento !== orientamento) continue;
    const d = Math.abs(g.posizione - valore);
    if (d <= distanzaMinima) {
      // il pareggio vince la guida dichiarata prima: deterministico
      distanzaMinima = d;
      migliore = g;
    }
  }
  return migliore ? { valore: migliore.posizione, guidaId: migliore.id } : { valore, guidaId: null };
}

/**
 * L'oggetto si aggancia col bordo PIÙ VICINO a una guida: così una foto che
 * sta a 3px dal margine sinistro finisce SUL margine, e una che sta al
 * centro del foglio resta dov'è. Un bordo solo per verso: i due bordi non
 * si tirano in direzioni opposte.
 */
export function agganciaOggetto(
  oggetto: { readonly x: number; readonly y: number; readonly larghezza: number; readonly altezza: number },
  guide: readonly Guida[],
  soglia = 8,
): { readonly x: number; readonly y: number; readonly guideSeguite: readonly string[] } {
  const bordo = (valore: number, orientamento: "verticale" | "orizzontale") => {
    const esito = aggancia(valore, guide, orientamento, soglia);
    return {
      spostamento: esito.guidaId !== null ? esito.valore - valore : 0,
      guidaId: esito.guidaId,
      distanza: esito.guidaId !== null ? Math.abs(esito.valore - valore) : Infinity,
    };
  };
  const sinistra = bordo(oggetto.x, "verticale");
  const destra = bordo(oggetto.x + oggetto.larghezza, "verticale");
  const alto = bordo(oggetto.y, "orizzontale");
  const basso = bordo(oggetto.y + oggetto.altezza, "orizzontale");
  const perX = destra.distanza < sinistra.distanza ? destra : sinistra;
  const perY = basso.distanza < alto.distanza ? basso : alto;
  const seguite = [perX.guidaId, perY.guidaId].filter((id): id is string => id !== null);
  return { x: oggetto.x + perX.spostamento, y: oggetto.y + perY.spostamento, guideSeguite: seguite };
}

// ── I componenti riusabili: la definizione cambia, le istanze seguono ────────

export interface PezzoComponente {
  readonly id: string;
  readonly tipo: "titolo" | "sottotitolo" | "corpo" | "forma" | "immagine";
  /** Lo spostamento dall'ancora dell'istanza: la definizione è relativa. */
  readonly dx: number;
  readonly dy: number;
  readonly larghezza: number;
  readonly altezza: number;
  readonly testo?: string;
  readonly dimensioneFont?: number;
}

export interface Componente {
  readonly id: string;
  readonly nome: string;
  readonly versione: number;
  readonly definizione: readonly PezzoComponente[];
}

export interface IstanzaComponente {
  readonly componenteId: string;
  readonly x: number;
  readonly y: number;
  /** Il testo che l'istanza ha deciso di cambiare: resta SUO attraverso gli aggiornamenti. */
  readonly overrideTesto?: Readonly<Record<string, string>>;
}

export function creaComponente(nome: string, pezzi: readonly PezzoComponente[]): Componente {
  return { id: "comp-" + nome.toLowerCase().replace(/[^a-z0-9]+/g, "-"), nome, versione: 1, definizione: pezzi };
}

/**
 * L'aggiornamento si fa QUI, una volta: la versione cresce e ogni istanza
 * che si risolve dopo vede il pezzo nuovo. Nessuna istanza conserva una
 * copia della definizione — la copia è il modo in cui i componenti muoiono.
 */
export function aggiornaComponente(componente: Componente, nuovaDefinizione: readonly PezzoComponente[]): Componente {
  return { ...componente, versione: componente.versione + 1, definizione: nuovaDefinizione };
}

export function istanzia(
  componente: Componente,
  x: number,
  y: number,
  overrideTesto?: Record<string, string>,
): IstanzaComponente {
  return { componenteId: componente.id, x, y, overrideTesto };
}

/**
 * L'istanza risolta: i pezzi della definizione CORRENTE, spostati
 * all'ancora, con gli override di chi ha personalizzato. La versione usata
 * si dice: se l'istanza vuole restare indietro, è una decisione che si vede.
 */
export function risolvi(
  istanza: IstanzaComponente,
  componente: Componente,
): { readonly versione: number; readonly oggetti: readonly (PezzoComponente & { x: number; y: number })[] } {
  if (istanza.componenteId !== componente.id) {
    throw new Error("L'istanza non è di questo componente.");
  }
  return {
    versione: componente.versione,
    oggetti: componente.definizione.map((p) => ({
      ...p,
      testo: istanza.overrideTesto?.[p.id] ?? p.testo,
      x: istanza.x + p.dx,
      y: istanza.y + p.dy,
    })),
  };
}
