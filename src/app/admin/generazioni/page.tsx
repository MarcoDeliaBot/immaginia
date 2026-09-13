import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { protectServer } from "@/features/auth/utils";
import { rowsOf } from "@/lib/server/sql-rows";

import {
  VistaGenerazioni,
  righeDaEsito,
  VistaRegistroCompleto,
  righeCompleteDa,
} from "./vista";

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

import { RIGHE_MASSIME } from "./generazioni-limiti";
import { leggiRegistroGenerazioni } from "@/lib/server/registro-generazioni";

const RUOLI_AMMESSI = new Set(["admin", "superuser"]);

const leggi = async (
  id: string,
  filtri: {
    operazione?: string;
    esito?: string;
    chi?: string;
    stile?: string;
    da?: string;
    a?: string;
    pagina?: number;
  } = {},
): Promise<{
  stato: "ok" | "vietato" | "irraggiungibile";
  righe: ReturnType<typeof righeDaEsito>;
  complete: ReturnType<typeof righeCompleteDa>;
  registroTotale: number;
  registroPagina: number;
  registroPagine: number;
  motivo?: string;
}> => {
  try {
    const ruolo = await db.execute(
      sql`SELECT "role" FROM "user" WHERE "id" = ${id} LIMIT 1`,
    );
    const valore = String(rowsOf(ruolo)[0]?.role ?? "").toLowerCase();
    if (!RUOLI_AMMESSI.has(valore)) {
      return { stato: "vietato", righe: [], complete: [], registroTotale: 0, registroPagina: 1, registroPagine: 1 };
    }
    const [r, registro] = await Promise.all([
      db.execute(sql`
        SELECT g."chiave" AS chiave, g."prompt" AS prompt, g."width" AS width,
               g."height" AS height, g."createdAt" AS "createdAt",
               u."email" AS email, u."name" AS nome
        FROM "immagine_generata" g
        LEFT JOIN "user" u ON u."id" = g."userId"
        ORDER BY g."createdAt" DESC
        LIMIT ${RIGHE_MASSIME}
      `),
      // VOCE 117/331 + 268: il registro completo passa dal LETTORE del
      // migratore: filtri della query string e paginazione. Se la lettura
      // fallisce (migrazione non ancora applicata), l'elenco torna vuoto
      // invece di rompere la pagina.
      leggiRegistroGenerazioni(
        {
          operazione: filtri.operazione || undefined,
          esito: filtri.esito || undefined,
          chi: filtri.chi || undefined,
          stile: filtri.stile || undefined,
          da: filtri.da || undefined,
          a: filtri.a || undefined,
          pagina: filtri.pagina,
          righeMassime: RIGHE_MASSIME,
        },
        { execute: (q) => db.execute(q) },
      ).catch(() => ({ totale: 0, pagina: 1, pagine: 1, righe: [] })),
    ]);
    const completo = registro.righe.map((r) => ({
      quando: String(r.quando ?? ""),
      chi: String(r.chi ?? r.userId ?? ""),
      operazione: String(r.operazione ?? ""),
      modello: String(r.modello ?? ""),
      esito: String(r.esito ?? ""),
      costo: r.costoStimatoEuro === null || r.costoStimatoEuro === undefined ? null : String(r.costoStimatoEuro),
      dettaglio: String(r.dettaglio ?? ""),
      stile: typeof r.stile === "string" ? r.stile : "",
    }));
    return {
      stato: "ok",
      righe: righeDaEsito(rowsOf(r)),
      complete: completo,
      registroTotale: registro.totale,
      registroPagina: registro.pagina,
      registroPagine: registro.pagine,
    };
  } catch (errore) {
    return {
      stato: "irraggiungibile",
      righe: [],
      complete: [],
      registroTotale: 0,
      registroPagina: 1,
      registroPagine: 1,
      motivo: String(errore).slice(0, 200),
    };
  }
};

export default async function PaginaGenerazioni({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const q = await searchParams;
  const valore = (k: string): string => (typeof q[k] === "string" ? (q[k] as string) : "");
  const filtriConsole = {
    operazione: valore("operazione"),
    esito: valore("esito"),
    stile: valore("stile"),
    chi: valore("chi"),
    da: valore("da"),
    a: valore("a"),
  };
  const session = await protectServer();
  const { stato, righe, complete, motivo, registroTotale, registroPagina, registroPagine } = await leggi(session.user.id, filtriConsole);

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-6">
      <h1 className="text-xl font-semibold">Generazioni conservate</h1>
      <p className="text-sm text-muted-foreground">
        Le immagini che il Pro ha conservato, dalla più recente. Sotto, il registro
        COMPLETO delle generazioni (voce 117/331): anche gratis e fallite, con
        modello, esito e costo.
      </p>
      {/* ── I FILTRI (lettera 268): un form GET, zero JavaScript. ── */}
      <form method="get" className="flex flex-wrap items-end gap-3" data-testid="generazioni-filtri">
        <label className="text-sm">operazione
          <input name="operazione" defaultValue={filtriConsole.operazione} className="block border rounded p-1" />
        </label>
        <label className="text-sm">esito
          <input name="esito" defaultValue={filtriConsole.esito} className="block border rounded p-1" />
        </label>
        <label className="text-sm">stile
          <input name="stile" defaultValue={filtriConsole.stile} className="block border rounded p-1" />
        </label>
        <label className="text-sm">chi (userId)
          <input name="chi" defaultValue={filtriConsole.chi} className="block border rounded p-1" />
        </label>
        <label className="text-sm">da
          <input name="da" type="date" defaultValue={filtriConsole.da} className="block border rounded p-1" />
        </label>
        <label className="text-sm">a
          <input name="a" type="date" defaultValue={filtriConsole.a} className="block border rounded p-1" />
        </label>
        <button type="submit" className="rounded border px-3 py-1 text-sm">Filtra</button>
        <a
          href={`/api/admin/generazioni/csv?${new URLSearchParams(
            Object.fromEntries(Object.entries(filtriConsole).filter(([, v]) => v)),
          ).toString()}`}
          data-testid="generazioni-csv"
          className="rounded border px-3 py-1 text-sm"
        >
          Esporta CSV
        </a>
      </form>
      {stato === "vietato" ? (
        <p role="alert">Questa pagina è riservata ad admin e superuser.</p>
      ) : (
        <>
          <VistaGenerazioni
            righe={righe}
            degradato={stato === "irraggiungibile" ? motivo : undefined}
          />
          <VistaRegistroCompleto righe={complete} />
          {registroPagine > 1 && (
            <div className="flex gap-3 text-sm" data-testid="generazioni-pagine">
              {registroPagina > 1 && (
                <a className="underline" href={`?pagina=${registroPagina - 1}`}>Precedente</a>
              )}
              <span>Pagina {registroPagina} di {registroPagine}</span>
              {registroPagina < registroPagine && (
                <a className="underline" href={`?pagina=${registroPagina + 1}`}>Successiva</a>
              )}
            </div>
          )}
        </>
      )}
    </main>
  );
}
