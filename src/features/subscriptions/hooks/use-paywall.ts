import { useSubscriptionModal } from "@/features/subscriptions/store/use-subscription-modal";
import { useGetSubscription } from "@/features/subscriptions/api/use-get-subscription";
import type { StatoAbbonamento } from "@/features/subscriptions/lib";

// ─────────────────────────────────────────────────────────────────────────────
// IL BLOCCO MORBIDO (30/7 — decisione di Marco: «tre giorni di tolleranza e
// blocco morbido»).
//
// Fino a oggi c'erano due stati: dentro o fuori. Adesso ce n'è uno in mezzo —
// **in ritardo** — e serve a una cosa precisa: chi ha la carta scaduta non deve
// trovarsi sbattuto fuori a metà lavoro. Può aprire, modificare e **scaricare**
// quello che ha già fatto; non può cominciarne di nuovi né usare l'AI del Pro.
//
// ── I PERMESSI ARRIVANO DAL SERVER, QUI NON SI RICALCOLANO ──
// `puoAprire` e `puoCreare` li decide `permessiAbbonamento` lato server. Qui si
// leggono e basta. Se li ricalcolassimo anche di qua, prima o poi le due regole
// direbbero cose diverse — ed è esattamente il difetto che la Bacheca aveva
// evitato apposta col `canMoveTo` (25/7).
//
// ── PERCHÉ `shouldBlock` RESTA COM'ERA ──
// Lo usano sei superfici (AI, template Pro, account…) e tutte intendono «pieno
// accesso». Cambiargli significato sotto i piedi vorrebbe dire rileggere sei
// chiamate sperando di non sbagliarne una. Il blocco morbido si chiede con
// `puoAprire`, che è un nome nuovo: chi non lo conosce continua a comportarsi
// come prima, che è il modo giusto di aggiungere uno stato a un semaforo.
// ─────────────────────────────────────────────────────────────────────────────
export const usePaywall = () => {
  const {
    data: subscription,
    isLoading: isLoadingSubscription,
  } = useGetSubscription();

  const subscriptionModal = useSubscriptionModal();

  const dati = subscription as
    | { active?: boolean; stato?: StatoAbbonamento; puoAprire?: boolean; puoCreare?: boolean; beta?: boolean }
    | undefined;

  const shouldBlock = isLoadingSubscription || !dati?.active;
  const stato: StatoAbbonamento = dati?.stato ?? (dati?.active ? "attivo" : "scaduto");

  return {
    isLoading: isLoadingSubscription,
    shouldBlock,
    /** «attivo» · «in-ritardo» · «scaduto» — per chi deve distinguere. */
    stato,
    /** Vero mentre il pagamento è in ritardo ma la tolleranza non è finita. */
    inRitardo: stato === "in-ritardo",
    /** Può riprendere e scaricare il lavoro già fatto. */
    puoAprire: dati?.puoAprire ?? false,
    /** Può creare progetti nuovi e usare l'AI del Pro. */
    puoCreare: dati?.puoCreare ?? false,
    /**
     * Vero quando l'«attivo» viene dalla beta aperta. ⚠️ Finché la beta è
     * aperta il server lo dice a CHIUNQUE, pagante compreso: da solo non
     * distingue chi paga. Chi deve distinguerlo lo incrocia col piano delle
     * quote (`useQuotaAi`), come fa la scheda del piano su /account.
     */
    beta: dati?.beta === true,
    triggerPaywall: () => {
      subscriptionModal.onOpen();
    },
  };
};
