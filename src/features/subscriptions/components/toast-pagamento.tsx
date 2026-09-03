"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IL TOAST DEL PAGAMENTO (richiesta di Marco): il cliente sa sempre in che
// stato è il suo abbonamento, senza andare a cercarlo.
//
// ── LE TRE REGOLE ──
// 1. SILENZIO = TUTTO OK: lo stato «attivo» non produce nessun toast.
// 2. UNA VOLTA PER SESSIONE: chi lo chiude non viene martellato — il segno
//    sta in sessionStorage e il piano tornato «attivo» lo cancella.
// 3. INFORMAZIONE, NON CANCELLO: il cancello vero è il server (che già blocca
//    le rotte); qui arriva solo la notizia, con il colore giusto.
//
// ── COSA NON FA ──
// Lo stato NON si ricalcola: arriva dal server via `useGetSubscription`
// (lo stesso gancio del paywall). E «scaduto» senza `priceId` è chi non ha
// MAI avuto un piano: il gratuito non deve sentirsi dire «piano scaduto» —
// il rosso è per chi il piano ce l'aveva e l'ha perso.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect } from "react";
import { toast } from "sonner";

import { useGetSubscription } from "@/features/subscriptions/api/use-get-subscription";
import { GIORNI_TOLLERANZA } from "@/features/subscriptions/lib";
import { useI18n } from "@/lib/i18n";

const CHIAVE_SESSIONE = "immaginia.toast-pagamento.visto";

export type TipoToast = "in-ritardo" | "scaduto" | null;

/** La decisione, pura e provata: quale toast (se c'è) per questo stato. */
export const decidiToast = (
  stato: string | undefined,
  priceId: unknown,
  giaMostrato: boolean,
): TipoToast => {
  if (giaMostrato) return null;
  if (stato === "in-ritardo") return "in-ritardo";
  if (stato === "scaduto" && typeof priceId === "string" && priceId) return "scaduto";
  return null;
};

export const ToastPagamento = () => {
  const { t } = useI18n();
  const { data } = useGetSubscription();
  const dati = data as
    | { stato?: string; priceId?: string }
    | undefined;

  useEffect(() => {
    const stato = dati?.stato;
    if (!stato) return; // carico (o ospite senza dati): tace
    if (stato === "attivo") {
      // il piano è tornato in piedi: il segno esce — se il pagamento fallirà
      // di nuovo in QUESTA sessione, la persona riceve la notizia di nuovo.
      sessionStorage.removeItem(CHIAVE_SESSIONE);
      return;
    }
    if (sessionStorage.getItem(CHIAVE_SESSIONE) === "1") return;
    const tipo = decidiToast(stato, dati?.priceId, false);
    if (!tipo) return;
    sessionStorage.setItem(CHIAVE_SESSIONE, "1");
    if (tipo === "in-ritardo") {
      toast.warning(t("billing.late.title"), {
        description: t("billing.late.body", { n: String(GIORNI_TOLLERANZA) }),
        duration: 10_000,
      });
    } else {
      toast.error(t("billing.expired.toast"), { duration: 10_000 });
    }
  }, [dati?.stato, dati?.priceId, t]);

  return null;
};
