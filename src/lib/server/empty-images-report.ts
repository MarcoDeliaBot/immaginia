// ─────────────────────────────────────────────────────────────────────────────
// QUANTE IMMAGINI SONO STATE AZZERATE, E DOVE (28/7).
//
// Il difetto corretto oggi: quando un'immagine non si caricava, il salvataggio
// automatico la riscriveva con `src` vuoto e il riferimento spariva. La
// riparazione dei link non tocca questi casi — non c'è più niente da
// riscrivere — quindi non compaiono in quel conteggio e restano invisibili
// finché qualcuno non apre il progetto e trova un riquadro vuoto.
//
// ── PERCHÉ SI CONTA IN SQL E NON IN JAVASCRIPT ──
// Contare in JavaScript vorrebbe dire tirare fuori dal database il JSON di
// ogni progetto sospetto: megabyte di disegni per ottenere dei numeri. È
// esattamente il modo in cui il 26/7 la quota Neon è finita. Qui la sottrazione
// fra la lunghezza del testo e quella dello stesso testo senza il pezzo cercato
// dà il conteggio **dentro Postgres**: esce solo una riga per progetto, con un
// nome e due numeri.
//
// ── DUE FORME, NON UNA ──
// `"src":""` è la forma nel documento principale. Nelle pagine di un progetto
// multipagina il documento è annidato come stringa, quindi le virgolette sono
// protette e la stessa cosa si scrive `\"src\":\"\"`. Cercare solo la prima
// direbbe «nessun danno» proprio sui deck, che sono i progetti più lunghi da
// rifare.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

export interface ProgettoConVuoti {
  id: string;
  nome: string;
  quante: number;
}

export interface EmptyImagesReport {
  progetti: number;
  immagini: number;
  elenco: ProgettoConVuoti[];
}

const numero = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
};

export const contaImmaginiAzzerate = async (
  limite = 200,
): Promise<EmptyImagesReport> => {
  const report: EmptyImagesReport = { progetti: 0, immagini: 0, elenco: [] };
  try {
    const righe = rowsOf(
      await db.execute(sql`
        SELECT "id", "name",
          (length("json") - length(replace("json", '"src":""', ''))) / 8 AS "diretti",
          (length("json") - length(replace("json", '\\"src\\":\\"\\"', ''))) / 12 AS "annidati"
        FROM "project"
        WHERE "json" LIKE '%"src":""%' OR "json" LIKE '%\\"src\\":\\"\\"%'
        ORDER BY "updatedAt" DESC
        LIMIT ${limite}
      `),
    ) as Record<string, unknown>[];

    for (const riga of righe) {
      const quante = numero(riga.diretti) + numero(riga.annidati);
      if (!quante) continue;
      report.progetti += 1;
      report.immagini += quante;
      report.elenco.push({
        id: String(riga.id ?? ""),
        nome: String(riga.name ?? "").trim() || "(senza nome)",
        quante,
      });
    }
  } catch {
    // Database irraggiungibile: si torna zero invece di far esplodere il
    // pannello di chi sta cercando di capire quanto ha perso.
  }
  return report;
};
