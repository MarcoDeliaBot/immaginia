import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/hono";
import { t } from "@/lib/i18n";

type ResponseType = InferResponseType<typeof client.api.subscriptions.checkout["$post"], 200>;
type RequestType = InferRequestType<typeof client.api.subscriptions.checkout["$post"]>["json"];

// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ DALL'8/8 IL CHECKOUT VUOLE SAPERE COSA SI COMPRA (blocco 4).
//
// Prima era una POST vuota: c'era un prezzo solo, quindi non c'era niente da
// dire. Con tre piani e due periodicità la scelta va sul filo — ma **solo la
// scelta**: `piano` e `periodicita`, mai un identificativo di prezzo, mai una
// cifra, mai la fascia. La fascia (primi 500 / primo anno / rinnovo) la conta
// il server: chiederla al browser vorrebbe dire regalare la tariffa di lancio a
// chiunque sappia scrivere una parola in una richiesta.
//
// Il tipo arriva dalla rotta, quindi se un giorno il server accettasse altro
// questi tre pulsanti smetterebbero di compilare — che è il modo in cui il
// progetto evita le chiamate rimaste indietro.
// ─────────────────────────────────────────────────────────────────────────────
export const useCheckout = () => {
  const mutation = useMutation<
    ResponseType,
    Error,
    RequestType
  >({
    mutationFn: async (json) => {
      const response = await client.api.subscriptions.checkout.$post({ json });

      if (!response.ok) {
        throw new Error("Failed to create session");
      }

      return await response.json();
    },
    onSuccess: ({ data }) => {
      window.location.href = data;
    },
    onError: () => {
      toast.error(t("toast.sessionFailed"));
    },
  });

  return mutation;
};
