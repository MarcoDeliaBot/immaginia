import type { FasePro, Periodicita, Piano } from "./listino";

// ─────────────────────────────────────────────────────────────────────────────
// IL PREAVVISO DELL'AUMENTO — VOCE 102, 17/8
//
// La regola: almeno 30 giorni prima del primo aumento e prima di ogni rinnovo
// annuale, il prezzo va mostrato tre volte (checkout, /account, email).
//
// ── PERCHÉ UN FILE PURO SEPARATO DA PASSAGGIO-FASCIA ──
// Il passaggio-fascia ha bisogno dei Price ID di Stripe per programmare il
// rincaro; il preavviso no. Il preavviso risponde a «questo cliente vedrà un
// aumento?», che dipende dalla FASCIA, non dalla configurazione di Stripe.
// Se legasse il preavviso ai Price ID, un ambiente di prova senza Stripe
// mostrerebbe «nessun aumento» a chi invece lo avrà — la bugia peggiore.
// ─────────────────────────────────────────────────────────────────────────────

export interface PreavvisoAumento {
  /** Il prezzo attuale, in centesimi al giro di fatturazione. */
  readonly attuale: number;
  /** Il prezzo dopo l'aumento, in centesimi (letto dal listino). */
  readonly prossimo: number;
  /** Quando l'aumento scatterà: la fine del periodo corrente. */
  readonly quando: Date;
  /** Quanti giorni mancano all'aumento. */
  readonly giorni: number;
  /** Se il preavviso è già dovuto (≤ 30 giorni). */
  readonly dovuto: boolean;
}

/** I prezzi del listino per fascia e periodicità, in centesimi. */
const CENTESIMI: Record<Periodicita, Partial<Record<FasePro, number>>> = {
  mensile: { primi500: 590, primoAnno: 790, rinnovo: 890 },
  annuale: { primi500: 5900, primoAnno: 7900, rinnovo: 8900 },
};

/**
 * Se c'è un aumento in arrivo per questa fascia. È la domanda del preavviso,
// non quella di Stripe.
 */
export const aumentoInArrivo = (fascia: {
  piano: Piano;
  fase: FasePro;
}): boolean =>
  fascia.piano === "pro" && fascia.fase === "primoAnno";

/**
 * Il preavviso completo. `null` quando non c'è aumento (primi 500, Ultra,
 * o già al rinnovo). Il prezzo «prossimo» è quello del listino, non quello
 * di Stripe: le due cose devono coincidere, e se non coincidono è il
 * passaggio-fascia a dover essere rosso, non il preavviso a tacere.
 */
export const preavvisoAumento = (
  fascia: { piano: Piano; periodicita: Periodicita; fase: FasePro },
  scadenzaCorrente: Date,
  adesso: Date = new Date(),
): PreavvisoAumento | null => {
  if (!aumentoInArrivo(fascia)) return null;

  const attuale = CENTESIMI[fascia.periodicita][fascia.fase] ?? 0;
  const prossimo = CENTESIMI[fascia.periodicita].rinnovo ?? 0;
  if (!attuale || !prossimo || prossimo <= attuale) return null;

  const msGiorno = 86_400_000;
  const giorni = Math.ceil(
    (scadenzaCorrente.getTime() - adesso.getTime()) / msGiorno,
  );

  return {
    attuale,
    prossimo,
    quando: scadenzaCorrente,
    giorni,
    dovuto: giorni <= 30 && giorni >= 0,
  };
};
