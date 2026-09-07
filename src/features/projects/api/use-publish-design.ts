import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";

import { client } from "@/lib/hono";
import { t } from "@/lib/i18n";
import { apriAppello } from "../appello-form";

// SOCIAL S1 — pubblica/ritira lo SNAPSHOT pubblico di un progetto.
// Pubblicare è idempotente (upsert): ripubblichi per aggiornare la vetrina.
export const usePublishDesign = () => {
  return useMutation<any, Error, string>({
    mutationFn: async (projectId: string) => {
      const res = await client.api.social.publish[":projectId"].$post({
        param: { projectId },
      });
      const json = await res.json().catch(() => ({}) as any);
      if (!res.ok) throw new Error((json as any)?.error || "failed");
      return json;
    },
    onSuccess: (json: any) => {
      // Voce 263: il link veloce a /d/<id> nel toast. Se l'id pubblico dello
      // snapshot è nella risposta, l'azione lo apre in un tocco — telefono e
      // tastiera. Senza id, il toast resta informativo e non crassa.
      toast.success(t("social.publish.done"), {
        description: json?.handle ? `@${json.handle}` : undefined,
        action: json?.id
          ? {
              label: t("social.publish.open"),
              onClick: () => window.open(`${location.origin}/d/${json.id}`, "_blank"),
            }
          : undefined,
      });
    },
    onError: (e: Error) => {
      // deve prima scegliere l'@handle (l'URL del profilo)
      if (e.message === "no-handle") toast.error(t("social.publish.noHandle"));
      // ⚠️ ACCOUNT LIMITATO (31/7, rel. 86). La rel. 85 ha messo il blocco sulla
      // strada — 403 `account-limitato` — ma qui finiva nel ramo generico, e chi
      // era stato limitato leggeva «Pubblicazione non riuscita»: cioè un guasto.
      // Un blocco che non si spiega viene letto come un difetto del sito, e la
      // persona riprova invece di scrivere a Supporto.
      else if (e.message === "account-limitato")
        toast.error(t("social.limited"), {
          // 130: dal 403 nudo al gesto: il toast apre il modulo d"appello
          description: t("moderazione.appello.titolo"),
          action: { label: t("moderazione.appello.action"), onClick: apriAppello },
        });
      else toast.error(t("social.publish.failed"));
    },
  });
};

export const useUnpublishDesign = () => {
  return useMutation<any, Error, string>({
    mutationFn: async (projectId: string) => {
      const res = await client.api.social.publish[":projectId"].$delete({
        param: { projectId },
      });
      if (!res.ok) throw new Error("failed");
      return res.json();
    },
    onSuccess: () => toast.success(t("social.unpublish.done")),
    onError: () => toast.error(t("social.publish.failed")),
  });
};
