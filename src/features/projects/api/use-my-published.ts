import { useQuery } from "@tanstack/react-query";

// SOCIAL S1 (rifinitura) — insieme dei projectId che l'utente ha PUBBLICATO,
// per mostrare il badge "Pubblico" sulle card della dashboard. Endpoint via
// fetch grezzo (non client Hono: le rotte /social nuove non sono nel tipo RPC).
// Resiliente: errore/sloggato → insieme vuoto (nessun badge, nessun crash).
export const useMyPublished = () => {
  return useQuery({
    queryKey: ["my-published"],
    queryFn: async (): Promise<Set<string>> => {
      try {
        const res = await fetch("/api/social/my-published");
        if (!res.ok) return new Set<string>();
        const json = await res.json();
        return new Set<string>((json?.projectIds ?? []) as string[]);
      } catch {
        return new Set<string>();
      }
    },
    staleTime: 30_000,
  });
};
