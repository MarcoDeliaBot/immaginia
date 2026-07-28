// ─────────────────────────────────────────────────────────────────────────────
// ANALYTICS PER CHI CREA — le interrogazioni (28/7, blocco 1d).
//
// ── LA REGOLA CHE GOVERNA QUESTO FILE ──
// **Nessuna riga grezza esce dal database.** Solo conteggi aggregati e, per
// l'elenco, venti righe con quattro colonne leggere. `public_design` ha una
// colonna `json` che contiene il disegno intero: prendersela dietro per venti
// righe vorrebbe dire spedire megabyte per mostrare cinque numeri, ed è
// esattamente il modo in cui il 26/7 la quota Neon è finita davvero.
// Per questo le colonne sono scritte a mano e non c'è un solo `select *`.
//
// ── PERCHÉ L'INTERVALLO NON È UN PARAMETRO ──
// Postgres non accetta un segnaposto dentro `interval`, e concatenare una
// stringa in una query è il modo classico di aprire una SQL injection. Qui il
// numero di giorni passa da `periodoValido`, che ammette **solo** 7 o 30: il
// valore interpolato non può essere altro, e se un giorno si aggiungesse un
// periodo si aggiungerebbe lì, in un posto solo.
//
// ── SE LA TELEMETRIA NON RISPONDE ──
// Si torna `disponibile: false`, non una pagina di zeri. Uno zero vero dice
// «nessuno l'ha aperto»; un dato mancante dice «non lo sappiamo». Confonderli
// farebbe leggere un guasto come un fallimento del proprio lavoro.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import {
  ANALISI_VUOTA,
  daRigaDesign,
  ordinaPerAperture,
  type AnalisiCreatore,
  type Periodo,
} from "@/features/analytics/creator-analytics";

const numero = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
};

export const analisiCreatore = async (
  userId: string,
  periodo: Periodo,
): Promise<AnalisiCreatore> => {
  // `periodo` viene da `periodoValido`: è 7 oppure 30, mai altro.
  const giorni = periodo === 7 ? 7 : 30;

  try {
    const [rTotali, rEsportazioni, rRighe] = await Promise.all([
      // I numeri dei MIEI design: l'unione si fa sull'id del design, e il
      // filtro sull'autore — così nessuna richiesta può contare i lavori altrui.
      db.execute(sql`
          SELECT
            count(*) FILTER (WHERE e."name" = 'gallery_impression')::int AS "impressioni",
            count(*) FILTER (WHERE e."name" = 'design_open')::int AS "aperture",
            count(*) FILTER (WHERE e."name" = 'design_remix')::int AS "riusi",
            count(*) FILTER (WHERE e."name" = 'design_like')::int AS "cuori"
          FROM "product_event" e
          JOIN "public_design" d ON d."id" = e."entityId"
          WHERE d."userId" = ${userId}
            AND e."entityType" = 'design'
            AND e."occurredAt" > now() - (${String(giorni)} || ' days')::interval
      `),
      // Le MIE esportazioni: non riguardano il pubblico, riguardano quanto
      // lavoro porto davvero fuori. È l'unico numero della pagina che vale
      // anche per chi non pubblica niente.
      db.execute(sql`
          SELECT count(*)::int AS "n"
          FROM "product_event"
          WHERE "userId" = ${userId}
            AND "name" = 'project_export'
            AND "occurredAt" > now() - (${String(giorni)} || ' days')::interval
      `),
      // L'elenco. LEFT JOIN di proposito: un design senza un solo evento deve
      // comparire lo stesso, perché «pubblicato e mai aperto» è l'informazione
      // che serve di più. Niente colonna `json`.
      db.execute(sql`
          SELECT d."id", d."title", d."thumbnailUrl",
                 to_char(d."publishedAt", 'YYYY-MM-DD') AS "pubblicatoIl",
                 count(e."id") FILTER (WHERE e."name" = 'gallery_impression')::int AS "impressioni",
                 count(e."id") FILTER (WHERE e."name" = 'design_open')::int AS "aperture",
                 count(e."id") FILTER (WHERE e."name" = 'design_remix')::int AS "riusi",
                 count(e."id") FILTER (WHERE e."name" = 'design_like')::int AS "cuori"
          FROM "public_design" d
          LEFT JOIN "product_event" e
            ON e."entityId" = d."id"
           AND e."entityType" = 'design'
           AND e."occurredAt" > now() - (${String(giorni)} || ' days')::interval
          WHERE d."userId" = ${userId}
          GROUP BY d."id", d."title", d."thumbnailUrl", d."publishedAt"
          ORDER BY "aperture" DESC, d."publishedAt" DESC
          LIMIT 20
      `),
    ]);

    const totali = rowsOf(rTotali);
    const esportazioni = rowsOf(rEsportazioni);
    const righe = rowsOf(rRighe);

    const t = (totali[0] ?? {}) as Record<string, unknown>;
    const perDesign = ordinaPerAperture(
      righe.map((r) => daRigaDesign(r as Record<string, unknown>)),
    );

    return {
      disponibile: true,
      periodo,
      pubblicati: perDesign.length,
      totali: {
        impressioni: numero(t.impressioni),
        aperture: numero(t.aperture),
        riusi: numero(t.riusi),
        cuori: numero(t.cuori),
        esportazioni: numero((esportazioni[0] as Record<string, unknown>)?.n),
      },
      perDesign,
    };
  } catch {
    // Tabella non migrata, database irraggiungibile, quota finita: in tutti e
    // tre i casi la risposta onesta è «non lo sappiamo», non una pagina di zeri.
    return { ...ANALISI_VUOTA, periodo };
  }
};
