import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { KIT_VUOTO, normalizzaKit, type BrandKit } from "@/features/brand/brand-kit";

// ─────────────────────────────────────────────────────────────────────────────
// IL KIT, LATO CLIENTE (28/7, blocco 1c).
//
// Una chiave sola — `["brand-kit"]` — condivisa da pagina ed editor. È la
// ragione per cui aprire il selettore colore venti volte non fa venti letture
// del database: la prima riempie la cache, le altre la leggono. La quota Neon
// è finita davvero il 26/7, e da allora ogni lettura nuova si giustifica.
//
// `staleTime` lungo: un Brand Kit cambia due volte l'anno, non due volte al
// minuto. Il salvataggio scrive la cache direttamente, quindi il ritorno è
// immediato senza rileggere.
// ─────────────────────────────────────────────────────────────────────────────

export const CHIAVE_BRAND_KIT = ["brand-kit"] as const;

export const useBrandKit = () =>
  useQuery<BrandKit>({
    queryKey: CHIAVE_BRAND_KIT,
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const risposta = await fetch("/api/brand");
      if (!risposta.ok) {
        // Non lancia: senza sessione o senza tabella, il kit vuoto è la
        // risposta giusta — l'editor non deve rompersi per un brand che manca.
        return { ...KIT_VUOTO };
      }
      const corpo = await risposta.json();
      return normalizzaKit(corpo?.data);
    },
  });

export const useSaveBrandKit = () => {
  const queryClient = useQueryClient();
  return useMutation<BrandKit, Error, BrandKit>({
    mutationFn: async (kit) => {
      const risposta = await fetch("/api/brand", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(kit),
      });
      if (!risposta.ok) throw new Error("brand-kit-non-salvato");
      const corpo = await risposta.json();
      // Si prende il kit NORMALIZZATO dal server: se un colore è stato
      // riscritto o scartato, chi ha premuto «salva» lo vede subito.
      return normalizzaKit(corpo?.data);
    },
    onSuccess: (kit) => queryClient.setQueryData(CHIAVE_BRAND_KIT, kit),
  });
};
