"use client";

import { useCallback, useEffect, useState } from "react";

import { adminHeaders } from "./admin-types";

// ─────────────────────────────────────────────────────────────────────────────
// GLI STILI DI TESTO, GESTITI DA ADMIN (voce 245). Il pannello Admin è
// italiano-first: stringhe dirette, non 36 dizionari (come le altre sezioni).
//
// Una tabella sola per i due tipi: il campo "tipo" dice se la riga è un preset
// di effetto o una coppia tipografica. Le azioni parlano con
// /api/admin/text-styles; l'anteprima di un preset riusa il previewCss che il
// JSON porta dentro (lo stesso che usa la sidebar dell'editor).
// ─────────────────────────────────────────────────────────────────────────────

type Riga = {
  id: string;
  tipo: string;
  nome: string;
  json: string;
  origine: string;
  modificato: boolean;
};

type Forma = {
  tipo: "preset" | "coppia";
  nome: string;
  json: string;
};

const VUOTA: Forma = { tipo: "preset", nome: "", json: "" };

export const AdminTextStylesSection = ({ adminKey }: { adminKey: string }) => {
  const [righe, setRighe] = useState<Riga[]>([]);
  const [caricamento, setCaricamento] = useState(true);
  const [nota, setNota] = useState<string | null>(null);
  const [forma, setForma] = useState<Forma | null>(null);
  const [editId, setEditId] = useState<string | null>(null);

  const carica = useCallback(async () => {
    setCaricamento(true);
    try {
      const r = await fetch("/api/admin/text-styles", {
        headers: adminHeaders(adminKey, true),
        cache: "no-store",
      });
      const j = await r.json().catch(() => ({ presets: [], coppie: [] }));
      setRighe([...(j.presets ?? []), ...(j.coppie ?? [])]);
    } catch {
      setRighe([]);
    } finally {
      setCaricamento(false);
    }
  }, [adminKey]);

  useEffect(() => {
    void carica();
  }, [carica]);

  const salva = useCallback(async () => {
    if (!forma || !forma.nome.trim()) return;
    const url = editId
      ? `/api/admin/text-styles/${encodeURIComponent(editId)}`
      : "/api/admin/text-styles";
    const r = await fetch(url, {
      method: editId ? "PATCH" : "POST",
      headers: adminHeaders(adminKey, true),
      body: JSON.stringify({ tipo: forma.tipo, nome: forma.nome.trim(), json: forma.json }),
    });
    const j = await r.json().catch(() => ({ ok: false }));
    if (j.ok) {
      setForma(null);
      setEditId(null);
      setNota(editId ? "Stile aggiornato." : "Stile creato.");
      await carica();
    } else {
      setNota(j.error ?? "Errore di salvataggio.");
    }
  }, [adminKey, forma, editId, carica]);

  const duplica = useCallback(
    async (id: string) => {
      const r = await fetch(`/api/admin/text-styles/duplica/${encodeURIComponent(id)}`, {
        method: "POST",
        headers: adminHeaders(adminKey, true),
      });
      if (r.ok) {
        setNota("Duplicato.");
        await carica();
      } else {
        setNota("Duplicazione non riuscita.");
      }
    },
    [adminKey, carica],
  );

  const elimina = useCallback(
    async (id: string) => {
      if (!window.confirm("Eliminare questo stile? L'azione non si annulla.")) return;
      const r = await fetch(`/api/admin/text-styles/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: adminHeaders(adminKey, true),
      });
      if (r.ok) {
        setNota("Eliminato.");
        await carica();
      } else {
        setNota("Eliminazione non riuscita.");
      }
    },
    [adminKey, carica],
  );

  const anteprimaStile = (riga: Riga) => {
    try {
      const dati = JSON.parse(riga.json);
      if (riga.tipo === "preset") {
        return (
          <span style={dati.previewCss ?? { fontFamily: dati.fontFamily }} className="whitespace-nowrap">
            {dati.text ?? riga.nome}
          </span>
        );
      }
      return (
        <span className="flex items-baseline gap-2">
          <span style={{ fontFamily: dati.titleFont, fontWeight: dati.titleWeight, color: dati.titleColor }}>
            {dati.titleFont}
          </span>
          <span className="text-slate-400">+</span>
          <span style={{ fontFamily: dati.bodyFont, color: dati.bodyColor }}>{dati.bodyFont}</span>
        </span>
      );
    } catch {
      return <span className="text-red-600">JSON illeggibile</span>;
    }
  };

  return (
    <section className="rounded-xl border bg-card p-4" data-testid="admin-text-styles">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold">Stili di testo</h2>
          <p className="text-[13px] text-muted-foreground">
            Preset di effetto e coppie tipografiche: crea, modifica, duplica. L&#39;editor li mostra insieme a quelli di serie.
          </p>
        </div>
        <button
          type="button"
          data-testid="admin-text-styles-add"
          onClick={() => {
            setForma({ ...VUOTA });
            setEditId(null);
          }}
          className="rounded-lg border px-3 py-2 text-[13px] font-medium transition hover:border-primary/50"
        >
          Aggiungi stile
        </button>
      </div>

      {forma && (
        <div className="mb-3 space-y-2 rounded-lg border bg-background p-3" data-testid="admin-text-styles-form">
          <div className="flex flex-wrap gap-2">
            <select
              value={forma.tipo}
              disabled={Boolean(editId)}
              onChange={(e) => setForma({ ...forma, tipo: e.target.value as Forma["tipo"] })}
              className="h-9 rounded-md border bg-transparent px-2 text-[13px]"
              aria-label="Tipo di stile"
            >
              <option value="preset">Preset di effetto</option>
              <option value="coppia">Coppia tipografica</option>
            </select>
            <input
              value={forma.nome}
              onChange={(e) => setForma({ ...forma, nome: e.target.value })}
              placeholder="Nome mostrato in tabella"
              className="h-9 flex-1 rounded-md border bg-transparent px-2 text-[13px]"
              aria-label="Nome dello stile"
            />
          </div>
          <textarea
            value={forma.json}
            onChange={(e) => setForma({ ...forma, json: e.target.value })}
            placeholder='JSON dello stile, es. {"text":"SALDI","fontFamily":"Anton","fontSize":96,"fill":"#111827","previewCss":{"fontFamily":"Anton","color":"#111827"}}'
            rows={6}
            className="w-full rounded-md border bg-transparent p-2 font-mono text-[12px]"
            aria-label="JSON dello stile"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void salva()}
              className="rounded-lg bg-primary px-3 py-2 text-[13px] font-medium text-primary-foreground"
            >
              {editId ? "Salva modifiche" : "Crea stile"}
            </button>
            <button
              type="button"
              onClick={() => {
                setForma(null);
                setEditId(null);
              }}
              className="rounded-lg border px-3 py-2 text-[13px]"
            >
              Annulla
            </button>
          </div>
        </div>
      )}

      {nota && <p className="mb-2 text-[13px] text-muted-foreground">{nota}</p>}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-b text-muted-foreground">
              <th className="py-2 pr-3 font-medium">Nome</th>
              <th className="py-2 pr-3 font-medium">Tipo</th>
              <th className="py-2 pr-3 font-medium">Anteprima</th>
              <th className="py-2 pr-3 font-medium">Origine</th>
              <th className="py-2 font-medium">Azioni</th>
            </tr>
          </thead>
          <tbody>
            {caricamento && (
              <tr>
                <td colSpan={5} className="py-3 text-muted-foreground">
                  Carico…
                </td>
              </tr>
            )}
            {!caricamento && righe.length === 0 && (
              <tr>
                <td colSpan={5} className="py-3 text-muted-foreground">
                  Nessuno stile ancora: premi &laquo;Aggiungi stile&raquo;.
                </td>
              </tr>
            )}
            {righe.map((riga) => (
              <tr key={riga.id} className="border-b last:border-0">
                <td className="py-2 pr-3 font-medium">
                  {riga.nome}
                  {riga.modificato && (
                    <span className="ml-2 rounded bg-amber-100 px-1.5 text-[11px] text-amber-800">modificato</span>
                  )}
                </td>
                <td className="py-2 pr-3">{riga.tipo === "preset" ? "Preset" : "Coppia"}</td>
                <td className="py-2 pr-3">{anteprimaStile(riga)}</td>
                <td className="py-2 pr-3">{riga.origine}</td>
                <td className="py-2">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setForma({ tipo: riga.tipo === "preset" ? "preset" : "coppia", nome: riga.nome, json: riga.json });
                        setEditId(riga.id);
                      }}
                      className="rounded border px-2 py-1 text-[12px] hover:border-primary/50"
                    >
                      Modifica
                    </button>
                    <button
                      type="button"
                      onClick={() => void duplica(riga.id)}
                      className="rounded border px-2 py-1 text-[12px] hover:border-primary/50"
                    >
                      Duplica
                    </button>
                    <button
                      type="button"
                      onClick={() => void elimina(riga.id)}
                      className="rounded border border-red-200 px-2 py-1 text-[12px] text-red-700 hover:border-red-400"
                    >
                      Elimina
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
