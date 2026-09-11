import { useQuery } from "@tanstack/react-query";

import { client } from "@/lib/hono";

// VOCE 35, tranche 1 (incarico 230): l'XP serve nel browser al gate del premio
// dei modelli (template-sidebar). Stesso idioma di `use-get-subscription`.
//
// ⚠️ 401, errore o rete assente → `xp` resta 0: il premio NON si finge. Con
// xp 0 il pacchetto mostra il lucchetto e il clic apre l'invito Pro, che è
// la verità di chi non sa ancora chi siamo.
type QuestXpPayload = { quest?: { xp?: number } };

export const useQuestXp = () => {
  const query = useQuery({
    queryKey: ["quest"],
    queryFn: async () => {
      const response = await client.api.quest.$get();

      if (!response.ok) {
        throw new Error("Something went wrong");
      }

      return (await response.json()) as QuestXpPayload;
    },
  });

  const xp = query.data?.quest?.xp ?? 0;
  return { ...query, xp };
};
