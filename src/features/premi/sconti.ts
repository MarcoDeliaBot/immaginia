// ─────────────────────────────────────────────────────────────────────────────
// CHE SCONTO ARRIVA ALLA CASSA (blocchi L5-L6, 8/8)
//
// `/prezzi` promette due cose diverse, e sono davvero due:
//
//   · «**Hai un codice sconto?** Si inserisce alla cassa, prima di pagare» —
//     un campo dove digitare un codice, che oggi **non esiste**: la sessione di
//     pagamento non lo chiede, quindi chi arriva con un codice in mano non ha
//     dove metterlo.
//   · «**Porta un amico**: tu ricevi un credito quando la sua prima mensilità
//     viene incassata» — questo esiste dal 30/7, e diventa un buono applicato
//     automaticamente.
//
// ── ⚠️ E STRIPE NON PERMETTE TUTTE E DUE INSIEME ─────────────────────────────
// Su una sessione di pagamento `allow_promotion_codes` e `discounts` si
// **escludono**: o si offre il campo, o si applica un buono. Non è una nostra
// scelta di prodotto, è un vincolo della piattaforma — ma la conseguenza per
// chi paga è nostra, quindi la decisione sta qui, scritta, invece di essere
// sparsa in una `if` dentro la rotta.
//
// ── LA REGOLA, E PERCHÉ È QUESTA ─────────────────────────────────────────────
// Vince il **premio già maturato**, quando c'è. Un mese di Pro regalato vale
// 7,90 €; un codice promozionale tipico vale una frazione di quello. Offrire il
// campo a chi ha già dei mesi in cassa vorrebbe dire chiedergli di rinunciare
// al di più per il di meno — e per giunta senza dirglielo, perché alla cassa
// vedrebbe solo un campo vuoto.
//
// ⚠️ **E l'annuale non prende mai il premio in mesi.** Un buono al 100% copre
// **la prima fattura**: sul mensile è un mese, com'è giusto; sull'annuale è un
// ANNO INTERO regalato per un invito, e il tetto dichiarato nei premi (12 mesi)
// diventerebbe fino a dodici anni di Pro. La regola esisteva già dall'8/8 ma
// viveva dentro la rotta, dove `server-only` impediva a qualunque prova di
// importarla: qui è una funzione pura con le sue unitarie. I mesi **non si
// bruciano**, restano contati e valgono al primo rinnovo mensile.
//
// Corollario che rende la regola anche generosa: proprio perché sull'annuale il
// premio non si applica, chi sceglie l'anno **il campo del codice ce l'ha**.
// ─────────────────────────────────────────────────────────────────────────────

import type { Periodicita } from "@/features/prezzi/listino";

/** Che cosa succede alla cassa. Uno dei due, mai tutti e due. */
export type ScontoAllaCassa =
  /** Si applica il buono dei mesi maturati. Niente campo: Stripe lo vieta. */
  | { tipo: "premio"; mesi: number }
  /** Si offre il campo dove digitare un codice promozionale. */
  | { tipo: "campo" };

export interface DatiCassa {
  /** Mesi già maturati da inviti e segnalazioni, col tetto già applicato. */
  mesiMaturati: number;
  periodicita: Periodicita;
}

/**
 * Decide che cosa mostrare alla cassa.
 *
 * ⚠️ Il valore di ritorno è **esclusivo**: chi lo usa non deve mai passare a
 * Stripe sia `discounts` sia `allow_promotion_codes`. La sessione verrebbe
 * rifiutata, cioè un pagamento che non si apre.
 */
export const scontoAllaCassa = ({
  mesiMaturati,
  periodicita,
}: DatiCassa): ScontoAllaCassa => {
  // Un numero storto (negativo, virgola, NaN) non deve produrre un buono
  // strano: produce nessun buono, e il campo resta.
  const mesi = Number.isFinite(mesiMaturati) ? Math.floor(mesiMaturati) : 0;
  if (mesi > 0 && periodicita === "mensile") return { tipo: "premio", mesi };
  return { tipo: "campo" };
};

/** Vero se alla cassa va offerto il campo per digitare un codice. */
export const offreIlCampo = (s: ScontoAllaCassa): boolean => s.tipo === "campo";

// ─────────────────────────────────────────────────────────────────────────────
// LO SCONTO DELL'INVITO ALL'ANNUALE (voce 95, decisa da Marco il 28/8)
//
// Le regole, come le ha dette Marco:
//   · lo sconto va all'INVITATO (chi invita ha gia' i suoi mesi: 1 per amico
//     pagante, fino a 12);
//   · vale SOLO sull'annuale: chi paga il mensile non prende nessuno sconto —
//     «attenzione: se paga il mensile non ci sono sconti aggiuntivi»;
//   · sono 2 mesi extra gratis, cioe' il 20% della prima fattura annuale
//     (l'annuale vale 10 mensilita', quindi 2 mesi = 2/10 = 20%);
//   · lo sconto vale se l'amico si abbona entro un mese dall'iscrizione;
//   · massimo 5 amici al mese per codice invitante;
//   · uno sconto per persona, mai sommato ad altri (e la scelta di chi gira
//     la cassa resta: il premio in mesi maturati vince, perche' e' al 100%).
// ─────────────────────────────────────────────────────────────────────────────

/** Quanto toglie il coupon sull'annuale: 2 mesi gratis = 20% della fattura. */
export const SCONTO_INVITO_PERCENTUALE = 20;
/** Quanti amici al mese possono usare il codice di una persona. */
export const TETTO_INVITI_AL_MESE = 5;
/** Quanti giorni dall'iscrizione lo sconto dell'invito resta valido. */
export const GIORNI_VALIDITA_INVITO = 30;

export interface DatiInvito {
  periodicita: Periodicita;
  /** L'amico ha collegato il codice di chi l'ha invitato. */
  haUso: boolean;
  /** Giorni dall'iscrizione dell'amico. */
  iscrittoDaGiorni: number;
  /** Quante volte il codice di chi invita ha gia' scontato questo mese. */
  scontiGiaUsatiQuestoMese: number;
}

export type DecisioneInvito = { tipo: "sconto" } | { tipo: "niente" };

/**
 * Decide se la cassa annuale applica lo sconto dell'invito.
 *
 * Ogni condizione che manca produce «niente», mai un errore: un regalo
 * mancato non deve mai bloccare un pagamento.
 */
export const scontoInvitoAnnuale = ({
  periodicita,
  haUso,
  iscrittoDaGiorni,
  scontiGiaUsatiQuestoMese,
}: DatiInvito): DecisioneInvito => {
  if (periodicita !== "annuale") return { tipo: "niente" };
  if (!haUso) return { tipo: "niente" };
  if (!(iscrittoDaGiorni >= 0) || iscrittoDaGiorni > GIORNI_VALIDITA_INVITO) {
    return { tipo: "niente" };
  }
  if (scontiGiaUsatiQuestoMese >= TETTO_INVITI_AL_MESE) return { tipo: "niente" };
  return { tipo: "sconto" };
};
