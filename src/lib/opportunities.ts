// ─────────────────────────────────────────────────────────────────────────────
// DISPONIBILITÀ E OPPORTUNITÀ — modulo puro (25/7).
//
// Chi pubblica una richiesta («mi serve una locandina per un concerto») deve
// trovare persone adatte; chi crea deve poter dire quando è disponibile senza
// che il silenzio venga scambiato per rifiuto.
//
// Due decisioni volute:
// · **niente prezzi qui.** Pagamenti e contratti sono una scelta commerciale
//   che Marco non ha ancora preso (roadmap): un abbozzo di marketplace fatto
//   di nascosto sarebbe la cosa più difficile da smontare dopo;
// · **ogni abbinamento si spiega.** Un elenco ordinato da un numero misterioso
//   viene percepito come favoritismo — e spesso lo è.
// ─────────────────────────────────────────────────────────────────────────────

import type { ReputationLevel } from "@/lib/reputation";

export const AVAILABILITY = ["disponibile", "su_richiesta", "non_disponibile"] as const;
export type Availability = (typeof AVAILABILITY)[number];

export const AVAILABILITY_LABELS: Record<Availability, string> = {
  disponibile: "Disponibile",
  su_richiesta: "Su richiesta",
  non_disponibile: "Non disponibile",
};

export const isAvailability = (value: unknown): value is Availability =>
  AVAILABILITY.includes(String(value) as Availability);

export interface CreatorProfile {
  userId: string;
  handle: string | null;
  skills: string[];
  availability: Availability;
  reputationScore: number;
  reputationLevel: ReputationLevel;
  /** Giorni dall'ultimo accesso: chi è sparito da mesi non va proposto. */
  lastActiveDays: number;
}

export interface Brief {
  id: string;
  title: string;
  skills: string[];
  /** Giorni disponibili per consegnare. Serve solo a dirlo chiaramente. */
  deadlineDays: number;
}

export interface Match {
  profile: CreatorProfile;
  score: number;
  /** Perché è stato proposto, in italiano. */
  reasons: string[];
  /** Perché NON è stato proposto: si dice, non si nasconde. */
  excludedReason?: string;
}

const normalize = (skill: string) => skill.trim().toLowerCase();

/** Competenze in comune fra richiesta e profilo. */
export const sharedSkills = (brief: Brief, profile: CreatorProfile): string[] => {
  const wanted = new Set(brief.skills.map(normalize));
  return profile.skills.filter((skill) => wanted.has(normalize(skill)));
};

/**
 * Punteggio 0–100: metà competenze, un terzo reputazione, il resto presenza
 * recente. La disponibilità non è un peso — è un cancello: chi ha detto di non
 * essere disponibile non si propone, punto.
 */
export const matchBrief = (brief: Brief, profile: CreatorProfile): Match => {
  if (profile.availability === "non_disponibile") {
    return {
      profile,
      score: 0,
      reasons: [],
      excludedReason: "Ha dichiarato di non essere disponibile.",
    };
  }
  if (profile.lastActiveDays > 60) {
    return {
      profile,
      score: 0,
      reasons: [],
      excludedReason: "Non accede da più di due mesi.",
    };
  }

  const shared = sharedSkills(brief, profile);
  if (!shared.length) {
    return {
      profile,
      score: 0,
      reasons: [],
      excludedReason: "Nessuna competenza in comune con la richiesta.",
    };
  }

  const reasons: string[] = [];

  const skillScore = (shared.length / Math.max(1, brief.skills.length)) * 50;
  reasons.push(
    shared.length === brief.skills.length
      ? `Copre tutte le competenze richieste (${shared.join(", ")}).`
      : `Competenze in comune: ${shared.join(", ")}.`,
  );

  const reputationScore = (Math.min(100, Math.max(0, profile.reputationScore)) / 100) * 30;
  reasons.push(
    profile.reputationLevel === "nuovo"
      ? "Profilo nuovo: poca storia alle spalle, non è un difetto."
      : `Reputazione ${profile.reputationScore}/100, costruita su fatti verificati.`,
  );

  // Presenza recente: chi c'è risponde. Decade nel giro di un mese.
  const freshness = Math.max(0, 1 - profile.lastActiveDays / 30) * 20;
  if (profile.lastActiveDays <= 7) reasons.push("Attivo negli ultimi giorni.");

  if (profile.availability === "su_richiesta") {
    reasons.push("Disponibile su richiesta: conviene scrivere prima.");
  }

  return {
    profile,
    score: Math.round(skillScore + reputationScore + freshness),
    reasons,
  };
};

/**
 * Gli abbinamenti buoni, dal migliore. A parità di punteggio passa avanti chi
 * ha meno storia: un profilo nuovo che sa fare quel lavoro non deve restare
 * invisibile solo perché è arrivato dopo — è la stessa regola che MUSA applica
 * ai creatori emergenti.
 */
export const rankMatches = (brief: Brief, profiles: CreatorProfile[]): Match[] =>
  profiles
    .map((profile) => matchBrief(brief, profile))
    .filter((match) => !match.excludedReason)
    .sort(
      (a, b) =>
        b.score - a.score || a.profile.reputationScore - b.profile.reputationScore,
    );

/** Le competenze suggerite: elenco chiuso, così i profili restano confrontabili. */
export const SKILLS = [
  "loghi",
  "locandine",
  "social",
  "presentazioni",
  "illustrazione",
  "fotoritocco",
  "tipografia",
  "packaging",
  "video",
  "infografiche",
] as const;

export type Skill = (typeof SKILLS)[number];

export const isSkill = (value: unknown): value is Skill =>
  SKILLS.includes(String(value) as Skill);

/** Ripulisce le competenze scelte: solo quelle note, senza doppioni, max 6. */
export const cleanSkills = (values: unknown): Skill[] => {
  if (!Array.isArray(values)) return [];
  const seen = new Set<Skill>();
  for (const value of values) {
    const skill = String(value).trim().toLowerCase();
    if (isSkill(skill)) seen.add(skill);
    if (seen.size >= 6) break;
  }
  return [...seen];
};
