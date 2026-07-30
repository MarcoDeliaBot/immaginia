// ─────────────────────────────────────────────────────────────────────────────
// GLI ATTESTATI SUL PROFILO PUBBLICO (30/7).
//
// ── PERCHÉ SERVIVA ──
// Dal 24/7 un attestato si può verificare, e dal 30/7 si può **mandare** con la
// sua immagine. Ma chi riceveva il link di un traguardo non aveva modo di
// vedere gli altri: `/u/nome` non li mostrava. Un attestato solo racconta un
// momento; tutti insieme raccontano una persona — ed è il motivo per cui questa
// funzione esiste.
//
// ── LA CACHE NON È UN'OTTIMIZZAZIONE, È LA CONDIZIONE ──
// Calcolare i traguardi vuol dire una manciata di `count(*)`. Su una pagina
// **pubblica**, moltiplicati per ogni visitatore e per ogni crawler, sono
// esattamente la forma con cui il 26/7 è finita la quota di Neon. Quindi si
// legge una volta ogni cinque minuti e il resto arriva dalla cache.
//
// ── E L'ISTANTE È DENTRO LA CACHE, DI PROPOSITO ──
// `issuedAt` viene calcolato **dentro** la lettura cachata: così i token restano
// identici per tutta la finestra invece di cambiare a ogni richiesta. Un token
// che cambia continuamente non è sbagliato — la firma vale comunque — ma
// renderebbe inutile ogni cache a valle, comprese quelle dei social che
// scaricano l'immagine dell'anteprima.
// ─────────────────────────────────────────────────────────────────────────────
import { calculateQuest } from "@/lib/quest";
import { attestatiDaQuest, type AttestatoEmesso } from "@/lib/quest-certificates-build";
import { cachedPublicRead, TTL_PUBBLICO } from "@/lib/server/cached-read";
import { getQuestMetricsRow, questMetricsOf } from "@/lib/server/quest-metrics";

/**
 * Gli attestati di una persona, per il suo profilo pubblico.
 *
 * Non lancia mai: un profilo che non riesce a calcolare i traguardi mostra il
 * profilo senza attestati, non una schermata di errore. È la stessa regola di
 * resilienza del resto delle pagine pubbliche.
 */
export const attestatiPubblici = cachedPublicRead(
  "attestati-profilo",
  async (userId: string, handle: string): Promise<AttestatoEmesso[]> => {
    try {
      if (!handle.trim()) return [];
      const riga = await getQuestMetricsRow(userId);
      const quest = calculateQuest(questMetricsOf(riga));
      return attestatiDaQuest(quest, handle, Date.now());
    } catch {
      return [];
    }
  },
  { revalidate: TTL_PUBBLICO },
);
