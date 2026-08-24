"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LA QUOTA AI, LETTA UNA VOLTA PER TUTTA LA PAGINA (24/8).
//
// Su /account la leggono in DUE: il riquadro della quota (la barra) e la
// scheda del piano, che dal 24/8 usa `piano` per capire se un Pro viene dalla
// beta o da un pagamento. Il difetto che ha fatto nascere questo hook era
// proprio una contraddizione fra due schede della stessa schermata («Sei un
// membro Pro» sopra, «33 di 40» sotto): la cura è che tutte e due leggano LA
// STESSA risposta, non due fetch che un giorno possono divergere. React Query
// con la stessa chiave fa partire una richiesta sola.
//
// La rotta è fuori dal tipo RPC del client Hono (statement singolo), quindi
// `fetch` grezzo — come da regola in CLAUDE.md.
// ─────────────────────────────────────────────────────────────────────────────
import { useQuery } from "@tanstack/react-query";

export interface QuotaAi {
  usate: number;
  quota: number;
  restanti: number;
  percentuale: number;
  esaurita: boolean;
  piano: "gratis" | "pro" | "ultra";
}

export const useQuotaAi = () =>
  useQuery<QuotaAi | null>({
    queryKey: ["quota-ai"],
    queryFn: async () => {
      // `null` e non un `throw`: senza quota la pagina resta in piedi — il
      // riquadro si nasconde e la scheda del piano tiene il testo di sempre.
      try {
        const r = await fetch("/api/quota-ai");
        if (!r.ok) return null;
        const b = await r.json();
        return b?.data ?? null;
      } catch {
        return null;
      }
    },
  });
