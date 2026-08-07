"use client";

// ─────────────────────────────────────────────────────────────────────────────
// GESTIONE TEMPLATE — estratta da `page.tsx` (2/8).
//
// ── PERCHÉ È USCITA ──
// Marco: «la pagina admin è troppo disordinata, collaps le voci gestione
// template e attività recenti». Richiudere una sezione costa tre righe nel file
// che la monta — e `page.tsx` era a 904 righe contro un tetto di 911. Sette
// righe per otto sezioni da richiudere: non ci stava, e il tetto ha fatto
// esattamente il lavoro per cui esiste. Ha provocato l'estrazione invece del
// permesso.
//
// Questa sezione era la candidata giusta e non a caso: è l'unico pezzo del
// pannello che porta con sé **stato proprio** (l'elenco, gli utenti a cui
// riassegnare, la riga in rinomina) e non lo condivide con nessun altro. Le
// altre sezioni leggono dati che `page.tsx` carica per tutti; questa no. Se ne
// va con le sue cinque `useState` e i suoi quattro gestori, e nel file grande
// resta una riga.
//
// ── COSA NON È CAMBIATO ──
// Nessun `data-testid`. `admin-templates` è ancora l'identità della sezione,
// solo che adesso vive sul `<details>` invece che sulla `<section>` — così
// `smoke-admin-aree` continua a vederla (un blocco chiuso ha comunque un
// ingombro: il titolo) e `apriBlocco` la apre come farebbe una persona.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useState } from "react";
import { Crown, LayoutTemplate, Pencil, RefreshCw, Save, Trash2, X } from "lucide-react";

import { AdminBlocco } from "./admin-blocco";
import { adminHeaders, type TemplateRow, type UserLite } from "./admin-types";
import {
  freschezzaModelli,
  spiegaFreschezza,
} from "@/features/templates/freschezza";

export const AdminTemplatesSection = ({
  adminKey,
  canEditRoles,
  authed,
}: {
  adminKey: string;
  canEditRoles: boolean;
  authed: boolean;
}) => {
  const [tpls, setTpls] = useState<TemplateRow[]>([]);
  const [tplUsers, setTplUsers] = useState<UserLite[]>([]);
  const [tplLoading, setTplLoading] = useState(false);
  const [tplEditId, setTplEditId] = useState<string | null>(null);
  const [tplEditName, setTplEditName] = useState("");

  // ── carica l'elenco (cross-owner) + gli utenti a cui si può riassegnare ──
  const loadTemplates = useCallback(async () => {
    setTplLoading(true);
    try {
      const [rt, ru] = await Promise.all([
        fetch("/api/admin/manage-templates", { headers: adminHeaders(adminKey) }),
        fetch("/api/admin/users-list", { headers: adminHeaders(adminKey) }),
      ]);
      const jt = await rt.json().catch(() => ({ list: [] }));
      const ju = await ru.json().catch(() => ({ list: [] }));
      setTpls((jt.list ?? []) as TemplateRow[]);
      setTplUsers((ju.list ?? []) as UserLite[]);
    } catch {
      /* rete: elenco vuoto */
    } finally {
      setTplLoading(false);
    }
  }, [adminKey]);

  const renameTemplate = useCallback(
    async (id: string, name: string) => {
      if (!name.trim()) return false;
      try {
        const r = await fetch(`/api/admin/manage-templates/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: adminHeaders(adminKey, true),
          body: JSON.stringify({ name: name.trim() }),
        });
        if (!r.ok) return false;
        setTpls((ts) => ts.map((t) => (t.id === id ? { ...t, name: name.trim() } : t)));
        return true;
      } catch {
        return false;
      }
    },
    [adminKey],
  );

  // ── L'INTERRUTTORE «SOLO PRO» (2/8, richiesta di Marco) ──
  // Ottimistico come la riassegnazione, e con lo stesso ripristino: premere e
  // aspettare mezzo secondo un pallino, per una spunta, e' peggio che vedere
  // il cambio subito e vederlo tornare indietro se il server dice no.
  const togglePro = useCallback(
    async (id: string, pro: boolean) => {
      const prev = tpls;
      setTpls((ts) => ts.map((t) => (t.id === id ? { ...t, isPro: pro } : t)));
      try {
        const r = await fetch(`/api/admin/manage-templates/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: adminHeaders(adminKey, true),
          body: JSON.stringify({ isPro: pro }),
        });
        if (!r.ok) throw new Error();
      } catch {
        setTpls(prev);
      }
    },
    [adminKey, tpls],
  );

  const reassignTemplate = useCallback(
    async (id: string, userId: string) => {
      const owner = tplUsers.find((u) => u.id === userId);
      const prev = tpls;
      setTpls((ts) =>
        ts.map((t) =>
          t.id === id
            ? { ...t, userId, ownerEmail: owner?.email ?? t.ownerEmail, ownerName: owner?.name ?? null }
            : t,
        ),
      );
      try {
        const r = await fetch(`/api/admin/manage-templates/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: adminHeaders(adminKey, true),
          body: JSON.stringify({ userId }),
        });
        if (!r.ok) throw new Error();
      } catch {
        setTpls(prev);
      }
    },
    [adminKey, tpls, tplUsers],
  );

  const deleteTemplate = useCallback(
    async (id: string, mode: "unpublish" | "purge") => {
      const prev = tpls;
      setTpls((ts) => ts.filter((t) => t.id !== id)); // ottimistico
      try {
        const r = await fetch(
          `/api/admin/manage-templates/${encodeURIComponent(id)}?mode=${mode}`,
          { method: "DELETE", headers: adminHeaders(adminKey) },
        );
        if (!r.ok) throw new Error();
      } catch {
        setTpls(prev);
      }
    },
    [adminKey, tpls],
  );

  // carica i template appena si è dentro (sessione o chiave)
  useEffect(() => {
    if (authed) void loadTemplates();
  }, [authed, loadTemplates]);

  // ── LA PROMESSA «NE NASCONO OGNI GIORNO», MISURATA (voce 33, 7/8) ──
  // ⚠️ Nessuna chiamata in più: le date sono gia' nelle righe che questa
  // sezione carica. Marco ha deciso il 4/8 che la frase su
  // `/immaginia-vs-canva` RESTA — e' un impegno legato al flusso n8n, non una
  // bugia. Ma un impegno che nessuno misura e' indistinguibile da una bugia:
  // fino a oggi non c'era nessun modo di sapere se fosse mantenuto.
  const fresco = freschezzaModelli(tpls.map((t) => t.updatedAt));

  return (
    <AdminBlocco
      testId="admin-templates"
      titolo="Gestione template"
      sottotitolo="Rinomina, riassegna o togli i progetti pubblicati come template."
      conteggio={tpls.length}
    >
      {tpls.length > 0 && (
        <p
          data-testid="modelli-freschezza"
          data-stato={fresco.stato}
          className={`mb-3 rounded-xl px-3 py-2 text-[15px] leading-6 ${
            fresco.stato === "mantenuta"
              ? "bg-emerald-50 text-emerald-900"
              : fresco.stato === "in-ritardo"
                ? "bg-amber-50 text-amber-900"
                : "bg-red-50 text-red-900"
          }`}
        >
          {spiegaFreschezza(fresco)}
        </p>
      )}
      {/* «Aggiorna» sta QUI e non nel titolo: un pulsante dentro un `<summary>`
          richiude il blocco mentre lo premi — il click risale al `<details>`. */}
      <div className="flex items-center justify-end pb-2">
        <button
          type="button"
          onClick={() => void loadTemplates()}
          data-testid="tpl-refresh"
          title="Aggiorna elenco"
          className="inline-flex h-11 items-center gap-1.5 rounded-lg border bg-white px-3.5 text-[14px] font-medium text-slate-700 transition hover:border-primary/50"
        >
          <RefreshCw className={tplLoading ? "size-4 animate-spin" : "size-4"} /> Aggiorna
        </button>
      </div>
      {tplLoading && tpls.length === 0 ? (
        <p className="rounded-xl border bg-white p-5 text-[15px] text-muted-foreground">Carico i template…</p>
      ) : tpls.length === 0 ? (
        <p data-testid="admin-no-templates" className="rounded-xl border bg-white p-5 text-[15px] text-muted-foreground">
          Nessun template pubblicato. Rendi &laquo;template&raquo; un progetto
          dalla dashboard e comparirà qui per gestirlo.
        </p>
      ) : (
        <ul data-testid="admin-templates-list" className="space-y-2">
          {tpls.map((t) => (
            <li
              key={t.id}
              data-testid="tpl-item"
              className="flex flex-wrap items-center gap-3 rounded-xl border bg-white p-4 sm:gap-4"
            >
              <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-slate-100">
                {t.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.thumbnailUrl} alt="" className="max-h-full max-w-full object-contain" />
                ) : (
                  <LayoutTemplate className="size-6 text-slate-300" />
                )}
              </div>
              <div className="min-w-0 flex-1 basis-40">
                {tplEditId === t.id ? (
                  <div className="flex items-center gap-2">
                    <input
                      value={tplEditName}
                      onChange={(e) => setTplEditName(e.target.value)}
                      data-testid="tpl-rename-input"
                      className="h-11 min-w-0 flex-1 rounded-lg border px-3 text-[16px] outline-none focus:border-primary/60"
                    />
                    <button
                      type="button"
                      data-testid="tpl-rename-save"
                      onClick={async () => {
                        if (await renameTemplate(t.id, tplEditName)) setTplEditId(null);
                      }}
                      title="Salva"
                      className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary text-white transition hover:opacity-90"
                    >
                      <Save className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setTplEditId(null)}
                      title="Annulla"
                      className="grid size-11 shrink-0 place-items-center rounded-lg border bg-white text-slate-600 transition hover:border-slate-300"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <p className="truncate text-[16px] font-medium text-slate-900">{t.name}</p>
                    <p className="truncate text-[13px] text-muted-foreground">
                      {t.width}×{t.height}
                      {t.isPro ? " · PRO" : ""} · di {t.ownerEmail ?? "sconosciuto"}
                    </p>
                  </>
                )}
              </div>
              {canEditRoles && tplEditId !== t.id && tplUsers.length > 0 && (
                <label className="flex min-w-0 items-center gap-1.5 text-[13px] text-muted-foreground">
                  Assegna a
                  <select
                    value={t.userId}
                    onChange={(e) => void reassignTemplate(t.id, e.target.value)}
                    data-testid="tpl-assign"
                    className="h-11 min-w-0 max-w-[170px] rounded-lg border px-2 text-[16px] outline-none focus:border-primary/50"
                  >
                    {tplUsers.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.email}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {/* `flex-wrap` e non `shrink-0` (2/8): il pulsante «Solo Pro»
                  aggiunto oggi ha portato la riga dei comandi a 391px su uno
                  schermo da 320, e la prova mobile l'ha presa subito. Quattro
                  comandi in fila non ci stanno su un telefono stretto: vanno a
                  capo, non fuori. */}
              {tplEditId !== t.id && (
                <div className="flex flex-wrap items-center gap-2">
                  {/* Dice cosa SUCCEDE, non cosa e': «Solo Pro» acceso significa
                      che chi non paga non lo apre. Il colore da solo non basta —
                      un pallino giallo lo capisci se sai gia' cosa vuol dire. */}
                  <button
                    type="button"
                    data-testid="tpl-pro"
                    data-pro={t.isPro ? "1" : "0"}
                    onClick={() => void togglePro(t.id, !t.isPro)}
                    title={
                      t.isPro
                        ? "Riservato agli abbonati: chi non paga non lo apre. Premi per aprirlo a tutti."
                        : "Aperto a tutti. Premi per riservarlo agli abbonati."
                    }
                    className={
                      t.isPro
                        ? "inline-flex h-11 items-center gap-1.5 rounded-lg border border-amber-400 bg-amber-50 px-3.5 text-[14px] font-semibold text-amber-800 transition"
                        : "inline-flex h-11 items-center gap-1.5 rounded-lg border bg-white px-3.5 text-[14px] font-medium text-slate-600 transition hover:border-amber-400"
                    }
                  >
                    <Crown className="size-4" />
                    {t.isPro ? "Solo Pro" : "Tutti"}
                  </button>
                  <button
                    type="button"
                    data-testid="tpl-rename"
                    onClick={() => {
                      setTplEditId(t.id);
                      setTplEditName(t.name);
                    }}
                    title="Rinomina"
                    className="inline-flex h-11 items-center gap-1.5 rounded-lg border bg-white px-3.5 text-[14px] font-medium text-slate-700 transition hover:border-primary/50"
                  >
                    <Pencil className="size-4" /> Rinomina
                  </button>
                  <button
                    type="button"
                    data-testid="tpl-unpublish"
                    onClick={() => void deleteTemplate(t.id, "unpublish")}
                    title="Togli dai template (il progetto resta al proprietario)"
                    className="inline-flex h-11 items-center gap-1.5 rounded-lg border bg-white px-3.5 text-[14px] font-medium text-slate-700 transition hover:border-slate-300"
                  >
                    Togli
                  </button>
                  {canEditRoles && (
                    <button
                      type="button"
                      data-testid="tpl-purge"
                      onClick={() => {
                        if (window.confirm(`Eliminare definitivamente il template «${t.name}»?`)) {
                          void deleteTemplate(t.id, "purge");
                        }
                      }}
                      title="Elimina definitivamente"
                      className="grid size-11 place-items-center rounded-lg bg-red-600 text-white transition hover:bg-red-700"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </AdminBlocco>
  );
};
