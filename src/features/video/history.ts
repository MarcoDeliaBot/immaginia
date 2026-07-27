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
  return {
    past: past.length > HISTORY_LIMIT ? past.slice(past.length - HISTORY_LIMIT) : past,
    present: next,
    future: [],
    lastKey: coalesceKey,
  };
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
