// ─────────────────────────────────────────────────────────────────────────────
// I PEZZI DI DIZIONARIO FUORI DAL PACCHETTO INIZIALE (4/8, voce 32).
//
// `en.ts` è il fallback SINCRONO di `t()`: non si può caricare pigramente, e
// ogni chiave che vive lì la pagano tutte le pagine. Le chiavi di una superficie
// che l'editor non mostra mai non hanno motivo di stare lì.
//
// Vivono in un modulo che la loro superficie importa, e che si registra qui
// all'esecuzione. Nessun `import()` dinamico, quindi **nessun istante senza
// testo**: quando la superficie è sullo schermo, le sue stringhe ci sono già.
// ─────────────────────────────────────────────────────────────────────────────
const pezzi: Record<string, string>[] = [];

/** Registra un pezzo di dizionario inglese. Lo chiama la superficie che lo usa. */
export const registraDizionarioExtra = (pezzo: Record<string, string>): void => {
  if (!pezzi.includes(pezzo)) pezzi.push(pezzo);
};

/** Il testo inglese di una chiave che non sta in `en.ts`, se è stata registrata. */
export const testoExtra = (chiave: string): string | undefined => {
  for (const p of pezzi) {
    const t = p[chiave];
    if (t !== undefined) return t;
  }
  return undefined;
};

