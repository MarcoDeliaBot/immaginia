"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";

import { useFailModal } from "@/features/subscriptions/store/use-fail-modal";
import { useSuccessModal } from "@/features/subscriptions/store/use-success-modal";

export const SubscriptionAlert = () => {
  const params = useSearchParams();

  const { onOpen: onOpenFail } = useFailModal();
  const { onOpen: onOpenSuccess } = useSuccessModal();

  const canceled = params.get("canceled");
  const success = params.get("success");
  // ⚠️ Il piano arriva dall'indirizzo perche' e' l'unico posto che lo sa al
  // ritorno da Stripe: la riga dell'abbonamento la scrive il webhook, che puo'
  // arrivare dopo. Se manca, il modale non nomina nessun piano invece di
  // nominarne uno a caso.
  const piano = params.get("piano");

  useEffect(() => {
    if (canceled) {
      onOpenFail();
    }

    if (success) {
      onOpenSuccess(piano);
    }
  }, [canceled, onOpenFail, success, piano, onOpenSuccess]);

  return null;
};
