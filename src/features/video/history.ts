// ─────────────────────────────────────────────────────────────────────────────
// ANNULLA E RIPETI SUL DOCUMENTO (28/7).
//
// Lo Studio Video non aveva alcuna cronologia: ogni azione era definitiva.
// Qui la cronologia è sul DOCUMENTO, non sull'interfaccia — il progetto è
// serializzabile, quindi uno stato è una fotografia completa e ripristinarlo
// non può lasciare l'editor a metà.
//
// ── LA LEZIONE GIÀ PAGATA NELL'EDITOR GRAFICO (CLAUDE.md) ──
// «Undo/Redo deve eliminare il ramo futuro dopo una nuova modifica, deduplicare
// gli snapshot e limitare la memoria.» Le stesse tre regole valgono qui, e per
// le stesse ragioni: senza la prima si "ripete" un'azione che l'utente ha
// abbandonato; senza la seconda un trascinamento di due secondi riempie la
// cronologia di stati identici e annullare non annulla niente di visibile;
// senza la terza un progetto lungo mangia memoria finché la scheda muore.
// ─────────────────────────────────────────────────────────────────────────────

import type { VideoProject } from "./types";

/** Quanti passi indietro si possono fare. Oltre, i più vecchi cadono. */
export const HISTORY_LIMIT = 60;

// ──────────────────────────────────────────────────────────────────────────────────
// E UN SECONDO TETTO, IN BYTE (15/8, voce 6).
//
// ── PERCHE' SESSANTA PASSI NON BASTANO PIU' COME LIMITE ──
// Fino al 15/8 un'istantanea conteneva i soli TESTI: il documento nasceva con
// una lista di clip VUOTA, scritta a mano. Adesso contiene anche le clip, coi
// loro ritagli e keyframe, e il costo di UN passo dipende da quanto e' grande
// il montaggio. Sessanta passi di un progetto leggero sono niente; sessanta
// passi di un progetto pesante sono decine di megabyte in una scheda.
//
// ── I NUMERI SONO MISURATI, NON STIMATI ──
// Su questa stessa serializzazione (documentoDa piu' serialize):
//     documento vuoto                        112 B
//     una clip senza keyframe                364 B
//     un keyframe                           79,5 B
//     un testo                               286 B
//   · 5 clip, 3 testi                      2.796 B → 61 istantanee ≈  0,17 MB
//   · 30 clip × 8 keyframe, 20 testi      37.290 B → 61 istantanee ≈  2,27 MB
//   · 100 clip × 20 keyframe, 20 testi   201.520 B → 61 istantanee ≈ 12,29 MB
//
// ── DA DOVE VIENE IL TETTO ──
// 8 MB e' l'unico valore, fra quelli misurati, che lascia INTATTO ogni progetto
// plausibile e morde solo quello pesante: il caso medio sta a 2,27 MB e tiene
// tutti e sessanta i passi; il pesante viene tagliato intorno al quarantesimo,
// che e' ancora una cronologia vera. Un tetto a 4 MB avrebbe accorciato anche
// il medio; uno a 16 MB non avrebbe protetto una scheda su un telefono.
//
// ── PERCHE' ANCHE UN PAVIMENTO ──
// Un tetto in byte da solo, su un progetto enorme, lascerebbe due passi: una
// cronologia che non annulla e' peggio di nessuna cronologia, perche' il
// pulsante c'e' e non fa quello che promette. Sotto HISTORY_MIN_PASSI non si
// scende — il costo resta comunque limitato a quel numero di istantanee.
//
// ⚠️ BASTA MISURARE ALLA SCRITTURA. Annulla e Ripeti non creano stringhe: le
// spostano fra passato, presente e futuro. L'insieme e' lo stesso, permutato,
// quindi il peso totale dopo qualunque sequenza e' quello dell'ultima scrittura
// — che e' il punto in cui il tetto viene applicato.
// ──────────────────────────────────────────────────────────────────────────────────
export const HISTORY_BYTE_MAX = 8_000_000;

/** Sotto questo numero di passi il tetto in byte non taglia piu'. */
export const HISTORY_MIN_PASSI = 10;

export interface HistoryState {
  past: string[];
  present: string;
  future: string[];
  /**
   * Quale gesto ha prodotto lo stato corrente.
   *
   * Serve a NON fondere un gesto dentro l'azione precedente. Senza, il primo
   * movimento di un trascinamento sostituiva il passo «testo aggiunto», e
   * «Annulla» cancellava il testo invece di riportarlo dov'era — difetto
   * trovato dalla prova in browser, non dai tipi.
   */
  lastKey?: string;
}

const serialize = (p: VideoProject): string =>
  JSON.stringify({ ...p, updatedAt: 0 });

export const initHistory = (project: VideoProject): HistoryState => ({
  past: [],
  present: serialize(project),
  future: [],
});

/**
 * Registra un nuovo stato.
 *
 * `coalesceKey` serve al trascinamento: mentre il mouse si muove arrivano
 * decine di stati al secondo, e ognuno come passo separato renderebbe
 * «annulla» inutile — servirebbero quaranta pressioni per tornare indietro di
 * un movimento solo.
 *
 * Ma la fusione vale SOLO fra stati dello STESSO gesto: la chiave lo dice. Il
 * primo movimento di un trascinamento trova una chiave diversa da quella del
 * passo precedente, quindi si accoda e crea il punto di ritorno; dal secondo in
 * poi sostituisce. Senza la chiave il trascinamento inghiottiva l'azione prima
 * di sé, e annullare faceva sparire il testo invece di rimetterlo a posto.
 */
export const pushHistory = (
  state: HistoryState,
  project: VideoProject,
  coalesceKey?: string,
): HistoryState => {
  const next = serialize(project);
  // Stato identico: non è successo niente di annullabile.
  if (next === state.present) return state;

  if (coalesceKey && state.lastKey === coalesceKey && state.past.length) {
    return { ...state, present: next, future: [] };
  }
  const past = [...state.past, state.present];
  // Il ramo futuro muore appena si fa qualcosa di nuovo: ripetere un'azione
  // che appartiene a una storia abbandonata produce un risultato che l'utente
  // non ha mai chiesto.
  const perNumero =
    past.length > HISTORY_LIMIT ? past.slice(past.length - HISTORY_LIMIT) : past;
  return {
    // I due tetti in fila: prima quello in passi, che e' il piu' vecchio e non
    // e' cambiato, poi quello in byte.
    past: sottoIlTetto(perNumero, next),
    present: next,
    future: [],
    lastKey: coalesceKey,
  };
};

/** Quanto pesa la cronologia intera, in byte di stringa. */
export const peso = (s: HistoryState): number => {
  let n = s.present.length;
  for (const x of s.past) n += x.length;
  for (const x of s.future) n += x.length;
  return n;
};

/**
 * Toglie le istantanee piu' VECCHIE finche' il peso non rientra.
 *
 * Dalla parte vecchia e non da quella nuova: togliere dal fondo farebbe
 * saltare Annulla indietro di dieci gesti senza dirlo.
 */
const sottoIlTetto = (past: string[], present: string): string[] => {
  let n = present.length;
  for (const x of past) n += x.length;
  let da = 0;
  while (n > HISTORY_BYTE_MAX && past.length - da > HISTORY_MIN_PASSI) {
    n -= past[da].length;
    da++;
  }
  return da ? past.slice(da) : past;
};

export const canUndo = (s: HistoryState): boolean => s.past.length > 0;
export const canRedo = (s: HistoryState): boolean => s.future.length > 0;

export const undo = (
  s: HistoryState,
): { state: HistoryState; project: VideoProject } | null => {
  if (!s.past.length) return null;
  const present = s.past[s.past.length - 1];
  const state: HistoryState = {
    past: s.past.slice(0, -1),
    present,
    future: [s.present, ...s.future],
    lastKey: undefined,
  };
  return { state, project: JSON.parse(present) as VideoProject };
};

export const redo = (
  s: HistoryState,
): { state: HistoryState; project: VideoProject } | null => {
  if (!s.future.length) return null;
  const present = s.future[0];
  const state: HistoryState = {
    past: [...s.past, s.present],
    present,
    future: s.future.slice(1),
    lastKey: undefined,
  };
  return { state, project: JSON.parse(present) as VideoProject };
};
