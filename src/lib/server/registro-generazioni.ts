import { randomUUID } from "node:crypto";

import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";

// ─────────────────────────────────────────────────────────────────────────────
// IL REGISTRO COMPLETO DELLE GENERAZIONI (voce 117, lettera 331).
//
// `immagine_generata` (v39) è la giacenza: solo le immagini che il Pro
// conserva, potate a tetto per persona. Questa tabella (`generazione_ai`,
// v69) è la CRONOLOGIA: una riga per ogni generazione cara — Pro o gratis,
// riuscita o fallita — con operazione, modello, esito e costo stimato.
//
// ⚠️ APPEND-ONLY: il writer fa solo INSERT e non lancia mai. Nessuna riga si
// aggiorna o si cancella; la retention non è stata decisa e finché non lo è
// il registro ricorda tutto.
// ─────────────────────────────────────────────────────────────────────────────

export interface RigaGenerazione {
  userId: string | null;
  /** L'operazione cara: "generate-image", "outpaint", "ricostruisci", "segmenta", "schizzo"… */
  operazione: string;
  /** Il modello o il fornitore che ha risposto. */
  modello: string;
  esito: "ok" | "errore";
  /** Costo stimato in euro (dalla lista COSTI_STIMATI_EURO), se misurabile. */
  costoStimatoEuro?: number;
  /** Frase di contesto: il motivo di un fallimento, la scelta di un ripiego. */
  dettaglio?: string;
}

export const registraGenerazione = async (riga: RigaGenerazione): Promise<void> => {
  try {
    await db.execute(sql`
      INSERT INTO "generazione_ai"
        ("id", "createdAt", "userId", "operazione", "modello", "esito", "costoStimatoEuro", "dettaglio")
      VALUES (
        ${randomUUID()},
        now(),
        ${riga.userId},
        ${riga.operazione},
        ${riga.modello},
        ${riga.esito},
        ${riga.costoStimatoEuro ?? null},
        ${(riga.dettaglio ?? "").slice(0, 500)}
      )
    `);
  } catch {
    /* il registro non deve poter rompere la generazione che sta raccontando */
  }
};
