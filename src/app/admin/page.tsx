"use client";

// ─────────────────────────────────────────────────────────────────────────────
// PANNELLO ADMIN (19/7) — solo per Marco. Non è linkato da nessuna parte:
// si raggiunge scrivendo /admin e inserendo la chiave (la stessa della
// migrazione). La chiave resta in localStorage per le visite successive.
// Mostra: contatori (utenti, progetti, feedback, azioni), gli ultimi
// feedback arrivati (che altrimenti vivrebbero invisibili nel DB finché
// l'email SMTP non è configurata) e il log attività globale.
// Testi in italiano: è una stanza privata, non fa parte del sito pubblico.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  KeyRound,
  LifeBuoy,
  LogOut,
  RefreshCw,
  UserPlus,
} from "lucide-react";

import { CardNumero } from "./admin-ui-numeri";
import { AdminBlocco } from "./admin-blocco";
import { AdminBlogEditor } from "./admin-blog-editor";
import { useFeedbackActions } from "./use-feedback-actions";
import { useAreaAdmin } from "./admin-sidebar";
import {
  AdminActivityList,
  AdminFeedbackList,
  AdminReportsSection,
} from "./admin-lists";
import { AdminProjectPreview } from "./admin-project-preview";
// Terzo refactoring (24/7): tipi/formattatori, grafici e lista progetti vivono
// in moduli dedicati; qui resta l'orchestrazione del pannello.
import { AdminAbuseConsole } from "./admin-abuse-console";
import { AdminProposte } from "./admin-proposte";
import { useReportActions } from "./use-report-actions";
import { AdminTicketBadge } from "./admin-ticket-badge";
import { AdminMaintenanceSection } from "./admin-maintenance-section";
import { AdminSystemSection } from "./admin-system-section";
import { AdminTemplatesSection } from "./admin-templates-section";
// Quarto split (24/7): le cinque sezioni analitiche vivono in admin-sections.tsx.
import { AdminAnalyticsSections } from "./admin-sections";
import {
  KEY_STORAGE,
  adminHeaders,
  type ActivityRow,
  type AdminProject,
  type FeedbackRow,
  type ReportRow,
  type Section,
  type Stats,
  type UsersDetail,
} from "./admin-types";
import { AdminAbbonamenti } from "./admin-abbonamenti";
import type { StatoAbbonamentiUI } from "./admin-abbonamenti";

const AdminPage = () => {
  const [key, setKey] = useState(""); // "" con authed=true → dentro via SESSIONE
  const [authed, setAuthed] = useState(false);
  const [myRole, setMyRole] = useState<string | null>(null);
  // voce 157: un admin con sessione non entra e non vede il modulo chiave
  const [soloAdmin, setSoloAdmin] = useState(false);
  const [checking, setChecking] = useState(true); // primo giro: sessione/chiave
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [rows, setRows] = useState<FeedbackRow[]>([]);
  const [acts, setActs] = useState<ActivityRow[]>([]);
  // Lo stato dei pagamenti: quanti abbonati, quali conferme d'ordine non
  // sono partite, quali prezzi mancano. Prima non lo guardava nessuno.
  const [pagamenti, setPagamenti] = useState<StatoAbbonamentiUI | null>(null);
  const [reports, setReports] = useState<ReportRow[]>([]);
  // analitica al click sulle card (19/7)
  const [openSection, setOpenSection] = useState<Section | null>(null);
  // Le aree: una per volta, e l'indirizzo la ricorda (`?area=`). Vedi
  // `admin-sidebar.tsx` — la ragione principale e' poter mandare una sezione
  // per link, non l'ordine.
  const { mostra } = useAreaAdmin();
  const [detail, setDetail] = useState<Partial<Record<Section, unknown>>>({});
  const [detailLoading, setDetailLoading] = useState(false);
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [expandedProjectOwnerId, setExpandedProjectOwnerId] = useState<string | null>(null);
  const [previewProject, setPreviewProject] = useState<AdminProject | null>(null);
  const closeProjectPreview = useCallback(() => setPreviewProject(null), []);
  // ── CREA UTENTE (Marco 22/7) ──
  const [nu, setNu] = useState<{ name: string; email: string; password: string; role: "user" | "admin" }>({
    name: "",
    email: "",
    password: "",
    role: "user",
  });
  const [nuMsg, setNuMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [nuBusy, setNuBusy] = useState(false);
  // La gestione template vive in `admin-templates-section.tsx` (2/8): è l'unica
  // sezione con stato tutto suo, quindi se n'è andata con le sue cinque
  // `useState` e i suoi gestori — vedi il commento in cima a quel file.
  // ── DIAGNOSI / AUTO-PROMOZIONE superuser (Marco 22/7) ──
  const [who, setWho] = useState<{
    loggedIn: boolean;
    email: string | null;
    role: string | null;
    hasValidKey: boolean;
  } | null>(null);
  const [claimMsg, setClaimMsg] = useState("");

  const toggleSection = useCallback(
    async (s: Section, k: string) => {
      if (openSection === s) {
        setOpenSection(null); // secondo click: richiudi
        return;
      }
      setOpenSection(s);
      if (!detail[s]) {
        setDetailLoading(true);
        try {
          const r = await fetch(`/api/admin/analytics?section=${s}`, {
            headers: adminHeaders(k),
          });
          if (r.ok) {
            const j = await r.json();
            setDetail((d) => ({ ...d, [s]: j }));
          }
        } catch {
          /* rete: la sezione mostrerà "nessun dato" */
        } finally {
          setDetailLoading(false);
        }
      }
    },
    [openSection, detail],
  );

  // k = chiave admin, oppure "" per provare con la SESSIONE (utente con
  // ruolo admin/superuser: le fetch same-origin portano i cookie da sole).
  // silent = tentativo automatico all'apertura: se fallisce niente errore.
  const load = useCallback(async (k: string, silent = false) => {
    setLoading(true);
    setError("");
    try {
      const [rs, rf, ra, rr] = await Promise.all([
        fetch("/api/admin/stats", { headers: adminHeaders(k) }),
        fetch("/api/admin/feedback", { headers: adminHeaders(k) }),
        fetch("/api/admin/activity", { headers: adminHeaders(k) }),
        fetch("/api/admin/reports", { headers: adminHeaders(k) }),
      ]);
      // A parte, e con il suo ripiego: se questa lettura fallisce il resto del
      // pannello si apre lo stesso. Un guasto dei pagamenti non deve chiudere
      // la porta da cui ci si accorge dei guasti.
      const rp = await fetch("/api/admin/abbonamenti", { headers: adminHeaders(k) }).catch(
        () => null,
      );
      if (rs.status === 401) {
        if (!silent) setError(k ? "Chiave sbagliata." : "Questo account non è amministratore.");
        setAuthed(false);
        if (k) {
          setKey("");
          try {
            localStorage.removeItem(KEY_STORAGE);
          } catch {}
        }
        return false;
      }
      const js = await rs.json();
      const jf = await rf.json();
      const ja = await ra.json();
      const jr = await rr.json().catch(() => ({ data: [] }));
      setStats(js);
      setRows(jf.data ?? []);
      setActs(ja.data ?? []);
      setReports(jr.data ?? []);
      setPagamenti(rp?.ok ? ((await rp.json()).data ?? null) : null);
      setDetail({}); // Aggiorna = anche l'analitica si ricarica al prossimo click
      setKey(k);
      setAuthed(true);
      if (k) {
        try {
          localStorage.setItem(KEY_STORAGE, k);
        } catch {}
      }
      return true;
    } catch {
      if (!silent) setError("Errore di rete: riprova tra un attimo.");
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  // all'apertura: prima la SESSIONE (superuser/admin loggato entra senza
  // chiave), poi l'eventuale chiave memorizzata, altrimenti il form
  useEffect(() => {
    (async () => {
      try {
        const me = await fetch("/api/admin/me").then((r) => r.json()).catch(() => null);
        setMyRole(me?.role ?? null);
        // voce 157: solo il superuser entra con la sessione. Un admin vede
        // il messaggio esplicito: niente dati, niente modulo della chiave,
        // perché la chiave non è la sua via d'ingresso.
        if (me?.role === "admin") {
          setSoloAdmin(true);
          setChecking(false);
          return;
        }
        if (me?.role === "superuser") {
          if (await load("", true)) {
            setChecking(false);
            return;
          }
        }
        const saved = localStorage.getItem(KEY_STORAGE);
        if (saved) await load(saved, true);
      } catch {}
      setChecking(false);
    })();
  }, [load]);

  // posso cambiare i ruoli? con la chiave sempre; da sessione solo superuser
  const canEditRoles = Boolean(key) || myRole === "superuser";

  const changeRole = useCallback(
    async (userId: string, role: "user" | "admin") => {
      try {
        const r = await fetch("/api/admin/set-role", {
          method: "POST",
          headers: adminHeaders(key, true),
          body: JSON.stringify({ userId, role }),
        });
        if (!r.ok) return false;
        // aggiorna la tabella in loco, senza rifare la fetch
        setDetail((d) => {
          const u = d.users as UsersDetail | undefined;
          if (!u) return d;
          return {
            ...d,
            users: {
              ...u,
              list: u.list.map((x) => (x.id === userId ? { ...x, role } : x)),
            },
          };
        });
        return true;
      } catch {
        return false;
      }
    },
    [key],
  );

  // modera un commento segnalato: "delete" lo cancella, "dismiss" archivia la
  // segnalazione (falso allarme). In entrambi i casi sparisce dalla coda.
  // Sta in `use-report-actions` (1/8): la scheda delle proposte ha portato
  // questo file oltre il tetto, e una funzione nuova paga il suo posto.
  const resolveReport = useReportActions(key, reports, setReports);

  // ── FEEDBACK LETTI (22/7): toggle ottimistico con ripristino in errore ──
  // I due gesti sui feedback stanno in `use-feedback-actions`: aggiungendo
  // «accetta» questo file superava il suo tetto (942 contro 918), e la regola
  // del progetto e' che una funzione nuova non alza il limite — paga il suo
  // posto. Estratti insieme perche' condividono lo stesso ripristino
  // ottimistico: uno solo avrebbe lasciato meta' logica di qua.
  const { toggleFeedbackRead, toggleFeedbackAccetta, decidiFeedback } =
    useFeedbackActions(key, setRows);

  // ── CREA UTENTE: replica il sign-up ma lato admin (bcrypt lato server) ──
  const createUser = useCallback(async () => {
    setNuBusy(true);
    setNuMsg(null);
    try {
      const r = await fetch("/api/admin/users", {
        method: "POST",
        headers: adminHeaders(key, true),
        body: JSON.stringify(nu),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) {
        setNuMsg({ ok: true, text: `Creato: ${j.email} (${j.role})` });
        setNu({ name: "", email: "", password: "", role: "user" });
      } else {
        const m =
          j.error === "email-in-use"
            ? "Email già in uso."
            : j.error === "Unauthorized"
              ? j.reason === "no-session"
                ? "Il server non vede la tua sessione: rifai il login e riprova."
                : "Serve il ruolo superuser."
              : "Errore: riprova.";
        setNuMsg({ ok: false, text: m });
      }
    } catch {
      setNuMsg({ ok: false, text: "Errore di rete." });
    } finally {
      setNuBusy(false);
    }
  }, [key, nu]);

  // diagnosi: chi sono e che ruolo ho DAVVERO nel DB (per il banner superuser).
  // Se la diagnosi fallisce NON nascondere il banner (prima ammutoliva
  // proprio quando serviva): mostra lo stato "sessione assente" come guida.
  useEffect(() => {
    if (!authed) return;
    fetch("/api/admin/whoami", { headers: adminHeaders(key) })
      .then((r) => r.json())
      .then((j) =>
        setWho(
          j?.ok
            ? j
            : { loggedIn: false, email: null, role: null, hasValidKey: false },
        ),
      )
      .catch(() =>
        setWho({ loggedIn: false, email: null, role: null, hasValidKey: false }),
      );
  }, [authed, key]);

  // il proprietario si auto-promuove a superuser (whitelist lato server)
  const claimSuperuser = useCallback(async () => {
    setClaimMsg("Attivo il ruolo…");
    try {
      const r = await fetch("/api/admin/claim-superuser", { headers: adminHeaders(key) });
      const j = await r.json().catch(() => ({}));
      if (j.ok) {
        setClaimMsg("Fatto! Sei superuser. Ricarico…");
        setTimeout(() => window.location.reload(), 900);
      } else if (j.error === "not-owner") {
        setClaimMsg(`Questo account (${j.email ?? "?"}) non è quello indicato in SUPERUSER_EMAIL.`);
      } else if (j.error === "already-set") {
        setClaimMsg("Esiste già un superuser: non serve rivendicare.");
      } else if (j.error === "no-session") {
        setClaimMsg("Accedi prima con il tuo account, poi riprova.");
      } else if (j.error === "Unauthorized") {
        setClaimMsg("Serve almeno il ruolo admin per rivendicare.");
      } else {
        setClaimMsg("Non riuscito: riprova tra un attimo.");
      }
    } catch {
      setClaimMsg("Errore di rete.");
    }
  }, [key]);

  if (checking) {
    return (
      <main className="min-h-[70vh] flex items-center justify-center p-6">
        <p className="text-[16px] text-adm-muted">Un attimo…</p>
      </main>
    );
  }

  if (soloAdmin) {
    return (
      <main className="min-h-[70vh] flex items-center justify-center p-6">
        <div
          data-testid="admin-solo-superuser"
          className="w-full max-w-md rounded-2xl border bg-adm-surface p-8 shadow-sm space-y-4"
        >
          <h1 className="text-[22px] font-bold text-adm-fg">
            Solo il superuser apre il pannello di controllo
          </h1>
          <p className="text-[15px] text-adm-muted">
            Questo account ha il ruolo admin, che dal 17 agosto non entra
            più nel pannello. I dati, i ruoli e le impostazioni restano al
            superuser.
          </p>
        </div>
      </main>
    );
  }

  if (!authed) {
    return (
      <main className="min-h-[70vh] flex items-center justify-center p-6">
        <form
          data-testid="admin-login"
          className="w-full max-w-md rounded-2xl border bg-adm-surface p-8 shadow-sm space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (input.trim()) void load(input.trim());
          }}
        >
          <div className="flex items-center gap-3">
            <KeyRound className="size-7 text-adm-accento-testo" />
            <h1 className="text-[22px] font-bold text-adm-fg">
              Pannello di controllo
            </h1>
          </div>
          <p className="text-[15px] text-adm-muted">
            Stanza privata di Immaginia. Serve la chiave di amministrazione.
          </p>
          <input
            type="password"
            data-testid="admin-key"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Chiave admin"
            className="w-full rounded-xl border px-4 h-12 text-[16px] outline-none focus:border-adm-accento-testo"
          />
          {error && (
            <p data-testid="admin-error" className="text-[16px] text-adm-guasto">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading || !input.trim()}
            data-testid="admin-enter"
            className="w-full h-12 rounded-xl bg-adm-accento text-adm-su-accento text-[16px] font-semibold disabled:opacity-50"
          >
            {loading ? "Verifico…" : "Entra"}
          </button>
        </form>
      </main>
    );
  }

  const CARDS: { id: Section; label: string; value: number | null }[] = [
    { id: "users", label: "Utenti registrati", value: stats?.users ?? null },
    { id: "projects", label: "Progetti", value: stats?.projects ?? null },
    { id: "feedback", label: "Feedback", value: stats?.feedback ?? null },
    { id: "activity", label: "Azioni loggate", value: stats?.activity ?? null },
    { id: "product", label: "Attivi negli ultimi 7 giorni", value: stats?.product ?? null },
  ];

  return (
    <main className="p-4 sm:p-6 md:p-10">
      {previewProject && (
        <AdminProjectPreview
          target={previewProject}
          adminKey={key}
          onClose={closeProjectPreview}
        />
      )}
      <div className="mx-auto max-w-5xl space-y-6 sm:space-y-8">
        {/* ── L'INTESTAZIONE, RIFATTA PER IL TELEFONO (2/8) ──
            Misurato prima di toccarla, a 375px: il documento era largo 406px,
            cioè la pagina scorreva in orizzontale, e il colpevole era proprio
            questa riga — tre pulsanti da ~110px in un `flex` senza `wrap`, che
            sbordavano di 31px. Non era un dettaglio estetico: una pagina che
            scorre di lato su un telefono si trascina quando provi a scorrerla
            in giù, e ogni tocco cade dove non volevi.
            La cura è che i tre comandi si spartiscano la larghezza che c'è
            (`flex-1`) invece di pretendere la loro: da 640px in su tornano
            larghi quanto il testo (`sm:flex-none`). */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-[22px] font-bold text-adm-fg sm:text-[26px]">
            Immaginia — pannello di controllo
          </h1>
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <Link
              href="/admin/tickets"
              data-testid="admin-tickets-link"
              className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl border bg-adm-surface px-2.5 text-[15px] font-medium hover:border-adm-accento-testo sm:h-11 sm:flex-none sm:px-4"
            >
              <LifeBuoy className="size-4 shrink-0" aria-hidden="true" /> <span className="truncate">Ticket</span>
              {/* Notifica (Marco 24/7): quanti aspettano risposta, adesso. */}
              <AdminTicketBadge adminKey={key} />
            </Link>
            <button
              type="button"
              onClick={() => void load(key)}
              disabled={loading}
              data-testid="admin-refresh"
              className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl border bg-adm-surface px-2.5 text-[15px] font-medium hover:border-adm-accento-testo disabled:opacity-50 sm:h-11 sm:flex-none sm:px-4"
            >
              <RefreshCw className={loading ? "size-4 shrink-0 animate-spin" : "size-4 shrink-0"} /> <span className="truncate">Aggiorna</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setKey("");
                setAuthed(false);
                try {
                  localStorage.removeItem(KEY_STORAGE);
                } catch {}
              }}
              className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl border bg-adm-surface px-2.5 text-[15px] font-medium hover:border-adm-guasto-bordo sm:h-11 sm:flex-none sm:px-4"
            >
              <LogOut className="size-4 shrink-0" /> <span className="truncate">Esci</span>
            </button>
          </div>
        </header>


        {mostra("numeri") && (
        <section data-testid="admin-stats" className="adm-griglia-5">
          {CARDS.map(({ id, label, value }) => (
            <CardNumero
              key={id}
              testId={`stat-${id}`}
              etichetta={label}
              valore={value}
              onApri={() => void toggleSection(id, key)}
              aperta={openSection === id}
            />
          ))}
        </section>
        )}

        {/* dettaglio analitico della card scelta */}
        {openSection && (
          <section
            data-testid={`detail-${openSection}`}
            className="adm-pannello space-y-6"
          >
            {detailLoading && !detail[openSection] ? (
              <p className="text-[15px] text-adm-muted">Carico i dati…</p>
            ) : (
              <AdminAnalyticsSections
                section={openSection}
                detail={detail}
                adminKey={key}
                canEditRoles={canEditRoles}
                expandedUserId={expandedUserId}
                setExpandedUserId={setExpandedUserId}
                expandedProjectOwnerId={expandedProjectOwnerId}
                setExpandedProjectOwnerId={setExpandedProjectOwnerId}
                changeRole={changeRole}
                setPreviewProject={setPreviewProject}
              />
            )}
          </section>
        )}

        {/* ── DIAGNOSI/ATTIVA superuser (Marco 22/7): se il ruolo non è
            ancora superuser, il proprietario si riattiva da qui ── */}
        {who && (!who.loggedIn || who.role !== "superuser") && (
          <section data-testid="claim-super-banner" className="rounded-2xl border border-adm-allerta-bordo bg-adm-allerta-soft p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                {!who.loggedIn ? (
                  <>
                    <p className="text-[16px] font-semibold text-adm-allerta">
                      Non risulti loggato con un account
                    </p>
                    <p className="text-[14px] text-adm-allerta">
                      Sei nel pannello tramite la chiave, ma per creare utenti e
                      assegnare i ruoli serve una <b>sessione</b>: fai login con il
                      tuo account (stesso indirizzo — con o senza «www» — che usi
                      per aprire /admin), poi ricarica questa pagina.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-[16px] font-semibold text-adm-allerta">
                      Il tuo ruolo non è ancora «superuser»
                    </p>
                    <p className="text-[14px] text-adm-allerta">
                      Sei <b>{who.email ?? "sconosciuto"}</b> · ruolo attuale:{" "}
                      <b>{who.role ?? "nessuno"}</b>. Per creare utenti e
                      riassegnare/eliminare i template serve il ruolo superuser.
                    </p>
                  </>
                )}
                <p className="mt-1.5 text-[12px] text-adm-allerta" data-testid="claim-diagnostics">
                  Diagnostica · sessione:{" "}
                  <b>{who.loggedIn ? (who.email ?? "attiva") : "assente"}</b> · ruolo:{" "}
                  <b>{who.role ?? "—"}</b> · chiave:{" "}
                  <b>{who.hasValidKey ? "valida" : "no"}</b>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  data-testid="claim-super"
                  onClick={() => void claimSuperuser()}
                  disabled={!who.loggedIn}
                  className="h-11 px-5 rounded-xl bg-adm-allerta-pieno text-adm-su-accento text-[15px] font-semibold hover:bg-adm-allerta-pieno transition disabled:opacity-50"
                >
                  Attiva il mio ruolo superuser
                </button>
                {claimMsg && (
                  <span data-testid="claim-msg" className="text-[14px] font-medium text-adm-allerta">
                    {claimMsg}
                  </span>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Pagine del sito (25/7): contenuti a blocchi + tema, mai markup. */}
        {mostra("sistema") && <AdminSystemSection adminKey={key} />}

        {/* Migrazione database (24/7): la chiave viaggia solo nell'header,
            quindi il pulsante è l'unico modo comodo di lanciarla. */}
        {mostra("sistema") && <AdminMaintenanceSection adminKey={key} />}

        {/* ── CREA UTENTE (Marco 22/7) ── */}
        {canEditRoles && mostra("persone") && (
          <AdminBlocco
            testId="admin-create-user"
            titolo="Crea utente"
            sottotitolo="Un account nuovo con password provvisoria: si fa una volta ogni tanto."
          >
            <div className="adm-pannello">
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  value={nu.name}
                  onChange={(e) => setNu({ ...nu, name: e.target.value })}
                  placeholder="Nome e cognome"
                  data-testid="nu-name"
                  className="rounded-xl border px-4 h-12 text-[16px] outline-none focus:border-adm-accento-testo"
                />
                <input
                  value={nu.email}
                  onChange={(e) => setNu({ ...nu, email: e.target.value })}
                  placeholder="Email"
                  type="email"
                  data-testid="nu-email"
                  className="rounded-xl border px-4 h-12 text-[16px] outline-none focus:border-adm-accento-testo"
                />
                <input
                  value={nu.password}
                  onChange={(e) => setNu({ ...nu, password: e.target.value })}
                  placeholder="Password provvisoria (min 8)"
                  type="text"
                  data-testid="nu-password"
                  className="rounded-xl border px-4 h-12 text-[16px] outline-none focus:border-adm-accento-testo"
                />
                <select
                  value={nu.role}
                  onChange={(e) => setNu({ ...nu, role: e.target.value as "user" | "admin" })}
                  data-testid="nu-role"
                  className="rounded-xl border px-4 h-12 text-[16px] outline-none focus:border-adm-accento-testo"
                >
                  <option value="user">Ruolo: utente</option>
                  <option value="admin">Ruolo: admin</option>
                </select>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={nuBusy || !nu.name.trim() || !nu.email.trim() || nu.password.length < 8}
                  onClick={() => void createUser()}
                  data-testid="nu-submit"
                  className="h-12 px-5 rounded-xl bg-adm-accento text-adm-su-accento text-[16px] font-semibold disabled:opacity-50 inline-flex items-center gap-2"
                >
                  <UserPlus className="size-4" /> Crea utente
                </button>
                {nuMsg && (
                  <span
                    data-testid="nu-msg"
                    data-esito={nuMsg.ok ? "ok" : "errore"}
                    className={nuMsg.ok ? "text-[14px] font-medium text-adm-ok" : "text-[14px] font-medium text-adm-guasto"}
                  >
                    {nuMsg.text}
                  </span>
                )}
              </div>
              <p className="mt-3 text-[13px] text-adm-muted">
                La password è provvisoria: comunicala all&apos;utente, che potrà
                cambiarla. L&apos;email dev&apos;essere nuova (non già registrata).
              </p>
            </div>
          </AdminBlocco>
        )}

        {/* Gestione template (2/8): il codice sta in
            `admin-templates-section.tsx` — qui resta la riga che lo monta. */}
        {mostra("contenuti") && (
          <AdminTemplatesSection adminKey={key} canEditRoles={canEditRoles} authed={authed} />
        )}

        {/* proposte dell'assistente (1/8, voci 20 e 21): stanno SOPRA la coda
            antifrode perché aspettano una persona, mentre la coda è una
            lettura. Una cosa in attesa che sta sotto a una cosa che si guarda
            e basta finisce per non essere guardata. */}
        {mostra("moderazione") && <AdminProposte adminKey={key} />}

        {/* console antifrode (blocco 3, 24/7): segnali, soglie e falsi positivi */}
        {mostra("moderazione") && <AdminAbuseConsole adminKey={key} />}

        {/* coda moderazione: commenti segnalati (Fase S3) */}
        {mostra("contenuti") && <AdminBlogEditor />}

        {mostra("moderazione") && (
          <AdminReportsSection reports={reports} resolveReport={resolveReport} />
        )}

        {mostra("persone") && (
          <AdminFeedbackList
            rows={rows}
            toggleFeedbackRead={toggleFeedbackRead}
            toggleFeedbackAccetta={toggleFeedbackAccetta}
            decidiFeedback={decidiFeedback}
          />
        )}

        {mostra("numeri") && (
          <AdminAbbonamenti dati={pagamenti} adminKey={key} onCambiato={() => void load(key, true)} />
        )}

        {mostra("numeri") && <AdminActivityList acts={acts} />}
      </div>
    </main>
  );
};

export default AdminPage;
