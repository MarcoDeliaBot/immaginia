import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { protectServer } from "@/features/auth/utils";
import { rowsOf } from "@/lib/server/sql-rows";

import { VistaGenerazioni, righeDaEsito } from "./vista";

// ─────────────────────────────────────────────────────────────────────────────
// GENERAZIONI CONSERVATE — console di sola lettura (incarico 181, voce 117).
//
// ⚠️ COSA È: l'elenco delle generazioni CONSERVATE dal Pro (tabella
// `immagine_generata`, migrazione v39), dalla più recente, con la persona
// accanto. Quello che la tabella contiene, niente di più.
//
// ⚠️ COSA NON È: il «registro completo» della voce 117. Le generazioni di chi
// non paga, quelle fallite e il costo per generazione non hanno riga da
// nessuna parte: scriverle richiede una migrazione, che è bloccata e fuori
// dal mandato di questa lettera. La parte aperta è dichiarata in
// `docs/MISURA-181-registro-generazioni.md`.
//
// ── SOLA LETTURA, E SI GUARDA CHI ENTRA ──
// La pagina non scrive niente (la prova strutturale lo inchioda), e la
// lettura parte solo dopo la sessione e il ruolo: gli stessi ruoli che
// `admin.ts` accetta per le rotte della console.
// ─────────────────────────────────────────────────────────────────────────────

export const metadata = { title: "Generazioni · Console admin" };

const RIGHE_MASSIME = 100; // non esportata: Next non ammette export estranei dalle page (difetto mio del 181)

const RUOLI_AMMESSI = new Set(["admin", "superuser"]);

const leggi = async (
  id: string,
): Promise<{ stato: "ok" | "vietato" | "irraggiungibile"; righe: ReturnType<typeof righeDaEsito>; motivo?: string }> => {
  try {
    const ruolo = await db.execute(
      sql`SELECT "role" FROM "user" WHERE "id" = ${id} LIMIT 1`,
    );
    const valore = String(rowsOf(ruolo)[0]?.role ?? "").toLowerCase();
    if (!RUOLI_AMMESSI.has(valore)) {
      return { stato: "vietato", righe: [] };
    }
    const r = await db.execute(sql`
      SELECT g."chiave" AS chiave, g."prompt" AS prompt, g."width" AS width,
             g."height" AS height, g."createdAt" AS "createdAt",
             u."email" AS email, u."name" AS nome
      FROM "immagine_generata" g
      LEFT JOIN "user" u ON u."id" = g."userId"
      ORDER BY g."createdAt" DESC
      LIMIT ${RIGHE_MASSIME}
    `);
    return { stato: "ok", righe: righeDaEsito(rowsOf(r)) };
  } catch (errore) {
    return {
      stato: "irraggiungibile",
      righe: [],
      motivo: String(errore).slice(0, 200),
    };
  }
};

export default async function PaginaGenerazioni() {
  const session = await protectServer();
  const { stato, righe, motivo } = await leggi(session.user.id);

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-6">
      <h1 className="text-xl font-semibold">Generazioni conservate</h1>
      <p className="text-sm text-muted-foreground">
        Le immagini che il Pro ha conservato, dalla più recente. Il registro
        COMPLETO delle generazioni — anche gratis e fallite, con costo — non
        esiste ancora: è la parte aperta della voce 117 (vedi
        docs/MISURA-181-registro-generazioni.md).
      </p>
      {stato === "vietato" ? (
        <p role="alert">Questa pagina è riservata ad admin e superuser.</p>
      ) : (
        <VistaGenerazioni
          righe={righe}
          degradato={stato === "irraggiungibile" ? motivo : undefined}
        />
      )}
    </main>
  );
}
