import { toast } from "sonner";
import { InferRequestType, InferResponseType } from "hono";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { client } from "@/lib/hono";
import { t } from "@/lib/i18n";
import {
  ConflittoDiSalvataggio,
  eConflitto,
} from "@/features/editor/utils/salvataggio-concorrente";

type ResponseType = InferResponseType<typeof client.api.projects[":id"]["$patch"], 200>;
type RequestType = InferRequestType<typeof client.api.projects[":id"]["$patch"]>["json"];

export const useUpdateProject = (id: string) => {
  const queryClient = useQueryClient();

  const mutation = useMutation<
    ResponseType,
    Error,
    RequestType
  >({
    mutationKey: ["project", { id }],
    mutationFn: async (json) => {
      const response = await client.api.projects[":id"].$patch({ 
        json,
        param: { id },
      });

      // ⚠️ IL 409 NON E' UN GUASTO, E' UNA RISPOSTA (2/8).
      // Il server dice «qualcuno ha scritto dopo di te» e allega il suo
      // `updatedAt`. Trattarlo come un errore qualunque farebbe comparire
      // «salvataggio fallito» e basta, senza che nessuno possa fare niente:
      // qui invece l'informazione arriva a chi sa che farsene.
      if (response.status === 409) {
        const corpo = (await response.json().catch(() => null)) as
          | { updatedAt?: string }
          | null;
        throw new ConflittoDiSalvataggio(corpo?.updatedAt ?? null);
      }

      if (!response.ok) {
        throw new Error("Failed to update project");
      }

      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["project", { id }] });
    },
    onError: (errore) => {
      // Un conflitto lo gestisce l'editor, che sa se c'e' del lavoro da
      // difendere: qui un «salvataggio fallito» sarebbe falso e allarmante.
      if (eConflitto(errore)) return;
      toast.error(t("toast.saveFailed"));
    }
  });

  return mutation;
};
