// ─────────────────────────────────────────────────────────────────────────────
// VOCE 156 — TRADUZIONE COMPLETA DELL'IMMAGINE.
//
// Il confine: se un passaggio fallisce si mostra l'ORIGINALE, mai una
// traduzione inventata. Il testo tradotto vive in CASELLE MODIFICABILI —
// posizione, stile e colore restano quelli della scritta che c'era — e
// l'originale resta visibile accanto, perché chi corregge deve poter
// confrontare. La fedeltà si CONTROLLA: nomi propri, numeri e negazioni che
// spariscono nella traduzione sono un problema dichiarato, non un dettaglio
// estetico. Il motore (OCR e traduzione) sta fuori da qui: questo modulo è
// il giusto che ricompone e il severo che verifica.
// ─────────────────────────────────────────────────────────────────────────────

export interface CasellaRilevata {
  readonly id: string;
  readonly testo: string;
  readonly box: { readonly x: number; readonly y: number; readonly larghezza: number; readonly altezza: number };
  readonly stile: {
    readonly famiglia: string;
    readonly dimensione: number;
    readonly colore: string;
    readonly peso: number;
    readonly allineamento: "sinistra" | "centro" | "destra";
  };
}

export interface CasellaTradotta {
  readonly id: string;
  /** Il testo tradotto — o l'ORIGINALE, quando la traduzione non c'è o non è fedele. */
  readonly testo: string;
  readonly box: CasellaRilevata["box"];
  readonly stile: CasellaRilevata["stile"];
  /** L'originale resta: si legge, si copia, si confronta. */
  readonly originale: string;
  /** Vero quando la traduzione è entrata a fatica o non è entrata: da RIVEDERE, non da nascondere. */
  readonly daRivedere: boolean;
  /** Vero quando questa casella mostra l'originale perché la traduzione non c'era. */
  readonly ripiegata: boolean;
}

export interface EsitoTraduzione {
  readonly caselle: readonly CasellaTradotta[];
  /** Vero se ALMENO UNA casella ha ripiegato: l'immagine non è interamente tradotta. */
  readonly incompleta: boolean;
}

export type ProblemaFedelta =
  | { readonly tipo: "numero-mancante"; readonly valore: string }
  | { readonly tipo: "negazione-persa" }
  | { readonly tipo: "nome-mancante"; readonly nome: string };

/** Il minimo leggibile: anche stringendo, sotto questa misura non si scende. */
export const MIN_DIMENSIONE = 13;

// ── La fedeltà: ciò che una traduzione non può perdere ───────────────────────

const NEGAZIONI = ["non", "not", "no", "nicht", "nie", "sin", "senza", "without", "jamais", "aucun"];

// 446, collaudo it→ar→ja: le negazioni degli ALFABETI fuori dal latino non
// sono parole staccate (il giapponese non ha spazi) o non erano in lista
// (l'arabo): una traduzione FEDELE veniva respinta come «negazione persa».
// Si cercano dentro il testo compatto — solo quando l'ORIGINALE negava.
const NEGAZIONI_SENZA_SPAZI = [
  "ない", "なく", "ません", "なかった", "ぬ",
  "不", "没", "无", "非",
  "لا", "ليس", "لست", "لم", "لن", "بدون",
];

function numeriDi(testo: string): string[] {
  return testo.match(/\d+(?:[.,]\d+)?/g) ?? [];
}

/**
 * Se OGNI parola ha la maiuscola (Title Case, come «Grand Opening»), la
 * maiuscola non distingue più niente: un cartello scritto così non dichiara
 * nomi propri, e pretendere di trovarci produce falsi allarmi.
 */
function tutteConLaMaiuscola(testo: string): boolean {
  const parole = testo.split(/\s+/).filter((p) => /\p{L}/u.test(p));
  return (
    parole.length > 0 &&
    parole.every((p) => /^\p{Lu}/u.test(p.replace(/[^\p{L}\p{N}'-]/gu, "")))
  );
}

function nomiPropriDi(testo: string): string[] {
  // parola con la maiuscola che non è la prima della frase: un nome detto da qualcuno
  const parole = testo.split(/\s+/);
  const nomi: string[] = [];
  parole.forEach((p, i) => {
    // 446: l'articolo apostrofato («l'offerta») letto dall'OCR con la
    // maiuscola («I'offerta») non è un nome proprio — altrimenti il fantasma
    // «Iofferta» respinge ogni traduzione fedele di quella casella.
    if (/^[\p{Lu}]['’]/u.test(p)) return;
    const pulita = p.replace(/[^\p{L}\p{N}'-]/gu, "");
    if (i > 0 && pulita.length >= 2 && /^\p{Lu}/u.test(pulita)) {
      nomi.push(pulita);
    }
  });
  return nomi;
}

function haNegazione(testo: string): boolean {
  const parole = testo.toLowerCase().split(/[^\p{L}]+/u).filter(Boolean);
  if (parole.some((p) => NEGAZIONI.includes(p))) return true;
  const compatto = testo.toLowerCase().replace(/\s+/g, "");
  return NEGAZIONI_SENZA_SPAZI.some((n) => compatto.includes(n));
}

/**
 * Conta ciò che la traduzione ha perso rispetto all'originale: i numeri
 * (prezzi, date, quantità), le negazioni (il «non» che cambia il senso) e i
 * nomi propri. Una traduzione che perde un «non» non è più brutta: è
 * SBAGLIATA, e chi la pubblica dice il contrario di chi l'ha scritta.
 */
export function verificaFedelta(originale: string, tradotto: string): ProblemaFedelta[] {
  const problemi: ProblemaFedelta[] = [];
  const numeriOrig = numeriDi(originale);
  const numeriTrad = new Set(numeriDi(tradotto));
  for (const n of numeriOrig) {
    if (!numeriTrad.has(n)) {
      problemi.push({ tipo: "numero-mancante", valore: n });
    }
  }
  if (haNegazione(originale) && !haNegazione(tradotto)) {
    problemi.push({ tipo: "negazione-persa" });
  }
  if (!tutteConLaMaiuscola(originale)) {
    const nomiTrad = tradotto.toLowerCase();
    for (const nome of nomiPropriDi(originale)) {
      if (!nomiTrad.includes(nome.toLowerCase())) {
        problemi.push({ tipo: "nome-mancante", nome });
      }
    }
  }
  return problemi;
}

// ── L'adattamento: il testo tradotto deve STARE dove stava l'originale ───────

/**
 * La dimensione che fa stare il testo nella casella: si scende gradualmente
 * fino al minimo leggibile, e mai oltre. Restituisce anche il verdetto:
 * «entrata», «entrata stringendo» o «non entra», perché stringere è una
 * decisione che chi corregge deve sapere.
 */
export function adattaDimensione(
  testo: string,
  box: CasellaRilevata["box"],
  dimensioneBase: number,
): { dimensione: number; esito: "entra" | "stringendo" | "non-entra" } {
  // 446, collaudo it→ja: i glifi CJK (e i kana) occupano circa UN em, i
  // latini ~0,55 — la stima con un solo fattore diceva «entra» al giapponese
  // che invece sporgeva oltre il bordo dello sfondo.
  const fattura = /[\u3040-\u30FF\u3400-\u9FFF\uF900-\uFAFF\uAC00-\uD7AF]/u.test(testo) ? 1.0 : 0.55;
  const misura = (d: number) => {
    const righeDisponibili = Math.max(1, Math.floor(box.altezza / (d * 1.2)));
    const perRiga = Math.max(4, Math.floor(box.larghezza / (d * fattura)));
    // Il giapponese (e il cinese) non ha spazi: una «parola» unica lunga
    // quanto il testo sembrava sempre entrare. Lì l'unità è il carattere.
    const parole = fattura === 1.0 ? Array.from(testo) : testo.split(/\s+/).filter(Boolean);
    let righe = 1;
    let corrente = 0;
    for (const parola of parole) {
      const aggiunta = corrente === 0 ? parola.length : parola.length + 1;
      if (corrente + aggiunta > perRiga && corrente > 0) {
        righe += 1;
        corrente = parola.length;
      } else {
        corrente += aggiunta;
      }
    }
    return righe <= righeDisponibili;
  };
  if (misura(dimensioneBase)) return { dimensione: dimensioneBase, esito: "entra" };
  let d = dimensioneBase;
  while (d > MIN_DIMENSIONE) {
    d -= 1;
    if (misura(d)) return { dimensione: d, esito: "stringendo" };
  }
  return { dimensione: MIN_DIMENSIONE, esito: "non-entra" };
}

// ── La ricomposizione ────────────────────────────────────────────────────────

/**
 * Ricompone l'immagine tradotta: casella per casella. La traduzione di una
 * casella entra SOLO se esiste e se è FEDELE — nomi, numeri e negazioni
 * devono esserci tutti; altrimenti quella casella mostra l'originale, e
 l'esito lo dice con `ripiegata`. Nulla si rasterizza: ogni casella è testo
 vero, con lo stile e la posizione della scritta che sostituisce.
 */
export function ricomponi(
  rilevate: readonly CasellaRilevata[],
  traduzioni: Readonly<Record<string, string>>,
): EsitoTraduzione {
  const caselle = rilevate.map((c) => {
    const tradotto = traduzioni[c.id];
    if (tradotto === undefined || tradotto.trim().length === 0) {
      return {
        id: c.id,
        testo: c.testo,
        box: c.box,
        stile: c.stile,
        originale: c.testo,
        daRivedere: false,
        ripiegata: true,
      };
    }
    const problemi = verificaFedelta(c.testo, tradotto);
    if (problemi.length > 0) {
      // la traduzione c'era ma mente: si mostra l'originale e si dice perché
      return {
        id: c.id,
        testo: c.testo,
        box: c.box,
        stile: c.stile,
        originale: c.testo,
        daRivedere: true,
        ripiegata: false,
      };
    }
    const { dimensione, esito } = adattaDimensione(tradotto, c.box, c.stile.dimensione);
    return {
      id: c.id,
      testo: tradotto,
      box: c.box,
      stile: { ...c.stile, dimensione },
      originale: c.testo,
      daRivedere: esito === "non-entra",
      ripiegata: false,
    };
  });
  return {
    caselle,
    incompleta: caselle.some((c) => c.ripiegata),
  };
}
