import { useQuery } from "@tanstack/react-query";

import { client } from "@/lib/hono";
import { InferRequestType, InferResponseType } from "hono";
import { dataErrorFrom } from "@/lib/data-error";

export type ResponseType = InferResponseType<typeof client.api.projects.templates.$get, 200>;
type RequestType = InferRequestType<typeof client.api.projects.templates.$get>["query"];

export const useGetTemplates = (apiQuery: RequestType) => {
  const query = useQuery({
    queryKey: [
      "templates",
      {
        page: apiQuery.page,
        limit: apiQuery.limit,
      },
    ],
    queryFn: async () => {
      const response = await client.api.projects.templates.$get({
        query: apiQuery,
      });

      if (!response.ok) {
        // Il CORPO dice se a mancare e' il servizio dati o solo questa
        // richiesta. Buttarlo via qui era l'equivalente client del `catch {}`
        // nel controllo di salute: la spiegazione c'era e si perdeva.
        throw await dataErrorFrom(response, "Failed to fetch templates");
      }

      const { data } = await response.json();
      return data;
    },
  });

  return query;
};
