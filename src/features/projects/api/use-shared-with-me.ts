import { useQuery } from "@tanstack/react-query";

// VISTA «CONDIVISI» (29/7, voce 1) — insieme dei projectId che qualcun ALTRO ha
// condiviso con me, per la linguetta e la sezione della Dashboard.
//
// Gemello di `useMyPublished`, e volutamente identico nella forma: stessa
// risposta (solo gli id), stessa resilienza, stesso `staleTime`. Due cose che
// fanno la stessa cosa in due modi diversi diventano due cose da ricordare.
//
// Rotta chiamata con `fetch` grezzo e non dal client Hono: le rotte aggiunte
// con `app.get(...)` come statement singolo non entrano nel tipo RPC (regola in
// CLAUDE.md, gia' pagata).
//
// Errore o sloggato → insieme vuoto: la vista risultera' vuota e lo dira', ma
// la Dashboard si apre. Non si distingue «non ti ha condiviso niente nessuno»
// da «non lo sappiamo» perche' qui la differenza non cambia cosa puo' fare
// l'utente — a differenza di /analytics, dove una fila di zeri si legge
// «nessuno ti guarda» ed e' una bugia scoraggiante.
export const useSharedWithMe = () => {
  return useQuery({
    queryKey: ["shared-with-me"],
    queryFn: async (): Promise<Set<string>> => {
      try {
        const res = await fetch("/api/team/shared-with-me");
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
