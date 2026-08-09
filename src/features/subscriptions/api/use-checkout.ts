import { useMutation } from "@tanstack/react-query";

import type { Periodicita, Piano } from "@/features/prezzi/listino";

/** Quello che i pulsanti sanno: quale piano e ogni quanto. Niente altro. */
type Scelta = { piano: Piano; periodicita: Periodicita };

// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ DALL'8/8 QUESTO NON APRE PIÙ STRIPE: PORTA ALLA SCHERMATA D'ORDINE.
//
// ── PERCHÉ ──
// L'art. 51 comma 2 del Codice del Consumo pretende che, **direttamente prima**
// del pulsante che conclude l'acquisto, il cliente veda quattro cose e
// riconosca espressamente che l'ordine comporta l'obbligo di pagare. La
// sanzione è la più dura del sistema: se manca, **il consumatore non è
// vincolato dal contratto**. E l'art. 51 comma 8 pretende una spunta separata,
// mai prespuntata, per far partire il servizio dentro i 14 giorni di recesso.
//
// Niente di tutto questo può stare sulla pagina di Stripe: lì il testo che si
// può aggiungere è decorativo, non registra un consenso e non torna indietro.
// Quindi fra il clic e Stripe adesso c'è una nostra schermata.
//
// ── PERCHÉ IL CAMBIO È QUI E NON NEI PULSANTI ──
// I pulsanti che portano all'acquisto sono **quattro**, in tre file: il
// paywall, la pagina Account e le due barre laterali. Passano tutti da questo
// imbuto. Cambiando qui, il consenso li copre tutti e quattro con una modifica
// sola — e `subscription-modal.tsx`, che un'altra sessione ha appena riscritto
// per intero, **non si tocca**: zero righe, zero conflitti, e i suoi cancelli
// restano verdi per costruzione. Uno di quei cancelli pretende la stringa
// letterale `periodicita: periodo` dentro il modale: riscrivere lì la chiamata
// lo avrebbe fatto diventare rosso pur migliorando il codice.
//
// ⚠️ Il tipo NON si deriva più dalla rotta con `InferRequestType`: la rotta
// adesso vuole anche le due spunte, che i pulsanti non hanno e non devono
// avere. Le raccoglie la schermata, ed è lei a chiamare l'API.
// ─────────────────────────────────────────────────────────────────────────────
export const useCheckout = () => {
  const mutation = useMutation<Scelta, Error, Scelta>({
    // Nessuna chiamata di rete: la decisione di comprare non è ancora un
    // ordine. Si porta la persona dove l'ordine si può fare per davvero.
    mutationFn: async (scelta) => scelta,
    onSuccess: ({ piano, periodicita }) => {
      const q = new URLSearchParams({ piano, periodicita });
      window.location.href = `/acquista?${q.toString()}`;
    },
  });

  return mutation;
};
