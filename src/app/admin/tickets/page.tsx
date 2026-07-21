"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Inbox,
  LifeBuoy,
  Loader2,
  RefreshCw,
  Search,
  Send,
} from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

const KEY_STORAGE = "immaginia.adminKey";

type Ticket = {
  id: string;
  userId: string | null;
  email: string | null;
  userEmail?: string | null;
  userName?: string | null;
  subject: string;
  category: string;
  status: string;
  priority: string;
  source: string;
  refId: string | null;
  assigneeId: string | null;
  assigneeName?: string | null;
  messageCount?: number;
  createdAt: string;
  updatedAt: string;
};

type TicketMessage = {
  id: string;
  text: string;
  fromAdmin: boolean;
  createdAt: string;
};

const headers = (key: string, json = false): HeadersInit => ({
  ...(key ? { "X-Admin-Key": key } : {}),
  ...(json ? { "Content-Type": "application/json" } : {}),
});

const statusStyle: Record<string, string> = {
  aperto: "bg-blue-50 text-blue-700",
  in_lavorazione: "bg-amber-50 text-amber-700",
  risolto: "bg-emerald-50 text-emerald-700",
  chiuso: "bg-slate-100 text-slate-600",
};

const date = (value: string) =>
  new Intl.DateTimeFormat("it-IT", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));

export default function AdminTicketsPage() {
  const [key, setKey] = useState("");
  const [keyInput, setKeyInput] = useState("");
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [current, setCurrent] = useState<Ticket | null>(null);
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [threadLoading, setThreadLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState("attivi");
  const [categoryFilter, setCategoryFilter] = useState("tutte");
  const [query, setQuery] = useState("");
  const [reply, setReply] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (adminKey: string, silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await fetch("/api/admin/tickets", {
        headers: headers(adminKey),
      });
      if (response.status === 401) {
        setAuthorized(false);
        return;
      }
      if (!response.ok) throw new Error();
      const json = await response.json();
      setTickets(json.data ?? []);
      setAuthorized(true);
    } catch {
      toast.error("Impossibile caricare i ticket");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let saved = "";
    try { saved = localStorage.getItem(KEY_STORAGE) ?? ""; } catch {}
    setKey(saved);
    setKeyInput(saved);
    void load(saved);
  }, [load]);

  const openTicket = useCallback(async (id: string, adminKey = key) => {
    setSelected(id);
    setThreadLoading(true);
    try {
      const response = await fetch(`/api/admin/tickets/${encodeURIComponent(id)}`, {
        headers: headers(adminKey),
      });
      if (!response.ok) throw new Error();
      const json = await response.json();
      setCurrent(json.data);
      setMessages(json.messages ?? []);
    } catch {
      toast.error("Impossibile aprire il ticket");
      setSelected(null);
    } finally {
      setThreadLoading(false);
    }
  }, [key]);

  const authenticate = async (event: FormEvent) => {
    event.preventDefault();
    try { localStorage.setItem(KEY_STORAGE, keyInput); } catch {}
    setKey(keyInput);
    await load(keyInput);
  };

  const patchTicket = async (patch: Partial<Pick<Ticket, "status" | "priority" | "category">>) => {
    if (!current) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/admin/tickets/${encodeURIComponent(current.id)}`, {
        method: "PATCH",
        headers: headers(key, true),
        body: JSON.stringify(patch),
      });
      if (!response.ok) throw new Error();
      const json = await response.json();
      setCurrent((value) => value ? { ...value, ...json.data } : value);
      await load(key, true);
    } catch {
      toast.error("Aggiornamento non riuscito");
    } finally {
      setSaving(false);
    }
  };

  const sendReply = async (event: FormEvent) => {
    event.preventDefault();
    if (!current || !reply.trim()) return;
    setSaving(true);
    try {
      const response = await fetch(
        `/api/admin/tickets/${encodeURIComponent(current.id)}/messages`,
        {
          method: "POST",
          headers: headers(key, true),
          body: JSON.stringify({ text: reply }),
        },
      );
      if (!response.ok) throw new Error();
      setReply("");
      await Promise.all([openTicket(current.id), load(key, true)]);
      toast.success("Risposta inviata");
    } catch {
      toast.error("Invio non riuscito");
    } finally {
      setSaving(false);
    }
  };

  const filtered = useMemo(() => tickets.filter((ticket) => {
    if (statusFilter === "attivi" && ["risolto", "chiuso"].includes(ticket.status)) return false;
    if (statusFilter !== "attivi" && statusFilter !== "tutti" && ticket.status !== statusFilter) return false;
    if (categoryFilter !== "tutte" && ticket.category !== categoryFilter) return false;
    const haystack = `${ticket.subject} ${ticket.email ?? ""} ${ticket.userEmail ?? ""} ${ticket.id}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  }), [tickets, statusFilter, categoryFilter, query]);

  if (authorized === null || (loading && authorized !== false)) {
    return <main className="grid min-h-screen place-items-center bg-slate-50"><Loader2 className="size-7 animate-spin" /></main>;
  }

  if (!authorized) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 p-6">
        <form onSubmit={authenticate} className="w-full max-w-sm space-y-4 rounded-2xl border bg-white p-7 shadow-sm">
          <LifeBuoy className="size-8 text-primary" />
          <h1 className="text-2xl font-bold">Coda ticket</h1>
          <p className="text-sm text-muted-foreground">Accedi con una sessione admin oppure con la chiave di configurazione.</p>
          <input type="password" value={keyInput} onChange={(event) => setKeyInput(event.target.value)} placeholder="Chiave amministratore" className="h-11 w-full rounded-xl border px-3" />
          <button className="h-11 w-full rounded-xl bg-primary font-semibold text-white">Entra</button>
          <Link href="/admin" className="block text-center text-sm text-primary">Torna al pannello</Link>
        </form>
      </main>
    );
  }

  const activeCount = tickets.filter((ticket) => !["risolto", "chiuso"].includes(ticket.status)).length;

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-[1500px] space-y-5">
        <header className="flex flex-wrap items-center gap-3">
          <Link href="/admin" className="grid size-11 place-items-center rounded-xl border bg-white"><ArrowLeft className="size-5" /></Link>
          <div className="mr-auto">
            <h1 className="flex items-center gap-2 text-2xl font-bold"><LifeBuoy className="size-6 text-primary" /> Centro assistenza</h1>
            <p className="text-sm text-muted-foreground">{activeCount} ticket attivi su {tickets.length}</p>
          </div>
          <button type="button" onClick={() => void load(key)} disabled={loading} className="inline-flex h-11 items-center gap-2 rounded-xl border bg-white px-4 font-medium">
            <RefreshCw className={cn("size-4", loading && "animate-spin")} /> Aggiorna
          </button>
        </header>

        <div className="grid min-h-[720px] overflow-hidden rounded-2xl border bg-white xl:grid-cols-[430px_1fr]">
          <aside className={cn("border-r", selected && "hidden xl:block")}>
            <div className="space-y-3 border-b p-4">
              <div className="relative"><Search className="absolute left-3 top-3 size-4 text-muted-foreground" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cerca oggetto, email o ID" className="h-10 w-full rounded-xl border pl-9 pr-3 text-sm" /></div>
              <div className="grid grid-cols-2 gap-2">
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-10 rounded-xl border bg-white px-2 text-sm">
                  <option value="attivi">Attivi</option><option value="tutti">Tutti gli stati</option><option value="aperto">Aperti</option><option value="in_lavorazione">In lavorazione</option><option value="risolto">Risolti</option><option value="chiuso">Chiusi</option>
                </select>
                <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="h-10 rounded-xl border bg-white px-2 text-sm">
                  <option value="tutte">Tutte le categorie</option><option value="bug">Bug</option><option value="suggerimento">Suggerimenti</option><option value="segnalazione">Segnalazioni</option><option value="account">Account</option><option value="altro">Altro</option>
                </select>
              </div>
            </div>
            {filtered.length === 0 ? (
              <div className="px-5 py-20 text-center text-muted-foreground"><Inbox className="mx-auto mb-3 size-9 opacity-50" />Nessun ticket corrispondente</div>
            ) : (
              <ul className="divide-y overflow-auto">
                {filtered.map((ticket) => (
                  <li key={ticket.id}>
                    <button data-testid="admin-ticket-row" type="button" onClick={() => void openTicket(ticket.id)} className={cn("w-full p-4 text-left hover:bg-slate-50", selected === ticket.id && "bg-primary/5")}>
                      <div className="flex items-start gap-2"><span className="line-clamp-2 flex-1 text-sm font-semibold">{ticket.subject}</span><span className={cn("rounded-full px-2 py-1 text-[11px] font-semibold", statusStyle[ticket.status])}>{ticket.status.replace("_", " ")}</span></div>
                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground"><span>{ticket.category}</span><span className={ticket.priority === "alta" ? "font-semibold text-red-600" : ""}>priorità {ticket.priority}</span><span>{ticket.messageCount ?? 0} messaggi</span></div>
                      <p className="mt-2 truncate text-xs text-muted-foreground">{ticket.userEmail ?? ticket.email ?? ticket.userName ?? "utente anonimo"} · {date(ticket.updatedAt)}</p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>

          <section className={cn("min-w-0", !selected && "hidden xl:grid xl:place-items-center")}>
            {!selected ? (
              <div className="text-center text-muted-foreground"><LifeBuoy className="mx-auto mb-3 size-11 opacity-40" />Seleziona un ticket dalla coda</div>
            ) : threadLoading || !current ? (
              <div className="grid h-full place-items-center"><Loader2 className="size-6 animate-spin" /></div>
            ) : (
              <div className="flex h-full min-h-[720px] flex-col">
                <div className="space-y-4 border-b p-5">
                  <button type="button" onClick={() => setSelected(null)} className="inline-flex items-center gap-1 text-sm text-muted-foreground xl:hidden"><ArrowLeft className="size-4" />Coda</button>
                  <div className="flex flex-wrap items-start gap-3"><div className="mr-auto"><h2 className="text-xl font-bold">{current.subject}</h2><p className="mt-1 text-xs text-muted-foreground">#{current.id} · {current.source}{current.refId ? ` · rif. ${current.refId}` : ""}</p></div><span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", statusStyle[current.status])}>{current.status.replace("_", " ")}</span></div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <label className="text-xs font-medium text-muted-foreground">Stato<select disabled={saving} value={current.status} onChange={(e) => void patchTicket({ status: e.target.value })} className="mt-1 h-10 w-full rounded-xl border bg-white px-2 text-sm text-slate-900"><option value="aperto">Aperto</option><option value="in_lavorazione">In lavorazione</option><option value="risolto">Risolto</option><option value="chiuso">Chiuso</option></select></label>
                    <label className="text-xs font-medium text-muted-foreground">Priorità<select disabled={saving} value={current.priority} onChange={(e) => void patchTicket({ priority: e.target.value })} className="mt-1 h-10 w-full rounded-xl border bg-white px-2 text-sm text-slate-900"><option value="bassa">Bassa</option><option value="media">Media</option><option value="alta">Alta</option></select></label>
                    <label className="text-xs font-medium text-muted-foreground">Categoria<select disabled={saving} value={current.category} onChange={(e) => void patchTicket({ category: e.target.value })} className="mt-1 h-10 w-full rounded-xl border bg-white px-2 text-sm text-slate-900"><option value="bug">Bug</option><option value="suggerimento">Suggerimento</option><option value="segnalazione">Segnalazione</option><option value="account">Account</option><option value="altro">Altro</option></select></label>
                  </div>
                </div>
                <div className="flex-1 space-y-4 overflow-auto bg-slate-50/60 p-5">
                  {messages.map((item) => (
                    <div key={item.id} className={cn("flex", item.fromAdmin ? "justify-end" : "justify-start")}><div className={cn("max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm", item.fromAdmin ? "bg-primary text-white" : "bg-white")}><p className="whitespace-pre-wrap">{item.text}</p><p className={cn("mt-2 text-[11px]", item.fromAdmin ? "text-white/70" : "text-muted-foreground")}>{item.fromAdmin ? "Supporto" : "Utente"} · {date(item.createdAt)}</p></div></div>
                  ))}
                </div>
                <form onSubmit={sendReply} className="flex gap-2 border-t p-4"><textarea data-testid="admin-ticket-reply" value={reply} onChange={(e) => setReply(e.target.value)} rows={3} maxLength={8000} placeholder="Scrivi la risposta al cliente…" className="flex-1 resize-none rounded-xl border p-3 text-sm" /><button data-testid="admin-ticket-send" disabled={saving || !reply.trim()} className="inline-flex h-12 items-center gap-2 self-end rounded-xl bg-primary px-5 font-semibold text-white disabled:opacity-40">{saving ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Rispondi</button></form>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
