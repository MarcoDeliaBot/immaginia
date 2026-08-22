"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Clock3,
  LifeBuoy,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { TranslationKey, useI18n } from "@/lib/i18n";
import { enSupport } from "@/lib/i18n/en-support";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { SupportFeedbackDialog } from "./support-feedback-dialog";

// Le stringhe dell'assistenza vivono fuori dal pacchetto iniziale (voce 32): la
// superficie che le mostra le registra all'import. Sincrono di proposito — un
// `import()` pigro farebbe comparire le chiavi grezze per un istante, che è il
// difetto peggiore possibile in cambio di qualche byte.
registraDizionarioExtra(enSupport);

type Ticket = {
  id: string;
  subject: string;
  category: string;
  status: string;
  priority: string;
  createdAt: string;
  updatedAt: string;
  feedbackRating?: string | null;
  feedbackComment?: string | null;
};

type TicketMessage = {
  id: string;
  text: string;
  fromAdmin: boolean;
  createdAt: string;
};

const STATUS_KEY: Record<string, TranslationKey> = {
  aperto: "support.status.open",
  in_lavorazione: "support.status.progress",
  risolto: "support.status.resolved",
  chiuso: "support.status.closed",
};

const CATEGORY_KEY: Record<string, TranslationKey> = {
  bug: "support.category.bug",
  suggerimento: "support.category.suggestion",
  segnalazione: "support.category.report",
  account: "support.category.account",
  altro: "support.category.other",
};

const STATUS_STYLE: Record<string, string> = {
  aperto: "bg-blue-500/10 text-blue-700",
  in_lavorazione: "bg-amber-500/10 text-amber-700",
  risolto: "bg-emerald-500/10 text-emerald-700",
  chiuso: "bg-muted text-muted-foreground",
};

export const SupportClient = () => {
  const { t, lang } = useI18n();
  const search = useSearchParams();
  const initialId = search.get("ticket");
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selected, setSelected] = useState<string | null>(initialId);
  const [current, setCurrent] = useState<Ticket | null>(null);
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("bug");
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const date = useCallback(
    (value: string) =>
      new Intl.DateTimeFormat(lang, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value)),
    [lang],
  );

  const loadTickets = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/tickets");
      if (!response.ok) throw new Error();
      const json = await response.json();
      setTickets(json.data ?? []);
      setUnavailable(Boolean(json.unavailable));
    } catch {
      setUnavailable(true);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadThread = useCallback(async (id: string) => {
    setLoadingThread(true);
    try {
      const response = await fetch(`/api/tickets/${encodeURIComponent(id)}`);
      if (!response.ok) throw new Error();
      const json = await response.json();
      setCurrent(json.data);
      setMessages(json.messages ?? []);
    } catch {
      toast.error(t("support.unavailable"));
      setSelected(null);
    } finally {
      setLoadingThread(false);
    }
  }, [t]);

  useEffect(() => void loadTickets(), [loadTickets]);
  useEffect(() => {
    if (selected) void loadThread(selected);
    else {
      setCurrent(null);
      setMessages([]);
    }
  }, [selected, loadThread]);

  const createTicket = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const response = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, category, message }),
      });
      if (!response.ok) throw new Error();
      const json = await response.json();
      setSubject("");
      setMessage("");
      setNewOpen(false);
      await loadTickets();
      setSelected(json.data.id);
      toast.success(t("support.created"));
    } catch {
      toast.error(t("support.unavailable"));
    } finally {
      setSubmitting(false);
    }
  };

  const sendReply = async (event: FormEvent) => {
    event.preventDefault();
    if (!selected || !reply.trim()) return;
    setSubmitting(true);
    try {
      const response = await fetch(
        `/api/tickets/${encodeURIComponent(selected)}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: reply }),
        },
      );
      if (!response.ok) throw new Error();
      setReply("");
      await Promise.all([loadThread(selected), loadTickets()]);
    } catch {
      toast.error(t("support.unavailable"));
    } finally {
      setSubmitting(false);
    }
  };

  const closeTicket = async () => {
    if (!selected || !current || current.status === "chiuso") return;
    setSubmitting(true);
    try {
      const response = await fetch(`/api/tickets/${encodeURIComponent(selected)}/close`, { method: "POST" });
      if (!response.ok) throw new Error();
      setCurrent((value) => value ? { ...value, status: "chiuso" } : value);
      setTickets((value) => value.map((ticket) => ticket.id === selected ? { ...ticket, status: "chiuso" } : ticket));
      setFeedbackOpen(true);
      toast.success(t("support.closedConfirmation"));
    } catch {
      toast.error(t("support.unavailable"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div data-testid="support-root" className="mx-auto flex min-w-0 max-w-6xl flex-col gap-6 pb-12">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground sm:gap-3 sm:text-3xl">
            <LifeBuoy className="size-7 text-marchio-testo sm:size-8" /> {t("support.title")}
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">{t("support.subtitle")}</p>
        </div>
        <button
          type="button"
          onClick={() => { setNewOpen(true); setSelected(null); }}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-foreground"
        >
          <Plus className="size-4" /> {t("support.new")}
        </button>
      </header>

      <div className="grid min-h-[calc(100dvh-13rem)] min-w-0 overflow-hidden rounded-2xl border bg-background lg:min-h-[560px] lg:grid-cols-[340px_minmax(0,1fr)]">
        <aside className={cn("border-r", (selected || newOpen) && "hidden lg:block")}>
          <h2 className="border-b px-5 py-4 font-semibold">{t("support.myTickets")}</h2>
          {loading ? (
            <div className="grid place-items-center py-16"><Loader2 className="size-5 animate-spin" /></div>
          ) : unavailable ? (
            <p className="p-5 text-sm text-amber-700">{t("support.unavailable")}</p>
          ) : tickets.length === 0 ? (
            <div className="px-6 py-16 text-center text-muted-foreground">
              <MessageSquare className="mx-auto mb-3 size-8 opacity-50" />
              <p className="font-medium text-foreground">{t("support.empty")}</p>
              <p className="mt-1 text-sm">{t("support.emptyDesc")}</p>
            </div>
          ) : (
            <ul className="divide-y">
              {tickets.map((ticket) => (
                <li key={ticket.id}>
                  <button
                    type="button"
                    onClick={() => { setNewOpen(false); setSelected(ticket.id); }}
                    className={cn("w-full p-4 text-left transition hover:bg-muted", selected === ticket.id && "bg-primary/5")}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="line-clamp-2 text-sm font-semibold text-foreground">{ticket.subject}</span>
                      <span className={cn("shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold", STATUS_STYLE[ticket.status])}>
                        {t(STATUS_KEY[ticket.status] ?? "support.status.open")}
                      </span>
                    </div>
                    <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock3 className="size-3" /> {date(ticket.updatedAt)}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section className={cn("min-w-0", !selected && !newOpen && "hidden lg:grid lg:place-items-center")}>
          {newOpen ? (
            <form onSubmit={createTicket} className="mx-auto w-full max-w-2xl space-y-5 p-5 md:p-8">
              <button type="button" onClick={() => setNewOpen(false)} className="inline-flex items-center gap-1 text-sm text-muted-foreground lg:hidden">
                <ArrowLeft className="size-4" /> {t("support.myTickets")}
              </button>
              <h2 className="text-2xl font-bold">{t("support.new")}</h2>
              <label className="block text-sm font-medium">
                {t("support.subject")}
                <input required minLength={3} maxLength={160} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={t("support.subjectPlaceholder")} className="mt-2 h-11 w-full rounded-xl border px-3 outline-none focus:border-primary" />
              </label>
              <label className="block text-sm font-medium">
                {t("support.category")}
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-2 h-11 w-full rounded-xl border bg-card px-3">
                  {Object.entries(CATEGORY_KEY).map(([value, key]) => <option key={value} value={value}>{t(key)}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium">
                {t("support.message")}
                <textarea required minLength={3} maxLength={8000} rows={8} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t("support.messagePlaceholder")} className="mt-2 w-full resize-y rounded-xl border p-3 outline-none focus:border-primary" />
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setNewOpen(false)} className="h-11 rounded-xl border px-4 font-medium">{t("support.cancel")}</button>
                <button disabled={submitting} className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground disabled:opacity-50">
                  {submitting && <Loader2 className="size-4 animate-spin" />} {t("support.create")}
                </button>
              </div>
            </form>
          ) : selected ? (
            loadingThread || !current ? (
              <div className="grid h-full place-items-center"><Loader2 className="size-6 animate-spin" /></div>
            ) : (
              <div className="flex h-full min-h-[calc(100dvh-13rem)] min-w-0 flex-col lg:min-h-[560px]">
                <div className="border-b p-5">
                  <button type="button" onClick={() => setSelected(null)} className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground lg:hidden">
                    <ArrowLeft className="size-4" /> {t("support.myTickets")}
                  </button>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="mr-auto text-xl font-bold">{current.subject}</h2>
                    {current.status !== "chiuso" && (
                      <button
                        type="button"
                        data-testid="support-close-ticket"
                        disabled={submitting}
                        onClick={() => void closeTicket()}
                        className="inline-flex h-9 items-center gap-2 rounded-xl border border-emerald-300 px-3 text-sm font-semibold text-emerald-700 disabled:opacity-40"
                      >
                        <CheckCircle2 className="size-4" /> {t("support.closeTicket")}
                      </button>
                    )}
                    <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", STATUS_STYLE[current.status])}>{t(STATUS_KEY[current.status] ?? "support.status.open")}</span>
                    <span className="rounded-full bg-muted px-2.5 py-1 text-xs">{t(CATEGORY_KEY[current.category] ?? "support.category.other")}</span>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">#{current.id.slice(0, 8)} · {date(current.createdAt)}</p>
                </div>
                <div className="flex-1 space-y-4 overflow-auto bg-muted/60 p-5">
                  {messages.map((item) => (
                    <div key={item.id} className={cn("flex", item.fromAdmin ? "justify-start" : "justify-end")}>
                      <div className={cn("max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm", item.fromAdmin ? "bg-card" : "bg-primary text-primary-foreground")}>
                        <p className="whitespace-pre-wrap">{item.text}</p>
                        <p className={cn("mt-2 text-[11px]", item.fromAdmin ? "text-muted-foreground" : "text-primary-foreground/70")}>{item.fromAdmin ? t("support.team") : t("support.you")} · {date(item.createdAt)}</p>
                      </div>
                    </div>
                  ))}
                </div>
                {current.status === "chiuso" ? (
                  <div data-testid="support-ticket-closed" className="border-t bg-emerald-500/10/60 p-4 text-sm text-emerald-800">
                    <p className="font-semibold">{t("support.closedTitle")}</p>
                    <p>{current.feedbackRating || current.feedbackComment ? t("support.feedbackThanks") : t("support.closedDescription")}</p>
                    {!current.feedbackRating && !current.feedbackComment && (
                      <button type="button" onClick={() => setFeedbackOpen(true)} className="mt-2 font-semibold underline underline-offset-2">
                        {t("support.feedbackSend")}
                      </button>
                    )}
                  </div>
                ) : (
                  <form onSubmit={sendReply} className="flex min-w-0 gap-2 border-t p-3 sm:p-4">
                    <textarea value={reply} onChange={(e) => setReply(e.target.value)} maxLength={8000} rows={2} placeholder={t("support.replyPlaceholder")} className="min-h-12 min-w-0 flex-1 resize-none rounded-xl border p-3 text-sm outline-none focus:border-primary" />
                    <button disabled={submitting || !reply.trim()} aria-label={t("support.send")} className="grid size-12 place-items-center self-end rounded-xl bg-primary text-primary-foreground disabled:opacity-40"><Send className="size-5" /></button>
                  </form>
                )}
                <SupportFeedbackDialog
                  ticketId={current.id}
                  open={feedbackOpen}
                  onOpenChange={setFeedbackOpen}
                  onSaved={() => setCurrent((value) => value ? { ...value, feedbackRating: "saved" } : value)}
                />
              </div>
            )
          ) : (
            <div className="text-center text-muted-foreground"><LifeBuoy className="mx-auto mb-3 size-10 opacity-40" /><p>{t("support.select")}</p></div>
          )}
        </section>
      </div>
    </div>
  );
};
