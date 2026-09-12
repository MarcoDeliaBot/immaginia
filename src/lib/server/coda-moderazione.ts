import { sql, type SQL } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { attesaDi, ordinaPerEta } from "@/features/moderazione/tempo-promesso";

// ─────────────────────────────────────────────────────────────────────────────
// LA CODA DI MODERAZIONE (voce 163 tranche 2, lettera 271).
//
// Due sorgenti: i `ticket` di segnalazione aperti e i `design_comment`
// segnalati dalla community. La coda è ordinata per ETÀ (dal più vecchio),
// non per peso: chi aspetta da più tempo sta in cima, ed è l'unica giustizia
// che una fila può dare.
//
// ⚠️ QUELLO CHE NON C'È (e non deve arrivare): l'email dell'autore, il suo
// userId, l'identità di chi ha segnalato (riga 163: l'utente non sa chi lo ha
// segnalato; il revisore non vede l'email né i dati di fatturazione). Solo
// SELECT, solo ciò che serve a decidere.
//
// ⚠️ Niente email, niente trigger, niente cron: l'età e l'avviso si CALCOLANO
// alla lettura (`attesaDi`, voce 163 t2).
// ─────────────────────────────────────────────────────────────────────────────

export interface RigaCoda {
  id: string;
  tipo: "segnalazione" | "commento";
  /** Cosa è segnalato: l'oggetto del ticket o il testo del commento. */
  oggetto: string;
  /** Perché è in coda: la ragione della segnalazione, o quante ne ha raccolte. */
  motivo: string;
  createdAt: string;
  attesaOre: number;
  inRitardo: boolean;
}

export interface DipendenzeCoda {
  query: (query: SQL) => Promise<unknown>;
}

const reali: DipendenzeCoda = {
  query: (query) => db.execute(query),
};

export const codaModerazione = async (
  dip: DipendenzeCoda = reali,
  adesso: Date = new Date(),
): Promise<RigaCoda[]> => {
  // ── I TICKET DI SEGNALAZIONE aperti (la coda della 219) ──
  const ticket = await dip
    .query(sql`
      SELECT t."id",
             t."subject" AS oggetto,
             to_char(t."createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt"
      FROM "ticket" t
      WHERE t."category" = 'segnalazione' AND t."status" = 'aperto'
      ORDER BY t."createdAt" ASC
      LIMIT 200
    `)
    .catch(() => []);

  // ── I COMMENTI SEGNALATI dalla community, raggruppati per commento ──
  const commenti = await dip
    .query(sql`
      SELECT c."id",
             left(c."text", 120) AS oggetto,
             count(r."id")::int AS segnalazioni,
             to_char(max(r."createdAt"), 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt"
      FROM "comment_report" r
      JOIN "design_comment" c ON c."id" = r."commentId"
      GROUP BY c."id", c."text"
      ORDER BY "createdAt" ASC
      LIMIT 200
    `)
    .catch(() => []);

  // drizzle/neon torna {rows}, PGlite nudo torna l'array: entrambi ok.
  const estraiRighe = (r: unknown): Record<string, unknown>[] => {
    const rows = (r as { rows?: unknown })?.rows;
    return Array.isArray(rows) ? (rows as Record<string, unknown>[]) : [];
  };
  const righeTicket = estraiRighe(ticket).map((r) => {
    const riga = r as Record<string, unknown>;
    const attesa = attesaDi(String(riga.createdAt ?? ""), adesso);
    return {
      id: String(riga.id),
      tipo: "segnalazione" as const,
      oggetto: String(riga.oggetto ?? ""),
      motivo: "segnalazione aperta",
      createdAt: String(riga.createdAt ?? ""),
      attesaOre: attesa.ore,
      inRitardo: attesa.inRitardo,
    };
  });

  const righeCommenti = estraiRighe(commenti).map((r) => {
    const riga = r as Record<string, unknown>;
    const attesa = attesaDi(String(riga.createdAt ?? ""), adesso);
    return {
      id: String(riga.id),
      tipo: "commento" as const,
      oggetto: String(riga.oggetto ?? ""),
      motivo: `${Number(riga.segnalazioni ?? 0)} segnalazioni della community`,
      createdAt: String(riga.createdAt ?? ""),
      attesaOre: attesa.ore,
      inRitardo: attesa.inRitardo,
    };
  });

  return ordinaPerEta([...righeTicket, ...righeCommenti]);
};
