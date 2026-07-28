import { useQuery } from "@tanstack/react-query";

import { normalizzaTavolozza } from "@/features/brand/brand-colors";
import { CHIAVE_BRAND_KIT, leggiBrandKit } from "./brand-query";

// ─────────────────────────────────────────────────────────────────────────────
// I SOLI COLORI DEL BRAND, PER L'EDITOR (28/7).
//
// L'editor non ha bisogno di nome, logo, caratteri e contatti: gli serve la
// fila di colori del selettore. Con `useBrandKit` si portava dietro anche il
// resto, e il pacchetto iniziale ha superato il budget bloccante — di 115 byte,
// che è poco, ma un tetto che si alza a ogni sforo smette di essere un tetto.
//
// Stessa chiave di richiesta della pagina: la lettura del database resta una
// per sessione. Cambia solo che cosa si tiene del risultato.
// ─────────────────────────────────────────────────────────────────────────────

export const useBrandColors = (): string[] => {
  const { data } = useQuery({
    queryKey: CHIAVE_BRAND_KIT,
    queryFn: leggiBrandKit,
    staleTime: 10 * 60 * 1000,
    select: (grezzo) =>
      normalizzaTavolozza((grezzo as { colori?: unknown } | null)?.colori),
  });
  return data ?? [];
};
