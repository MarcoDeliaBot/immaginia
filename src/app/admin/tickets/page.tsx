"use client";

import { TITOLO_MAX, titoloPubblicabile } from "@/lib/roadmap-voti";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ExternalLink,
  Inbox,
  LifeBuoy,
  Loader2,
  Megaphone,
  RefreshCw,
  Search,
  Send,
} from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { TicketCicloActions } from "./ticket-ciclo-actions";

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
  // Prototipo roadmap-da-ticket (Marco 23/7): promozione alla roadmap pubblica.
  roadmapPublic?: boolean;
  roadmapStatus?: string | null;
  roadmapTitolo?: string | null;
  createdAt: string;
  updatedAt: string;
  archived?: boolean;
  trashed?: boolean;
  feedbackRating?: string | null;
  feedbackComment?: string | null;
};

// Etichette leggibili per lo stato mostrato sulla roadmap pubblica.
const ROADMAP_STATUS_LABEL: Record<string, string> = {
  proposto: "Proposto",
  "in-arrivo": "In arrivo",
  fatto: "Fatto",
};

type TicketMessage = {
  id: string;
  text: string;
  fromAdmin: boolean;
  createdAt: string;
  /** Preparata da un assistente e NON inviata (31/7, voce 19). */
  bozza?: boolean;
  bozzaDi?: string | null;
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

  const patchTicket = async (
    patch: Partial<Pick<Ticket, "status" | "priority" | "category" | "roadmapPublic" | "roadmapStatus" | "roadmapTitolo">>,
  ) => {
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

  // ── APPROVARE O BUTTARE UNA BOZZA (31/7, voce 19) ────────────────────────
  // Il messaggio di conferma dice cosa e' successo DAVVERO: «Risposta inviata»
  // dopo un'approvazione, non «Bozza approvata» — perche' quello che conta per
  // chi legge e' che adesso il cliente l'ha ricevuta.
  const decidiBozza = async (azione: "approva" | "scarta") => {
    if (!current) return;
    setSaving(true);
    try {
      const response = await fetch(
        `/api/admin/tickets/${encodeURIComponent(current.id)}/bozza`,
        { method: "POST", headers: headers(key, true), body: JSON.stringify({ azione }) },
      );
      if (!response.ok) throw new Error();
      await Promise.all([openTicket(current.id), load(key, true)]);
      toast.success(azione === "approva" ? "Risposta inviata" : "Bozza scartata");
    } catch {
      toast.error("Non è riuscito. Riprova.");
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
    if (statusFilter === "archiviati") {
      if (!ticket.archived || ticket.trashed) return false;
    } else if (statusFilter === "cestino") {
      if (!ticket.trashed) return false;
    } else {
      if ((ticket.archived || ticket.trashed) && statusFilter !== "tutti") return false;
      if (statusFilter === "attivi" && ["risolto", "chiuso"].includes(ticket.status)) return false;
      if (statusFilter !== "attivi" && statusFilter !== "tutti" && ticket.status !== statusFilter) return false;
    }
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
        <form onSubmit={authenticate} className="w-full max-w-sm space-y-4 rounded-2xl border bg-white dark:bg-card p-7 shadow-sm">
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
          <Link href="/admin" className="grid size-11 place-items-center rounded-xl border bg-white dark:bg-card"><ArrowLeft className="size-5" /></Link>
          <div className="mr-auto">
            <h1 className="flex items-center gap-2 text-2xl font-bold"><LifeBuoy className="size-6 text-primary" /> Centro assistenza</h1>
            <p className="text-sm text-muted-foreground">{activeCount} ticket attivi su {tickets.length}</p>
          </div>
          <button type="button" onClick={() => void load(key)} disabled={loading} className="inline-flex h-11 items-center gap-2 rounded-xl border bg-white dark:bg-card px-4 font-medium">
            <RefreshCw className={cn("size-4", loading && "animate-spin")} /> Aggiorna
          </button>
        </header>

        <div className="grid min-h-[720px] overflow-hidden rounded-2xl border bg-white dark:bg-card xl:grid-cols-[430px_1fr]">
          <aside className={cn("border-r", selected && "hidden xl:block")}>
            <div className="space-y-3 border-b p-4">
              <div className="relative"><Search className="absolute left-3 top-3 size-4 text-muted-foreground" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cerca oggetto, email o ID" className="h-10 w-full rounded-xl border pl-9 pr-3 text-sm" /></div>
              <div className="grid grid-cols-2 gap-2">
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-10 rounded-xl border bg-white dark:bg-card px-2 text-sm">
                  <option value="attivi">Attivi</option><option value="tutti">Tutti gli stati</option><option value="aperto">Aperti</option><option value="in_lavorazione">In lavorazione</option><option value="risolto">Risolti</option><option value="chiuso">Chiusi</option><option value="archiviati">Archivio</option><option value="cestino">Cestino</option>
                </select>
                <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="h-10 rounded-xl border bg-white dark:bg-card px-2 text-sm">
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
                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground"><span>{ticket.category}</span><span className={ticket.priority === "alta" ? "font-semibold text-red-600" : ""}>priorità {ticket.priority}</span><span>{ticket.messageCount ?? 0} messaggi</span>{ticket.roadmapPublic && <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 font-semibold text-violet-700"><Megaphone className="size-3" />in roadmap{ticket.roadmapStatus ? ` · ${ROADMAP_STATUS_LABEL[ticket.roadmapStatus] ?? ticket.roadmapStatus}` : ""}</span>}</div>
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
                    <label className="text-xs font-medium text-muted-foreground">Stato{current.status === "chiuso" ? <span className="mt-1 flex h-10 items-center rounded-xl border bg-slate-50 px-3 text-sm text-slate-900">Chiuso</span> : <select disabled={saving} value={current.status} onChange={(e) => void patchTicket({ status: e.target.value })} className="mt-1 h-10 w-full rounded-xl border bg-white dark:bg-card px-2 text-sm text-slate-900"><option value="aperto">Aperto</option><option value="in_lavorazione">In lavorazione</option><option value="risolto">Risolto</option></select>}</label>
                    <label className="text-xs font-medium text-muted-foreground">Priorità<select disabled={saving} value={current.priority} onChange={(e) => void patchTicket({ priority: e.target.value })} className="mt-1 h-10 w-full rounded-xl border bg-white dark:bg-card px-2 text-sm text-slate-900"><option value="bassa">Bassa</option><option value="media">Media</option><option value="alta">Alta</option></select></label>
                    <label className="text-xs font-medium text-muted-foreground">Categoria<select disabled={saving} value={current.category} onChange={(e) => void patchTicket({ category: e.target.value })} className="mt-1 h-10 w-full rounded-xl border bg-white dark:bg-card px-2 text-sm text-slate-900"><option value="bug">Bug</option><option value="suggerimento">Suggerimento</option><option value="segnalazione">Segnalazione</option><option value="account">Account</option><option value="altro">Altro</option></select></label>
                  </div>

                  <TicketCicloActions
                    ticket={current}
                    adminKey={key}
                    onChanged={async () => { await Promise.all([openTicket(current.id), load(key, true)]); }}
                  />

                  {/* Roadmap-da-ticket (Marco 23/7): un click promuove il ticket
                      sulla roadmap pubblica e ne imposta lo stato mostrato.
                      Pubblichiamo SOLO l'oggetto del ticket, mai l'utente. */}
                  {/* ⚠️ SEMPRE VISIBILE, E NON È UN DETTAGLIO GRAFICO (10/8).
                      Il 10/8 questo riquadro era stato reso condizionale a
                      `current.roadmapPublic`, cioè **visibile solo per i ticket
                      già in roadmap**. Dentro ci sono le uniche due cose che
                      servono a metterceli: il titolo pubblico e il pulsante.
                      Risultato: nessun ticket poteva più essere promosso, e
                      l'unico segnale è stato `smoke-admin-roadmap` che andava
                      in timeout su un pulsante che non nasceva più.
                      Il colore distingue i due stati; la presenza no. */}
                  <div className={cn("rounded-xl border p-4", current.roadmapPublic ? "border-violet-300 bg-violet-50" : "border-slate-200 bg-slate-50")}>
                    {/* ⚠️ IL TITOLO PUBBLICO (2/8, voce 8).
                        Fino a oggi la roadmap mostrava il `subject` COSI' COM'E'
                        scritto dall'utente: bastava promuovere un ticket con un
                        insulto o un indirizzo email nell'oggetto per metterlo
                        sul sito. Qui si riscrive, e senza un titolo riscritto il
                        pulsante di pubblicazione resta spento. E' la moderazione
                        vera di questa voce, non un vezzo. */}
                    <label className="mb-3 block">
                      <span className="mb-1 block text-xs font-semibold text-slate-700">
                        Titolo pubblico — quello che si legge su /roadmap
                      </span>
                      <input
                        data-testid="admin-ticket-roadmap-titolo"
                        defaultValue={current.roadmapTitolo ?? ""}
                        maxLength={TITOLO_MAX}
                        placeholder={`Riscrivi l'oggetto per il pubblico (era: «${current.subject.slice(0, 60)}»)`}
                        onBlur={(e) => {
                          const v = e.target.value.trim();
                          if (v !== (current.roadmapTitolo ?? "")) void patchTicket({ roadmapTitolo: v || null });
                        }}
                        className="h-10 w-full rounded-xl border bg-white dark:bg-card px-3 text-sm text-slate-900"
                      />
                      {!titoloPubblicabile(current.roadmapTitolo) && (
                        <span className="mt-1 block text-xs text-amber-700">
                          Senza un titolo pubblico non si pubblica: l&apos;oggetto
                          del ticket l&apos;ha scritto un utente, e finirebbe sul
                          sito cosi&apos; com&apos;e&apos;.
                        </span>
                      )}
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="mr-auto flex items-center gap-2">
                        <Megaphone className={cn("size-5 shrink-0", current.roadmapPublic ? "text-violet-600" : "text-slate-400")} />
                        <div>
                          <p className="text-sm font-semibold text-slate-900">Roadmap pubblica</p>
                          <p className="text-xs text-muted-foreground">
                            {current.roadmapPublic
                              ? "Visibile su /roadmap — mostriamo solo l’oggetto, mai l’utente."
                              : "Promuovi questo ticket tra le richieste degli utenti sulla roadmap pubblica."}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid="admin-ticket-roadmap-toggle"
                        disabled={saving || (!current.roadmapPublic && !titoloPubblicabile(current.roadmapTitolo))}
                        onClick={() => void patchTicket({
                          roadmapPublic: !current.roadmapPublic,
                          ...(!current.roadmapPublic && !current.roadmapStatus ? { roadmapStatus: "proposto" } : {}),
                        })}
                        className={cn(
                          "inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-40",
                          current.roadmapPublic ? "border border-violet-300 bg-white dark:bg-card text-violet-700" : "bg-violet-600 text-white",
                        )}
                      >
                        {current.roadmapPublic ? "Rimuovi dalla roadmap" : "Pubblica sulla roadmap"}
                      </button>
                    </div>
                    {current.roadmapPublic && (
                      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-violet-200 pt-3">
                        <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                          Stato mostrato
                          <select
                            data-testid="admin-ticket-roadmap-status"
                            disabled={saving}
                            value={current.roadmapStatus ?? "proposto"}
                            onChange={(e) => void patchTicket({ roadmapStatus: e.target.value })}
                            className="h-10 rounded-xl border bg-white dark:bg-card px-2 text-sm text-slate-900"
                          >
                            <option value="proposto">Proposto</option>
                            <option value="in-arrivo">In arrivo</option>
                            <option value="fatto">Fatto</option>
                          </select>
                        </label>
                        <Link href="/roadmap" target="_blank" className="ml-auto inline-flex items-center gap-1 text-sm font-medium text-violet-700">
                          Anteprima <ExternalLink className="size-3.5" />
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex-1 space-y-4 overflow-auto bg-slate-50/60 p-5">
                  {messages.map((item) => (
                    item.bozza ? (
                      // ── UNA BOZZA NON DEVE SOMIGLIARE A UNA RISPOSTA ──
                      // Colore diverso, bordo tratteggiato e «NON inviata» in
                      // cima: chi scorre il thread di fretta deve capirlo senza
                      // leggere. Se sembrasse una risposta, si concluderebbe di
                      // aver gia' risposto — ed e' esattamente il danno che
                      // «prepara, io confermo» esiste per evitare.
                      <div key={item.id} className="flex justify-end">
                        <div data-testid="admin-bozza" className="max-w-[85%] rounded-2xl border-2 border-dashed border-amber-500 bg-amber-50 px-4 py-3 text-sm">
                          <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-amber-700">
                            Bozza · NON inviata{item.bozzaDi ? " · preparata dall’assistente" : ""}
                          </p>
                          <p className="whitespace-pre-wrap text-slate-800">{item.text}</p>
                          <div className="mt-3 flex gap-2">
                            <button type="button" data-testid="admin-bozza-approva" disabled={saving} onClick={() => void decidiBozza("approva")} className="rounded-lg bg-primary px-3 py-1.5 text-[13px] font-semibold text-white disabled:opacity-40">Invia al cliente</button>
                            <button type="button" data-testid="admin-bozza-scarta" disabled={saving} onClick={() => void decidiBozza("scarta")} className="rounded-lg border px-3 py-1.5 text-[13px] font-semibold text-slate-600 disabled:opacity-40">Scarta</button>
                          </div>
                        </div>
                      </div>
                    ) : (
                    <div key={item.id} className={cn("flex", item.fromAdmin ? "justify-end" : "justify-start")}><div className={cn("max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm", item.fromAdmin ? "bg-primary text-white" : "bg-white dark:bg-muted")}><p className="whitespace-pre-wrap">{item.text}</p><p className={cn("mt-2 text-[11px]", item.fromAdmin ? "text-white/70" : "text-muted-foreground")}>{item.fromAdmin ? "Supporto" : "Utente"} · {date(item.createdAt)}</p></div></div>
                    )
                  ))}
                </div>
                {current.status === "chiuso" ? (<div className="border-t bg-slate-50 p-4 text-sm text-muted-foreground">Ticket chiuso. Riaprilo prima di inviare una nuova risposta.</div>) : <form onSubmit={sendReply} className="flex gap-2 border-t p-4"><textarea data-testid="admin-ticket-reply" value={reply} onChange={(e) => setReply(e.target.value)} rows={3} maxLength={8000} placeholder="Scrivi la risposta al cliente…" className="flex-1 resize-none rounded-xl border p-3 text-sm" /><button data-testid="admin-ticket-send" disabled={saving || !reply.trim()} className="inline-flex h-12 items-center gap-2 self-end rounded-xl bg-primary px-5 font-semibold text-white disabled:opacity-40">{saving ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Rispondi</button></form>}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
