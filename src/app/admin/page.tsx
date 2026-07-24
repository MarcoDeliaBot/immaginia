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

import { Fragment, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BarChart3,
  Check,
  ChevronDown,
  Database,
  FolderKanban,
  KeyRound,
  LifeBuoy,
  LogOut,
  Maximize2,
  MessageSquareText,
  LayoutTemplate,
  Pencil,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldAlert,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import {
  AdminProjectPreview,
  type AdminPreviewTarget,
} from "./admin-project-preview";
import { AdminProjectThumbnail } from "./admin-project-thumbnail";

const KEY_STORAGE = "immaginia.adminKey";

const adminHeaders = (key: string, json = false): HeadersInit => ({
  ...(json ? { "Content-Type": "application/json" } : {}),
  ...(key ? { "X-Admin-Key": key } : {}),
});

interface Stats {
  users: number | null;
  projects: number | null;
  feedback: number | null;
  activity: number | null;
  product: number | null;
}
interface FeedbackRow {
  id: string;
  userId: string | null;
  email: string | null;
  message: string;
  page: string | null;
  createdAt: string;
  // letti/da leggere (22/7) — assente nelle risposte pre-migrazione
  readAt?: string | null;
}
interface ActivityRow {
  id: string;
  userId: string;
  action: string;
  targetId: string | null;
  meta: string | null;
  createdAt: string;
}
// ── MODERAZIONE (20/7): un commento segnalato in coda ──
interface ReportRow {
  id: string; // = id del commento
  text: string;
  designId: string;
  createdAt: string;
  userId: string;
  authorName: string | null;
  authorHandle: string | null;
  designTitle: string | null;
  reportCount: number;
  lastReportAt: string;
}
// ── GESTIONE TEMPLATE (Marco 22/7): una riga template + un utente compatto ──
interface TemplateRow {
  id: string;
  name: string;
  thumbnailUrl: string | null;
  width: number;
  height: number;
  isPro: boolean | null;
  userId: string;
  ownerEmail: string | null;
  ownerName: string | null;
  updatedAt: string;
}
interface UserLite {
  id: string;
  email: string;
  name: string | null;
}

const fmtDate = (iso: string) => {
  try {
    return new Date(iso).toLocaleString("it-IT", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
};

// ── ANALITICA (19/7): tipi delle risposte /api/admin/analytics ──
type Section = "users" | "projects" | "feedback" | "activity" | "product";
interface DayPoint {
  day: string;
  n: number;
}
interface AdminProject extends AdminPreviewTarget {
  id: string;
  userId: string;
  name: string;
  width: number;
  height: number;
  createdAt: string;
  updatedAt: string;
  ownerName?: string | null;
  ownerEmail?: string;
}
interface UsersDetail {
  list: {
    id: string;
    name: string | null;
    email: string;
    createdAt: string | null;
    role: string;
    usage?: string | null;
    projects: number;
    projectList: AdminProject[];
  }[];
  perDay: DayPoint[];
}
interface ProjectsDetail {
  perDay: DayPoint[];
  formats: { width: number; height: number; n: number }[];
  topUsers: { who: string; n: number }[];
  latest: { name: string; width: number; height: number; createdAt: string; who: string }[];
  catalog: AdminProject[];
}
interface FeedbackDetail {
  perDay: DayPoint[];
  perPage: { page: string; n: number }[];
}
interface ActivityDetail {
  perAction: { action: string; n: number }[];
  perDay: DayPoint[];
  topUsers: { who: string; n: number }[];
}
interface ProductDetail {
  metrics: {
    active1d?: number;
    active7d?: number;
    active30d?: number;
    sessions7d?: number;
    errors7d?: number;
    creators30d?: number;
    activated30d?: number;
    d1?: number | string;
    d7?: number | string;
    d30?: number | string;
  };
  daily: DayPoint[];
  events: { name: string; n: number }[];
  ranking: {
    version: string;
    impressions: number;
    opens: number;
    likes: number;
    comments: number;
    remixes: number;
  }[];
  replay: {
    generatedAt: string;
    sampleSize: number;
    overlapTop10: number;
    suspiciousSignals: {
      selfLikes: number;
      freshAccountLikes: number;
    };
    beautyTop: { id: string; title: string; author: string; score: number }[];
    musaTop: { id: string; title: string; author: string; score: number }[];
  };
}


// "per cosa usi Immaginia" → etichetta leggibile (pannello privato, IT)
const USAGE_LABELS: Record<string, string> = {
  "small-business": "Piccola azienda",
  student: "Studente/ssa",
  teacher: "Insegnante",
  "big-company": "Grande azienda",
  nonprofit: "No-profit",
  personal: "Uso privato",
};

// nome umano dei formati più comuni (dal dialog "Nuovo design")
const FORMAT_NAMES: Record<string, string> = {
  "1080x1080": "Post quadrato",
  "1080x1920": "Story / Reel",
  "1920x1080": "Presentazione 16:9",
  "1280x720": "Video HD",
  "1200x630": "Link / Post FB",
  "851x315": "Copertina FB",
  "1500x500": "Copertina X",
  "1128x191": "Copertina LinkedIn",
  "794x1123": "A4 verticale",
  "1123x794": "A4 orizzontale",
  "900x1200": "Poster 3:4",
  "1600x900": "Schermo 16:9",
  "1080x1350": "Post verticale",
};
const formatName = (w: number, h: number) =>
  FORMAT_NAMES[`${w}x${h}`] ?? `${w} × ${h}`;

// ── Grafico a barre per giorno (30gg), zero dipendenze: solo div ──
const DayBars = ({ data, color = "bg-primary" }: { data: DayPoint[]; color?: string }) => {
  // riempi i giorni mancanti degli ultimi 30 (i GROUP BY saltano i vuoti)
  const map = new Map(data.map((d) => [d.day, d.n]));
  const days: DayPoint[] = [];
  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    days.push({ day: key, n: map.get(key) ?? 0 });
  }
  const max = Math.max(1, ...days.map((d) => d.n));
  const tot = days.reduce((s, d) => s + d.n, 0);
  return (
    <div>
      <div className="flex items-end gap-[3px] h-24" data-testid="day-bars">
        {days.map((d) => (
          <div
            key={d.day}
            title={`${d.day.split("-").reverse().join("/")}: ${d.n}`}
            className="flex-1 flex flex-col justify-end h-full"
          >
            <div
              className={`${color} rounded-t-sm w-full transition-all`}
              style={{
                height: `${(d.n / max) * 100}%`,
                minHeight: d.n > 0 ? "4px" : "1px",
                opacity: d.n > 0 ? 1 : 0.15,
              }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[12px] text-muted-foreground">
        <span>30 giorni fa</span>
        <span className="font-medium text-slate-700">{tot} negli ultimi 30 giorni · max {max}/giorno</span>
        <span>oggi</span>
      </div>
    </div>
  );
};

// ── Barre orizzontali per ripartizioni (azioni, formati, pagine…) ──
const HBars = ({ items }: { items: { label: string; n: number }[] }) => {
  const max = Math.max(1, ...items.map((i) => i.n));
  return (
    <ul className="space-y-1.5">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-2">
          <span className="w-44 shrink-0 truncate text-[14px] text-slate-700" title={i.label}>
            {i.label}
          </span>
          <div className="flex-1 h-5 rounded bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded bg-primary/70"
              style={{ width: `${Math.max(2, (i.n / max) * 100)}%` }}
            />
          </div>
          <span className="w-10 shrink-0 text-right tabular-nums text-[14px] font-medium text-slate-800">
            {i.n}
          </span>
        </li>
      ))}
    </ul>
  );
};

const AdminProjectList = ({
  projects,
  testId,
  onPreview,
  adminKey,
}: {
  projects: AdminProject[];
  testId: string;
  onPreview: (project: AdminProject) => void;
  adminKey: string;
}) => {
  if (!projects.length) {
    return (
      <p className="rounded-xl border border-dashed bg-slate-50 px-4 py-3 text-[14px] text-muted-foreground">
        Nessun progetto per questo utente.
      </p>
    );
  }

  return (
    <ul data-testid={testId} className="grid gap-2 md:grid-cols-2">
      {projects.map((project) => (
        <li
          key={project.id}
          className="min-w-0 overflow-hidden rounded-xl border bg-white"
          data-testid={`admin-project-${project.id}`}
        >
          <button
            type="button"
            data-testid={`admin-project-open-${project.id}`}
            aria-label={`Apri l’anteprima di ${project.name} a schermo intero`}
            onClick={() => {
              document.documentElement.requestFullscreen?.().catch(() => {});
              onPreview(project);
            }}
            className="group/project w-full text-left transition hover:bg-violet-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
          >
            <AdminProjectThumbnail
              id={project.id}
              name={project.name}
              width={project.width}
              height={project.height}
              updatedAt={project.updatedAt}
              adminKey={adminKey}
            />
            <div className="px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <span className="min-w-0 truncate font-medium text-slate-900" title={project.name}>
                  {project.name}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-[12px] text-muted-foreground group-hover/project:text-primary">
                  <Maximize2 className="size-3.5" />
                  {formatName(project.width, project.height)}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[12px] text-muted-foreground">
                <span>Aggiornato {fmtDate(project.updatedAt)}</span>
                <span className="font-mono" title={project.id}>
                  ID {project.id.slice(0, 8)}
                </span>
              </div>
            </div>
          </button>
        </li>
      ))}
    </ul>
  );
};

const AdminPage = () => {
  const [key, setKey] = useState(""); // "" con authed=true → dentro via SESSIONE
  const [authed, setAuthed] = useState(false);
  const [myRole, setMyRole] = useState<string | null>(null);
  const [checking, setChecking] = useState(true); // primo giro: sessione/chiave
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [rows, setRows] = useState<FeedbackRow[]>([]);
  const [acts, setActs] = useState<ActivityRow[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  // analitica al click sulle card (19/7)
  const [openSection, setOpenSection] = useState<Section | null>(null);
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
  // ── GESTIONE TEMPLATE (Marco 22/7) ──
  const [tpls, setTpls] = useState<TemplateRow[]>([]);
  const [tplUsers, setTplUsers] = useState<UserLite[]>([]);
  const [tplLoading, setTplLoading] = useState(false);
  const [tplEditId, setTplEditId] = useState<string | null>(null);
  const [tplEditName, setTplEditName] = useState("");
  // ── DIAGNOSI / AUTO-PROMOZIONE superuser (Marco 22/7) ──
  const [who, setWho] = useState<{
    loggedIn: boolean;
    email: string | null;
    role: string | null;
    hasValidKey: boolean;
  } | null>(null);
  const [claimMsg, setClaimMsg] = useState("");

  // Diagnostica storage R2 (Marco 23/7): un click → round-trip vero su R2.
  const [sh, setSh] = useState<any>(null);
  const [shBusy, setShBusy] = useState(false);
  const checkStorage = useCallback(async () => {
    setShBusy(true);
    setSh(null);
    try {
      const r = await fetch("/api/admin/storage-health", {
        headers: adminHeaders(key),
      });
      const j = await r.json().catch(() => ({ ok: false, error: "risposta non leggibile" }));
      setSh(j);
    } catch (e) {
      setSh({ ok: false, error: e instanceof Error ? e.message : String(e) });
    } finally {
      setShBusy(false);
    }
  }, [key]);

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
        if (me?.role === "admin" || me?.role === "superuser") {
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
  const resolveReport = useCallback(
    async (commentId: string, action: "delete" | "dismiss") => {
      // ottimistico: via dalla coda subito
      const prev = reports;
      setReports((rs) => rs.filter((r) => r.id !== commentId));
      try {
        const r = await fetch(
          `/api/admin/reports/${encodeURIComponent(commentId)}/resolve?action=${action}`,
          { method: "POST", headers: adminHeaders(key) },
        );
        if (!r.ok) throw new Error("failed");
      } catch {
        setReports(prev); // ripristina se fallisce
      }
    },
    [key, reports],
  );

  // ── FEEDBACK LETTI (22/7): toggle ottimistico con ripristino in errore ──
  const toggleFeedbackRead = useCallback(
    async (id: string, on: boolean) => {
      const stamp = on ? new Date().toISOString() : null;
      setRows((rs) => rs.map((r) => (r.id === id ? { ...r, readAt: stamp } : r)));
      try {
        const r = await fetch(
          `/api/admin/feedback/${encodeURIComponent(id)}/read?on=${on ? 1 : 0}`,
          { method: "POST", headers: adminHeaders(key) },
        );
        if (!r.ok) throw new Error("failed");
      } catch {
        setRows((rs) =>
          rs.map((r) => (r.id === id ? { ...r, readAt: on ? null : new Date().toISOString() } : r)),
        );
      }
    },
    [key],
  );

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

  // ── GESTIONE TEMPLATE: carica l'elenco (cross-owner) + gli utenti ──
  const loadTemplates = useCallback(async () => {
    setTplLoading(true);
    try {
      const [rt, ru] = await Promise.all([
        fetch("/api/admin/manage-templates", { headers: adminHeaders(key) }),
        fetch("/api/admin/users-list", { headers: adminHeaders(key) }),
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
  }, [key]);

  const renameTemplate = useCallback(
    async (id: string, name: string) => {
      if (!name.trim()) return false;
      try {
        const r = await fetch(`/api/admin/manage-templates/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: adminHeaders(key, true),
          body: JSON.stringify({ name: name.trim() }),
        });
        if (!r.ok) return false;
        setTpls((ts) => ts.map((t) => (t.id === id ? { ...t, name: name.trim() } : t)));
        return true;
      } catch {
        return false;
      }
    },
    [key],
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
          headers: adminHeaders(key, true),
          body: JSON.stringify({ userId }),
        });
        if (!r.ok) throw new Error();
      } catch {
        setTpls(prev);
      }
    },
    [key, tpls, tplUsers],
  );

  const deleteTemplate = useCallback(
    async (id: string, mode: "unpublish" | "purge") => {
      const prev = tpls;
      setTpls((ts) => ts.filter((t) => t.id !== id)); // ottimistico
      try {
        const r = await fetch(
          `/api/admin/manage-templates/${encodeURIComponent(id)}?mode=${mode}`,
          { method: "DELETE", headers: adminHeaders(key) },
        );
        if (!r.ok) throw new Error();
      } catch {
        setTpls(prev);
      }
    },
    [key, tpls],
  );

  // carica i template appena si è dentro (sessione o chiave)
  useEffect(() => {
    if (authed) void loadTemplates();
  }, [authed, loadTemplates]);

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
      <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <p className="text-[16px] text-muted-foreground">Un attimo…</p>
      </main>
    );
  }

  if (!authed) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <form
          data-testid="admin-login"
          className="w-full max-w-md rounded-2xl border bg-white p-8 shadow-sm space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (input.trim()) void load(input.trim());
          }}
        >
          <div className="flex items-center gap-3">
            <KeyRound className="size-7 text-primary" />
            <h1 className="text-[22px] font-bold text-slate-900">
              Pannello di controllo
            </h1>
          </div>
          <p className="text-[15px] text-muted-foreground">
            Stanza privata di Immaginia. Serve la chiave di amministrazione.
          </p>
          <input
            type="password"
            data-testid="admin-key"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Chiave admin"
            className="w-full rounded-xl border px-4 h-12 text-[16px] outline-none focus:border-primary/60"
          />
          {error && (
            <p data-testid="admin-error" className="text-[14px] text-red-600">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading || !input.trim()}
            data-testid="admin-enter"
            className="w-full h-12 rounded-xl bg-primary text-white text-[16px] font-semibold disabled:opacity-50"
          >
            {loading ? "Verifico…" : "Entra"}
          </button>
        </form>
      </main>
    );
  }

  const CARDS: { id: Section; label: string; value: number | null; icon: any }[] = [
    { id: "users", label: "Utenti registrati", value: stats?.users ?? null, icon: Users },
    { id: "projects", label: "Progetti", value: stats?.projects ?? null, icon: FolderKanban },
    { id: "feedback", label: "Feedback", value: stats?.feedback ?? null, icon: MessageSquareText },
    { id: "activity", label: "Azioni loggate", value: stats?.activity ?? null, icon: BarChart3 },
    { id: "product", label: "Attivi negli ultimi 7 giorni", value: stats?.product ?? null, icon: Activity },
  ];

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-10">
      {previewProject && (
        <AdminProjectPreview
          target={previewProject}
          adminKey={key}
          onClose={closeProjectPreview}
        />
      )}
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-[26px] font-bold text-slate-900">
            Immaginia — pannello di controllo
          </h1>
          <div className="flex items-center gap-2">
            <Link
              href="/admin/tickets"
              className="flex h-11 items-center gap-2 rounded-xl border bg-white px-4 text-[15px] font-medium hover:border-primary/50"
            >
              <LifeBuoy className="size-4" /> Ticket
            </Link>
            <button
              type="button"
              onClick={() => void load(key)}
              disabled={loading}
              data-testid="admin-refresh"
              className="flex items-center gap-2 rounded-xl border bg-white px-4 h-11 text-[15px] font-medium hover:border-primary/50 disabled:opacity-50"
            >
              <RefreshCw className={loading ? "size-4 animate-spin" : "size-4"} />
              Aggiorna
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
              className="flex items-center gap-2 rounded-xl border bg-white px-4 h-11 text-[15px] font-medium hover:border-red-300"
            >
              <LogOut className="size-4" />
              Esci
            </button>
          </div>
        </header>

        {/* contatori — CLICCABILI: aprono l'analitica (19/7) */}
        <section
          data-testid="admin-stats"
          className="grid grid-cols-2 md:grid-cols-5 gap-3"
        >
          {CARDS.map(({ id, label, value, icon: Icon }) => (
            <button
              key={id}
              type="button"
              data-testid={`stat-${id}`}
              onClick={() => void toggleSection(id, key)}
              className={`rounded-2xl border bg-white p-5 text-left transition hover:border-primary/60 hover:shadow-sm ${
                openSection === id ? "border-primary ring-2 ring-primary/30" : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <Icon className="size-6 text-primary" />
                <ChevronDown
                  className={`size-4 text-muted-foreground transition ${openSection === id ? "rotate-180" : ""}`}
                />
              </div>
              <p className="mt-3 text-[30px] font-bold tabular-nums text-slate-900">
                {value === null ? "—" : value}
              </p>
              <p className="text-[14px] text-muted-foreground">{label}</p>
            </button>
          ))}
        </section>

        {/* dettaglio analitico della card scelta */}
        {openSection && (
          <section
            data-testid={`detail-${openSection}`}
            className="rounded-2xl border bg-white p-6 space-y-6"
          >
            {detailLoading && !detail[openSection] ? (
              <p className="text-[15px] text-muted-foreground">Carico i dati…</p>
            ) : (
              <>
                {openSection === "users" && (() => {
                  const d = detail.users as UsersDetail | undefined;
                  if (!d) return <p className="text-[15px] text-muted-foreground">Nessun dato.</p>;
                  return (
                    <>
                      <div>
                        <h3 className="mb-3 text-[17px] font-semibold text-slate-900">Iscrizioni per giorno</h3>
                        {d.perDay.length ? (
                          <DayBars data={d.perDay} />
                        ) : (
                          <p className="text-[14px] text-muted-foreground">
                            Le date d&apos;iscrizione partono da oggi (colonna nuova): i grafici si riempiranno con le prossime registrazioni.
                          </p>
                        )}
                      </div>
                      <div>
                        <h3 className="mb-3 text-[17px] font-semibold text-slate-900">Tutti gli utenti ({d.list.length})</h3>
                        <div className="overflow-x-auto">
                          <table className="w-full text-[14px]" data-testid="users-table">
                            <thead>
                              <tr className="border-b text-left text-[13px] text-muted-foreground">
                                <th className="py-2 pr-4 font-medium">Nome</th>
                                <th className="py-2 pr-4 font-medium">Email</th>
                                <th className="py-2 pr-4 font-medium">Ruolo</th>
                                <th className="py-2 pr-4 font-medium">Uso</th>
                                <th className="py-2 pr-4 font-medium">Progetti</th>
                                <th className="py-2 font-medium">Iscritto il</th>
                              </tr>
                            </thead>
                            <tbody>
                              {d.list.map((u) => {
                                const expanded = expandedUserId === u.id;
                                return (
                                  <Fragment key={u.id}>
                                    <tr className="border-b">
                                      <td className="py-2 pr-4 text-slate-800">{u.name ?? "—"}</td>
                                      <td className="py-2 pr-4 font-medium text-slate-900">{u.email}</td>
                                      <td className="py-2 pr-4">
                                        {u.role === "superuser" ? (
                                          <span
                                            data-testid={`role-super-${u.id}`}
                                            className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[12px] font-semibold text-amber-800"
                                          >
                                            SUPER
                                          </span>
                                        ) : canEditRoles ? (
                                          <select
                                            data-testid={`role-select-${u.id}`}
                                            value={u.role}
                                            onChange={(e) =>
                                              void changeRole(u.id, e.target.value as "user" | "admin")
                                            }
                                            className="rounded-lg border px-2 py-1 text-[13px] outline-none focus:border-primary/50"
                                          >
                                            <option value="user">user</option>
                                            <option value="admin">admin</option>
                                          </select>
                                        ) : (
                                          <span className="text-[13px] text-muted-foreground">{u.role}</span>
                                        )}
                                      </td>
                                      <td className="py-2 pr-4 text-[13px] text-muted-foreground">
                                        {u.usage ? (USAGE_LABELS[u.usage] ?? u.usage) : "—"}
                                      </td>
                                      <td className="py-2 pr-4 tabular-nums">
                                        <button
                                          type="button"
                                          data-testid={`admin-user-project-toggle-${u.id}`}
                                          aria-expanded={expanded}
                                          aria-controls={`admin-user-projects-${u.id}`}
                                          disabled={u.projects === 0}
                                          onClick={() =>
                                            setExpandedUserId((current) => current === u.id ? null : u.id)
                                          }
                                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 font-semibold text-primary transition hover:bg-primary/5 disabled:cursor-default disabled:border-transparent disabled:text-slate-500"
                                        >
                                          {u.projects}
                                          {u.projects > 0 && (
                                            <ChevronDown
                                              aria-hidden="true"
                                              className={`size-3.5 transition ${expanded ? "rotate-180" : ""}`}
                                            />
                                          )}
                                        </button>
                                      </td>
                                      <td className="py-2 tabular-nums text-muted-foreground">
                                        {u.createdAt ? fmtDate(u.createdAt) : "—"}
                                      </td>
                                    </tr>
                                    {expanded && (
                                      <tr
                                        id={`admin-user-projects-${u.id}`}
                                        data-testid={`admin-user-projects-${u.id}`}
                                        className="border-b bg-slate-50/80"
                                      >
                                        <td colSpan={6} className="p-4">
                                          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                                            <h4 className="font-semibold text-slate-900">
                                              Progetti di {u.name ?? u.email}
                                            </h4>
                                            <span className="text-[13px] text-muted-foreground">
                                              {u.projects} {u.projects === 1 ? "progetto" : "progetti"}
                                            </span>
                                          </div>
                                          <AdminProjectList
                                            projects={u.projectList ?? []}
                                            testId={`admin-user-project-list-${u.id}`}
                                            onPreview={setPreviewProject}
                                            adminKey={key}
                                          />
                                        </td>
                                      </tr>
                                    )}
                                  </Fragment>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </>
                  );
                })()}

                {openSection === "projects" && (() => {
                  const d = detail.projects as ProjectsDetail | undefined;
                  if (!d) return <p className="text-[15px] text-muted-foreground">Nessun dato.</p>;
                  const owners = Array.from(
                    (d.catalog ?? []).reduce((groups, project) => {
                      const current = groups.get(project.userId) ?? {
                        id: project.userId,
                        name: project.ownerName,
                        email: project.ownerEmail ?? project.userId,
                        projects: [] as AdminProject[],
                      };
                      current.projects.push(project);
                      groups.set(project.userId, current);
                      return groups;
                    }, new Map<string, {
                      id: string;
                      name: string | null | undefined;
                      email: string;
                      projects: AdminProject[];
                    }>())
                    .values(),
                  ).sort((a, b) =>
                    b.projects.length - a.projects.length ||
                    (a.name ?? a.email).localeCompare(b.name ?? b.email, "it"),
                  );
                  return (
                    <>
                      <div>
                        <h3 className="mb-3 text-[17px] font-semibold text-slate-900">Progetti creati per giorno</h3>
                        <DayBars data={d.perDay} />
                      </div>
                      <div>
                        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="text-[17px] font-semibold text-slate-900">
                            Progetti per utente
                          </h3>
                          <span className="text-[13px] text-muted-foreground">
                            {owners.length} {owners.length === 1 ? "utente" : "utenti"} con progetti
                          </span>
                        </div>
                        {owners.length ? (
                          <div className="space-y-2" data-testid="admin-project-owners">
                            {owners.map((owner) => {
                              const expanded = expandedProjectOwnerId === owner.id;
                              return (
                                <div key={owner.id} className="overflow-hidden rounded-xl border">
                                  <button
                                    type="button"
                                    data-testid={`admin-project-owner-toggle-${owner.id}`}
                                    aria-expanded={expanded}
                                    aria-controls={`admin-project-owner-${owner.id}`}
                                    onClick={() =>
                                      setExpandedProjectOwnerId((current) =>
                                        current === owner.id ? null : owner.id,
                                      )
                                    }
                                    className="flex min-h-14 w-full items-center justify-between gap-4 bg-slate-50 px-4 py-3 text-left transition hover:bg-slate-100"
                                  >
                                    <span className="min-w-0">
                                      <span className="block truncate font-semibold text-slate-900">
                                        {owner.name ?? owner.email}
                                      </span>
                                      {owner.name && (
                                        <span className="block truncate text-[13px] text-muted-foreground">
                                          {owner.email}
                                        </span>
                                      )}
                                    </span>
                                    <span className="flex shrink-0 items-center gap-2">
                                      <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[13px] font-bold tabular-nums text-primary">
                                        {owner.projects.length}
                                      </span>
                                      <ChevronDown
                                        aria-hidden="true"
                                        className={`size-4 text-muted-foreground transition ${expanded ? "rotate-180" : ""}`}
                                      />
                                    </span>
                                  </button>
                                  {expanded && (
                                    <div
                                      id={`admin-project-owner-${owner.id}`}
                                      data-testid={`admin-project-owner-${owner.id}`}
                                      className="border-t bg-white p-4"
                                    >
                                      <AdminProjectList
                                        projects={owner.projects}
                                        testId={`admin-project-owner-list-${owner.id}`}
                                        onPreview={setPreviewProject}
                                        adminKey={key}
                                      />
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="rounded-xl border border-dashed bg-slate-50 px-4 py-3 text-[14px] text-muted-foreground">
                            Non ci sono ancora progetti.
                          </p>
                        )}
                      </div>
                      <div className="grid gap-6 md:grid-cols-2">
                        <div>
                          <h3 className="mb-3 text-[17px] font-semibold text-slate-900">Formati più usati</h3>
                          <HBars items={d.formats.map((f) => ({ label: formatName(f.width, f.height), n: f.n }))} />
                        </div>
                        <div>
                          <h3 className="mb-3 text-[17px] font-semibold text-slate-900">Chi crea di più</h3>
                          <HBars items={d.topUsers.map((u) => ({ label: u.who, n: u.n }))} />
                        </div>
                      </div>
                      <div>
                        <h3 className="mb-3 text-[17px] font-semibold text-slate-900">Ultimi progetti</h3>
                        <ul className="space-y-1.5">
                          {d.latest.map((p, i) => (
                            <li key={i} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 rounded-lg border px-3 py-2 text-[14px]">
                              <span className="tabular-nums text-[13px] text-muted-foreground">{fmtDate(p.createdAt)}</span>
                              <span className="font-medium text-slate-900">{p.name}</span>
                              <span className="text-muted-foreground">{formatName(p.width, p.height)}</span>
                              <span className="text-[13px] text-muted-foreground">{p.who}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </>
                  );
                })()}

                {openSection === "feedback" && (() => {
                  const d = detail.feedback as FeedbackDetail | undefined;
                  if (!d) return <p className="text-[15px] text-muted-foreground">Nessun dato.</p>;
                  return (
                    <>
                      <div>
                        <h3 className="mb-3 text-[17px] font-semibold text-slate-900">Feedback per giorno</h3>
                        <DayBars data={d.perDay} />
                      </div>
                      {d.perPage.length > 0 && (
                        <div>
                          <h3 className="mb-3 text-[17px] font-semibold text-slate-900">Da quale pagina scrivono</h3>
                          <HBars items={d.perPage.map((p) => ({ label: p.page, n: p.n }))} />
                        </div>
                      )}
                      <p className="text-[14px] text-muted-foreground">
                        I messaggi completi sono qui sotto, in &quot;Ultimi feedback&quot;.
                      </p>
                    </>
                  );
                })()}

                {openSection === "activity" && (() => {
                  const d = detail.activity as ActivityDetail | undefined;
                  if (!d) return <p className="text-[15px] text-muted-foreground">Nessun dato.</p>;
                  return (
                    <>
                      <div>
                        <h3 className="mb-3 text-[17px] font-semibold text-slate-900">Azioni per giorno</h3>
                        <DayBars data={d.perDay} />
                      </div>
                      <div className="grid gap-6 md:grid-cols-2">
                        <div>
                          <h3 className="mb-3 text-[17px] font-semibold text-slate-900">Che cosa fanno</h3>
                          {d.perAction.length ? (
                            <HBars items={d.perAction.map((a) => ({ label: a.action, n: a.n }))} />
                          ) : (
                            <p className="text-[14px] text-muted-foreground">Ancora nessuna azione registrata.</p>
                          )}
                        </div>
                        <div>
                          <h3 className="mb-3 text-[17px] font-semibold text-slate-900">Utenti più attivi</h3>
                          {d.topUsers.length ? (
                            <HBars items={d.topUsers.map((u) => ({ label: u.who, n: u.n }))} />
                          ) : (
                            <p className="text-[14px] text-muted-foreground">—</p>
                          )}
                        </div>
                      </div>
                    </>
                  );
                })()}

                {openSection === "product" && (() => {
                  const d = detail.product as ProductDetail | undefined;
                  if (!d) return <p className="text-[15px] text-muted-foreground">Nessun dato.</p>;
                  const m = d.metrics ?? {};
                  const creators = Number(m.creators30d ?? 0);
                  const activation = creators
                    ? Math.round((Number(m.activated30d ?? 0) / creators) * 1000) / 10
                    : 0;
                  return (
                    <>
                      <div>
                        <h3 className="mb-3 text-[17px] font-semibold text-slate-900">
                          KPI prodotto
                        </h3>
                        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                          {[
                            ["Attivi 1 giorno", Number(m.active1d ?? 0)],
                            ["Attivi 7 giorni", Number(m.active7d ?? 0)],
                            ["Attivi 30 giorni", Number(m.active30d ?? 0)],
                            ["Sessioni 7 giorni", Number(m.sessions7d ?? 0)],
                            ["Attivazione 30 giorni", `${activation}%`],
                            ["Retention D1", `${Number(m.d1 ?? 0)}%`],
                            ["Retention D7", `${Number(m.d7 ?? 0)}%`],
                            ["Retention D30", `${Number(m.d30 ?? 0)}%`],
                          ].map(([label, value]) => (
                            <div key={label} className="rounded-xl border bg-slate-50 p-4">
                              <dt className="text-[13px] text-muted-foreground">{label}</dt>
                              <dd className="mt-1 text-[24px] font-bold tabular-nums text-slate-900">
                                {value}
                              </dd>
                            </div>
                          ))}
                        </dl>
                        {Number(m.errors7d ?? 0) > 0 && (
                          <p className="mt-3 text-[14px] font-medium text-red-700">
                            Errori client negli ultimi 7 giorni: {Number(m.errors7d)}
                          </p>
                        )}
                      </div>
                      <div>
                        <h3 className="mb-3 text-[17px] font-semibold text-slate-900">
                          Utenti attivi per giorno
                        </h3>
                        <DayBars data={d.daily} color="bg-violet-500" />
                      </div>
                      <div className="grid gap-6 lg:grid-cols-2">
                        <div>
                          <h3 className="mb-3 text-[17px] font-semibold text-slate-900">
                            Eventi negli ultimi 30 giorni
                          </h3>
                          {d.events.length ? (
                            <HBars items={d.events.map((event) => ({ label: event.name, n: event.n }))} />
                          ) : (
                            <p className="text-[14px] text-muted-foreground">
                              La raccolta è attiva: i dati si popoleranno con l&apos;uso.
                            </p>
                          )}
                        </div>
                        <div>
                          <h3 className="mb-3 text-[17px] font-semibold text-slate-900">
                            Funnel per versione del ranking
                          </h3>
                          <div className="overflow-x-auto">
                            <table className="w-full text-[14px]">
                              <caption className="sr-only">
                                Impression, aperture e azioni per algoritmo
                              </caption>
                              <thead>
                                <tr className="border-b text-left text-[13px] text-muted-foreground">
                                  <th scope="col" className="py-2 pr-3">Versione</th>
                                  <th scope="col" className="py-2 pr-3">Impr.</th>
                                  <th scope="col" className="py-2 pr-3">Apre</th>
                                  <th scope="col" className="py-2">Azioni</th>
                                </tr>
                              </thead>
                              <tbody>
                                {d.ranking.map((row) => (
                                  <tr key={row.version} className="border-b last:border-0">
                                    <th scope="row" className="py-2 pr-3 font-medium">{row.version}</th>
                                    <td className="py-2 pr-3 tabular-nums">{row.impressions}</td>
                                    <td className="py-2 pr-3 tabular-nums">{row.opens}</td>
                                    <td className="py-2 tabular-nums">
                                      {row.likes + row.comments + row.remixes}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                      <div data-testid="ranking-replay" className="rounded-2xl border bg-slate-50 p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h3 className="text-[17px] font-semibold text-slate-900">
                              Replay ranking: Beauty vs MUSA V1
                            </h3>
                            <p className="mt-1 text-[14px] text-muted-foreground">
                              {d.replay.sampleSize} design analizzati · sovrapposizione top 10:{" "}
                              {d.replay.overlapTop10}/10
                            </p>
                          </div>
                          <div className="rounded-xl border bg-white px-3 py-2 text-[13px] text-slate-700">
                            Segnali esclusi/ridotti: {d.replay.suspiciousSignals.selfLikes} self-like,{" "}
                            {d.replay.suspiciousSignals.freshAccountLikes} da account &lt;24h
                          </div>
                        </div>
                        <div className="mt-4 grid gap-4 lg:grid-cols-2">
                          {[
                            ["beauty-v1.0", d.replay.beautyTop],
                            ["musa-v1.0", d.replay.musaTop],
                          ].map(([label, rows]) => (
                            <div key={label as string} className="rounded-xl border bg-white p-4">
                              <h4 className="mb-2 text-[15px] font-semibold text-slate-900">
                                {label as string}
                              </h4>
                              <ol className="space-y-1.5">
                                {(rows as ProductDetail["replay"]["beautyTop"]).slice(0, 5).map((row, index) => (
                                  <li key={row.id} className="flex items-center gap-2 text-[14px]">
                                    <span className="w-5 tabular-nums text-muted-foreground">{index + 1}</span>
                                    <span className="min-w-0 flex-1 truncate font-medium">{row.title}</span>
                                    <span className="truncate text-[13px] text-muted-foreground">{row.author}</span>
                                  </li>
                                ))}
                              </ol>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  );
                })()}
              </>
            )}
          </section>
        )}

        {/* ── DIAGNOSI/ATTIVA superuser (Marco 22/7): se il ruolo non è
            ancora superuser, il proprietario si riattiva da qui ── */}
        {who && (!who.loggedIn || who.role !== "superuser") && (
          <section data-testid="claim-super-banner" className="rounded-2xl border border-amber-300 bg-amber-50 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                {!who.loggedIn ? (
                  <>
                    <p className="text-[16px] font-semibold text-amber-900">
                      Non risulti loggato con un account
                    </p>
                    <p className="text-[14px] text-amber-800">
                      Sei nel pannello tramite la chiave, ma per creare utenti e
                      assegnare i ruoli serve una <b>sessione</b>: fai login con il
                      tuo account (stesso indirizzo — con o senza «www» — che usi
                      per aprire /admin), poi ricarica questa pagina.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-[16px] font-semibold text-amber-900">
                      Il tuo ruolo non è ancora «superuser»
                    </p>
                    <p className="text-[14px] text-amber-800">
                      Sei <b>{who.email ?? "sconosciuto"}</b> · ruolo attuale:{" "}
                      <b>{who.role ?? "nessuno"}</b>. Per creare utenti e
                      riassegnare/eliminare i template serve il ruolo superuser.
                    </p>
                  </>
                )}
                <p className="mt-1.5 text-[12px] text-amber-700" data-testid="claim-diagnostics">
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
                  className="h-11 px-5 rounded-xl bg-amber-600 text-white text-[15px] font-semibold hover:bg-amber-700 transition disabled:opacity-50"
                >
                  Attiva il mio ruolo superuser
                </button>
                {claimMsg && (
                  <span data-testid="claim-msg" className="text-[14px] font-medium text-amber-900">
                    {claimMsg}
                  </span>
                )}
              </div>
            </div>
          </section>
        )}

        {/* ── DIAGNOSTICA STORAGE R2 (Marco 23/7): perché il bucket è vuoto? ── */}
        <section className="space-y-3" data-testid="admin-storage">
          <h2 className="flex items-center gap-2 text-[20px] font-semibold text-slate-900">
            <Database className="size-5 text-primary" />
            Diagnostica storage R2
          </h2>
          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <p className="text-[15px] text-slate-600">
              Prova <b>reale</b> su R2: scrive un oggetto di test, lo rilegge e lo
              cancella. Se le miniature non finiscono nel bucket, qui vedi
              l&apos;errore preciso (permessi token, nome bucket o endpoint).
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void checkStorage()}
                disabled={shBusy}
                data-testid="sh-run"
                className="h-12 px-5 rounded-xl bg-primary text-white text-[16px] font-semibold disabled:opacity-50 inline-flex items-center gap-2"
              >
                <RefreshCw className={shBusy ? "size-4 animate-spin" : "size-4"} />
                {shBusy ? "Controllo in corso…" : "Esegui diagnosi storage R2"}
              </button>
            </div>

            {sh && (
              <div
                data-testid="sh-result"
                className={
                  "mt-5 rounded-xl border p-5 " +
                  (sh.ok
                    ? "border-emerald-300 bg-emerald-50"
                    : "border-red-300 bg-red-50")
                }
              >
                <p
                  className={
                    "text-[18px] font-bold " +
                    (sh.ok ? "text-emerald-800" : "text-red-800")
                  }
                >
                  {sh.ok
                    ? "✅ Storage R2 funziona: scrittura, rilettura e cancellazione OK."
                    : sh.configured === false
                      ? "❌ Env STORAGE_* incomplete nella funzione deployata."
                      : "❌ Storage configurato ma la prova è fallita."}
                </p>
                {(sh.message || sh.error) && (
                  <p className="mt-2 text-[15px] text-slate-700">
                    {sh.error ? String(sh.error) : String(sh.message)}
                  </p>
                )}

                {sh.present && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {Object.entries(sh.present).map(([k2, v]) => (
                      <span
                        key={k2}
                        className={
                          "rounded-lg px-2.5 py-1 text-[13px] font-medium " +
                          (v
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-red-100 text-red-800")
                        }
                      >
                        {v ? "✓" : "✕"} {k2}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-4 grid gap-1.5 text-[14px] text-slate-600">
                  {sh.endpointHost && (
                    <p>
                      Endpoint: <b className="text-slate-800">{sh.endpointHost}</b>
                    </p>
                  )}
                  {sh.bucket && (
                    <p>
                      Bucket: <b className="text-slate-800">{sh.bucket}</b>
                    </p>
                  )}
                  {sh.region && (
                    <p>
                      Regione: <b className="text-slate-800">{sh.region}</b>
                    </p>
                  )}
                  {sh.steps && Object.keys(sh.steps).length > 0 && (
                    <div className="mt-1">
                      {Object.entries(sh.steps).map(([k3, v]) => (
                        <p key={k3}>
                          {k3}: <b className="text-slate-800">{String(v)}</b>
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ── CREA UTENTE (Marco 22/7) ── */}
        {canEditRoles && (
          <section className="space-y-3" data-testid="admin-create-user">
            <h2 className="flex items-center gap-2 text-[20px] font-semibold text-slate-900">
              <UserPlus className="size-5 text-primary" />
              Crea utente
            </h2>
            <div className="rounded-2xl border bg-white p-6 shadow-sm">
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  value={nu.name}
                  onChange={(e) => setNu({ ...nu, name: e.target.value })}
                  placeholder="Nome e cognome"
                  data-testid="nu-name"
                  className="rounded-xl border px-4 h-12 text-[16px] outline-none focus:border-primary/60"
                />
                <input
                  value={nu.email}
                  onChange={(e) => setNu({ ...nu, email: e.target.value })}
                  placeholder="Email"
                  type="email"
                  data-testid="nu-email"
                  className="rounded-xl border px-4 h-12 text-[16px] outline-none focus:border-primary/60"
                />
                <input
                  value={nu.password}
                  onChange={(e) => setNu({ ...nu, password: e.target.value })}
                  placeholder="Password provvisoria (min 8)"
                  type="text"
                  data-testid="nu-password"
                  className="rounded-xl border px-4 h-12 text-[16px] outline-none focus:border-primary/60"
                />
                <select
                  value={nu.role}
                  onChange={(e) => setNu({ ...nu, role: e.target.value as "user" | "admin" })}
                  data-testid="nu-role"
                  className="rounded-xl border px-4 h-12 text-[16px] outline-none focus:border-primary/60"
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
                  className="h-12 px-5 rounded-xl bg-primary text-white text-[16px] font-semibold disabled:opacity-50 inline-flex items-center gap-2"
                >
                  <UserPlus className="size-4" /> Crea utente
                </button>
                {nuMsg && (
                  <span
                    data-testid="nu-msg"
                    className={nuMsg.ok ? "text-[14px] font-medium text-emerald-600" : "text-[14px] font-medium text-red-600"}
                  >
                    {nuMsg.text}
                  </span>
                )}
              </div>
              <p className="mt-3 text-[13px] text-muted-foreground">
                La password è provvisoria: comunicala all&apos;utente, che potrà
                cambiarla. L&apos;email dev&apos;essere nuova (non già registrata).
              </p>
            </div>
          </section>
        )}

        {/* ── GESTIONE TEMPLATE (Marco 22/7): verifica, rinomina, assegna, cancella ── */}
        <section className="space-y-3" data-testid="admin-templates">
          <h2 className="flex items-center gap-2 text-[20px] font-semibold text-slate-900">
            <LayoutTemplate className="size-5 text-primary" />
            Gestione template
            {tpls.length > 0 && (
              <span className="ml-1 inline-flex items-center justify-center min-w-6 h-6 px-2 rounded-full bg-primary/10 text-primary text-[13px] font-semibold tabular-nums">
                {tpls.length}
              </span>
            )}
            <button
              type="button"
              onClick={() => void loadTemplates()}
              data-testid="tpl-refresh"
              title="Aggiorna elenco"
              className="ml-auto h-9 px-3 rounded-lg border bg-white text-[13px] font-medium inline-flex items-center gap-1.5 text-slate-700 hover:border-primary/50 transition"
            >
              <RefreshCw className={tplLoading ? "size-4 animate-spin" : "size-4"} /> Aggiorna
            </button>
          </h2>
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
                  className="rounded-xl border bg-white p-4 flex flex-wrap items-center gap-4"
                >
                  <div className="h-16 w-16 shrink-0 rounded-lg bg-slate-100 overflow-hidden grid place-items-center">
                    {t.thumbnailUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={t.thumbnailUrl} alt="" className="max-h-full max-w-full object-contain" />
                    ) : (
                      <LayoutTemplate className="size-6 text-slate-300" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    {tplEditId === t.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          value={tplEditName}
                          onChange={(e) => setTplEditName(e.target.value)}
                          data-testid="tpl-rename-input"
                          className="flex-1 rounded-lg border px-3 h-10 text-[15px] outline-none focus:border-primary/60"
                        />
                        <button
                          type="button"
                          data-testid="tpl-rename-save"
                          onClick={async () => {
                            if (await renameTemplate(t.id, tplEditName)) setTplEditId(null);
                          }}
                          title="Salva"
                          className="h-9 w-9 grid place-items-center rounded-lg bg-primary text-white hover:opacity-90 transition"
                        >
                          <Save className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setTplEditId(null)}
                          title="Annulla"
                          className="h-9 w-9 grid place-items-center rounded-lg border bg-white text-slate-600 hover:border-slate-300 transition"
                        >
                          <X className="size-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <p className="font-medium text-slate-900 text-[16px] truncate">{t.name}</p>
                        <p className="text-[13px] text-muted-foreground truncate">
                          {t.width}×{t.height}
                          {t.isPro ? " · PRO" : ""} · di {t.ownerEmail ?? "sconosciuto"}
                        </p>
                      </>
                    )}
                  </div>
                  {canEditRoles && tplEditId !== t.id && tplUsers.length > 0 && (
                    <label className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
                      Assegna a
                      <select
                        value={t.userId}
                        onChange={(e) => void reassignTemplate(t.id, e.target.value)}
                        data-testid="tpl-assign"
                        className="rounded-lg border px-2 h-9 text-[13px] max-w-[170px] outline-none focus:border-primary/50"
                      >
                        {tplUsers.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.email}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {tplEditId !== t.id && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        data-testid="tpl-rename"
                        onClick={() => {
                          setTplEditId(t.id);
                          setTplEditName(t.name);
                        }}
                        title="Rinomina"
                        className="h-9 px-3 rounded-lg border bg-white text-[13px] font-medium inline-flex items-center gap-1.5 text-slate-700 hover:border-primary/50 transition"
                      >
                        <Pencil className="size-4" /> Rinomina
                      </button>
                      <button
                        type="button"
                        data-testid="tpl-unpublish"
                        onClick={() => void deleteTemplate(t.id, "unpublish")}
                        title="Togli dai template (il progetto resta al proprietario)"
                        className="h-9 px-3 rounded-lg border bg-white text-[13px] font-medium inline-flex items-center gap-1.5 text-slate-700 hover:border-slate-300 transition"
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
                          className="h-9 w-9 grid place-items-center rounded-lg bg-red-600 text-white hover:bg-red-700 transition"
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
        </section>

        {/* coda moderazione: commenti segnalati (Fase S3) */}
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-[20px] font-semibold text-slate-900">
            <ShieldAlert className="size-5 text-amber-600" />
            Commenti segnalati
            {reports.length > 0 && (
              <span className="ml-1 inline-flex items-center justify-center min-w-6 h-6 px-2 rounded-full bg-amber-100 text-amber-800 text-[13px] font-semibold tabular-nums">
                {reports.length}
              </span>
            )}
          </h2>
          {reports.length === 0 ? (
            <p data-testid="admin-no-reports" className="rounded-xl border bg-white p-5 text-[15px] text-muted-foreground">
              Nessun commento segnalato. Quando qualcuno segnala un commento
              nella galleria, lo trovi qui per decidere se rimuoverlo.
            </p>
          ) : (
            <ul data-testid="admin-reports-list" className="space-y-2">
              {reports.map((r) => (
                <li
                  key={r.id}
                  data-testid="admin-report-item"
                  className="rounded-xl border border-amber-200 bg-amber-50/40 p-4"
                >
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                      <ShieldAlert className="size-3.5" />
                      {r.reportCount} {r.reportCount === 1 ? "segnalazione" : "segnalazioni"}
                    </span>
                    <span className="tabular-nums">{fmtDate(r.createdAt)}</span>
                    {r.authorHandle ? (
                      <a href={`/u/${r.authorHandle}`} target="_blank" rel="noreferrer" className="font-medium text-slate-700 hover:text-primary">
                        {r.authorName ?? `@${r.authorHandle}`}
                      </a>
                    ) : (
                      <span>utente {r.userId.slice(0, 8)}…</span>
                    )}
                    <a href={`/d/${r.designId}`} target="_blank" rel="noreferrer" className="hover:text-primary">
                      su &laquo;{r.designTitle ?? "design"}&raquo;
                    </a>
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-[15px] text-slate-800">
                    {r.text}
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="report-delete"
                      onClick={() => resolveReport(r.id, "delete")}
                      className="h-9 px-3.5 rounded-lg bg-red-600 text-white text-[13px] font-medium inline-flex items-center gap-1.5 hover:bg-red-700 transition"
                    >
                      <Trash2 className="size-4" /> Rimuovi commento
                    </button>
                    <button
                      type="button"
                      data-testid="report-dismiss"
                      onClick={() => resolveReport(r.id, "dismiss")}
                      className="h-9 px-3.5 rounded-lg border bg-white text-[13px] font-medium inline-flex items-center gap-1.5 text-slate-700 hover:border-slate-300 transition"
                    >
                      <Check className="size-4" /> Ignora (falso allarme)
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* feedback */}
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-[20px] font-semibold text-slate-900">
            <MessageSquareText className="size-5 text-primary" />
            Ultimi feedback
            {rows.some((r) => !r.readAt) && (
              <span
                data-testid="feedback-unread-badge"
                className="ml-1 inline-flex items-center justify-center h-6 px-2.5 rounded-full bg-primary/10 text-primary text-[13px] font-semibold tabular-nums"
              >
                {rows.filter((r) => !r.readAt).length} da leggere
              </span>
            )}
          </h2>
          {rows.length === 0 ? (
            <p data-testid="admin-no-feedback" className="rounded-xl border bg-white p-5 text-[15px] text-muted-foreground">
              Ancora nessun feedback. Quando qualcuno scrive dal sito
              (File → Invia un suggerimento), lo trovi qui.
            </p>
          ) : (
            <ul data-testid="admin-feedback-list" className="space-y-2">
              {rows.map((r) => (
                <li
                  key={r.id}
                  data-testid="feedback-item"
                  data-read={r.readAt ? "true" : "false"}
                  className={
                    r.readAt
                      ? "rounded-xl border bg-white p-4 opacity-70"
                      : "rounded-xl border border-primary/40 bg-violet-50/40 p-4"
                  }
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
                    {!r.readAt && (
                      <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-primary">
                        Nuovo
                      </span>
                    )}
                    <span className="tabular-nums">{fmtDate(r.createdAt)}</span>
                    {r.email && <span className="font-medium text-slate-700">{r.email}</span>}
                    {r.userId && <span>utente {r.userId.slice(0, 8)}…</span>}
                    {r.page && <span>da {r.page}</span>}
                    <button
                      type="button"
                      data-testid="feedback-toggle-read"
                      onClick={() => void toggleFeedbackRead(r.id, !r.readAt)}
                      className="ml-auto h-7 px-2.5 rounded-lg border bg-white text-[12px] font-medium text-slate-600 hover:border-primary/50 transition inline-flex items-center gap-1"
                    >
                      {r.readAt ? (
                        <>
                          <RotateCcw className="size-3.5" /> Da leggere
                        </>
                      ) : (
                        <>
                          <Check className="size-3.5" /> Segna come letto
                        </>
                      )}
                    </button>
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-[15px] text-slate-800">
                    {r.message}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* attività globale */}
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-[20px] font-semibold text-slate-900">
            <Activity className="size-5 text-primary" />
            Attività recente (tutti gli utenti)
          </h2>
          {acts.length === 0 ? (
            <p className="rounded-xl border bg-white p-5 text-[15px] text-muted-foreground">
              Nessuna azione registrata per ora.
            </p>
          ) : (
            <ul data-testid="admin-activity-list" className="space-y-1.5">
              {acts.map((a) => (
                <li
                  key={a.id}
                  className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 rounded-lg border bg-white px-3 py-2 text-[14px]"
                >
                  <span className="tabular-nums text-[13px] text-muted-foreground">
                    {fmtDate(a.createdAt)}
                  </span>
                  <span className="font-medium text-slate-800">{a.action}</span>
                  {a.meta && <span className="text-muted-foreground">{a.meta}</span>}
                  <span className="text-[13px] text-muted-foreground">
                    utente {a.userId.slice(0, 8)}…
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
};

export default AdminPage;
