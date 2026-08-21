"use client";

import { FormEvent, MouseEvent, useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  Clock3,
  Loader2,
  MessageSquarePlus,
  MousePointerClick,
  RefreshCw,
  Send,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { Logo } from "@/features/editor/components/logo";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

type ReviewComment = {
  id: string;
  guestName: string | null;
  text: string;
  x: number | null;
  y: number | null;
  status: string;
  createdAt: string;
};

type ReviewData = {
  project: {
    id: string;
    name: string;
    width: number;
    height: number;
    thumbnailUrl: string | null;
    updatedAt: string;
  };
  role: "viewer" | "commenter" | "approver";
  expiresAt: string;
  comments: ReviewComment[];
  review: { status: string; actorName?: string | null };
};

export const ReviewClient = () => {
  const { t, lang } = useI18n();
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<ReviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [expired, setExpired] = useState(false);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [pin, setPin] = useState<{ x: number; y: number } | null>(null);
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/collaboration/review/${encodeURIComponent(token)}`);
      if (response.status === 404) {
        setExpired(true);
        return;
      }
      if (!response.ok) throw new Error();
      setData(await response.json());
    } catch {
      toast.error(t("review.unavailable"));
    } finally {
      setLoading(false);
    }
  }, [token, t]);

  useEffect(() => {
    try { setName(localStorage.getItem("immaginia.reviewerName") ?? ""); } catch {}
    void load();
  }, [load]);

  const placePin = (event: MouseEvent<HTMLDivElement>) => {
    if (!data || data.role === "viewer") return;
    const rect = event.currentTarget.getBoundingClientRect();
    setPin({
      x: Math.round(((event.clientX - rect.left) / rect.width) * 10_000),
      y: Math.round(((event.clientY - rect.top) / rect.height) * 10_000),
    });
  };

  const sendComment = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !text.trim()) return;
    setSending(true);
    try {
      const response = await fetch(
        `/api/collaboration/review/${encodeURIComponent(token)}/comments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ guestName: name, text, x: pin?.x, y: pin?.y }),
        },
      );
      if (!response.ok) throw new Error();
      try { localStorage.setItem("immaginia.reviewerName", name.trim()); } catch {}
      setText("");
      setPin(null);
      await load();
      toast.success(t("review.commentSent"));
    } catch {
      toast.error(t("review.unavailable"));
    } finally {
      setSending(false);
    }
  };

  const decide = async (status: "changes_requested" | "approved") => {
    if (!name.trim()) {
      toast.error(t("review.nameRequired"));
      return;
    }
    setSending(true);
    try {
      const response = await fetch(
        `/api/collaboration/review/${encodeURIComponent(token)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ guestName: name, status }),
        },
      );
      if (!response.ok) throw new Error();
      try { localStorage.setItem("immaginia.reviewerName", name.trim()); } catch {}
      await load();
      toast.success(status === "approved" ? t("review.approved") : t("review.changesRequested"));
    } catch {
      toast.error(t("review.unavailable"));
    } finally {
      setSending(false);
    }
  };

  if (loading && !data) {
    return <main className="grid min-h-screen place-items-center bg-muted"><Loader2 className="size-7 animate-spin" /></main>;
  }

  if (expired || !data) {
    return (
      <main className="grid min-h-screen place-items-center bg-muted p-6">
        <div className="max-w-md rounded-2xl border bg-card p-8 text-center shadow-sm">
          <Clock3 className="mx-auto mb-4 size-10 text-muted-foreground" />
          <h1 className="text-2xl font-bold">{t("review.expired")}</h1>
          <p className="mt-2 text-muted-foreground">{t("review.expiredDesc")}</p>
        </div>
      </main>
    );
  }

  const openComments = data.comments.filter((comment) => comment.status === "open");
  const date = (value: string) => new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

  return (
    <main className="min-h-[100dvh] overflow-x-clip bg-muted">
      <header className="sticky top-0 z-30 flex h-16 min-w-0 items-center gap-2 border-b bg-card px-3 sm:gap-4 sm:px-4 md:px-7">
        <span className="hidden sm:inline-flex"><Logo /></span>
        <div className="min-w-0 flex-1 sm:border-l sm:pl-4">
          <h1 className="truncate text-sm font-semibold text-foreground">{data.project.name}</h1>
          <p className="text-xs text-muted-foreground">{t("review.private")}</p>
        </div>
        <span className={cn(
          "hidden rounded-full px-3 py-1.5 text-xs font-semibold sm:inline-flex",
          data.review.status === "approved" ? "bg-emerald-500/10 text-emerald-700" : data.review.status === "changes_requested" ? "bg-red-500/10 text-red-700" : "bg-blue-500/10 text-blue-700",
        )}>
          {data.review.status === "approved" ? t("review.statusApproved") : data.review.status === "changes_requested" ? t("review.statusChanges") : t("review.statusReview")}
        </span>
        <button type="button" onClick={() => void load()} aria-label={t("review.refresh")} className="grid size-10 place-items-center rounded-xl hover:bg-muted"><RefreshCw className="size-4" /></button>
      </header>

      <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="flex min-w-0 items-start justify-center overflow-auto p-3 sm:p-5 md:p-10">
          <div
            role={data.role === "viewer" ? undefined : "button"}
            tabIndex={data.role === "viewer" ? undefined : 0}
            onClick={placePin}
            data-testid="review-canvas"
            className={cn("relative w-full max-w-5xl overflow-hidden bg-card shadow-xl", data.role !== "viewer" && "cursor-crosshair")}
            style={{ aspectRatio: `${data.project.width}/${data.project.height}` }}
          >
            {data.project.thumbnailUrl ? (
              <Image src={data.project.thumbnailUrl} alt={data.project.name} fill unoptimized className="object-contain" priority />
            ) : (
              <div className="grid h-full place-items-center p-8 text-center text-muted-foreground">{t("review.noPreview")}</div>
            )}
            {openComments.filter((comment) => comment.x !== null && comment.y !== null).map((comment, index) => (
              <span key={comment.id} title={`${comment.guestName}: ${comment.text}`} className="absolute z-10 grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-violet-600 text-xs font-bold text-primary-foreground shadow ring-2 ring-white" style={{ left: `${comment.x! / 100}%`, top: `${comment.y! / 100}%` }}>{index + 1}</span>
            ))}
            {pin && <span className="absolute z-20 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground shadow-lg ring-2 ring-white" style={{ left: `${pin.x / 100}%`, top: `${pin.y / 100}%` }}>+</span>}
          </div>
        </section>

        <aside className="min-w-0 border-l bg-card">
          <div className="space-y-4 border-b p-4 sm:p-5">
            <div className="flex items-center gap-2"><ShieldCheck className="size-5 text-marchio-testo" /><h2 className="font-semibold">{t("review.title")}</h2></div>
            <label className="block text-xs font-medium text-muted-foreground">{t("review.yourName")}<input data-testid="review-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="mt-1.5 h-10 w-full rounded-xl border px-3 text-sm text-foreground" /></label>
            {data.role === "approver" && (
              <div className="grid grid-cols-2 gap-2">
                <button data-testid="review-request-changes" type="button" disabled={sending} onClick={() => void decide("changes_requested")} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-red-200 text-sm font-medium text-red-700"><XCircle className="size-4" />{t("review.requestChanges")}</button>
                <button data-testid="review-approve" type="button" disabled={sending} onClick={() => void decide("approved")} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-sm font-semibold text-primary-foreground"><CheckCircle2 className="size-4" />{t("review.approve")}</button>
              </div>
            )}
          </div>

          <div className="max-h-[48vh] space-y-3 overflow-auto p-4 sm:p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><MessageSquarePlus className="size-4" />{t("review.comments")} ({openComments.length})</h3>
            {openComments.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">{t("review.noComments")}</p> : openComments.map((comment, index) => (
              <article key={comment.id} data-testid="review-comment-item" className="rounded-xl border p-3 text-sm">
                <div className="flex items-center gap-2"><span className="grid size-6 place-items-center rounded-full bg-primary/15 text-xs font-bold text-marchio-testo">{comment.x !== null ? index + 1 : "·"}</span><strong className="flex-1">{comment.guestName || t("review.guest")}</strong><time className="text-[11px] text-muted-foreground">{date(comment.createdAt)}</time></div>
                <p className="mt-2 whitespace-pre-wrap text-foreground">{comment.text}</p>
              </article>
            ))}
          </div>

          {data.role !== "viewer" && (
            <form onSubmit={sendComment} className="sticky bottom-0 space-y-2 border-t bg-card p-4 sm:p-5">
              {pin ? <p className="flex items-center gap-1.5 text-xs font-medium text-marchio-testo"><MousePointerClick className="size-3.5" />{t("review.pinPlaced")}</p> : <p className="text-xs text-muted-foreground">{t("review.clickHint")}</p>}
              <textarea data-testid="review-comment-input" value={text} onChange={(e) => setText(e.target.value)} maxLength={4000} rows={3} placeholder={t("review.commentPlaceholder")} className="w-full resize-none rounded-xl border p-3 text-sm" />
              <button data-testid="review-comment-send" disabled={sending || !name.trim() || !text.trim()} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-40">{sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}{t("review.send")}</button>
            </form>
          )}
        </aside>
      </div>
    </main>
  );
};
