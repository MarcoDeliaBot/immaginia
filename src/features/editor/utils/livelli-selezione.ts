// ─────────────────────────────────────────────────────────────────────────────
// LA SCELTA MULTIPLA DAL PANNELLO LIVELLI (voce 225, 25/8).
//
// Prima il clic su una riga faceva sempre `setActiveObject`: due righe non si
// potevano scegliere, e una selezione multipla fatta sulla TELA non accendeva
// nessuna riga (il pannello confrontava con `getActiveObject()`, che per una
// selezione multipla è l'ActiveSelection, mai una riga).
//
// Qui c'è solo la DECISIONE — dato l'elenco delle righe, la selezione corrente
// e il gesto (clic semplice, Ctrl/Cmd, Maiusc), quale sia la selezione dopo.
// È pura e si prova senza un browser; il disegno (ActiveSelection, eventi)
// resta nel pannello. Stessa separazione di `frame-fill-run.ts` (voce 95).
//
// Le regole sono quelle che chiunque si aspetta da un elenco:
//   · clic semplice   → solo quella riga, e lì si pianta l'àncora;
//   · Ctrl/Cmd + clic → aggiunge o toglie quella riga, l'àncora si sposta lì;
//   · Maiusc + clic   → l'intervallo dall'àncora alla riga cliccata, compresi
//                       gli estremi; l'àncora NON si muove, come nei gestori
//                       di file: due Maiusc di fila allargano dallo stesso capo.
//   · Maiusc senza àncora → come un clic semplice (non c'è un capo da cui
//                       misurare, e inventarlo sorprenderebbe).
// ─────────────────────────────────────────────────────────────────────────────

export interface GestoSuiLivelli {
  /** Ctrl (o Cmd su Mac): aggiungi/togli la riga alla scelta. */
  aggiungi: boolean;
  /** Maiusc: l'intervallo dall'àncora alla riga cliccata. */
  intervallo: boolean;
}

export interface EsitoScelta<T> {
  /** La selezione dopo il gesto, nell'ordine delle righe del pannello. */
  prossimi: T[];
  /** Il capo da cui misurare il prossimo intervallo (indice di riga). */
  ancora: number | null;
}

export const scegliLivelli = <T>({
  righe,
  selezione,
  indice,
  gesto,
  ancora,
}: {
  /** Le righe del pannello, dall'alto in basso. */
  righe: readonly T[];
  /** Le righe attualmente scelte (solo quelle presenti in `righe`). */
  selezione: readonly T[];
  /** L'indice della riga cliccata dentro `righe`. */
  indice: number;
  gesto: GestoSuiLivelli;
  /** L'indice dell'ultimo clic che ha piantato un capo, se c'è. */
  ancora: number | null;
}): EsitoScelta<T> => {
  const cliccato = righe[indice];
  if (cliccato === undefined) return { prossimi: [...selezione], ancora };

  if (gesto.intervallo && ancora !== null && righe[ancora] !== undefined) {
    const da = Math.min(ancora, indice);
    const a = Math.max(ancora, indice);
    return { prossimi: righe.slice(da, a + 1), ancora };
  }

  if (gesto.aggiungi) {
    const gia = selezione.includes(cliccato);
    const prossimi = gia
      ? selezione.filter((r) => r !== cliccato)
      : righe.filter((r) => selezione.includes(r) || r === cliccato);
    return { prossimi, ancora: indice };
  }

  return { prossimi: [cliccato], ancora: indice };
};
