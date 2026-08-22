"use client";

// ─────────────────────────────────────────────────────────────────────────────
// SOCIAL S3 — sezione COMMENTI sotto il dettaglio di un design pubblico.
// Leggere è pubblico; scrivere/segnalare richiede il login (401 → "accedi").
// Ottimistico: il commento appare subito e si riconcilia col server; se salta,
// si toglie e si avvisa. L'autore può cancellare il proprio commento; chi non
// è l'autore può SEGNALARLO (finisce nella coda /admin di moderazione).
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Send, Trash2, Flag, MessageCircle } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import {
  Comment,
  fetchComments,
  addComment,
  deleteComment,
  reportComment,
} from "@/features/social/comments";
import { enSocial } from "@/lib/i18n/en-social";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enSocial);

// tempo relativo compatto e localizzato ("adesso", "2 h", "3 g"). Robusto:
// se la data non si parserizza, torna stringa vuota (nessun crash).
function timeAgo(iso: string | null, locale: string): string {
  if (!iso) return "";
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return "";
  const secs = Math.round((Date.now() - then) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale || "en", { style: "narrow" });
  if (secs < 60) return rtf.format(-secs, "second");
  const mins = Math.round(secs / 60);
  if (mins < 60) return rtf.format(-mins, "minute");
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return rtf.format(-hrs, "hour");
  const days = Math.round(hrs / 24);
  if (days < 30) return rtf.format(-days, "day");
  const months = Math.round(days / 30);
  if (months < 12) return rtf.format(-months, "month");
  return rtf.format(-Math.round(months / 12), "year");
}

export function CommentsSection({ designId }: { designId: string }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const seq = useRef(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    (async () => {
      const list = await fetchComments(designId);
      if (alive) {
        setComments(list);
        setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [designId]);

  const onSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const body = text.trim();
      if (!body || sending) return;
      setSending(true);
      // ottimistico: mostra subito un commento "in volo" con id temporaneo
      const tempId = `temp-${seq.current++}`;
      const optimistic: Comment = {
        id: tempId,
        text: body,
        createdAt: new Date().toISOString(),
        userId: "me",
        authorName: null,
        authorHandle: null,
        authorImage: null,
        mine: true,
      };
      setComments((cs) => [optimistic, ...cs]);
      setText("");
      try {
        const saved = await addComment(designId, body);
        setComments((cs) => cs.map((c) => (c.id === tempId ? saved : c)));
      } catch (err: any) {
        setComments((cs) => cs.filter((c) => c.id !== tempId));
        setText(body);
        if (err?.status === 401) {
          toast.error(t("social.comment.login"));
          router.push("/sign-in");
        } else if (err?.status === 403) {
          // Limitato. Il testo è già tornato nella casella qui sopra, quindi non
          // perde quello che aveva scritto — e NON si manda a /sign-in: è dentro,
          // la pagina di accesso direbbe la cosa sbagliata.
          toast.error(t("social.limited"));
        } else {
          toast.error(t("social.comment.failed"));
        }
      } finally {
        setSending(false);
      }
    },
    [text, sending, designId, t, router],
  );

  const onDelete = useCallback(
    async (id: string) => {
      const prev = comments;
      setComments((cs) => cs.filter((c) => c.id !== id));
      try {
        await deleteComment(id);
        toast.success(t("social.comment.deleted"));
      } catch (err: any) {
        setComments(prev); // ripristina
        toast.error(
          err?.status === 401 ? t("social.comment.login") : t("social.comment.failed"),
        );
      }
    },
    [comments, t],
  );

  const onReport = useCallback(
    async (id: string) => {
      try {
        await reportComment(id);
        toast.success(t("social.comment.reported"));
      } catch (err: any) {
        if (err?.status === 401) {
          toast.error(t("social.comment.login"));
          router.push("/sign-in");
        } else {
          toast.error(t("social.comment.failed"));
        }
      }
    },
    [t, router],
  );

  return (
    <section
      data-testid="comments-section"
      className="mt-10 border-t pt-8 max-w-3xl"
    >
      <h2 className="text-[18px] font-bold text-foreground flex items-center gap-2 mb-5">
        <MessageCircle className="size-5 text-marchio-testo" />
        {t("social.comments.title")}
        {comments.length > 0 && (
          <span className="text-[14px] font-normal text-muted-foreground tabular-nums">
            ({comments.length})
          </span>
        )}
      </h2>

      {/* form nuovo commento */}
      <form onSubmit={onSubmit} className="flex items-start gap-2 mb-6">
        <textarea
          data-testid="comment-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("social.comment.placeholder")}
          maxLength={500}
          rows={2}
          className="flex-1 resize-none rounded-xl border bg-card px-3.5 py-2.5 text-[14px] outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15 transition"
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              onSubmit(e as any);
            }
          }}
        />
        <button
          type="submit"
          data-testid="comment-add"
          disabled={sending || !text.trim()}
          className="h-11 px-4 rounded-xl grad-magia text-primary-foreground text-[14px] font-medium inline-flex items-center gap-1.5 hover:brightness-105 shadow-sm transition disabled:opacity-50 shrink-0"
        >
          {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          {t("social.comment.send")}
        </button>
      </form>

      {/* elenco */}
      {loading ? (
        <div className="flex items-center justify-center py-8 text-muted-foreground">
          <Loader2 className="size-5 animate-spin" />
        </div>
      ) : comments.length === 0 ? (
        <p
          data-testid="comments-empty"
          className="text-[14px] text-muted-foreground py-4"
        >
          {t("social.comment.empty")}
        </p>
      ) : (
        <ul className="space-y-4">
          {comments.map((c) => (
            <li
              key={c.id}
              data-testid="comment-item"
              className="flex items-start gap-3 group"
            >
              {c.authorImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.authorImage} alt="" className="size-9 rounded-full object-cover shrink-0" />
              ) : (
                <span className="size-9 rounded-full bg-primary/15 text-marchio-testo text-[14px] font-semibold grid place-items-center shrink-0">
                  {(c.authorName ?? c.authorHandle ?? "?").slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  {c.authorHandle ? (
                    <Link
                      href={`/u/${c.authorHandle}`}
                      className="text-[14px] font-semibold text-foreground hover:text-marchio-testo transition"
                    >
                      {c.authorName ?? `@${c.authorHandle}`}
                    </Link>
                  ) : (
                    <span className="text-[14px] font-semibold text-foreground">
                      {c.authorName ?? "?"}
                    </span>
                  )}
                  <span className="text-[12px] text-muted-foreground tabular-nums">
                    {timeAgo(c.createdAt, lang)}
                  </span>
                </div>
                <p className="text-[14px] text-foreground whitespace-pre-wrap break-words mt-0.5">
                  {c.text}
                </p>
              </div>
              {/* azioni: elimina se mio, segnala se altrui */}
              <div className="shrink-0 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition">
                {c.mine ? (
                  <button
                    type="button"
                    data-testid="comment-delete"
                    onClick={() => onDelete(c.id)}
                    title={t("social.comment.delete")}
                    className="size-8 rounded-lg grid place-items-center text-muted-foreground hover:text-red-500 hover:bg-red-50 transition"
                  >
                    <Trash2 className="size-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="comment-report"
                    onClick={() => onReport(c.id)}
                    title={t("social.comment.report")}
                    className="size-8 rounded-lg grid place-items-center text-muted-foreground hover:text-amber-600 hover:bg-amber-50 transition"
                  >
                    <Flag className="size-4" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
