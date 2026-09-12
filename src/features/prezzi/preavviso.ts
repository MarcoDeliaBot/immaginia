import type { FasePro, Periodicita, Piano } from "./listino";
import { fasciaDaPriceIdIn, type Ambiente } from "./listino-prezzi";
import { mesiTrascorsi } from "./fase-dovuta";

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
/**
 * VOCE 100 (lettera 260): la DATA VERA dell'aumento per una persona.
 *
 * Il vecchio codice usava `currentPeriodEnd` — la fine del periodo corrente —
 * che per un mensile primoAnno è il rinnovo del mese: direbbe «dal mese
 * prossimo paghi 8,90» già al primo mese. La data vera è `primaAttivazione`
 * + 12 mesi (la stessa legge del checkout, `mesiTrascorsi` in UTC).
 * Per l'annuale: un giro = dodici mesi, quindi la data è la fine del periodo.
 */
export const dataDelRincaro = (
  fascia: { piano: Piano; periodicita: Periodicita; fase: FasePro },
  primaAttivazione: Date | null,
  currentPeriodEnd: Date,
): Date | null => {
  if (fascia.piano !== "pro" || fascia.fase !== "primoAnno") return null;
  if (fascia.periodicita === "annuale") return currentPeriodEnd;
  if (!primaAttivazione) return currentPeriodEnd;
  // mensile: prima attivazione + 12 mesi (UTC)
  return new Date(
    Date.UTC(
      primaAttivazione.getUTCFullYear() + 1,
      primaAttivazione.getUTCMonth(),
      primaAttivazione.getUTCDate(),
    ),
  );
};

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
  quando: Date,
  adesso: Date = new Date(),
): PreavvisoAumento | null => {
  if (!aumentoInArrivo(fascia)) return null;

  const attuale = CENTESIMI[fascia.periodicita][fascia.fase] ?? 0;
  const prossimo = CENTESIMI[fascia.periodicita].rinnovo ?? 0;
  if (!attuale || !prossimo || prossimo <= attuale) return null;

  const msGiorno = 86_400_000;
  const giorni = Math.ceil(
    (quando.getTime() - adesso.getTime()) / msGiorno,
  );

  return {
    attuale,
    prossimo,
    quando,
    giorni,
    dovuto: giorni <= 30 && giorni >= 0,
  };
};

/**
 * Il preavviso partendo dalla RIGA di abbonamento — cioè la domanda di
 * `/subscriptions/current` (voce 102, lettera 222).
 *
 * ⚠️ Il file nasceva apposta separato da `listino-prezzi` (il commento in
 * testa): il preavviso dipende dalla FASCIA, non da Stripe. Questo ponte
 * però parte da una riga che contiene un `priceId`, e la fascia la legge
 * `fasciaDaPriceIdIn` — lettura pura dall'ambiente, nessun contatto con
 * Stripe. Due casi tornano `null` senza lanciare:
 *   · riga assente o senza priceId/periodo: nulla da dire;
 *   · priceId sconosciuto (le righe vecchie del prezzo unico, prima degli
 *     otto): non è un aumento in arrivo — e dire «nessun aumento» a chi ha
 *     una riga che non sappiamo leggere è il verso prudente, perché quei
 *     prezzi non sono stati toccati.
 */
export const preavvisoDellaRiga = (
  env: Ambiente,
  riga: { priceId: string | null; currentPeriodEnd: Date | string | null },
  adesso: Date = new Date(),
  primaAttivazione: Date | null = null,
): PreavvisoAumento | null => {
  if (!riga?.priceId || !riga.currentPeriodEnd) return null;
  const fascia = fasciaDaPriceIdIn(env, riga.priceId);
  if (!fascia) return null;
  const quando = dataDelRincaro(
    fascia,
    primaAttivazione,
    new Date(riga.currentPeriodEnd),
  );
  if (!quando) return null;
  return preavvisoAumento(fascia, quando, adesso);
};
