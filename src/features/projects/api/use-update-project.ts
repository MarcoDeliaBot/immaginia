import { toast } from "sonner";
import { InferRequestType, InferResponseType } from "hono";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { client } from "@/lib/hono";
import { trackClientError } from "@/lib/product-analytics";
import { t } from "@/lib/i18n";
import {
  ConflittoDiSalvataggio,
  eAnnullato,
  eConflitto,
} from "@/features/editor/utils/salvataggio-concorrente";

type ResponseType = InferResponseType<typeof client.api.projects[":id"]["$patch"], 200>;
type RequestType = InferRequestType<typeof client.api.projects[":id"]["$patch"]>["json"];

/**
 * ── UNA RICHIESTA SI PUÒ ANNULLARE (voce 108) ────────────────────────────────
 * `segnale` non è un campo del progetto: viaggia con la chiamata e non entra
 * nel corpo. Serve a «esci senza salvare», che prima si limitava a togliere di
 * mezzo il salvataggio **in coda** — quello **in volo** partiva lo stesso e
 * atterrava sul server. Cioè il pulsante diceva una cosa e ne faceva un'altra.
 */
export type VariabiliAggiornaProgetto = RequestType & { segnale?: AbortSignal };

export const useUpdateProject = (id: string) => {
  const queryClient = useQueryClient();

  const mutation = useMutation<
    ResponseType,
    Error,
    VariabiliAggiornaProgetto
  >({
    mutationKey: ["project", { id }],
    mutationFn: async ({ segnale, ...json }) => {
      const response = await client.api.projects[":id"].$patch(
        {
          json,
          param: { id },
        },
        // Hono inoltra `init` alla fetch (verificato in `hono/dist/client`,
        // dove `...opt?.init` è l'ultimo spread): il segnale arriva davvero.
        segnale ? { init: { signal: segnale } } : undefined,
      );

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
        // VOCE 190: lo stato HTTP viaggia con l'errore, cosi' la traccia che
        // parte dal browser dice CHE COSA e' andato storto, non solo che.
        throw Object.assign(new Error("Failed to update project"), {
          status: response.status,
        });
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
      // E un salvataggio annullato da chi sta uscendo senza salvare non e' un
      // guasto: e' esattamente quello che ha chiesto.
      if (eAnnullato(errore)) return;
      // VOCE 190: il guasto lascia una traccia analizzabile. Unica porta
      // `trackClientError`, col cancellino della 181: un browser che fallisce
      // in continuazione non inonda il database. Nel messaggio niente dati
      // personali e niente contenuto: stato HTTP, progetto e origine.
      trackClientError({
        kind: "salvataggio_non_riuscito",
        messaggio: `salvataggio progetto ${id} non riuscito`,
        origine: "use-update-project",
        contesto: `progetto ${id.slice(0, 24)}, stato ${
          "status" in (errore ?? {}) ? (errore as { status?: number }).status : "?"
        }`,
      });
      toast.error(t("toast.saveFailed"));
    }
  });

  return mutation;
};
