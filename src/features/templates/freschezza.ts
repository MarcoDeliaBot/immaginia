// ─────────────────────────────────────────────────────────────────────────────
// «E NE NASCONO OGNI GIORNO» — LA FRASE SI MISURA (voce 33, 7/8)
//
// ── PERCHÉ ESISTE ──
// Su `/immaginia-vs-canva` c'è scritto «Decine, e ne nascono ogni giorno».
// ⚠️ NON è sulla home: la prima stesura di questo modulo lo dava per scontato,
// e la sua prova l'ha smentito. È la pagina che confronta noi e Canva — dove
// una riga gonfiata costa di più, perché quella pagina regge proprio perché
// ammette dove perdiamo. Marco ha deciso il
// 4/8 che **la frase resta**: non è una bugia, è un impegno legato alla voce 9
// (il flusso n8n). «Appena sarà pronto sforneremo ogni giorno nuovi modelli.»
//
// Ma un impegno che nessuno misura è indistinguibile da una bugia — e fino a
// oggi non c'era **nessun modo** di sapere se fosse mantenuto: il catalogo non
// esponeva le date, e la sitemap scriveva `now` su tutto. La frase non era né
// vera né falsa: era invisibile. Questo modulo la rende **verificabile**, che è
// l'unica forma in cui una promessa si può difendere.
//
// ⚠️ NON GIUDICA, MISURA. Non decide se la frase vada tolta — quella decisione
// è di Marco e l'ha già presa. Dice da quanti giorni non nasce un modello, e
// lascia che sia chi legge a fare qualcosa. È la stessa distinzione dei gate
// della roadmap: «non verificano che l'ordine sia GIUSTO, la priorità è un
// giudizio e un giudizio non si mette in un cancello».
// ─────────────────────────────────────────────────────────────────────────────

/** Oltre questi giorni senza un modello nuovo, la frase pubblica non regge. */
export const GIORNI_PROMESSA = 2;

/**
 * Sopra questa soglia non è più «siamo indietro»: è che la fabbrica **è
 * ferma**, e va detto con parole diverse. Due settimane è il punto in cui una
 * persona che torna sul sito nota da sola che il catalogo è lo stesso.
 */
export const GIORNI_FERMA = 14;

export type StatoPromessa = "mantenuta" | "in-ritardo" | "ferma" | "sconosciuta";

export interface Freschezza {
  stato: StatoPromessa;
  /** Da quanti giorni non nasce un modello. `null` se non lo sappiamo. */
  giorni: number | null;
  /** Quanti modelli hanno una data vera (i built-in non ce l'hanno). */
  conData: number;
  /** Il totale, built-in compresi. */
  totale: number;
}

/**
 * Quanto è vecchio il modello più recente.
 *
 * Pura: prende le date e l'istante, non legge il database e non chiama
 * l'orologio. Così la soglia si prova senza aspettare due giorni — la stessa
 * ragione per cui le soglie dell'attesa sulle immagini prendono `adesso` come
 * argomento (voce 55).
 */
export const freschezzaModelli = (
  date: readonly (string | null | undefined)[],
  adesso: number = Date.now(),
): Freschezza => {
  const valide = date
    .map((d) => (d ? Date.parse(d) : NaN))
    .filter((n) => Number.isFinite(n));

  if (!valide.length) {
    // ⚠️ «Sconosciuta» e non «ferma»: senza date non sappiamo, e dire «la
    // fabbrica è ferma» quando non lo sappiamo sarebbe inventare un guasto.
    // È lo stesso criterio del piano risolto quando il database non risponde.
    return { stato: "sconosciuta", giorni: null, conData: 0, totale: date.length };
  }

  const piuRecente = Math.max(...valide);
  // Verso il basso: un modello nato dodici ore fa è «di oggi», non «di ieri».
  const giorni = Math.floor((adesso - piuRecente) / 86_400_000);

  const stato: StatoPromessa =
    giorni >= GIORNI_FERMA ? "ferma" : giorni > GIORNI_PROMESSA ? "in-ritardo" : "mantenuta";

  return { stato, giorni, conData: valide.length, totale: date.length };
};

/** La frase da mostrare a Marco nel pannello. Corta: la legge di sfuggita. */
export const spiegaFreschezza = (f: Freschezza): string => {
  if (f.stato === "sconosciuta") {
    return "Nessun modello ha una data: non si può dire se la promessa sia mantenuta.";
  }
  const g = f.giorni ?? 0;
  const quando = g === 0 ? "oggi" : g === 1 ? "ieri" : `${g} giorni fa`;
  if (f.stato === "mantenuta") return `Ultimo modello ${quando}. Il confronto con Canva può dire «ne nascono ogni giorno».`;
  if (f.stato === "in-ritardo") {
    return `Ultimo modello ${quando}. Il confronto con Canva promette «ogni giorno»: la fabbrica è indietro.`;
  }
  return `Ultimo modello ${quando}. La fabbrica è FERMA, e il confronto con Canva continua a promettere «ogni giorno».`;
};
