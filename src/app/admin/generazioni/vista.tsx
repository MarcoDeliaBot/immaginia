// ─────────────────────────────────────────────────────────────────────────────
// LA VISTA DEL REGISTRO DELLE GENERAZIONI CONSERVATE (incarico 181, voce 117).
//
// È pura: riceve righe già lette e le disegna. Non sa che esiste il database,
// quindi la prova la renderizza con righe finte senza mock e senza rete.
// La pagina (`page.tsx`) fa la guardia, la query e gli passa le righe.
//
// ⚠️ COSA MOSTRA, E CHE COSA NON PUÒ MOSTRARE: le generazioni CONSERVATE dal
// Pro (tabella `immagine_generata`, v39). Il registro COMPLETO — anche le
// gratis, le fallite, con costo e fornitore — non esiste ancora: è la parte
// aperta della voce 117, e serve una migrazione che qui non si tocca.
// ─────────────────────────────────────────────────────────────────────────────

/** Una riga già normalizzata: pronta da disegnare, niente undefined. */
import * as React from "react";

export interface Riga {
  chiave: string;
  prompt: string;
  width: number;
  height: number;
  createdAt: string;
  email: string;
  nome: string;
}

/** Le righe del database diventano righe da disegnare, senza sorprese di tipo. */
export const righeDaEsito = (righe: Record<string, unknown>[]): Riga[] =>
  righe.map((r) => ({
    chiave: String(r.chiave ?? ""),
    prompt: String(r.prompt ?? ""),
    width: Number(r.width ?? 0),
    height: Number(r.height ?? 0),
    createdAt: String(r.createdAt ?? ""),
    email: String(r.email ?? ""),
    nome: String(r.nome ?? ""),
  }));

const chi = (r: Riga): string => r.email || r.nome || "(utente non risolto)";

export const VistaGenerazioni = ({
  righe,
  degradato,
}: {
  righe: Riga[];
  /** Se la lettura è fallita (database, tabella non ancora migrata), lo dice. */
  degradato?: string;
}) => (
  <section>
    {degradato ? (
      <p role="alert">
        ⚠️ Registro non raggiungibile ({degradato}): l&apos;elenco qui sotto potrebbe
        non essere completo.
      </p>
    ) : null}
    {righe.length === 0 && !degradato ? (
      <p>
        Nessuna generazione conservata: il registro tiene le immagini che il Pro
        ha conservato, e per ora questo elenco è vuoto.
      </p>
    ) : null}
    {righe.length > 0 ? (
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="text-left text-muted-foreground">
            <th className="border-b p-2">quando</th>
            <th className="border-b p-2">chi</th>
            <th className="border-b p-2">prompt</th>
            <th className="border-b p-2">misura</th>
          </tr>
        </thead>
        <tbody>
          {righe.map((r) => (
            <tr key={r.chiave}>
              <td className="border-b p-2 align-top whitespace-nowrap">
                {r.createdAt}
              </td>
              <td className="border-b p-2 align-top">{chi(r)}</td>
              <td className="border-b p-2 align-top">
                {r.prompt.slice(0, 160)}
                {r.prompt.length > 160 ? "…" : ""}
              </td>
              <td className="border-b p-2 align-top whitespace-nowrap">
                {r.width}×{r.height}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    ) : null}
  </section>
);
