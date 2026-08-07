// ─────────────────────────────────────────────────────────────────────────────
// QUANTE IMMAGINI GENERATE SI TENGONO (voce 58, 7/8) — la regola, e basta.
//
// ── PERCHE' UN FILE A PARTE ──
// La decisione di Marco e' «le ultime 100, senza scadenza». Detta cosi' sembra
// una costante, ma la parte che puo' sbagliare non e' il numero: e' **quali**
// righe escono quando ne entra una nuova, e che cosa succede nei casi storti —
// due immagini con lo stesso istante, un elenco gia' oltre il tetto perche' il
// tetto e' stato abbassato, un tetto a zero. Quella parte qui e' pura: niente
// database, niente rete, niente storage. Si prova con un array.
//
// ── PERCHE' NON UNA SCADENZA A TEMPO ──
// Un tetto sul NUMERO si applica nel momento in cui si scrive, e non ha bisogno
// di nessun lavoro notturno che passi a cancellare. Una scadenza a tempo sì — e
// un lavoro programmato che cancella file di altri e' esattamente la cosa che
// non si vuole scrivere per prima. Con il tetto, la potatura avviene sempre
// mentre qualcuno sta guardando il risultato della propria azione.
//
// ⚠️ IL TETTO NON E' IL LIMITE DI SPAZIO. Lo spazio ha gia' il suo conteggio in
// `lib/server/spazio.ts` e le immagini generate ci rientrano come ogni altro
// file. Questo tetto e' una promessa fatta su /prezzi («le ultime 100»), non
// una difesa della bolletta: sono due limiti diversi e si applicano entrambi.
// ─────────────────────────────────────────────────────────────────────────────

/** Le ultime che si tengono per chi ha il Pro. Decisione di Marco, 7/8/2026. */
export const TETTO_IMMAGINI_PRO = 100;

/** Il minimo indispensabile per decidere: la chiave e quando e' nata. */
export type ImmagineTenuta = {
  chiave: string;
  createdAt: Date | string | number;
};

const istante = (v: ImmagineTenuta["createdAt"]): number => {
  const n = v instanceof Date ? v.getTime() : new Date(v).getTime();
  // Una data illeggibile non deve far sparire un'immagine per prima: la si
  // tratta come vecchissima **solo** se non si puo' ordinare, e il caso e'
  // segnalato dal chiamante che la trova in coda. `NaN` in un confronto
  // restituisce sempre `false`, quindi senza questa riga l'ordinamento
  // diventerebbe indeterminato — e un ordinamento indeterminato su una lista
  // che poi si CANCELLA e' il modo piu' rapido di perdere il file sbagliato.
  return Number.isFinite(n) ? n : 0;
};

/**
 * Quali chiavi vanno cancellate perche' l'elenco stia dentro `tetto`.
 *
 * Si tengono le **piu' recenti**. Restituisce le altre, dalla piu' vecchia:
 * l'ordine conta per chi legge un registro, non per la cancellazione.
 *
 * ⚠️ A parita' di istante decide la **chiave**, in ordine decrescente. Non e'
 * pignoleria: le chiavi contengono `Date.now()`, quindi due immagini generate
 * nello stesso millisecondo sono possibili — e senza un secondo criterio
 * `sort` non garantisce quale delle due sopravvive. Un risultato che cambia
 * fra due esecuzioni identiche, su una funzione che cancella, e' un difetto
 * che si manifesta una volta su mille e non si riproduce mai.
 */
export const daPotare = (
  immagini: readonly ImmagineTenuta[],
  tetto: number = TETTO_IMMAGINI_PRO,
): string[] => {
  const limite = Math.max(0, Math.floor(tetto));
  if (immagini.length <= limite) return [];
  const ordinate = [...immagini].sort((a, b) => {
    const d = istante(b.createdAt) - istante(a.createdAt);
    return d !== 0 ? d : (a.chiave < b.chiave ? 1 : a.chiave > b.chiave ? -1 : 0);
  });
  return ordinate.slice(limite).map((i) => i.chiave).reverse();
};
