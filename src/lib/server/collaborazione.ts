// ─────────────────────────────────────────────────────────────────────────────
// «QUESTA PERSONA LAVORA CON QUALCUNO?» (31/7 — decisione di Marco).
//
// ── PERCHE' ESISTE ──
// Il flusso di revisione serve quando c'e' qualcuno che approva: un cliente, un
// grafico, un socio. Chi lavora da solo non ha niente da far approvare a
// nessuno, e vedersi in cima alla pagina un riquadro grande che parla di
// «permessi e avvisi a chi deve muoversi» e' solo confusione — e' successo:
// Marco ci ha cliccato dentro convinto che fosse la Bacheca.
//
// Quindi il riquadro non si toglie: si mostra **quando serve**. La funzione
// resta intera e raggiungibile a `/board/revisione`; cambia solo quando la si
// propone.
//
// ── DUE SEGNALI, IN UNA QUERY SOLA ──
// Aver invitato qualcuno su una bacheca, o avere un compagno su un progetto.
// `EXISTS` si ferma alla prima riga: non conta niente, guarda solo se c'e'.
// Questa lettura sta su una pagina con login — non e' pubblica — quindi non
// tocca il problema di egress che il 26/7 ha esaurito la quota.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

export const lavoraConQualcuno = async (userId: string): Promise<boolean> => {
  try {
    const r = await db.execute(sql`
      SELECT
        EXISTS (
          SELECT 1 FROM "board_member" m
          JOIN "board" b ON b."id" = m."boardId"
          WHERE b."userId" = ${userId} AND m."userId" <> ${userId}
        ) OR EXISTS (
          SELECT 1 FROM "project_member" p
          WHERE p."userId" <> ${userId} AND p."projectId" IN (
            SELECT "id" FROM "project" WHERE "userId" = ${userId}
          )
        ) AS "insieme"
    `);
    return Boolean(rowsOf(r)[0]?.insieme);
  } catch {
    // Nel dubbio si NASCONDE. Mostrarlo per errore riporta la confusione che
    // questa modifica esiste per togliere; nasconderlo per errore lascia una
    // funzione raggiungibile dal suo indirizzo, che e' il danno minore.
    return false;
  }
};
