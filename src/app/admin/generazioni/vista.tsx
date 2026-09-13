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


// ─────────────────────────────────────────────────────────────────────────────
// IL REGISTRO COMPLETO (lettera 331, tabella `generazione_ai` v69): una riga
// per OGNI generazione cara — Pro o gratis, riuscita o fallita — con
// operazione, modello, esito e costo stimato. Append-only: nessuna riga si
// tocca. È la parte aperta della voce 117, chiusa qui.
// ─────────────────────────────────────────────────────────────────────────────

export interface RigaCompleta {
  quando: string;
  chi: string;
  operazione: string;
  modello: string;
  esito: string;
  costo: string | null;
  /** L'ID dello stile scelto, dal jsonb opzioni (lettera 268). */
  stile: string;
  dettaglio: string;
}

/** Le righe del registro completo diventano righe da disegnare, senza sorprese. */
export const righeCompleteDa = (righe: Record<string, unknown>[]): RigaCompleta[] =>
  righe.map((r) => ({
    quando: String(r.quando ?? ""),
    chi: String(r.chi ?? ""),
    operazione: String(r.operazione ?? ""),
    modello: String(r.modello ?? ""),
    esito: String(r.esito ?? ""),
    costo: r.costo === null || r.costo === undefined ? null : String(r.costo),
    stile: typeof r.stile === "string" ? r.stile : "",
    dettaglio: String(r.dettaglio ?? ""),
  }));

export const VistaRegistroCompleto = ({ righe }: { righe: RigaCompleta[] }) => (
  <section data-testid="registro-completo">
    <h2 className="text-lg font-semibold">Registro completo delle generazioni</h2>
    <p className="mb-2 text-sm text-muted-foreground">
      Append-only: una riga per ogni generazione cara, anche gratis e fallita.
      La retention non è stata decisa: nulla viene cancellato.
    </p>
    {righe.length === 0 ? (
      <p className="text-sm text-muted-foreground">
        Il registro completo è vuoto: le prime generazioni vi entreranno appena
        la migrazione v69 è applicata.
      </p>
    ) : (
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="text-left text-muted-foreground">
            <th className="border-b p-2">quando</th>
            <th className="border-b p-2">chi</th>
            <th className="border-b p-2">operazione</th>
            <th className="border-b p-2">modello</th>
            <th className="border-b p-2">esito</th>
            <th className="border-b p-2">costo st.</th>
            <th className="border-b p-2">stile</th>
            <th className="border-b p-2">dettaglio</th>
          </tr>
        </thead>
        <tbody>
          {righe.map((r, i) => (
            <tr key={i}>
              <td className="border-b p-2 align-top whitespace-nowrap">{r.quando}</td>
              <td className="border-b p-2 align-top">{r.chi}</td>
              <td className="border-b p-2 align-top">{r.operazione}</td>
              <td className="border-b p-2 align-top">{r.modello}</td>
              <td className="border-b p-2 align-top">{r.esito}</td>
              <td className="border-b p-2 align-top">{r.costo ?? "—"}</td>
              <td className="border-b p-2 align-top">{r.stile}</td>
              <td className="border-b p-2 align-top">{r.dettaglio.slice(0, 120)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    )}
  </section>
);