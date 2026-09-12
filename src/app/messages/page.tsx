"use client";

// ─────────────────────────────────────────────────────────────────────────────
// SOCIAL S4 — /messages: MESSAGGI PRIVATI, solo tra AMICI (l'amicizia S2 è la
// base). Colonna conversazioni + chat con composer. Pagina client PUBBLICA
// (niente protectServer): da sloggato l'API risponde 401 → invito ad accedere
// (stesso pattern del tab Seguiti — e così è testabile con le API mockate).
// Si arriva qui dal bottone "Messaggio" sul profilo di un amico (?to=handle)
// o dall'icona busta nella navbar della dashboard.
// ─────────────────────────────────────────────────────────────────────────────

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Flag, Loader2, Lock, Mail, Send, Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";
import { useSondaggioVisibile } from "@/hooks/use-sondaggio-visibile";
import { useI18n } from "@/lib/i18n";
import { timeAgo } from "@/features/social/notifications";
import {
  Thread,
  ChatMessage,
  ThreadView,
  fetchThreads,
  fetchThread,
  sendMessageRequest,
  segnalaMessaggio,
} from "@/features/social/messages";
import { ReportDialog } from "@/features/social/report-dialog";
import { enSocial } from "@/lib/i18n/en-social";
import { enGallery } from "@/lib/i18n/en-gallery";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enMessaggi } from "@/lib/i18n/en-messaggi";

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enSocial);
registraDizionarioExtra(enMessaggi);
// Anche i messaggi usano una stringa della galleria, uscita da `en.ts` l'8/8.
registraDizionarioExtra(enGallery);

function MessagesInner() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const search = useSearchParams();
  const to = search.get("to");

  const [threads, setThreads] = useState<Thread[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [view, setView] = useState<ThreadView | null>(null);
  const [needLogin, setNeedLogin] = useState(false);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  // VOCE 298 (lettera 220): l'id del messaggio ricevuto da segnalare, se c'è.
  const [segnalaId, setSegnalaId] = useState<string | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const seq = useRef(0);

  const loadThreads = useCallback(async (silent = false) => {
    if (!silent) setLoadingThreads(true);
    try {
      setThreads(await fetchThreads());
    } catch (e: any) {
      if (e?.status === 401) setNeedLogin(true);
    } finally {
      setLoadingThreads(false);
    }
  }, []);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  useEffect(() => {
    if (to) setSel(to.toLowerCase());
  }, [to]);

  const loadThread = useCallback(
    async (handle: string, silent = false) => {
      if (!silent) setLoadingThread(true);
      try {
        const v = await fetchThread(handle);
        setView(v);
        // aprendo la chat i non-letti si azzerano → aggiorna la colonna
        setThreads((cur) =>
          cur.map((th) => (th.handle === handle ? { ...th, unread: 0 } : th)),
        );
      } catch (e: any) {
        if (e?.status === 401) setNeedLogin(true);
        else setView({ messages: [], friend: false, other: null });
      } finally {
        setLoadingThread(false);
      }
    },
    [],
  );

  // L'apertura della conversazione resta com'era: svuota e carica con lo
  // spinner. Il sondaggio silenzioso invece guarda la scheda (voce 234): a
  // scheda nascosta non chiede niente, e al ritorno riallinea subito.
  useEffect(() => {
    if (!sel) return;
    setView(null);
    loadThread(sel);
  }, [sel, loadThread]);

  const giroChat = useCallback(() => {
    if (sel) loadThread(sel, true);
  }, [sel, loadThread]);
  useSondaggioVisibile(giroChat, 20000, {
    attivo: Boolean(sel),
    subitoAlMontaggio: false,
  });

  // scorri sempre all'ultimo messaggio
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [view?.messages?.length]);

  const onSend = useCallback(async () => {
    const body = text.trim();
    if (!body || sending || !sel) return;
    setSending(true);
    const tempId = `temp-${seq.current++}`;
    const optimistic: ChatMessage = {
      id: tempId,
      text: body,
      mine: true,
      createdAt: new Date().toISOString(),
    };
    setView((v) => (v ? { ...v, messages: [...v.messages, optimistic] } : v));
    setText("");
    try {
      const saved = await sendMessageRequest(sel, body);
      setView((v) =>
        v
          ? { ...v, messages: v.messages.map((m) => (m.id === tempId ? saved : m)) }
          : v,
      );
      loadThreads(true);
    } catch (e: any) {
      setView((v) =>
        v ? { ...v, messages: v.messages.filter((m) => m.id !== tempId) } : v,
      );
      setText(body);
      if (e?.status === 401) {
        toast.error(t("messages.login"));
        router.push("/sign-in");
      } else if (e?.status === 403) {
        setView((v) => (v ? { ...v, friend: false } : v));
      } else {
        toast.error(t("social.save.failed"));
      }
    } finally {
      setSending(false);
    }
  }, [text, sending, sel, loadThreads, router, t]);

  return (
    <div className="min-h-[100dvh] overflow-x-clip bg-muted flex flex-col">
      <header className="sticky top-0 z-10 bg-card/90 backdrop-blur border-b">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between w-full">
          <Link href="/" className="flex items-center gap-2 font-semibold text-foreground">
            <Sparkles className="size-5 text-marchio-testo" />
            immaginia
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/gallery" className="hidden text-[14px] text-muted-foreground hover:text-foreground transition sm:inline">
              {t("social.explore.title")}
            </Link>
            <Link href="/dashboard" className="h-10 px-3 sm:px-4 rounded-full grad-magia text-primary-foreground text-[13px] sm:text-[14px] font-medium inline-flex items-center hover:brightness-105 transition">
              {t("social.openApp")}
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto min-w-0 px-3 py-4 sm:px-4 sm:py-6 w-full flex-1 flex flex-col">
        <h1 className="text-[22px] font-bold text-foreground flex items-center gap-2 mb-4">
          <Mail className="size-5 text-marchio-testo" />
          {t("messages.title")}
        </h1>

        {needLogin ? (
          <div data-testid="msg-needlogin" className="flex flex-col items-center justify-center py-20 text-center gap-3">
            <div className="size-20 rounded-3xl bg-gradient-to-br from-violet-100 to-fuchsia-100 grid place-items-center text-4xl">🔒</div>
            <p className="text-[17px] font-semibold text-foreground">{t("messages.login")}</p>
            <Link href="/sign-in" className="mt-2 h-11 px-6 rounded-xl grad-magia text-primary-foreground text-[14px] font-medium inline-flex items-center hover:brightness-105 transition">
              {t("gallery.signin")}
            </Link>
          </div>
        ) : (
          <div className="flex-1 grid min-w-0 min-h-[calc(100dvh-8rem)] overflow-hidden rounded-2xl border bg-background md:min-h-[520px] md:grid-cols-[300px_minmax(0,1fr)]">
            {/* conversazioni */}
            <aside className={cn("min-w-0 overflow-auto border-r", sel && "hidden md:block")} data-testid="msg-threads">
              {loadingThreads ? (
                <div className="flex items-center justify-center py-16 text-muted-foreground">
                  <Loader2 className="size-5 animate-spin" />
                </div>
              ) : threads.length === 0 ? (
                <div data-testid="msgs-empty" className="p-5 text-center space-y-2 pt-14">
                  <p className="text-[15px] font-semibold text-foreground">{t("messages.empty")}</p>
                  <p className="text-min text-muted-foreground">{t("messages.emptyDesc")}</p>
                </div>
              ) : (
                threads.map((th) => (
                  <button
                    key={th.handle}
                    type="button"
                    data-testid="thread-item"
                    onClick={() => setSel(th.handle)}
                    className={cn(
                      "w-full px-4 py-3 flex items-center gap-3 text-left border-b last:border-b-0 hover:bg-muted transition",
                      sel === th.handle && "bg-primary/5",
                    )}
                  >
                    {th.image ? (
// eslint-disable-next-line @next/next/no-img-element
                      <img src={th.image} alt="" className="size-10 rounded-full object-cover shrink-0" />
                    ) : (
                      <span className="size-10 rounded-full bg-primary/15 text-marchio-testo text-[15px] font-semibold grid place-items-center shrink-0">
                        {(th.name ?? th.handle).slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block text-nota font-semibold text-foreground truncate">
                        {th.name ?? `@${th.handle}`}
                      </span>
                      <span className="block text-[13px] text-muted-foreground truncate">
                        {th.lastText}
                      </span>
                    </span>
                    <span className="shrink-0 flex flex-col items-end gap-1">
                      <span className="text-[11.5px] text-muted-foreground">{timeAgo(th.lastAt, lang)}</span>
                      {th.unread > 0 && (
                        <span data-testid="thread-unread" className="min-w-5 h-5 px-1 rounded-full bg-red-500 text-destructive-foreground text-[11px] font-bold grid place-items-center tabular-nums">
                          {th.unread > 9 ? "9+" : th.unread}
                        </span>
                      )}
                    </span>
                  </button>
                ))
              )}
            </aside>

            {/* chat */}
            <section className={cn("min-h-0 min-w-0 flex-col", sel ? "flex" : "hidden md:flex")}>
              {!sel ? (
                <div className="flex-1 grid place-items-center text-nota text-muted-foreground p-6 text-center">
                  {t("messages.select")}
                </div>
              ) : loadingThread && !view ? (
                <div className="flex-1 grid place-items-center text-muted-foreground">
                  <Loader2 className="size-5 animate-spin" />
                </div>
              ) : (
                <>
                  <div className="h-14 px-2 sm:px-4 border-b flex min-w-0 items-center gap-2 shrink-0">
                    <button
                      type="button"
                      data-testid="msg-back"
                      onClick={() => {
                        setSel(null);
                        setView(null);
                      }}
                      aria-label={t("common.back")}
                      className="grid size-11 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-muted md:hidden"
                    >
                      <ArrowLeft className="size-5" />
                    </button>
                    <span className="text-[15px] font-semibold text-foreground" data-testid="chat-title">
                      {view?.other?.name ?? `@${sel}`}
                    </span>
                    {view?.other?.handle && (
                      <Link href={`/u/${view.other.handle}`} className="text-[13px] text-muted-foreground hover:text-marchio-testo transition">
                        @{view.other.handle}
                      </Link>
                    )}
                  </div>

                  <div className="flex-1 overflow-auto p-4 space-y-2.5" data-testid="msg-list">
                    {view?.friend === false ? (
                      <div data-testid="msg-notfriends" className="mx-auto max-w-sm mt-10 rounded-xl border border-amber-200 bg-amber-500/10 p-4 text-center space-y-2">
                        <Lock className="size-5 text-amber-600 mx-auto" />
                        <p className="text-[14px] text-amber-800 font-medium">{t("messages.notFriends")}</p>
                      </div>
                    ) : (
                      (view?.messages ?? []).map((m) => (
                        <div
                          key={m.id}
                          data-testid="msg-item"
                          data-mine={m.mine ? "1" : "0"}
                          className={cn("max-w-[75%]", m.mine && "ml-auto")}
                        >
                          <div
                            className={cn(
                              "rounded-2xl px-3.5 py-2 text-nota leading-snug whitespace-pre-wrap break-words",
                              m.mine
                                ? "grad-magia text-primary-foreground rounded-br-md"
                                : "bg-muted text-foreground rounded-bl-md",
                            )}
                          >
                            {m.text}
                          </div>
                          {/* VOCE 298 (lettera 220): «segnala» solo sui messaggi
                              RICEVUTI — i propri non si segnalano da soli. */}
                          {!m.mine && (
                            <button
                              type="button"
                              data-testid="msg-segnala"
                              onClick={() => setSegnalaId(m.id)}
                              className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-red-600 transition"
                            >
                              <Flag className="size-3" />
                              {t("social.safety.report")}
                            </button>
                          )}
                        </div>
                      ))
                    )}
                    <div ref={bottom} />
                  </div>

                  <div className="p-2 sm:p-3 border-t flex min-w-0 items-end gap-2 shrink-0">
                    <textarea
                      data-testid="msg-text"
                      value={text}
                      disabled={view?.friend === false}
                      onChange={(e) => setText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          onSend();
                        }
                      }}
                      placeholder={t("messages.placeholder")}
                      rows={1}
                      maxLength={1000}
                      className="min-w-0 flex-1 resize-none rounded-xl border bg-card px-3 py-2.5 text-nota outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15 transition disabled:opacity-50 sm:px-3.5"
                    />
                    <button
                      type="button"
                      data-testid="msg-send"
                      disabled={sending || !text.trim() || view?.friend === false}
                      onClick={onSend}
                      className="h-11 px-3 sm:px-4 rounded-xl grad-magia text-primary-foreground text-[14px] font-medium inline-flex items-center gap-1.5 hover:brightness-105 shadow-sm transition disabled:opacity-50 shrink-0"
                    >
                      {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                      <span className="hidden min-[380px]:inline">{t("messages.send")}</span>
                    </button>
                  </div>
                </>
              )}
            </section>
          </div>
        )}
      </main>
      {/* VOCE 298: il dialogo è uno, per tutto il thread — cambia solo l'id
          del messaggio. `invia` torna res.ok: l'errore lo mostra il dialogo. */}
      <ReportDialog
        open={segnalaId !== null}
        onClose={() => setSegnalaId(null)}
        targetType="message"
        targetId={segnalaId ?? ""}
        invia={async (reason, details) => {
          if (!segnalaId) return false;
          return segnalaMessaggio(segnalaId, reason, details);
        }}
      />
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen grid place-items-center text-muted-foreground">
          <Loader2 className="size-6 animate-spin" />
        </div>
      }
    >
      <MessagesInner />
    </Suspense>
  );
}
