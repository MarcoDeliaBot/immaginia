import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { client } from "@/lib/hono";

export const useGetImages = (searchQuery?: string) => {
  const q = searchQuery?.trim() ?? "";

  const query = useQuery({
    queryKey: ["images", q],
    // Durante una nuova ricerca mostra i risultati precedenti (niente flash)
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const response = q
        ? await client.api.images.search.$get({ query: { q } })
        : await client.api.images.$get();

      if (!response.ok) {
        throw new Error("Impossibile caricare le immagini");
      }

      const { data } = await response.json();
      return data;
    },
  });

  return query;
};
