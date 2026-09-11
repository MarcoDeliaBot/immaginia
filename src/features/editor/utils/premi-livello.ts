// ─────────────────────────────────────────────────────────────────────────────
// IL PRIMO PREMIO CHE SI VEDE E SI USA (voce 35, tranche 1 — incarico 230).
//
// La pagina roadmap pubblica promette «pacchetti di template sbloccati»; XP e
// livelli si calcolano dal 24/7, ma nel codice di Quest la parola «premio» non
// esisteva: nessun livello sbloccava niente. Qui nasce il pacchetto concreto:
// chi raggiunge il livello dichiarato trova quei MODELLI PRO GIÀ APERTI —
// senza pagare e senza invito.
//
// ⚠️ ZERO IMPORT DA `quest.ts`, DI PROPOSITO. La soglia qui è un numero
// scritto, e la prova unitaria (tests/premi-livello-230.test.ts) la incrocia
// con `QUEST_LEVELS` di quest.ts: se le due soglie divergono, la prova
// arrossisce. Importare quest.ts da qui, invece, porterebbe il dizionario
// `en-quest` nel pacchetto iniziale dell'editor, che di Quest non mostra
// niente — lo stesso taglio che la scheda Quest fa con `registraDizionarioExtra`.
//
// `livello` è una chiave i18n GIÀ tradotta (`quest.level.*`): chi la mostra la
// passa a `t()`. È anche ciò che rende questo file «usa en-quest» per il metro
// dei pezzi di dizionario: la copertura arriva dalla scheda Quest, che lo
// importa e registra quel pezzo.
// ─────────────────────────────────────────────────────────────────────────────

export type PacchettoPremio = {
  id: string;
  /** Chiave i18n del nome del livello (già tradotta: `quest.level.*`). */
  livello: string;
  /** Gli XP richiesti: visibili anche a chi non li ha ancora. */
  xpMinimo: number;
  /** I modelli del pacchetto, in ordine di mostra. */
  templateIds: string[];
};

export const PACCHETTI_PREMIO: readonly PacchettoPremio[] = [
  {
    id: "creatore",
    livello: "quest.level.creator",
    xpMinimo: 250,
    templateIds: [
      "builtin-mega-sale",
      "builtin-summer-fest",
      "builtin-coffee-menu",
    ],
  },
];

/** Il premio del modello per chi ha `xp` punti, o `null` se il modello non
 *  sta in nessun pacchetto. `sbloccato` è vero solo con XP BASTANTI: senza
 *  rete (xp 0) il premio non si finge. Pura: si prova senza canvas né server. */
export const premioDelModello = (
  templateId: string,
  xp: number,
): { pacchetto: PacchettoPremio; sbloccato: boolean } | null => {
  for (const pacchetto of PACCHETTI_PREMIO) {
    if (pacchetto.templateIds.includes(templateId)) {
      return { pacchetto, sbloccato: xp >= pacchetto.xpMinimo };
    }
  }
  return null;
};
