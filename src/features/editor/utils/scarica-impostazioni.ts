// VOCE 297 (incarico 242): le impostazioni del pannello Scarica che
// sopravvivono alla chiusura, e la scelta delle pagine. Puro: le funzioni di
// lettura/scrittura prendono i dati per parametro (il localStorage tocca solo
// `scrivi`), ogni campo è validato — un JSON rotto torna ai default.

export const CHIAVE_IMPOSTAZIONI = "immaginia.export.pannello";

export interface ImpostazioniScarica {
  scheda: "digitale" | "stampa";
  dimensione: number;
  qualita: number;
  stampa: boolean;
  segni: boolean;
  trasparente: boolean;
  comprimi: boolean;
  separati: boolean;
}

export const DEFAULT: ImpostazioniScarica = {
  scheda: "digitale",
  dimensione: 1,
  qualita: 0.92,
  stampa: false,
  segni: false,
  trasparente: false,
  comprimi: false,
  separati: false,
};

const fra = (v: unknown, difetto: number, ammessi?: readonly number[]): number =>
  typeof v === "number" && Number.isFinite(v) && (!ammessi || ammessi.includes(v)) ? v : difetto;

const siNo = (v: unknown): boolean => v === true;

/** Legge un corpo JSON (o null) e torna alle impostazioni validate. */
export const leggiImpostazioniScarica = (json: string | null): ImpostazioniScarica => {
  if (!json) return { ...DEFAULT };
  try {
    const corpo = JSON.parse(json) as Record<string, unknown>;
    return {
      scheda: corpo.scheda === "stampa" ? "stampa" : "digitale",
      dimensione: fra(corpo.dimensione, 1, [1, 2, 3]),
      // la qualità è quella del cursore del pannello: i valori fuori lista
      // (9, -1, "ciao") tornano al default
      qualita: fra(corpo.qualita, DEFAULT.qualita, [0.5, 0.7, 0.92, 1]),
      stampa: siNo(corpo.stampa),
      segni: siNo(corpo.segni),
      trasparente: siNo(corpo.trasparente),
      comprimi: siNo(corpo.comprimi),
      separati: siNo(corpo.separati),
    };
  } catch {
    return { ...DEFAULT };
  }
};

export const leggiImpostazioniLocali = (): ImpostazioniScarica => {
  try {
    return leggiImpostazioniScarica(localStorage.getItem(CHIAVE_IMPOSTAZIONI));
  } catch {
    return { ...DEFAULT };
  }
};

/** Scrittura validata: solo i campi noti, niente roba iniettata. */
export const scriviImpostazioniScarica = (stato: ImpostazioniScarica): void => {
  try {
    localStorage.setItem(
      CHIAVE_IMPOSTAZIONI,
      JSON.stringify(leggiImpostazioniScarica(JSON.stringify(stato))),
    );
  } catch {
    /* storage pieno o assente: la preferenza muore, il download no */
  }
};

/** Le pagine da esportare. "tutte" → [] (il contratto di `filtraPagine`:
 *  vuoto = tutte). "corrente" → la pagina sul foglio. "personalizza" → le
 *  scelte valide, deduplicate e in ordine crescente. */
export const pagineScelte = (
  modo: "tutte" | "corrente" | "personalizza",
  corrente: number,
  scelte: readonly number[],
  totale: number,
): number[] => {
  if (modo === "corrente") return [corrente];
  if (modo !== "personalizza") return [];
  const nelRange = scelte.filter((n) => Number.isFinite(n) && n >= 1 && n <= totale);
  return [...new Set(nelRange)].sort((a, b) => a - b);
};

// ── IL CANCELLO DI CASA (voce 297): un solo aiutante per tutte le voci Pro ──
// L'idioma del PSD del pannello (106): chi non ha `puoAprire` non scarica —
// la riga apre l'invito all'upgrade e chiude il pannello. Puro e con le
// spie: da free `azione` NON parte, da Pro parte e basta.
export const eseguiProtetto = <T,>(
  puoAprire: boolean,
  azione: () => T,
  invito: () => void,
): T | undefined => {
  if (!puoAprire) {
    invito();
    return undefined;
  }
  return azione();
};
