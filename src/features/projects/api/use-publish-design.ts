import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";

import { client } from "@/lib/hono";
import { t } from "@/lib/i18n";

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
      toast.success(
        t("social.publish.done"),
        json?.handle ? { description: `@${json.handle}` } : undefined,
      );
    },
    onError: (e: Error) => {
      // deve prima scegliere l'@handle (l'URL del profilo)
      if (e.message === "no-handle") toast.error(t("social.publish.noHandle"));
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
