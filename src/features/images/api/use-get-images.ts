import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";

import { client } from "@/lib/hono";

// Per la galleria casuale (senza ricerca): quante "infornate" extra al massimo
const MAX_RANDOM_BATCHES = 5;

export const useGetImages = (searchQuery?: string) => {
  const q = searchQuery?.trim() ?? "";

  const query = useInfiniteQuery({
    queryKey: ["images", q],
    initialPageParam: 1,
    // Durante una nuova ricerca mostra i risultati precedenti (niente flash)
    placeholderData: keepPreviousData,
    queryFn: async ({ pageParam }) => {
      const response = q
        ? await client.api.images.search.$get({
            query: { q, page: String(pageParam) },
          })
        : await client.api.images.$get({
            query: { batch: String(pageParam) },
          });

      if (!response.ok) {
        throw new Error("Impossibile caricare le immagini");
      }

      return await response.json();
    },
    getNextPageParam: (lastPage, allPages) => {
      // Ricerca: il server dice qual è la prossima pagina (o null se finite)
      if ("nextPage" in lastPage) {
        return lastPage.nextPage ?? undefined;
      }
      // Galleria casuale: altre infornate finché non tocchiamo il tetto
      return allPages.length < MAX_RANDOM_BATCHES ? allPages.length + 1 : undefined;
    },
  });

  return query;
};
