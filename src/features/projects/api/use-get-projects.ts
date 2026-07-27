import { InferResponseType } from "hono";
import { useInfiniteQuery } from "@tanstack/react-query";

import { client } from "@/lib/hono";
import { dataErrorFrom } from "@/lib/data-error";

export type ResponseType = InferResponseType<typeof client.api.projects["$get"], 200>;

export type ProjectsSort = "recent" | "oldest" | "name";

interface Options {
  sort?: ProjectsSort;
  archived?: boolean;
  folder?: string | null;
  starred?: boolean;
  trash?: boolean;
  limit?: number;
}

export const useGetProjects = (opts: Options = {}) => {
  const {
    sort = "recent",
    archived = false,
    folder = null,
    starred = false,
    trash = false,
    limit = 20,
  } = opts;
  const query = useInfiniteQuery<ResponseType, Error>({
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.nextPage,
    queryKey: ["projects", { sort, archived, folder, starred, trash }],
    queryFn: async ({ pageParam }) => {
      const response = await client.api.projects.$get({
        query: {
          page: (pageParam as number).toString(),
          limit: limit.toString(),
          sort,
          archived: archived ? "1" : "0",
          ...(folder ? { folder } : {}),
          ...(starred ? { starred: "1" as const } : {}),
          ...(trash ? { trash: "1" as const } : {}),
        },
      });

      if (!response.ok) {
        // Il CORPO dice se a mancare e' il servizio dati o solo questa
        // richiesta. Buttarlo via qui era l'equivalente client del `catch {}`
        // nel controllo di salute: la spiegazione c'era e si perdeva.
        throw await dataErrorFrom(response, "Failed to fetch projects");
      }

      return response.json();
    },
  });

  return query;
};
