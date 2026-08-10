// ─────────────────────────────────────────────────────────────────────────────
// L'INTERRUTTORE DELL'AI E IL TETTO DI SPESA (blocco L9, 9/8)
//
// La quota per piano (voce 88) protegge da **una persona** che consuma troppo.
// Non protegge da noi: un difetto che rilancia una generazione in ciclo, una
// campagna che porta mille iscritti in un'ora, un modello che cambia prezzo.
// In tutti e tre i casi la quota per piano è rispettata da ognuno e il conto
// totale è comunque fuori controllo, perché il limite è per testa e le teste
// non sono limitate.
//
// Servono due cose, e sono diverse:
//
//   · **un tetto complessivo**, che si spegne da solo quando il mese ha
//     consumato più di quanto avevamo deciso di spendere;
//   · **un interruttore a mano**, perché quando qualcosa va storto alle tre di
//     notte non si aspetta che un numero arrivi a una soglia: si spegne.
//
// ── ⚠️ SPENTO NON VUOL DIRE ROTTO ──
// Quando l'AI è spenta le sue funzioni devono dire **che sono spente e perché**,
// non fallire. Un errore generico manda la gente a riprovare, a scrivere
// all'assistenza e a pensare che il prodotto sia guasto; una frase chiara la
// manda a fare altro e a tornare domani. È la stessa distinzione già scritta
// per il paywall a piani spenti: un vicolo cieco che dice di esserlo.
// ─────────────────────────────────────────────────────────────────────────────

/** Le chiavi in `app_setting`. Stringhe, perché quella tabella tiene stringhe. */
export const CHIAVE_AI_SPENTA = "ai.spenta";
export const CHIAVE_AI_TETTO = "ai.tettoMese";

/**
 * Il tetto complessivo predefinito, in operazioni al mese.
 *
 * ⚠️ **Da dove viene**: `features/premi/premi.ts` dichiara che un mese di
 * abbonamento costa a noi ~2,20 € di AI, cioè circa mezzo centesimo a
 * operazione. **20.000 operazioni ≈ 100 € al mese**: è una cifra che si può
 * perdere senza che sia un disastro, ed è alta abbastanza da non scattare per
 * un mese andato bene. Non è un numero sacro — si cambia dal pannello, che è
 * esattamente perché il pannello esiste.
 */
export const TETTO_AI_PREDEFINITO = 20_000;

export type StatoAi =
  | { acceso: true }
  | { acceso: false; motivo: "spenta-a-mano" }
  | { acceso: false; motivo: "tetto-raggiunto"; consumo: number; tetto: number };

export interface LettureAi {
  /** L'interruttore a mano, come sta scritto in `app_setting`. */
  /**
   * ⚠️ IL BLOCCO D'EMERGENZA, e non è una quota.
   *
   * Resta separato dalle quote contrattuali (decisione di Marco, 10/8):
   * quelle dicono che cosa abbiamo venduto, questo dice «fermo tutto»
   * davanti a un guasto o a un abuso. Ed è per questo che viene letto **per
   * primo**: se un giorno il conto del consumo tornasse zero il tetto direbbe
   * «acceso», e l'unica cosa che deve continuare a valere è la decisione che
   * ha preso una persona.
   */
  spenta: string | undefined;
  /** Il tetto, come sta scritto in `app_setting`. Vuoto = quello predefinito. */
  tetto: string | undefined;
  /** Quante operazioni care ha consumato **tutto il prodotto** questo mese. */
  consumoGlobale: number;
  /**
   * Le operazioni **gia' vendute** agli abbonati attivi, da sommare alla base.
   *
   * Si deriva dagli abbonamenti attivi (`lib/server/abbonati-attivi.ts`), non
   * si accumula: rinnovi, cambi di piano, disdette e rimborsi la muovono da
   * soli. Assente o storta = zero, cioe' la sola base gratuita.
   */
  vendute?: number;
}

/** Legge un numero da una stringa di configurazione. Storto = predefinito. */
/**
 * Le operazioni vendute agli abbonati attivi, ripulite.
 *
 * ⚠️ Un numero storto vale **zero**, non «tanto»: un `NaN` sommato al tetto lo
 * renderebbe `NaN`, e `consumo >= NaN` e' `false` — cioe' l'AI resterebbe accesa
 * per sempre, oltre qualunque spesa, senza un errore da nessuna parte.
 */
const venduteValide = (n: number | undefined): number =>
  typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;

export const tettoDa = (grezzo: string | undefined): number => {
  const n = Number((grezzo ?? "").trim());
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : TETTO_AI_PREDEFINITO;
};

/**
 * L'AI è accesa?
 *
 * ⚠️ **L'interruttore a mano viene PRIMA del tetto**, e l'ordine conta: se un
 * giorno il conto del consumo smettesse di funzionare e tornasse zero, il tetto
 * direbbe «acceso» — e l'unica cosa che deve continuare a valere in quel caso è
 * la decisione presa da una persona.
 *
 * ⚠️ **E un tetto raggiunto non si sblocca da solo abbassando il consumo**: il
 * consumo di un mese non scende mai. Riparte il primo del mese, oppure si alza
 * il tetto dal pannello — che è una decisione, e va presa da qualcuno.
 */
export const statoAi = ({
  spenta,
  tetto,
  consumoGlobale,
  vendute,
}: LettureAi): StatoAi => {
  if ((spenta ?? "").trim() === "1") return { acceso: false, motivo: "spenta-a-mano" };
  // ── ⚠️ IL TETTO E' LA BASE GRATUITA PIU' QUELLO CHE ABBIAMO VENDUTO (10/8) ──
  // I 20.000 erano il tetto di TUTTO il prodotto, e il Pro ne vende 400 a
  // testa: al cinquantesimo Pro saturo l'AI si spegneva per tutti, compresi
  // quelli che avevano appena pagato. Adesso ogni abbonato attivo porta con
  // se' le operazioni che gli sono state vendute.
  const limite = tettoDa(tetto) + venduteValide(vendute);
  // Un conto rotto (negativo, non numerico) vale zero: spegnere tutto per un
  // dato che non sappiamo leggere sarebbe far pagare a tutti un problema
  // nostro. Il verso è lo stesso della quota per piano.
  const consumo = Number.isFinite(consumoGlobale) ? Math.max(0, Math.floor(consumoGlobale)) : 0;
  if (consumo >= limite) {
    return { acceso: false, motivo: "tetto-raggiunto", consumo, tetto: limite };
  }
  return { acceso: true };
};

/** Da 0 a 100: quanto del tetto complessivo è già stato consumato. */
export const percentualeTetto = (consumoGlobale: number, tetto: string | undefined): number => {
  const limite = tettoDa(tetto);
  const consumo = Number.isFinite(consumoGlobale) ? Math.max(0, consumoGlobale) : 0;
  return Math.min(100, Math.round((consumo / limite) * 100));
};
