import type { FontePiano, PianoRisolto } from "@/features/subscriptions/piani";

// ── NIENTE `@/db/schema` QUI DENTRO (30/7) ──
// Questo file lo legge anche il browser: lo importa `use-paywall` e, da oggi,
// l'avviso del pagamento in ritardo. Bastava una riga — `import { subscriptions }
// from "@/db/schema"` — per trascinare drizzle e il driver Postgres dentro il
// pacchetto del client, e la Dashboard finiva nel riquadro d'errore. Non un
// avviso: la pagina intera.
//
// Quindi la forma dell'abbonamento e' descritta QUI, per struttura. La riga che
// arriva dal database la soddisfa senza dover essere convertita, e il giorno che
// una colonna cambia nome il typecheck lo dice.

// Esportata (16/7): serve anche al webhook Stripe per azzerare
// deliberatamente l'accesso su customer.subscription.deleted — vedi
// subscriptions.ts, altrimenti il giorno di grazia qui sotto lascerebbe
// comunque un giorno di accesso Pro dopo una cancellazione esplicita.
export const DAY_IN_MS = 86_400_000;

// ─────────────────────────────────────────────────────────────────────────────
// L'ACCESSO SEGUE IL PAGAMENTO, NON IL CALENDARIO (30/7)
//
// ── IL DIFETTO, DETTO COM'ERA ──
// Fino a oggi questa funzione guardava **una cosa sola**: la data di fine
// periodo, più un giorno di tolleranza. Lo `status` che arriva da Stripe lo
// salvavamo e non lo leggevamo mai.
//
// Il punto è cosa fa Stripe quando un rinnovo non va a buon fine: **avanza
// comunque il periodo** e mette l'abbonamento in `past_due`. Quindi ricevevamo
// una data di fine spostata in avanti, la scrivevamo, e rispondevamo «attivo».
// **Chi non pagava teneva il Pro per tutto il periodo non pagato.**
//
// Non si vedeva perché la beta è aperta a tutti (`BETA_OPEN_ACCESS`): il
// paywall non decide ancora niente in produzione. Si sarebbe visto il giorno
// della chiusura della beta, cioè il giorno in cui contava.
//
// ── TRE STATI, NON DUE ──
// Marco, 30/7: «tre giorni di tolleranza e blocco morbido».
//
// · **attivo** — ha pagato, tutto acceso.
// · **in ritardo** — l'addebito è fallito da meno di tre giorni. Può aprire,
//   modificare e **scaricare quello che ha già fatto**; non può creare progetti
//   nuovi né usare l'AI del Pro. Una carta che rimbalza una volta non deve
//   buttare fuori qualcuno a metà lavoro: il più delle volte è una carta
//   scaduta, non una persona che se ne va.
// · **scaduto** — oltre i tre giorni, o cancellato. Come il piano gratuito.
//
// ── DA QUANDO SI CONTANO I TRE GIORNI ──
// Da `updatedAt`, che il webhook scrive **solo quando lo stato cambia
// davvero**. È deliberato: Stripe ritenta l'addebito per settimane e a ogni
// tentativo manda un altro `invoice.payment_failed`. Se rinfrescassimo la data
// a ogni tentativo, i tre giorni non scadrebbero mai — la tolleranza diventerebbe
// infinita, in silenzio.
// ─────────────────────────────────────────────────────────────────────────────

/** Quanto dura la tolleranza dopo un addebito fallito (decisione Marco 30/7). */
export const GIORNI_TOLLERANZA = 3;
export const TOLLERANZA_MS = GIORNI_TOLLERANZA * DAY_IN_MS;

export type StatoAbbonamento = "attivo" | "in-ritardo" | "scaduto";

/**
 * Gli stati Stripe in cui i soldi **non** sono arrivati.
 *
 * `incomplete` è il primo pagamento mai riuscito; `past_due` e `unpaid` sono i
 * rinnovi falliti. `canceled` non sta qui perché ha una regola sua: chi
 * cancella ha diritto al periodo che ha già pagato, e quello lo governa la data.
 */
const STATI_NON_PAGATI = new Set(["past_due", "unpaid", "incomplete"]);

/** `true` se questo stato Stripe vuol dire «i soldi non sono arrivati». */
export const eNonPagato = (stato: unknown): boolean =>
  typeof stato === "string" && STATI_NON_PAGATI.has(stato);

/** Le sole quattro cose che servono per decidere. */
export interface AbbonamentoLetto {
  priceId: string | null;
  currentPeriodEnd: Date | null;
  status: string | null;
  updatedAt: Date | null;
}

type Abbonamento = AbbonamentoLetto;

/**
 * Lo stato dell'abbonamento adesso.
 *
 * `adesso` si passa da fuori invece di leggere l'orologio qui: una funzione che
 * chiede l'ora al sistema non si può provare — il caso «esattamente al terzo
 * giorno» diventerebbe irriproducibile. È la stessa regola delle viste della
 * Dashboard (`filtraPerVista`, 29/7).
 */
export const statoAbbonamento = (
  abbonamento: Abbonamento | undefined | null,
  adesso: number = Date.now(),
): StatoAbbonamento => {
  if (!abbonamento?.priceId || !abbonamento.currentPeriodEnd) return "scaduto";

  // Il pagamento non è arrivato: da qui in poi la data di fine periodo NON
  // conta più, perché è quella che Stripe ha spostato in avanti senza incassare.
  if (eNonPagato(abbonamento.status)) {
    const dalGuasto = abbonamento.updatedAt?.getTime();
    if (dalGuasto === undefined) return "scaduto";
    return adesso - dalGuasto < TOLLERANZA_MS ? "in-ritardo" : "scaduto";
  }

  // Ha pagato (o ha cancellato ma il periodo pagato non è finito): vale la data.
  return abbonamento.currentPeriodEnd.getTime() + DAY_IN_MS > adesso
    ? "attivo"
    : "scaduto";
};

/**
 * Compatibilità: `attivo` è l'unico stato che dà accesso pieno.
 *
 * Chi deve distinguere il blocco morbido da quello netto usa
 * `statoAbbonamento`; chi vuole solo sapere «pieno accesso sì o no» resta qui.
 */
export const checkIsActive = (
  subscription: Abbonamento,
  adesso: number = Date.now(),
) => statoAbbonamento(subscription, adesso) === "attivo";

/**
 * Cosa può fare, in una forma che il client non deve reinterpretare.
 *
 * È il server a decidere: se il permesso si ricalcolasse anche di là, prima o
 * poi le due regole direbbero cose diverse — ed è già successo con le colonne
 * della Bacheca (`canMoveTo`, 25/7), dove la lezione è stata scritta.
 */
export const permessiAbbonamento = (stato: StatoAbbonamento) => ({
  stato,
  /** Accesso pieno alle funzioni Pro. */
  active: stato === "attivo",
  /** Può aprire, modificare e scaricare quello che ha già. */
  puoAprire: stato !== "scaduto",
  /** Può creare progetti nuovi e usare l'AI del Pro. */
  puoCreare: stato === "attivo",
});

/**
 * I permessi di `/api/subscriptions/current`: prima il PAGAMENTO, poi il
 * RISOLUTORE (voce 92, tranche 2).
 *
 * ── PERCHÉ ESISTE, E PERCHÉ NON BASTAVA `permessiAbbonamento` ──
 * La rotta leggeva SOLO la riga `subscription`: a beta chiusa rispondeva
 * «scaduto» a chi era entrato durante la beta, e il client — 17 superfici che
 * bevono da qui — chiudeva AI, template Pro ed editor, mentre `/account`
 * scriveva «Piano Gratis». Il server lo sapeva (`risolviPiano` conserva il Pro
 * alla coorte betaStorico dal 16/8); il client no. La promessa era nel server,
 * non nel browser.
 *
 * ── L'ORDINE DEI RAMI È LA DECISIONE ──
 *  · `attivo` — ha pagato, e la fonte è Stripe: non serve il risolutore.
 *  · stato non attivo ma piano non gratis — una ragione DUREVOLE mantiene le
 *    funzioni aperte: beta storica, ma anche assegnato (D1: UNA regola per
 *    ogni fonte non gratis — un secondo risolutore per `/current` ricreerebbe
 *    i due conti divergenti che `abbonamento.ts` esiste per uccidere).
 *  · altrimenti — nessuna ragione: vale lo stato del pagamento, e la fonte è
 *    «nessuna».
 *
 * La `fonte` esce nell'API perché la scheda del piano su /account ne ha
 * bisogno per NON mandare un beta storico sul portale Stripe che non ha.
 */
export const permessiCorrenti = (
  stato: StatoAbbonamento,
  risolto: Pick<PianoRisolto, "piano" | "fonte">,
): ReturnType<typeof permessiAbbonamento> & { fonte: FontePiano } => {
  if (stato === "attivo") {
    return { ...permessiAbbonamento("attivo"), fonte: "stripe" };
  }
  if (risolto.piano !== "gratis") {
    return { ...permessiAbbonamento("attivo"), fonte: risolto.fonte };
  }
  return { ...permessiAbbonamento(stato), fonte: "nessuna" };
};
