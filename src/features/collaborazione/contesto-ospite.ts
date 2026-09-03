// ─────────────────────────────────────────────────────────────────────────────
// IL CONTESTO DELL'OSPITE, LATO CLIENT (voce 248, tranche 2).
//
// L'editor carica le immagini da due punti (`navbar.tsx`, `storage/carica.ts`)
// che non sanno se chi disegna è il proprietario o un ospite. Invece di
// infilare un gettone in dieci props, la pagina dell'ospite lo dichiara qui
// una volta, e chi carica chiede l'indirizzo giusto. Non è sicurezza: il
// gettone lo verifica il server a ogni richiesta. È solo l'indirizzo.
// ─────────────────────────────────────────────────────────────────────────────

let gettone: string | null = null;

/** La pagina dell'ospite lo imposta all'ingresso e lo toglie allo smontaggio. */
export const impostaGettoneOspite = (valore: string | null): void => {
  gettone = valore;
};

export const gettoneOspite = (): string | null => gettone;

/** L'indirizzo della porta di caricamento: quella dell'ospite porta il gettone. */
export const urlCaricamento = (): string =>
  gettone ? `/api/upload?token=${encodeURIComponent(gettone)}` : "/api/upload";
