import type { FasePro, Periodicita } from "./listino";

// ─────────────────────────────────────────────────────────────────────────────
// LA FASE DOVUTA — VOCE 100 (8/8): «il prezzo iniziale si applica una volta
// sola per persona — cancellazione, riattivazione, cambio email o cambio di
// periodicità non lo fanno ripartire».
//
// ── COSA C'ERA PRIMA ──
// Al checkout la fase usciva da un conteggio solo: `promo?.attiva ?
// "primi500" : "primoAnno"`. Chi disdiceva e riattivava ripartiva da 7,90
// (o da 5,90 se nel frattempo erano "rinati" posti): l'orologio dei dodici
// mesi ripartiva a ogni resurrezione dell'abbonamento, e la seconda metà
// della regola 100 semplicemente non esisteva.
//
// ── L'OROLOGIO NON RIPARTE ──
// Con una prima attivazione pagata in memoria, i dodici mesi partono da LÌ e
// non da oggi. Mensile entro i dodici mesi → `primoAnno` con i giri che
// RESTANO; annuale con storia → `rinnovo` (un giro annuale al prezzo
// iniziale sfonderebbe i dodici mesi); oltre i dodici mesi → `rinnovo`.
//
// ── D1: L'EX-PRIMI500 NON RIENTRA ──
// Con storia NON si torna mai `primi500`, nemmeno se i posti «rimasti»
// fossero pieni: la regola 101 dice che il posto è «bloccato finché
// l'abbonamento non si interrompe», e chi lo ha già usato ha usato anche il
// prezzo. Chi torna paga il prezzo del momento.
// ─────────────────────────────────────────────────────────────────────────────

export interface InputFaseDovuta {
  /** Posti a 5,90 ancora liberi, SE la promozione è leggibile. */
  postiRimasti?: number;
  periodicita: Periodicita;
  /** La prima attivazione pagata di questa persona, o `null` se non c'è. */
  primaAttivazione: Date | null;
  adesso: Date;
}

export interface FaseDovuta {
  fase: FasePro;
  /** Giri di fatturazione che restano nel primo anno. Solo con storia recente. */
  giriRimasti?: number;
}

/**
 * I mesi INTERI trascorsi fra due date, in UTC (voce 82: la stessa famiglia
 * degli orologi del contatore — niente fusi locali che accorciano un anno).
 */
export const mesiTrascorsi = (da: Date, a: Date): number => {
  let mesi =
    (a.getUTCFullYear() - da.getUTCFullYear()) * 12 +
    (a.getUTCMonth() - da.getUTCMonth());
  if (a.getUTCDate() < da.getUTCDate()) mesi -= 1;
  return Math.max(0, mesi);
};

export const faseDovuta = ({
  postiRimasti,
  periodicita,
  primaAttivazione,
  adesso,
}: InputFaseDovuta): FaseDovuta => {
  // Senza memoria: com'è oggi. Persona nuova, il posto lo decide il server.
  if (!primaAttivazione) {
    return { fase: (postiRimasti ?? 0) > 0 ? "primi500" : "primoAnno" };
  }

  const mesi = mesiTrascorsi(primaAttivazione, adesso);
  if (mesi >= 12) return { fase: "rinnovo" };
  // Cambio di periodicità con storia recente: l'annuale non riceve il prezzo
  // iniziale per un intero anno — sfonderebbe i dodici mesi già pagati.
  if (periodicita === "annuale") return { fase: "rinnovo" };
  return { fase: "primoAnno", giriRimasti: Math.max(1, 12 - mesi) };
};
