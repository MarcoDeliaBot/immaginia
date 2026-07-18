// Cestino (Fase 2b): sposta nel cestino / ripristina.
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { client } from "@/lib/hono";

const invalidate = (qc: ReturnType<typeof useQueryClient>) =>
  qc.invalidateQueries({ queryKey: ["projects"] });

export const useTrashProject = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      const response = await client.api.projects[":id"].trash.$post({
        param: { id },
      });
      if (!response.ok) throw new Error("Failed to trash project");
      return response.json();
    },
    onSuccess: () => invalidate(qc),
  });
};

export const useRestoreProject = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      const response = await client.api.projects[":id"].restore.$post({
        param: { id },
      });
      if (!response.ok) throw new Error("Failed to restore project");
      return response.json();
    },
    onSuccess: () => invalidate(qc),
  });
};
