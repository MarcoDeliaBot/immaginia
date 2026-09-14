"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LA VISTA DELLE IMPORT CON LICENZA (voce 296-r, lettera 395).
//
// È pura: riceve righe già lette dal sorvegliante e le disegna. Non sa che
// esiste il database — la pagina (`page.tsx`) fa la guardia e la query, e la
// prova browser la renderizza con righe finte sulla preview /dev.
//
// Il filtro è PER FONTE (il campo «fonte» della licenza dichiarata: «export
// elementor», «yft-design», …): chi governa cerca la fonte, vede la licenza.
// ─────────────────────────────────────────────────────────────────────────────
import * as React from "react";
import { useState } from "react";

export interface RigaImport {
  chiave: string;
  nome: string;
  spdx: string;
  fonte: string;
  url: string;
  email: string;
  updatedAt: string;
}

/** Le righe del database diventano righe da disegnare, senza sorprese di tipo. */
export const righeDa = (righe: Record<string, unknown>[]): RigaImport[] =>
  righe.map((r) => ({
    chiave: String(r.chiave ?? ""),
    nome: String(r.nome ?? ""),
    spdx: String(r.spdx ?? ""),
    fonte: String(r.fonte ?? ""),
    url: String(r.url ?? ""),
    email: String(r.email ?? ""),
    updatedAt: String(r.updatedAt ?? ""),
  }));

/** Il filtro per fonte: sottostringa, senza distinzione di maiuscole. Una
 * fonte vuota non filtra niente. */
export const filtraPerFonte = (
  righe: readonly RigaImport[],
  fonte: string,
): RigaImport[] => {
  const ago = fonte.trim().toLowerCase();
  if (!ago) return [...righe];
  return righe.filter((r) => r.fonte.toLowerCase().includes(ago));
};

export const VistaImportLicenze = ({
  righe,
  degradato,
}: {
  righe: RigaImport[];
  /** Se la lettura è fallita (database irraggiungibile), lo dice. */
  degradato?: string;
}) => {
  const [fonte, setFonte] = useState("");
  const visibili = filtraPerFonte(righe, fonte);
  return (
    <section>
      {degradato ? (
        <p role="alert">
          ⚠️ Elenco non raggiungibile ({degradato}): potrebbe non essere completo.
        </p>
      ) : null}
      <form
        className="mb-3 flex flex-wrap items-end gap-3"
        data-testid="import-licenze-filtri"
        onSubmit={(e) => e.preventDefault()}
      >
        <label className="text-sm">
          fonte
          <input
            value={fonte}
            onChange={(e) => setFonte(e.target.value)}
            data-testid="import-licenze-filtro"
            placeholder="es. yft, elementor, gutenberg…"
            className="block rounded border p-1"
          />
        </label>
        <span className="text-xs text-muted-foreground" data-testid="import-licenze-conteggio">
          {visibili.length} di {righe.length} import con licenza
        </span>
      </form>
      {visibili.length === 0 ? (
        <p data-testid="import-licenze-vuoto">
          Nessuna import con licenza corrisponde: il sorvegliante scrive una riga
          solo per i template portati da fuori con la licenza dichiarata.
        </p>
      ) : (
        <table className="w-full text-sm" data-testid="import-licenze-tabella">
          <thead>
            <tr className="text-left text-xs uppercase text-muted-foreground">
              <th className="p-2">template</th>
              <th className="p-2">licenza</th>
              <th className="p-2">fonte</th>
              <th className="p-2">url</th>
              <th className="p-2">aggiornato</th>
            </tr>
          </thead>
          <tbody>
            {visibili.map((r) => (
              <tr key={r.chiave} data-testid="import-licenze-riga" className="border-t">
                <td className="p-2 font-semibold">
                  {r.nome}
                  {r.email ? (
                    <span className="block text-xs font-normal text-muted-foreground">{r.email}</span>
                  ) : null}
                </td>
                <td className="p-2" data-testid="import-licenze-licenza">
                  {r.spdx || "non-dichiarata"}
                </td>
                <td className="p-2">{r.fonte || "—"}</td>
                <td className="max-w-60 truncate p-2">
                  {r.url ? (
                    <a href={r.url} className="underline" rel="noreferrer noopener" target="_blank">
                      {r.url}
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="p-2 text-xs text-muted-foreground">{r.updatedAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
};
