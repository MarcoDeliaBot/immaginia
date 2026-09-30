import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { protectServer } from "@/features/auth/utils";
import { rowsOf } from "@/lib/server/sql-rows";

import { VistaCampagna, type RigaSorgente } from "./vista";

export const metadata = { title: "Da dove arrivano · Console admin" };

// ─────────────────────────────────────────────────────────────────────────────
// «DA DOVE ARRIVANO» (voce 89, lettera 454) — il riquadro di sola lettura.
//
// La GROUP BY della proposta 443: iscritti per sorgente, ultimi 30 giorni.
// La tabella `user_campagna` ha una riga per iscritto (il cookie assente È il
// dato: iscrizione organica), quindi il conto è il numero delle persone.
//
// ── SOLA LETTURA, E SI GUARDA CHI ENTRA ──
// Stessa guardia della console generazioni: sessione viva e ruolo fra quelli
// ammessi, altrimenti niente dati.
// ─────────────────────────────────────────────────────────────────────────────

const RUOLI_AMMESSI = new Set(["admin", "superuser"]);

const leggi = async (
  id: string,
): Promise<{
  stato: "ok" | "vietato" | "irraggiungibile";
  righe: RigaSorgente[];
  ultimi30: number;
  sempre: number;
}> => {
  try {
    const ruolo = await db.execute(
      sql`SELECT "role" FROM "user" WHERE "id" = ${id} LIMIT 1`,
    );
    const valore = String(rowsOf(ruolo)[0]?.role ?? "").toLowerCase();
    if (!RUOLI_AMMESSI.has(valore)) {
      return { stato: "vietato", righe: [], ultimi30: 0, sempre: 0 };
    }
    const [righe, ultimi30, sempre] = await Promise.all([
      db.execute(sql`
        SELECT COALESCE("sorgente", '') AS sorgente, count(*)::int AS iscritti
        FROM "user_campagna"
        WHERE "creatoIl" >= now() - interval '30 days'
        GROUP BY 1
        ORDER BY 2 DESC
      `),
      db.execute(sql`
        SELECT count(*)::int AS n FROM "user_campagna"
        WHERE "creatoIl" >= now() - interval '30 days'
      `),
      db.execute(sql`SELECT count(*)::int AS n FROM "user_campagna"`),
    ]);
    return {
      stato: "ok",
      righe: rowsOf<{ sorgente: string | null; iscritti: number }>(righe).map((r) => ({
        sorgente: r.sorgente === null ? null : String(r.sorgente),
        iscritti: Number(r.iscritti ?? 0),
      })),
      ultimi30: Number(rowsOf(ultimi30)[0]?.n ?? 0),
      sempre: Number(rowsOf(sempre)[0]?.n ?? 0),
    };
  } catch {
    // la migrazione non ancora applicata (o il banco senza tabelle): la pagina
    // non esplode — il riquadro nasce col dato, non prima.
    return { stato: "irraggiungibile", righe: [], ultimi30: 0, sempre: 0 };
  }
};

export default async function PaginaCampagna() {
  const session = await protectServer();
  const { stato, righe, ultimi30, sempre } = await leggi(session.user.id);

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <VistaCampagna righe={righe} ultimi30={ultimi30} sempre={sempre} stato={stato} />
    </main>
  );
}
