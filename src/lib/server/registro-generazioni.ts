import { randomUUID } from "node:crypto";

import { sql, type SQL } from "drizzle-orm";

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
//
// ── LE OPZIONI (voce 117 tranche opzioni, lettera 268) ──
// La riga 117 di Marco: «oltre al prompt voglio anche le opzioni che l'utente
// ha selezionato». `opzioni` è jsonb versioneato: `{ v: 1, …scelte }` — la
// versione serve a chi leggerà domani, quando le opzioni cambiano nome. Le
// chiavi sono ID (ratio, stile, …); l'etichetta leggibile la danno i cataloghi
// alla lettura (IMAGE_STYLES e compagnia).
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
  /** Le opzioni scelte dall'utente, se la rotta le conosce. Versionate ({v: 1}). */
  opzioni?: Record<string, unknown>;
}

/** L'esecuzione iniettabile (idioma quota-persona.ts): le prove passano PGlite. */
export interface DipendenzeRegistro {
  execute: (query: SQL) => Promise<unknown>;
}

const reali: DipendenzeRegistro = {
  execute: (query) => db.execute(query),
};

export const registraGenerazione = async (
  riga: RigaGenerazione,
  dip: DipendenzeRegistro = reali,
): Promise<void> => {
  try {
    const opzioni = JSON.stringify({ v: 1, ...(riga.opzioni ?? {}) });
    await dip.execute(sql`
      INSERT INTO "generazione_ai"
        ("id", "createdAt", "userId", "operazione", "modello", "esito", "costoStimatoEuro", "dettaglio", "opzioni")
      VALUES (
        ${randomUUID()},
        now(),
        ${riga.userId},
        ${riga.operazione},
        ${riga.modello},
        ${riga.esito},
        ${riga.costoStimatoEuro ?? null},
        ${(riga.dettaglio ?? "").slice(0, 500)},
        ${opzioni}::jsonb
      )
    `);
  } catch {
    /* il registro non deve poter rompere la generazione che sta raccontando */
  }
};
