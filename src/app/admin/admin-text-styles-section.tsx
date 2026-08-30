"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

import { adminHeaders } from "./admin-types";
import { fonts } from "@/features/editor/catalogs/fonts";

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
  const [collassato, setCollassato] = useState(
    () => localStorage.getItem("admin.textStyles.collapsed") === "1",
  );
  const [righe, setRighe] = useState<Riga[]>([]);
  const [caricamento, setCaricamento] = useState(true);
  const [nota, setNota] = useState<string | null>(null);
  const [forma, setForma] = useState<Forma | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [jsonValido, setJsonValido] = useState(true);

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

  const toggleCollasso = () => {
    const nuovo = !collassato;
    setCollassato(nuovo);
    try {
      localStorage.setItem("admin.textStyles.collapsed", nuovo ? "1" : "0");
    } catch {}
  };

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

  // ── ANTEPRIMA IN TEMPO REALE (voce 254) ──
  // Il JSON dell'editor viene provato a ogni battitura: se è valido,
  // l'anteprima si aggiorna; se non lo è, resta l'ultimo stato valido e un
  // messaggio discreto dice perché. Mai un crash.
  const parsed = useMemo(() => {
    if (!forma) return null;
    try {
      const d = JSON.parse(forma.json);
      if (typeof d !== "object" || d === null) return null;
      return d as Record<string, unknown>;
    } catch {
      return null;
    }
  }, [forma]);

  const fontNota = useMemo(() => {
    if (!parsed) return null;
    const tf = String(parsed.titleFont ?? "");
    const bf = String(parsed.bodyFont ?? "");
    if (tf && !fonts.includes(tf)) return `Font titolo «${tf}» non tra i nostri`;
    if (bf && !fonts.includes(bf)) return `Font corpo «${bf}» non tra i nostri`;
    return null;
  }, [parsed]);

  const stileTitolo: React.CSSProperties = parsed
    ? {
        fontFamily: String(parsed.titleFont ?? "sans-serif"),
        fontWeight: Number(parsed.titleWeight ?? 700),
        color: String(parsed.titleColor ?? "#1a1a2e"),
      }
    : {};
  const stileCorpo: React.CSSProperties = parsed
    ? {
        fontFamily: String(parsed.bodyFont ?? "sans-serif"),
        fontWeight: Number(parsed.bodyWeight ?? 400),
        color: String(parsed.bodyColor ?? "#475569"),
      }
    : {};
  const coloreAccento = typeof parsed?.accent === "string" ? parsed.accent : "#7c3aed";
  const allineamento = typeof parsed?.align === "string" ? parsed.align : "left";

  return (
    <section className="rounded-xl border bg-card" data-testid="admin-text-styles">
      <button
        type="button"
        className="flex w-full items-center justify-between p-4 text-left"
        onClick={toggleCollasso}
        data-testid="admin-text-styles-toggle"
        aria-expanded={!collassato}
      >
        <span className="text-[15px] font-semibold">Stili di testo</span>
        {collassato ? (
          <ChevronDown className="size-4 text-muted-foreground" />
        ) : (
          <ChevronUp className="size-4 text-muted-foreground" />
        )}
      </button>

      {!collassato && (
        <div className="space-y-3 p-4 pt-0">
          <p className="text-[13px] text-muted-foreground">
            Preset di effetto e coppie tipografiche: crea, modifica, duplica.
          </p>

          {nota && <p className="text-[13px] text-muted-foreground">{nota}</p>}

          <button
            type="button"
            data-testid="admin-text-styles-add"
            onClick={() => {
              setForma({ tipo: "preset", nome: "", json: "" });
              setEditId(null);
            }}
            className="rounded-lg border px-3 py-2 text-[13px] font-medium transition hover:border-primary/50"
          >
            Aggiungi stile
          </button>

          {forma && (
            <div className="space-y-2 rounded-lg border bg-background p-3" data-testid="admin-text-styles-form">
              <div className="flex flex-wrap gap-2">
                <select
                  value={forma.tipo}
                  disabled={Boolean(editId)}
                  onChange={(e) => setForma({ ...forma, tipo: e.target.value as "preset" | "coppia" })}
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

              {forma.tipo === "coppia" && parsed && (
                <div className="grid grid-cols-2 gap-2" data-testid="admin-style-fields">
                  <label className="block">
                    <span className="text-[11px] text-muted-foreground">Font titolo</span>
                    <select
                      value={String(parsed.titleFont ?? "")}
                      onChange={(e) => {
                        const d = { ...parsed, titleFont: e.target.value };
                        setForma({ ...forma, json: JSON.stringify(d, null, 1) });
                      }}
                      data-testid="admin-style-font-title"
                      className="mt-1 w-full rounded-md border bg-transparent px-2 py-1.5 text-[12px]"
                    >
                      {fonts.map((f) => <option key={f} value={f}>{f}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-muted-foreground">Font corpo</span>
                    <select
                      value={String(parsed.bodyFont ?? "")}
                      onChange={(e) => {
                        const d = { ...parsed, bodyFont: e.target.value };
                        setForma({ ...forma, json: JSON.stringify(d, null, 1) });
                      }}
                      data-testid="admin-style-font-body"
                      className="mt-1 w-full rounded-md border bg-transparent px-2 py-1.5 text-[12px]"
                    >
                      {fonts.map((f) => <option key={f} value={f}>{f}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-muted-foreground">Colore titolo</span>
                    <input
                      type="color"
                      value={String(parsed.titleColor ?? "#1a1a2e")}
                      onChange={(e) => {
                        const d = { ...parsed, titleColor: e.target.value };
                        setForma({ ...forma, json: JSON.stringify(d, null, 1) });
                      }}
                      data-testid="admin-style-color-title"
                      className="mt-1 h-7 w-full rounded border"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-muted-foreground">Colore corpo</span>
                    <input
                      type="color"
                      value={String(parsed.bodyColor ?? "#475569")}
                      onChange={(e) => {
                        const d = { ...parsed, bodyColor: e.target.value };
                        setForma({ ...forma, json: JSON.stringify(d, null, 1) });
                      }}
                      data-testid="admin-style-color-body"
                      className="mt-1 h-7 w-full rounded border"
                    />
                  </label>
                </div>
              )}

              {forma.tipo === "coppia" && parsed && (
                <div
                  className="rounded-lg border bg-slate-50 p-4 text-center dark:bg-slate-900"
                  data-testid="admin-style-preview"
                  style={{ textAlign: allineamento as "left" | "center" | "right" }}
                >
                  <p
                    data-testid="admin-style-preview-title"
                    style={{ ...stileTitolo, fontSize: 28, lineHeight: 1.2 }}
                  >
                    Titolo di esempio
                  </p>
                  <p
                    data-testid="admin-style-preview-body"
                    style={{ ...stileCorpo, fontSize: 14, marginTop: 4 }}
                  >
                    Riga di corpo per il confronto dei caratteri.
                  </p>
                  <span
                    className="mt-2 inline-block rounded px-2 py-0.5 text-[12px] font-medium"
                    style={{ background: coloreAccento, color: "#fff" }}
                  >
                    accento
                  </span>
                  {fontNota && (
                    <p className="mt-2 text-[11px] text-amber-700">{fontNota}</p>
                  )}
                  {!jsonValido && (
                    <p className="mt-1 text-[11px] text-red-600">JSON non valido</p>
                  )}
                </div>
              )}

              {/* ── ANTEPRIMA DEI PRESET DI EFFETTO (voce 264, completamento) ──
                Marco stava modificando BEACH e non vedeva nulla: l'anteprima
                live era nata solo per le coppie. Il JSON di un preset porta
                GIÀ tutto quello che serve — `previewCss` (fontFamily,
                fontWeight, fontSize, color, textShadow, letterSpacing) — e si
                renderizza così com'è, con il ripiego su
                fontFamily/fontWeight/fill quando `previewCss` manca. Lo stesso
                `parsed` delle coppie fa da parser: JSON rotto = nessun
                ridisegno (resta l'ultimo render) + il messaggio già a schermo.
                Nessun dato inventato: si mostra solo ciò che il JSON dice. */}
              {forma.tipo === "preset" && parsed && (() => {
                const pc = parsed.previewCss;
                const stile: React.CSSProperties =
                  typeof pc === "object" && pc !== null
                    ? (pc as React.CSSProperties)
                    : {
                        fontFamily: typeof parsed.fontFamily === "string" ? parsed.fontFamily : undefined,
                        fontWeight: typeof parsed.fontWeight === "number" ? parsed.fontWeight : undefined,
                        color: typeof parsed.fill === "string" ? parsed.fill : undefined,
                        fontSize: typeof parsed.fontSize === "number" ? parsed.fontSize : undefined,
                      };
                return (
                  <div
                    className="overflow-hidden rounded-lg border bg-slate-50 p-4 text-center dark:bg-slate-900"
                    data-testid="admin-style-preview-preset"
                  >
                    <span
                      style={{
                        ...stile,
                        // il testo del preset è scritto per il foglio, non per
                        // la casella: senza il limite un corpo grande esce dai
                        // bordi e l'anteprima sembra rotta quando funziona
                        fontSize: typeof stile.fontSize === "number" && stile.fontSize > 96 ? 96 : (stile.fontSize ?? 32),
                        lineHeight: 1.25,
                        wordBreak: "break-word",
                        display: "inline-block",
                        maxWidth: "100%",
                      }}
                    >
                      {typeof parsed.text === "string" && parsed.text ? parsed.text : forma.nome}
                    </span>
                  </div>
                );
              })()}

              <textarea
                value={forma.json}
                onChange={(e) => {
                  setForma({ ...forma, json: e.target.value });
                  try {
                    JSON.parse(e.target.value);
                    setJsonValido(true);
                  } catch {
                    setJsonValido(false);
                  }
                }}
                placeholder='JSON dello stile…'
                rows={6}
                className="w-full rounded-md border bg-transparent p-2 font-mono text-[12px]"
                aria-label="JSON dello stile"
              />
              {!jsonValido && (
                <p className="text-[11px] text-red-600">JSON non valido</p>
              )}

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
                  onClick={() => { setForma(null); setEditId(null); }}
                  className="rounded-lg border px-3 py-2 text-[13px]"
                >
                  Annulla
                </button>
              </div>
            </div>
          )}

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
                  <tr><td colSpan={5} className="py-3 text-muted-foreground">Carico…</td></tr>
                )}
                {!caricamento && righe.length === 0 && (
                  <tr><td colSpan={5} className="py-3 text-muted-foreground">Nessuno stile ancora.</td></tr>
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
                        <button type="button" onClick={() => {
                          setForma({ tipo: riga.tipo === "preset" ? "preset" : "coppia", nome: riga.nome, json: riga.json });
                          setEditId(riga.id);
                        }} className="rounded border px-2 py-1 text-[12px] hover:border-primary/50">Modifica</button>
                        <button type="button" onClick={() => void duplica(riga.id)} className="rounded border px-2 py-1 text-[12px] hover:border-primary/50">Duplica</button>
                        <button type="button" onClick={() => void elimina(riga.id)} className="rounded border border-red-200 px-2 py-1 text-[12px] text-red-700 hover:border-red-400">Elimina</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
