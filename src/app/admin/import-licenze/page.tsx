import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { protectServer } from "@/features/auth/utils";
import { rowsOf } from "@/lib/server/sql-rows";

import { VistaImportLicenze, righeDa } from "./vista";

// ─────────────────────────────────────────────────────────────────────────────
// IMPORT CON LICENZA — console di sola lettura (voce 296-r, lettera 395).
//
// ⚠️ COSA È: l'elenco dei template portati da fuori CON la licenza dichiarata
// (colonna `project.licenza`, scritta dal sorvegliante 291: la porta 422 la
// esige da Elementor, .yft e Gutenberg; la forma la valida LICENZE_AMMESSE).
// Licenza, fonte e URL — visibilità del sorvegliante a chi governa.
//
// ⚠️ COSA NON È: la storia delle import (quelle vive nel registro attività:
// azioni `template-ingest-*`), né l'elenco dei template SENZA licenza —
// quelli sono della casa (Fabric/n8n) e il loro posto è l'elenco template.
//
// ── SOLA LETTURA, E SI GUARDA CHI ENTRA ──
// La pagina non scrive niente, e la lettura parte solo dopo la sessione e il
// ruolo: gli stessi ruoli che `admin.ts` accetta per le rotte della console.
// ─────────────────────────────────────────────────────────────────────────────

export const metadata = { title: "Import con licenza · Console admin" };

const RUOLI_AMMESSI = new Set(["admin", "superuser"]);

const leggi = async (
  id: string,
): Promise<{ stato: "ok" | "vietato" | "irraggiungibile"; righe: Record<string, unknown>[]; motivo?: string }> => {
  try {
    const ruolo = await db.execute(
      sql`SELECT "role" FROM "user" WHERE "id" = ${id} LIMIT 1`,
    );
    const valore = String(rowsOf(ruolo)[0]?.role ?? "").toLowerCase();
    if (!RUOLI_AMMESSI.has(valore)) {
      return { stato: "vietato", righe: [] };
    }
    const r = await db.execute(sql`
      SELECT p."id" AS chiave, p."name" AS nome,
             p."licenza"->>'spdx' AS spdx,
             p."licenza"->>'fonte' AS fonte,
             p."licenza"->>'url' AS url,
             u."email" AS email,
             p."updatedAt"::text AS "updatedAt"
      FROM "project" p
      LEFT JOIN "user" u ON u."id" = p."userId"
      WHERE p."isTemplate" = true AND p."licenza" IS NOT NULL
      ORDER BY p."updatedAt" DESC
      LIMIT 200
    `);
    return { stato: "ok", righe: rowsOf(r) };
  } catch (errore) {
    return {
      stato: "irraggiungibile",
      righe: [],
      motivo: String(errore).slice(0, 200),
    };
  }
};

export default async function PaginaImportLicenze() {
  const session = await protectServer();
  const { stato, righe, motivo } = await leggi(session.user.id);

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-6">
      <h1 className="text-xl font-semibold">Import con licenza</h1>
      <p className="text-sm text-muted-foreground">
        I template portati da fuori (Elementor, .yft, Gutenberg) con la licenza
        DICHIARATA dal sorvegliante: licenza, fonte e URL dell&apos;originale.
        Chi non ha licenza non è passato dalla porta.
      </p>
      {stato === "vietato" ? (
        <p role="alert">Questa pagina è riservata ad admin e superuser.</p>
      ) : (
        <VistaImportLicenze
          righe={righeDa(righe)}
          degradato={stato === "irraggiungibile" ? motivo : undefined}
        />
      )}
    </main>
  );
}
