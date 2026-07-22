import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";

import { client } from "@/lib/hono";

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
        throw new Error("Failed to load images");
      }

      return await response.json();
    },
    // Entrambi gli endpoint (tendenza e ricerca) rispondono con la stessa forma
    // { data, total, nextPage }: il server decide la pagina successiva.
    getNextPageParam: (lastPage) => lastPage.nextPage ?? undefined,
  });

  return query;
};
