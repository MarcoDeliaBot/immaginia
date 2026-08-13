// ─────────────────────────────────────────────────────────────────────────────
// CRITICA STRUTTURATA — modulo puro (25/7).
//
// «Chiedo una critica»: l'autore chiede, gli altri rispondono. Non è un voto
// pubblico di bellezza — quello premia il gusto della maggioranza e punisce
// chi tenta qualcosa di diverso. Qui si risponde su **assi dichiarati** e si
// deve scrivere che cosa funziona **e** che cosa cambieresti.
//
// Le due regole che tengono in piedi tutto:
// 1. niente numeri senza parole. Un 2 su 5 senza spiegazione non insegna nulla
//    a chi lo riceve, ferisce e basta;
// 2. serve almeno un pregio. Non per gentilezza obbligata: chi è costretto a
//    trovare la cosa riuscita guarda il lavoro davvero, invece di scaricarlo.
// ─────────────────────────────────────────────────────────────────────────────

export const CRITIQUE_AXES = [
  "composizione",
  "leggibilita",
  "colore",
  "coerenza",
  "originalita",
] as const;

export type CritiqueAxis = (typeof CRITIQUE_AXES)[number];

export const AXIS_LABELS: Record<CritiqueAxis, string> = {
  composizione: "Composizione",
  leggibilita: "Leggibilità",
  colore: "Colore",
  coerenza: "Coerenza",
  originalita: "Originalità",
};

/** Che cosa si sta chiedendo: cambia il tipo di risposta utile. */
export const CRITIQUE_FOCUS = ["tutto", "leggibilita", "colore", "impatto"] as const;
export type CritiqueFocus = (typeof CRITIQUE_FOCUS)[number];

export const MIN_TEXT = 25;
export const MIN_WORDS = 5;

export interface CritiqueDraft {
  axes: Partial<Record<CritiqueAxis, number>>;
  /** Che cosa funziona già. Obbligatorio. */
  strength: string;
  /** Che cosa cambieresti, e come. Obbligatorio. */
  suggestion: string;
}

export interface Critique {
  axes: Record<CritiqueAxis, number>;
  strength: string;
  suggestion: string;
}

const words = (text: string) =>
  text
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 1);

export type CritiqueCheck =
  | { ok: true; critique: Critique }
  | { ok: false; errors: string[] };

/**
 * Accetta solo una critica che serva a qualcosa.
 * Gli errori sono frasi in italiano: vanno dritti sotto il campo giusto.
 */
export const validateCritique = (draft: CritiqueDraft): CritiqueCheck => {
  const errors: string[] = [];
  const axes = {} as Record<CritiqueAxis, number>;

  for (const axis of CRITIQUE_AXES) {
    const value = draft.axes[axis];
    if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 5) {
      errors.push(`Dai un voto da 1 a 5 a «${AXIS_LABELS[axis]}».`);
      continue;
    }
    axes[axis] = value;
  }

  const strength = draft.strength.trim();
  const suggestion = draft.suggestion.trim();

  if (strength.length < MIN_TEXT || words(strength).length < MIN_WORDS) {
    errors.push(
      "Scrivi che cosa funziona già, in una frase intera: è la parte che si ricorda.",
    );
  }
  if (suggestion.length < MIN_TEXT || words(suggestion).length < MIN_WORDS) {
    errors.push(
      "Scrivi che cosa cambieresti e come: un consiglio senza il «come» non si può applicare.",
    );
  }
  // Copiare la stessa frase nei due campi aggira la regola senza rispettarla.
  if (
    strength.length >= MIN_TEXT &&
    strength.toLowerCase() === suggestion.toLowerCase()
  ) {
    errors.push("Il pregio e il consiglio non possono essere la stessa frase.");
  }

  if (errors.length) return { ok: false, errors };
  return { ok: true, critique: { axes, strength, suggestion } };
};

/** Media dei cinque assi, arrotondata a un decimale. */
export const critiqueScore = (critique: Critique): number => {
  const values = CRITIQUE_AXES.map((axis) => critique.axes[axis]);
  return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10;
};

export interface CritiqueSummary {
  count: number;
  average: number;
  perAxis: { axis: CritiqueAxis; label: string; average: number }[];
  /** L'asse più forte e quello più debole: è lì che si impara qualcosa. */
  strongest: CritiqueAxis | null;
  weakest: CritiqueAxis | null;
  /** Quanto le opinioni concordano: 0 = ognuno dice una cosa diversa. */
  agreement: number;
  /** Con poche risposte una media non significa niente, e va detto. */
  reliable: boolean;
}

export const summarizeCritiques = (critiques: Critique[]): CritiqueSummary => {
  const count = critiques.length;
  if (!count) {
    return {
      count: 0,
      average: 0,
      perAxis: CRITIQUE_AXES.map((axis) => ({ axis, label: AXIS_LABELS[axis], average: 0 })),
      strongest: null,
      weakest: null,
      agreement: 0,
      reliable: false,
    };
  }

  const perAxis = CRITIQUE_AXES.map((axis) => {
    const values = critiques.map((critique) => critique.axes[axis]);
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    return { axis, label: AXIS_LABELS[axis], average: Math.round(average * 10) / 10 };
  });

  const overall = perAxis.reduce((sum, entry) => sum + entry.average, 0) / perAxis.length;
  const scores = critiques.map(critiqueScore);
  const mean = scores.reduce((sum, value) => sum + value, 0) / scores.length;
  const variance =
    scores.reduce((sum, value) => sum + (value - mean) ** 2, 0) / scores.length;
  // deviazione 0 → accordo pieno; 2 punti su 5 → accordo nullo
  const agreement = Math.max(0, Math.min(1, 1 - Math.sqrt(variance) / 2));

  const sorted = [...perAxis].sort((a, b) => b.average - a.average);
  return {
    count,
    average: Math.round(overall * 10) / 10,
    perAxis,
    strongest: sorted[0].axis,
    weakest: sorted[sorted.length - 1].axis,
    agreement: Math.round(agreement * 100) / 100,
    reliable: count >= 3,
  };
};

/**
 * Quanto una critica vale per la reputazione di chi l'ha scritta.
 * Non conta la lunghezza in sé: conta essere stata dichiarata utile da chi
 * l'ha ricevuta. Una critica lunghissima che nessuno ha trovato utile vale
 * meno di una breve e giusta.
 */
export const critiqueWeight = ({
  helpful,
  authorIsRecipient,
}: {
  helpful: boolean;
  authorIsRecipient: boolean;
}): number => {
  if (authorIsRecipient) return 0; // criticarsi da soli non è reputazione
  return helpful ? 1 : 0.25;
};

/**
 * Chi va avvisato quando una critica entra (voce 45): il proprietario del
 * lavoro, e **solo se la critica è stata scritta davvero**. `null` = nessuno.
 *
 * I tre esiti non sono equivalenti, e qui sta tutta la difesa dai doppioni:
 * `duplicate` è il RITENTATIVO — l'indice unico `critique_once_idx` ha
 * respinto la seconda scrittura, quindi la notifica è già partita col primo
 * tentativo e rifarla sarebbe un doppione; `unavailable` è la tabella che non
 * risponde, e non c'è nessuna critica da annunciare. Solo `ok` significa che
 * una riga nuova esiste.
 *
 * L'autocritica è già vietata dalla rotta con un 400, e `notify` la scarta a
 * sua volta: resta vietata anche qui perché è l'unico punto che si può provare
 * senza database.
 */
export const critiqueNotifyTarget = ({
  esito,
  authorId,
  ownerId,
}: {
  esito: "ok" | "duplicate" | "unavailable";
  authorId: string;
  ownerId: string;
}): string | null => (esito === "ok" && ownerId !== authorId ? ownerId : null);
