import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import { InferResponseType } from "hono";

import { client } from "@/lib/hono";
import { t } from "@/lib/i18n";
import { useState } from "react";

type ResponseType = InferResponseType<typeof client.api.subscriptions.billing["$post"], 200>;

export const useBilling = () => {
  // 151: il 409 «piano-assegnato» non è un guasto — è una risposta. Il
  // componente la legge da qui e mostra il testo suo, senza toast d'errore.
  const [pianoAssegnato, setPianoAssegnato] = useState(false);
  const mutation = useMutation<
    ResponseType,
    Error
  >({
    mutationFn: async () => {
      const response = await client.api.subscriptions.billing.$post();

      if (!response.ok) {
        if (response.status === 409) {
          setPianoAssegnato(true);
          throw new Error("piano-assegnato");
        }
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

  return { ...mutation, pianoAssegnato };
};
