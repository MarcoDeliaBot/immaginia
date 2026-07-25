// ─────────────────────────────────────────────────────────────────────────────
// REPUTAZIONE — modulo puro (25/7).
//
// La reputazione qui NON è popolarità. I like misurano quante persone sono
// passate di lì; la reputazione deve dire se di una persona ci si può fidare
// per lavorarci insieme. Perciò conta solo ciò che qualcun altro ha
// confermato: critiche dichiarate utili da chi le ha ricevute, progetti
// approvati da un revisore, lavori pubblicati, impegni rispettati.
//
// Tre principi, e sono il motivo per cui il punteggio è fatto così:
// · ogni fonte ha un tetto — nessuna si può coltivare all'infinito;
// · chi è appena arrivato non è «poco affidabile», è «senza dati»: sono due
//   cose diverse e il numero da solo non le distingue, per questo c'è
//   `evidence`;
// · ogni punto ha una riga che spiega da dove viene. Un punteggio che non si
//   può spiegare non si può nemmeno contestare.
// ─────────────────────────────────────────────────────────────────────────────

export interface ReputationInput {
  /** Critiche scritte ad altri e dichiarate utili da chi le ha ricevute. */
  helpfulCritiques: number;
  /** Critiche scritte in totale (le non utili valgono molto meno). */
  totalCritiques: number;
  /** Progetti portati fino ad «approvato» da un revisore diverso dall'autore. */
  approvedProjects: number;
  /** Lavori pubblicati in galleria. */
  publishedDesigns: number;
  /** Volte in cui altri hanno usato un proprio lavoro come modello. */
  remixesReceived: number;
  /** Livello raggiunto in Quest (1–…): apprendimento dimostrato. */
  questLevel: number;
  /** Segnalazioni confermate dalla moderazione: pesano, e devono pesare. */
  upheldReports: number;
  /** Giorni dall'iscrizione: serve solo a capire se i dati bastano. */
  accountAgeDays: number;
}

export interface ReputationEntry {
  label: string;
  points: number;
  /** Perché quei punti, in una riga leggibile. */
  why: string;
}

export const REPUTATION_LEVELS = [
  "nuovo",
  "affidabile",
  "riconosciuto",
  "riferimento",
] as const;
export type ReputationLevel = (typeof REPUTATION_LEVELS)[number];

export const LEVEL_LABELS: Record<ReputationLevel, string> = {
  nuovo: "Nuovo",
  affidabile: "Affidabile",
  riconosciuto: "Riconosciuto",
  riferimento: "Punto di riferimento",
};

export interface Reputation {
  score: number;
  level: ReputationLevel;
  breakdown: ReputationEntry[];
  /** Quanto materiale c'è dietro il numero, da 0 a 1. */
  evidence: number;
  /** Sotto questa soglia il punteggio non va mostrato come un giudizio. */
  enoughData: boolean;
}

const clamp = (value: number, max: number) => Math.min(Math.max(0, value), max);

/** I tetti: la somma delle voci positive fa 100. */
const CAPS = {
  critiche: 30,
  approvazioni: 25,
  pubblicati: 15,
  remix: 15,
  quest: 15,
} as const;

export const computeReputation = (input: ReputationInput): Reputation => {
  const breakdown: ReputationEntry[] = [];

  // ── Critiche utili ──
  // Le critiche non dichiarate utili valgono un quarto: scriverne cento a caso
  // non deve portare più lontano che scriverne dieci giuste.
  const unhelpful = Math.max(0, input.totalCritiques - input.helpfulCritiques);
  const critiquePoints = clamp(
    input.helpfulCritiques * 3 + unhelpful * 0.75,
    CAPS.critiche,
  );
  breakdown.push({
    label: "Critiche utili ad altri",
    points: Math.round(critiquePoints * 10) / 10,
    why: `${input.helpfulCritiques} dichiarate utili su ${input.totalCritiques} scritte (massimo ${CAPS.critiche}).`,
  });

  // ── Progetti approvati ──
  // Vale perché l'approvazione la dà un'altra persona: è il fatto più difficile
  // da fabbricare da soli.
  const approvedPoints = clamp(input.approvedProjects * 5, CAPS.approvazioni);
  breakdown.push({
    label: "Progetti approvati in revisione",
    points: approvedPoints,
    why: `${input.approvedProjects} progetti approvati da un revisore (massimo ${CAPS.approvazioni}).`,
  });

  // ── Lavori pubblicati ──
  const publishedPoints = clamp(input.publishedDesigns * 1.5, CAPS.pubblicati);
  breakdown.push({
    label: "Lavori pubblicati",
    points: Math.round(publishedPoints * 10) / 10,
    why: `${input.publishedDesigns} pubblicati in galleria (massimo ${CAPS.pubblicati}).`,
  });

  // ── Remix ricevuti ──
  const remixPoints = clamp(input.remixesReceived * 2, CAPS.remix);
  breakdown.push({
    label: "Lavori usati come modello",
    points: remixPoints,
    why: `${input.remixesReceived} volte usati da altri come punto di partenza (massimo ${CAPS.remix}).`,
  });

  // ── Quest ──
  const questPoints = clamp(input.questLevel * 2.5, CAPS.quest);
  breakdown.push({
    label: "Percorso di apprendimento",
    points: Math.round(questPoints * 10) / 10,
    why: `Livello ${input.questLevel} in Quest (massimo ${CAPS.quest}).`,
  });

  // ── Penalità ──
  // Non è un tetto: una segnalazione confermata deve poter cancellare mesi di
  // punteggio, altrimenti non è una penalità, è un fastidio.
  const penalty = input.upheldReports * 20;
  if (penalty > 0) {
    breakdown.push({
      label: "Segnalazioni confermate",
      points: -penalty,
      why: `${input.upheldReports} segnalazioni confermate dalla moderazione.`,
    });
  }

  const raw = breakdown.reduce((sum, entry) => sum + entry.points, 0);
  const score = Math.max(0, Math.min(100, Math.round(raw)));

  // ── Quanti dati ci sono davvero dietro ──
  const facts =
    input.helpfulCritiques +
    input.approvedProjects +
    input.publishedDesigns +
    input.remixesReceived;
  const evidence = Math.min(1, facts / 10) * (input.accountAgeDays >= 7 ? 1 : 0.5);

  return {
    score,
    level: levelFor(score, evidence),
    breakdown,
    evidence: Math.round(evidence * 100) / 100,
    enoughData: evidence >= 0.3,
  };
};

/**
 * Il livello non dipende solo dal punteggio: senza abbastanza fatti dietro si
 * resta «Nuovo». Un punteggio alto costruito in due giorni non è reputazione.
 */
export const levelFor = (score: number, evidence: number): ReputationLevel => {
  if (evidence < 0.3) return "nuovo";
  if (score >= 75) return "riferimento";
  if (score >= 45) return "riconosciuto";
  if (score >= 20) return "affidabile";
  return "nuovo";
};

/** Una riga onesta da mostrare accanto al numero. */
export const reputationNote = (reputation: Reputation): string =>
  reputation.enoughData
    ? `${LEVEL_LABELS[reputation.level]} · ${reputation.score}/100, calcolato su fatti verificati.`
    : "Ancora pochi dati per un giudizio: il punteggio cresce con critiche utili, progetti approvati e lavori pubblicati.";
