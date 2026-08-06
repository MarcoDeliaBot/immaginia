import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { normalizzaKit, type BrandKit } from "@/features/brand/brand-kit";
import { CHIAVE_BRAND_KIT, leggiBrandKit } from "./brand-query";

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

export const useBrandKit = () =>
  useQuery({
    queryKey: CHIAVE_BRAND_KIT,
    staleTime: 10 * 60 * 1000,
    // `normalizzaKit` non lancia mai: `null` diventa un kit vuoto, e la pagina
    // mostra il modulo da riempire invece di una schermata di guasto.
    queryFn: leggiBrandKit,
    select: (corpo) => normalizzaKit(corpo?.data),
  });

/**
 * L'elenco dei kit (v26). Stessa chiave, stessa richiesta: nessuna lettura in
 * piu' del database, solo una fetta diversa dello stesso corpo.
 */
export const useBrandKitList = () =>
  useQuery({
    queryKey: CHIAVE_BRAND_KIT,
    staleTime: 10 * 60 * 1000,
    queryFn: leggiBrandKit,
    select: (corpo) => corpo?.kit ?? [],
  });

/**
 * Quanti kit dà il piano di chi sta guardando (5/8).
 *
 * ⚠️ Serve SOLO a non offrire un pulsante che verrà rifiutato: il tetto vero è
 * sul server, in `brand.ts`, e resta l'unico che conta. Se questa risposta
 * mancasse — rete lenta, campo assente — si ripiega su `1`, cioè il piano più
 * povero: offrire meno di quanto spetta è un fastidio, offrire più di quanto
 * spetta è una promessa rotta.
 */
export const useMaxBrandKit = () =>
  useQuery({
    queryKey: CHIAVE_BRAND_KIT,
    staleTime: 10 * 60 * 1000,
    queryFn: leggiBrandKit,
    select: (corpo) => (typeof corpo?.max === "number" ? corpo.max : 1),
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
    // Si INVALIDA invece di riscrivere la cache a mano: dal 30/7 il corpo
    // contiene anche l'elenco dei kit, e scriverci dentro solo il kit attivo
    // lascerebbe l'elenco fermo al nome vecchio — un pannello che mostra
    // «Senza nome» dopo che l'hai appena rinominato.
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CHIAVE_BRAND_KIT });
    },
  });
};
