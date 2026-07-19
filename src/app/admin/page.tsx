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
import {
  Activity,
  BarChart3,
  FolderKanban,
  KeyRound,
  LogOut,
  MessageSquareText,
  RefreshCw,
  Users,
} from "lucide-react";

const KEY_STORAGE = "immaginia.adminKey";

interface Stats {
  users: number | null;
  projects: number | null;
  feedback: number | null;
  activity: number | null;
}
interface FeedbackRow {
  id: string;
  userId: string | null;
  email: string | null;
  message: string;
  page: string | null;
  createdAt: string;
}
interface ActivityRow {
  id: string;
  userId: string;
  action: string;
  targetId: string | null;
  meta: string | null;
  createdAt: string;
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

const AdminPage = () => {
  const [key, setKey] = useState("");
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [rows, setRows] = useState<FeedbackRow[]>([]);
  const [acts, setActs] = useState<ActivityRow[]>([]);

  const load = useCallback(async (k: string) => {
    setLoading(true);
    setError("");
    try {
      const q = `?key=${encodeURIComponent(k)}`;
      const [rs, rf, ra] = await Promise.all([
        fetch(`/api/admin/stats${q}`),
        fetch(`/api/admin/feedback${q}`),
        fetch(`/api/admin/activity${q}`),
      ]);
      if (rs.status === 401) {
        setError("Chiave sbagliata.");
        setKey("");
        try {
          localStorage.removeItem(KEY_STORAGE);
        } catch {}
        return;
      }
      const js = await rs.json();
      const jf = await rf.json();
      const ja = await ra.json();
      setStats(js);
      setRows(jf.data ?? []);
      setActs(ja.data ?? []);
      setKey(k);
      try {
        localStorage.setItem(KEY_STORAGE, k);
      } catch {}
    } catch {
      setError("Errore di rete: riprova tra un attimo.");
    } finally {
      setLoading(false);
    }
  }, []);

  // chiave memorizzata → dentro senza richiederla
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY_STORAGE);
      if (saved) void load(saved);
    } catch {}
  }, [load]);

  if (!key) {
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

  const CARDS: { label: string; value: number | null; icon: any }[] = [
    { label: "Utenti registrati", value: stats?.users ?? null, icon: Users },
    { label: "Progetti", value: stats?.projects ?? null, icon: FolderKanban },
    { label: "Feedback", value: stats?.feedback ?? null, icon: MessageSquareText },
    { label: "Azioni loggate", value: stats?.activity ?? null, icon: BarChart3 },
  ];

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-[26px] font-bold text-slate-900">
            Immaginia — pannello di controllo
          </h1>
          <div className="flex items-center gap-2">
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

        {/* contatori */}
        <section
          data-testid="admin-stats"
          className="grid grid-cols-2 md:grid-cols-4 gap-3"
        >
          {CARDS.map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-2xl border bg-white p-5">
              <Icon className="size-6 text-primary" />
              <p className="mt-3 text-[30px] font-bold tabular-nums text-slate-900">
                {value === null ? "—" : value}
              </p>
              <p className="text-[14px] text-muted-foreground">{label}</p>
            </div>
          ))}
        </section>

        {/* feedback */}
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-[20px] font-semibold text-slate-900">
            <MessageSquareText className="size-5 text-primary" />
            Ultimi feedback
          </h2>
          {rows.length === 0 ? (
            <p data-testid="admin-no-feedback" className="rounded-xl border bg-white p-5 text-[15px] text-muted-foreground">
              Ancora nessun feedback. Quando qualcuno scrive dal sito
              (File → Invia un suggerimento), lo trovi qui.
            </p>
          ) : (
            <ul data-testid="admin-feedback-list" className="space-y-2">
              {rows.map((r) => (
                <li key={r.id} className="rounded-xl border bg-white p-4">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
                    <span className="tabular-nums">{fmtDate(r.createdAt)}</span>
                    {r.email && <span className="font-medium text-slate-700">{r.email}</span>}
                    {r.userId && <span>utente {r.userId.slice(0, 8)}…</span>}
                    {r.page && <span>da {r.page}</span>}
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
