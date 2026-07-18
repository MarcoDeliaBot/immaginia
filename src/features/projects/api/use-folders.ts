// Cartelle progetti (Fase 2): lista + crea + elimina (rinomina in seguito).
import { InferResponseType } from "hono";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { client } from "@/lib/hono";

export type FoldersResponse = InferResponseType<
  typeof client.api.folders["$get"],
  200
>;
export type Folder = FoldersResponse["data"][number];

export const useGetFolders = () =>
  useQuery({
    queryKey: ["folders"],
    queryFn: async () => {
      const response = await client.api.folders.$get();
      if (!response.ok) throw new Error("Failed to fetch folders");
      return response.json();
    },
  });

export const useCreateFolder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (json: { name: string }) => {
      const response = await client.api.folders.$post({ json });
      if (!response.ok) throw new Error("Failed to create folder");
      return response.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["folders"] }),
  });
};

export const useRenameFolder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const response = await client.api.folders[":id"].$patch({
        param: { id },
        json: { name },
      });
      if (!response.ok) throw new Error("Failed to rename folder");
      return response.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["folders"] }),
  });
};

export const useDeleteFolder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      const response = await client.api.folders[":id"].$delete({
        param: { id },
      });
      if (!response.ok) throw new Error("Failed to delete folder");
      return response.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["folders"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
    },
  });
};
