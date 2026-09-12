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
import { useRouter } from "next/navigation";
import {Copy, LayoutTemplate, PenLine, Pencil, Plus, RefreshCw, Save, Trash2, X} from "lucide-react";
import { SegnoPro } from "@/components/segno-pro";

import { useI18n } from "@/lib/i18n";

import { AdminBlocco } from "./admin-blocco";
import { adminHeaders, type TemplateRow, type UserLite } from "./admin-types";
import {

  freschezzaModelli,
  spiegaFreschezza,
} from "@/features/templates/freschezza";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enAdmin } from "@/lib/i18n/en-admin";

// Voce 32 (lettera 263): chi le mostra le registra — fuori dal pacchetto iniziale.
registraDizionarioExtra(enAdmin);

// Le categorie di «Crea nuovo» (voce 275): gli STESSI slug del catalogo
// (`features/templates/categorie.ts` — l'uguaglianza è provata nelle unit),
// con l'etichetta tradotta. La rotta li riverifica con lo zod: uno slug
// sbagliato non arriva al database.
const CATEGORIE_CREA = [
  { slug: "post-instagram", etichetta: "admin.tpl.cat.post-instagram" },
  { slug: "storie-e-reel", etichetta: "admin.tpl.cat.storie-e-reel" },
  { slug: "poster-e-volantini", etichetta: "admin.tpl.cat.poster-e-volantini" },
  {
    slug: "presentazioni-e-banner",
    etichetta: "admin.tpl.cat.presentazioni-e-banner",
  },
] as const;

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
  // ⚠️ alias `label`, non `t`: dentro l'elenco la `t` è la RIGA del
  // template (`tpls.map((t) => …)`) da prima che questo file parlasse i18n.
  const { t: label } = useI18n();
  const router = useRouter();

  // ── VOCE 275: MODIFICA · CLONA · CREA ──
  // Tre stati minimi per le tre operazioni: `clonando` è l'id della riga in
  // lavorazione (un solo clone alla volta: il bottone della riga dice
  // «Clonazione…» e gli altri si spengono), `clonaMotivo` porta l'avviso
  // della legge 193 quando il clone nasce senza miniatura, e il quartetto
  // `crea*` governa il form del foglio bianco.
  const [clonando, setClonando] = useState<string | null>(null);
  const [clonaMotivo, setClonaMotivo] = useState<string | null>(null);
  const [clonaErrore, setClonaErrore] = useState<string | null>(null);
  const [creaAperto, setCreaAperto] = useState(false);
  const [creaNome, setCreaNome] = useState("");
  const [creaCategoria, setCreaCategoria] = useState<string>(
    CATEGORIE_CREA[0].slug,
  );
  const [creaBusy, setCreaBusy] = useState(false);
  const [creaErrore, setCreaErrore] = useState<string | null>(null);
  // ── INCARICO 06: l'editor apre solo i progetti dell'utente IN SESSIONE
  // (projects.ts:971 mette il userId nella WHERE). Chi non è il proprietario
  // e preme «Modifica contenuto» si prende un 404 muto: quindi il bottone
  // si attiva solo quando l'email della riga combacia con la sessione.
  // L'identità arriva da /api/admin/whoami (l'email è già in minuscolo lì).
  const [sessioneEmail, setSessioneEmail] = useState<string | null>(null);
  useEffect(() => {
    if (!authed) return;
    let vivo = true;
    fetch("/api/admin/whoami", { headers: adminHeaders(adminKey) })
      .then((r) => r.json())
      .then((j) => {
        if (vivo && typeof j?.email === "string" && j.email) {
          setSessioneEmail(j.email);
        }
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [authed, adminKey]);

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

  // ── VOCE 275: MODIFICA · CLONA · CREA ─────────────────────────────────────
  // Decisione chiusa: «Modifica» è RIMPIAZZO, non fork. Il pannello lo DICE
  // prima di navigare — chi voleva lavorare su una copia ha «Clona» a un
  // bottone di distanza — e poi apre il template nell'editor COLLEGATO: il
  // salvataggio passa dall'autosave normale, che già rigenera la miniatura.
  const modificaNelleditor = useCallback(
    (id: string, nome: string) => {
      if (!window.confirm(label("admin.tpl.confermaModifica", { nome }))) return;
      router.push(`/editor/${id}`);
    },
    [router, label],
  );

  const clonaTemplate = useCallback(
    async (id: string) => {
      setClonaErrore(null);
      setClonando(id);
      try {
        const r = await fetch(
          `/api/admin/manage-templates/${encodeURIComponent(id)}/clona`,
          { method: "POST", headers: adminHeaders(adminKey) },
        );
        const j = await r.json().catch(() => null);
        if (!r.ok) throw new Error();
        // La legge 193 in viaggio: se il server non ha copiato la miniatura
        // dice PERCHÉ, e il pannello lo mostra invece di tacere.
        setClonaMotivo((j?.data?.motivoMiniatura as string | undefined) ?? null);
        await loadTemplates(); // il clone entra nella lista come una riga sua
      } catch {
        setClonaMotivo(null);
        setClonaErrore(label("admin.tpl.clonaErrore"));
      } finally {
        setClonando(null);
      }
    },
    [adminKey, label, loadTemplates],
  );

  const creaTemplate = useCallback(async () => {
    if (!creaNome.trim() || creaBusy) return;
    setCreaBusy(true);
    try {
      const r = await fetch("/api/admin/manage-templates", {
        method: "POST",
        headers: adminHeaders(adminKey, true),
        body: JSON.stringify({ name: creaNome.trim(), categoria: creaCategoria }),
      });
      const j = await r.json().catch(() => null);
      const id = j?.data?.id;
      if (!r.ok || !id) throw new Error();
      // Foglio bianco nell'editor: l'autosave del primo lavoro porta il
      // contenuto e la miniatura rigenerata — il template «entra nel
      // catalogo come gli altri».
      router.push(`/editor/${id}`);
    } catch {
      setCreaErrore(label("admin.tpl.creaErrore"));
    } finally {
      setCreaBusy(false);
    }
  }, [adminKey, creaBusy, creaCategoria, creaNome, router, label]);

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

  // INCARICO 06: il template è dell'utente in sessione? La riga porta già
  // l'email del proprietario (il JOIN su user dell'elenco). Con ingresso da
  // sola CHIAVE admin non c'è sessione: nessuna riga è «tua», e il bottone
  // lo dice — l'editor, senza un proprietario in sessione, risponderebbe
  // 404 a chiunque.
  const tua = (riga: TemplateRow): boolean => {
    if (!sessioneEmail) return false;
    const proprietario = (riga.ownerEmail ?? "").trim().toLowerCase();
    return Boolean(proprietario) && proprietario === sessioneEmail.trim().toLowerCase();
  };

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
              ? "bg-adm-ok-soft text-adm-ok"
              : fresco.stato === "in-ritardo"
                ? "bg-adm-allerta-soft text-adm-allerta"
                : "bg-adm-guasto-soft text-adm-guasto"
          }`}
        >
          {spiegaFreschezza(fresco)}
        </p>
      )}
      {/* «Aggiorna» sta QUI e non nel titolo: un pulsante dentro un `<summary>`
          richiude il blocco mentre lo premi — il click risale al `<details>`. */}
      <div className="flex items-center justify-end gap-2 pb-2">
        {/* VOCE 275, decisione 3: «Crea nuovo» apre il form del foglio bianco.
            Nome e categoria si chiedono QUI, all'atto della creazione: il
            progetto nasce già con il formato della categoria (le categorie del
            catalogo SONO formati), e il primo salvataggio nell'editor porta
            contenuto e miniatura. */}
        <button
          type="button"
          data-testid="admin-template-crea"
          onClick={() => setCreaAperto((aperto) => !aperto)}
          className="inline-flex h-11 items-center gap-1.5 rounded-lg border bg-adm-surface px-3.5 text-[14px] font-medium text-adm-muted transition hover:border-adm-accento-testo"
        >
          <Plus className="size-4" /> {label("admin.tpl.crea")}
        </button>
        <button
          type="button"
          onClick={() => void loadTemplates()}
          data-testid="tpl-refresh"
          title="Aggiorna elenco"
          className="inline-flex h-11 items-center gap-1.5 rounded-lg border bg-adm-surface px-3.5 text-[14px] font-medium text-adm-muted transition hover:border-adm-accento-testo"
        >
          <RefreshCw className={tplLoading ? "size-4 animate-spin" : "size-4"} /> Aggiorna
        </button>
      </div>
      {creaAperto && (
        <div
          data-testid="admin-template-crea-form"
          className="mb-3 flex flex-wrap items-end gap-2 adm-pannello"
        >
          <label className="flex flex-col gap-1 text-[13px] text-adm-muted">
            {label("admin.tpl.creaNome")}
            <input
              value={creaNome}
              onChange={(e) => setCreaNome(e.target.value)}
              data-testid="admin-template-crea-nome"
              className="h-11 w-56 rounded-lg border px-3 text-[16px] outline-none focus:border-adm-accento-testo"
            />
          </label>
          <label className="flex flex-col gap-1 text-[13px] text-adm-muted">
            {label("admin.tpl.creaCategoria")}
            <select
              value={creaCategoria}
              onChange={(e) => setCreaCategoria(e.target.value)}
              data-testid="admin-template-crea-categoria"
              className="h-11 rounded-lg border px-2 text-[16px] outline-none focus:border-adm-accento-testo"
            >
              {CATEGORIE_CREA.map((categoria) => (
                <option key={categoria.slug} value={categoria.slug}>
                  {label(categoria.etichetta)}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            data-testid="admin-template-crea-conferma"
            onClick={() => void creaTemplate()}
            disabled={creaBusy || !creaNome.trim()}
            className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-adm-accento px-3.5 text-[14px] font-semibold text-adm-su-accento transition hover:opacity-90 disabled:opacity-50"
          >
            {label("admin.tpl.creaConferma")}
          </button>
          <button
            type="button"
            onClick={() => setCreaAperto(false)}
            title="Annulla"
            className="grid size-11 place-items-center rounded-lg border bg-adm-surface text-adm-muted transition hover:border-adm-bordo"
          >
            <X className="size-4" />
          </button>
          {creaErrore && (
            <p data-testid="admin-template-crea-errore" className="w-full text-[13px] text-adm-guasto">
              {creaErrore}
            </p>
          )}
        </div>
      )}
      {clonaMotivo && (
        <p
          data-testid="admin-template-clona-motivo"
          className="mb-3 rounded-xl bg-adm-allerta-soft px-3 py-2 text-[15px] leading-6 text-adm-allerta"
        >
          {label("admin.tpl.clonaSenzaMiniatura", { motivo: clonaMotivo })}
        </p>
      )}
      {tplLoading && tpls.length === 0 ? (
        <p className="adm-stato-vuoto">Carico i template…</p>
      ) : tpls.length === 0 ? (
        <p data-testid="admin-no-templates" className="adm-stato-vuoto">
          Nessun template pubblicato. Rendi &laquo;template&raquo; un progetto
          dalla dashboard e comparirà qui per gestirlo.
        </p>
      ) : (
        <ul data-testid="admin-templates-list" className="space-y-2">
          {tpls.map((t) => (
            <li
              key={t.id}
              data-testid="tpl-item"
              className="flex flex-wrap items-center gap-3 adm-pannello sm:gap-4"
            >
              <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-adm-surface-2">
                {t.thumbnailUrl ? (
// eslint-disable-next-line @next/next/no-img-element
                  <img src={t.thumbnailUrl} alt="" className="max-h-full max-w-full object-contain" />
                ) : (
                  <LayoutTemplate className="size-6 text-adm-muted" />
                )}
              </div>
              <div className="min-w-0 flex-1 basis-40">
                {tplEditId === t.id ? (
                  <div className="flex items-center gap-2">
                    <input
                      value={tplEditName}
                      onChange={(e) => setTplEditName(e.target.value)}
                      data-testid="tpl-rename-input"
                      className="h-11 min-w-0 flex-1 rounded-lg border px-3 text-[16px] outline-none focus:border-adm-accento-testo"
                    />
                    <button
                      type="button"
                      data-testid="tpl-rename-save"
                      onClick={async () => {
                        if (await renameTemplate(t.id, tplEditName)) setTplEditId(null);
                      }}
                      title="Salva"
                      className="grid size-11 shrink-0 place-items-center rounded-lg bg-adm-accento text-adm-su-accento transition hover:opacity-90"
                    >
                      <Save className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setTplEditId(null)}
                      title="Annulla"
                      className="grid size-11 shrink-0 place-items-center rounded-lg border bg-adm-surface text-adm-muted transition hover:border-adm-bordo"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <p className="truncate text-[16px] font-medium text-adm-fg">{t.name}</p>
                    <p className="truncate text-[13px] text-adm-muted">
                      {t.width}×{t.height}
                      {t.isPro ? " · PRO" : ""} · di {t.ownerEmail ?? "sconosciuto"}
                    </p>
                  </>
                )}
              </div>
              {canEditRoles && tplEditId !== t.id && tplUsers.length > 0 && (
                <label className="flex min-w-0 items-center gap-1.5 text-[13px] text-adm-muted">
                  Assegna a
                  <select
                    value={t.userId}
                    onChange={(e) => void reassignTemplate(t.id, e.target.value)}
                    data-testid="tpl-assign"
                    className="h-11 min-w-0 max-w-[170px] rounded-lg border px-2 text-[16px] outline-none focus:border-adm-accento-testo"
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
                        ? "inline-flex h-11 items-center gap-1.5 rounded-lg border border-adm-allerta-bordo bg-adm-allerta-soft px-3.5 text-[14px] font-semibold text-adm-allerta transition"
                        : "inline-flex h-11 items-center gap-1.5 rounded-lg border bg-adm-surface px-3.5 text-[14px] font-medium text-adm-muted transition hover:border-adm-allerta-bordo"
                    }
                  >
                    <SegnoPro taglia="m" />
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
                    className="inline-flex h-11 items-center gap-1.5 rounded-lg border bg-adm-surface px-3.5 text-[14px] font-medium text-adm-muted transition hover:border-adm-accento-testo"
                  >
                    <Pencil className="size-4" /> Rinomina
                  </button>
                  {/* VOCE 275, decisione 1: apre il template nell'editor
                      COLLEGATO al progetto — un rimpiazzo, non un fork. La
                      conferma lo dice prima, così nessuno rovina un built-in
                      per sbaglio: chi voleva una copia ha «Clona» qui accanto. */}
                  <button
                    type="button"
                    data-testid="admin-template-modifica"
                    onClick={() => modificaNelleditor(t.id, t.name)}
                    disabled={!tua(t)}
                    title={
                      tua(t)
                        ? label("admin.tpl.modifica")
                        : label("admin.tpl.modificaAltrui", {
                            proprietario: t.ownerEmail ?? "sconosciuto",
                          })
                    }
                    className="inline-flex h-11 items-center gap-1.5 rounded-lg border bg-adm-surface px-3.5 text-[14px] font-medium text-adm-muted transition hover:border-adm-accento-testo disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-border"
                  >
                    <PenLine className="size-4" /> {label("admin.tpl.modifica")}
                  </button>
                  {/* Decisione 2: il clone è una riga NUOVA; l'originale non
                      viene toccato, nemmeno nel json. Mentre lavora, il
                      bottone della riga dice «Clonazione…» e gli altri si
                      spengono: un solo clone alla volta, e si vede quale. */}
                  <button
                    type="button"
                    data-testid="admin-template-clona"
                    onClick={() => void clonaTemplate(t.id)}
                    disabled={clonando !== null}
                    title={label("admin.tpl.clona")}
                    className="inline-flex h-11 items-center gap-1.5 rounded-lg border bg-adm-surface px-3.5 text-[14px] font-medium text-adm-muted transition hover:border-adm-accento-testo disabled:opacity-50"
                  >
                    <Copy
                      className={clonando === t.id ? "size-4 animate-spin" : "size-4"}
                    />
                    {clonando === t.id
                      ? label("admin.tpl.clonaInCorso")
                      : label("admin.tpl.clona")}
                  </button>
                  <button
                    type="button"
                    data-testid="tpl-unpublish"
                    onClick={() => void deleteTemplate(t.id, "unpublish")}
                    title="Togli dai template (il progetto resta al proprietario)"
                    className="inline-flex h-11 items-center gap-1.5 rounded-lg border bg-adm-surface px-3.5 text-[14px] font-medium text-adm-muted transition hover:border-adm-bordo"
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
                      className="grid size-11 place-items-center rounded-lg bg-adm-guasto-pieno text-adm-su-accento transition hover:bg-adm-guasto-pieno"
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
