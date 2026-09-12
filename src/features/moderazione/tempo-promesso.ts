// ─────────────────────────────────────────────────────────────────────────────
// IL TEMPO PROMESSO (voce 163 tranche 2, lettera 271).
//
// Marco, 17/8: «al momento rispondiamo la mattina». Una promessa non scritta
// da nessuna parte è un modo di non averla mai fatta: qui diventa una
// costante UNA, che la coda della console usa per l'avviso e che il testo
// pubblico (voce 162, 36 lingue: Gemello 1) leggerà dallo stesso posto.
//
// D1: «rispondiamo la mattina» = entro 24 ore dalla segnalazione, contate
// alla LETTURA — niente email, niente trigger, niente cron.
//
// ⚠️ Niente import dal server: questo file è la regola pura, importabile
// anche dal testo pubblico.
// ─────────────────────────────────────────────────────────────────────────────

/** Le ore entro cui una segnalazione aperta riceve risposta. */
export const TEMPO_PROMESSO_ORE = 24;

export interface Attesa {
  /** Quante ore (intero, troncato per difetto) la cosa aspetta. */
  ore: number;
  /** Vero quando l'attesa raggiunge o supera il tempo promesso. */
  inRitardo: boolean;
}

/** Quanto aspetta una cosa nata a `createdAt`, letta ad `adesso`. */
export const attesaDi = (
  createdAt: string | Date,
  adesso: Date = new Date(),
): Attesa => {
  const nascita = typeof createdAt === "string" ? new Date(createdAt) : createdAt;
  const ore = Math.max(
    0,
    Math.floor((adesso.getTime() - nascita.getTime()) / 3_600_000),
  );
  return { ore, inRitardo: ore >= TEMPO_PROMESSO_ORE };
};

/** Dal più vecchio: chi aspetta da più tempo sta in cima. */
export const ordinaPerEta = <T extends { attesaOre: number }>(righe: T[]): T[] =>
  [...righe].sort((a, b) => b.attesaOre - a.attesaOre);
