// Patch generico di un progetto DALLA DASHBOARD (rinomina, archivia,
// ripristina) — invalida la lista, non la singola query editor.
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { client } from "@/lib/hono";

interface PatchInput {
  id: string;
  name?: string;
  archived?: boolean;
  folderId?: string | null;
  starred?: boolean;
}

export const usePatchProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...json }: PatchInput) => {
      const response = await client.api.projects[":id"].$patch({
        param: { id },
        json,
      });
      if (!response.ok) throw new Error("Failed to update project");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });
};
