// ─────────────────────────────────────────────────────────────────────────────
// VOCE 153 — AI CANVAS: LA TELA CHE COLLABORA ALLA COMPOSIZIONE.
//
// Il confine: l'assistente PROPONE, la persona CONFERMA. Ogni suggerimento
// è fatto di LIVELLI VERI — titolo, sottotitolo, pulsante restano oggetti
// separati e modificabili, mai cotti in un'immagine. Il costo è ZERO per
// costruzione: i suggerimenti nascono dalla tela che c'è già, non da un
// motore a consumo; il ingresso «dal prompt» è della voce 148 e qui si
// RIUSA, non si duplica. Ogni applicazione porta con sé il proprio undo:
// UNA chiamata e la tela torna com'era.
// ─────────────────────────────────────────────────────────────────────────────

import { estraiTitolo } from "./magic-start";

export interface TelaAI {
  readonly formato: { readonly larghezza: number; readonly altezza: number };
  readonly oggetti: readonly OggettoAI[];
}

export interface OggettoAI {
  readonly id: string;
  readonly tipo: "titolo" | "sottotitolo" | "corpo" | "forma" | "immagine";
  readonly x: number;
  readonly y: number;
  readonly larghezza: number;
  readonly altezza: number;
  readonly testo?: string;
}

/** Un livello proposto: è un oggetto della tela, con tutto ciò che serve per modificarlo. */
export interface LivelloProposto {
  readonly id: string;
  readonly tipo: OggettoAI["tipo"];
  readonly x: number;
  readonly y: number;
  readonly larghezza: number;
  readonly altezza: number;
  readonly testo?: string;
  readonly dimensioneFont?: number;
  readonly coloreTesto?: string;
}

export type GestoSuggerimento = "aggiungi" | "riposiziona";

/** Le chiavi del dizionario che nominano i suggerimenti (voce 148-r, 398).
 * Il nucleo è puro e NOMINA; la traduzione è del pannello che li mostra —
 * un utente arabo non deve leggere italiano dal motore dei suggerimenti. */
export type ChiaveDescrizione =
  | "aiCanvas.sugTitolo"
  | "aiCanvas.sugSottotitolo"
  | "aiCanvas.sugDentroUno"
  | "aiCanvas.sugDentroMolti";

export interface SuggerimentoAI {
  readonly id: string;
  /** La CHIAVE del dizionario: ciò che il lettore di schermo e la persona
   * leggono, tradotta dal pannello con `parametri`. */
  readonly descrizione: ChiaveDescrizione;
  /** I dati vivi della descrizione (il titolo estratto, il conteggio). */
  readonly parametri: Readonly<Record<string, string>>;
  readonly gesto: GestoSuggerimento;
  readonly livelli: readonly LivelloProposto[];
  /** Zero per costruzione: la composizione è locale, nessun motore a consumo. */
  readonly costo: 0;
  /** Nasce NON confermato: applicarlo è un gesto della persona, non dell'assistente. */
  readonly confermato: boolean;
}

export type DaConfermare = SuggerimentoAI & { readonly confermato: false };
export type Confermato = SuggerimentoAI & { readonly confermato: true };

// ── I suggerimenti: regole deterministiche su ciò che la tela già dice ──────

function fuoriDallaTela(o: OggettoAI, formato: TelaAI["formato"]): boolean {
  return (
    o.x < 0 || o.y < 0 ||
    o.x + o.larghezza > formato.larghezza + 0.5 ||
    o.y + o.altezza > formato.altezza + 0.5
  );
}

function puntoLibero(tela: TelaAI): { x: number; y: number } {
  const fondo = tela.oggetti.reduce((m, o) => Math.max(m, o.y + o.altezza), 0);
  const margine = Math.round(Math.min(tela.formato.larghezza, tela.formato.altezza) * 0.06);
  const y = Math.min(fondo + margine, Math.max(margine, tela.formato.altezza - 160));
  return { x: margine, y };
}

/**
 * I suggerimenti nascono dalla tela: manca un titolo? lo si propone. C'è
 * qualcosa fuori dal formato? lo si riporta dentro. Tre al massimo, in un
 * ordine stabile — chi li guarda due volte vede la stessa lista.
 */
export function suggerisciPer(tela: TelaAI): readonly SuggerimentoAI[] {
  const proposte: SuggerimentoAI[] = [];
  const cèTitolo = tela.oggetti.some((o) => o.tipo === "titolo");
  const cèSottotitolo = tela.oggetti.some((o) => o.tipo === "sottotitolo");
  const contesto = tela.oggetti.find((o) => o.testo !== undefined && o.testo.length > 0)?.testo ?? "";

  if (!cèTitolo) {
    const base = puntoLibero(tela);
    const titolo = estraiTitolo(contesto || "il tuo progetto");
    proposte.push({
      id: "sug-titolo",
      descrizione: "aiCanvas.sugTitolo",
      parametri: { titolo },
      gesto: "aggiungi",
      livelli: [{
        id: "ai-titolo",
        tipo: "titolo",
        x: base.x,
        y: base.y,
        larghezza: tela.formato.larghezza - base.x * 2,
        altezza: 80,
        testo: titolo,
        dimensioneFont: 48,
        coloreTesto: "#111827",
      }],
      costo: 0,
      confermato: false,
    });
  } else if (!cèSottotitolo) {
    const base = puntoLibero(tela);
    proposte.push({
      id: "sug-sottotitolo",
      descrizione: "aiCanvas.sugSottotitolo",
      parametri: {},
      gesto: "aggiungi",
      livelli: [{
        id: "ai-sottotitolo",
        tipo: "sottotitolo",
        x: base.x,
        y: base.y,
        larghezza: tela.formato.larghezza - base.x * 2,
        altezza: 44,
        testo: "Uno spazio per la frase che spiega il titolo",
        dimensioneFont: 24,
        coloreTesto: "#4B5563",
      }],
      costo: 0,
      confermato: false,
    });
  }

  const fuori = tela.oggetti.filter((o) => fuoriDallaTela(o, tela.formato));
  if (fuori.length > 0) {
    proposte.push({
      id: "sug-dentro",
      descrizione: fuori.length === 1 ? "aiCanvas.sugDentroUno" : "aiCanvas.sugDentroMolti",
      parametri: { n: String(fuori.length) },
      gesto: "riposiziona",
      livelli: fuori.map((o) => ({
        id: o.id,
        tipo: o.tipo,
        x: blocca(o.x, 0, Math.max(0, tela.formato.larghezza - o.larghezza)),
        y: blocca(o.y, 0, Math.max(0, tela.formato.altezza - o.altezza)),
        larghezza: o.larghezza,
        altezza: o.altezza,
        testo: o.testo,
      })),
      costo: 0,
      confermato: false,
    });
  }

  return proposte;
}

function blocca(v: number, min: number, max: number): number {
  return Math.round(Math.min(max, Math.max(min, v)));
}

/** Il gesto della persona: confermare è suo, non dell'assistente. */
export function conferma(s: SuggerimentoAI): Confermato {
  return { ...s, confermato: true };
}

export interface EsitoApplicazione {
  readonly tela: TelaAI;
  /** La foto di prima e di dopo: il confronto è parte del gesto, non un extra. */
  readonly prima: readonly string[];
  readonly dopo: readonly string[];
  /** UNA chiamata, UN undo: la tela torna com'era, oggetto per oggetto. */
  readonly annulla: () => TelaAI;
}

/**
 * Applica un suggerimento CONFERMATO. Un suggerimento non confermato si
 * rifiuta: è la linea di fronte fra «l'assistente propone» e «la persona
 * decide», e sta in una condizione sola, verificabile.
 */
export function applica(tela: TelaAI, s: SuggerimentoAI): EsitoApplicazione {
  if (!s.confermato) {
    throw new Error("Suggerimento non confermato: è la persona che decide, non l'assistente.");
  }
  const prima = tela.oggetti.map((o) => ({ ...o }));
  const primaIds = prima.map((o) => o.id);

  let oggetti: readonly OggettoAI[];
  if (s.gesto === "aggiungi") {
    oggetti = [...tela.oggetti, ...s.livelli.map((l) => ({
      id: l.id, tipo: l.tipo, x: l.x, y: l.y, larghezza: l.larghezza, altezza: l.altezza, testo: l.testo,
    }))];
  } else {
    const nuovi = new Map(s.livelli.map((l) => [l.id, l]));
    oggetti = tela.oggetti.map((o) => {
      const l = nuovi.get(o.id);
      return l ? { ...o, x: l.x, y: l.y } : o;
    });
  }

  return {
    tela: { formato: tela.formato, oggetti },
    prima: primaIds,
    dopo: oggetti.map((o) => o.id),
    annulla: () => ({ formato: tela.formato, oggetti: prima.map((o) => ({ ...o })) }),
  };
}
