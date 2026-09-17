"use client";

import { FormEvent, MouseEvent, useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock3,
  Loader2,
  MessageSquarePlus,
  MousePointerClick,
  RefreshCw,
  Reply,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { Logo } from "@/features/editor/components/logo";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { enReview } from "@/lib/i18n/en-review";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { ReceiptHistory, type ReviewState } from "./receipt-history";

// Le stringhe della revisione vivono fuori dal pacchetto iniziale (voce 32): si registrano qui.
registraDizionarioExtra(enReview);

type ReviewComment = {
  id: string;
  guestName: string | null;
  text: string;
  x: number | null;
  y: number | null;
  // ── VOCE 268 ── l'ancora ad AREA (stessa scala normalizzata di x/y) e la
  // risposta al commento radice. `null` = punto / commento di primo livello:
  // le annotazioni nate prima della voce restano esattamente com'erano.
  w: number | null;
  h: number | null;
  parentCommentId: string | null;
  status: string;
  createdAt: string;
};

type ReviewVersion = {
  id: string;
  name: string;
  thumbnailUrl: string | null;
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
  role: "viewer" | "commenter" | "approver" | "editor";
  expiresAt: string;
  comments: ReviewComment[];
  versions: ReviewVersion[];
  review: ReviewState;
};

type Ancora = { x: number; y: number; w?: number; h?: number };
type Strumento = "pin" | "area";

export const ReviewClient = () => {
  const { t, lang } = useI18n();
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const [data, setData] = useState<ReviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [expired, setExpired] = useState(false);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [pin, setPin] = useState<Ancora | null>(null);
  const [sending, setSending] = useState(false);
  const [loadedPreview, setLoadedPreview] = useState<string | null>(null);
  // ── VOCE 268 ── lo strumento (punto o area), il rettangolo in corso di
  // disegno, la risposta in corso e il confronto fra versioni.
  const [strumento, setStrumento] = useState<Strumento>("pin");
  const [bozzaArea, setBozzaArea] = useState<Ancora | null>(null);
  const dragInizio = useRef<{ x: number; y: number } | null>(null);
  // Il mouseup è seguito da un evento `click`: senza questa bandiera, il click
  // rimetterebbe un PIN dove appena è stata disegnata un'AREA — l'ancora
  // sparirebbe e il commento partirebbe puntato nel posto sbagliato.
  const trascinamentoAppenaFatto = useRef(false);
  const [rispostaA, setRispostaA] = useState<string | null>(null);
  const [confronto, setConfronto] = useState<{ base: string } | null>(null);
  const [slider, setSlider] = useState(50);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/collaboration/review/${encodeURIComponent(token)}`, { cache: "no-store" });
      if (response.status === 404) {
        setExpired(true);
        return;
      }
      if (!response.ok) throw new Error();
      const json = (await response.json()) as ReviewData;
      // VOCE 248: un link modificabile porta nell'EDITOR, non nella vista di
      // revisione (collaudo C2). Il server decide di nuovo laggiu'.
      if (json.role === "editor") {
        router.replace(`/review/${encodeURIComponent(token)}/modifica`);
        return;
      }
      setData(json);
    } catch {
      toast.error(t("review.unavailable"));
    } finally {
      setLoading(false);
    }
  }, [token, t, router]);

  useEffect(() => {
    try { setName(localStorage.getItem("immaginia.reviewerName") ?? ""); } catch {}
    void load();
  }, [load]);

  const ancoraDaEvento = (
    event: MouseEvent<HTMLDivElement>,
  ): { x: number; y: number } => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.round(((event.clientX - rect.left) / rect.width) * 10_000),
      y: Math.round(((event.clientY - rect.top) / rect.height) * 10_000),
    };
  };

  // ── L'AREA SI DISEGNA TRASCINANDO ── mousedown fissa l'angolo, mousemove
  // mostra il rettangolo, mouseup lo conferma. Un click senza trascinamento
  // resta un PIN: lo strumento cambia la FORMA dell'ancora, non il gesto.
  const alGiù = (event: MouseEvent<HTMLDivElement>) => {
    if (!data || data.role === "viewer" || strumento === "pin") {
      if (strumento === "pin") placePin(event);
      return;
    }
    const a = ancoraDaEvento(event);
    dragInizio.current = a;
    setBozzaArea({ ...a, w: 0, h: 0 });
  };
  const alMovimento = (event: MouseEvent<HTMLDivElement>) => {
    if (!dragInizio.current || !bozzaArea) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.round(((event.clientX - rect.left) / rect.width) * 10_000);
    const y = Math.round(((event.clientY - rect.top) / rect.height) * 10_000);
    setBozzaArea({
      x: Math.min(dragInizio.current.x, x),
      y: Math.min(dragInizio.current.y, y),
      w: Math.abs(x - dragInizio.current.x),
      h: Math.abs(y - dragInizio.current.y),
    });
  };
  const alSù = () => {
    // Sotto la soglia è un click, non un trascinamento: resta il pin.
    if (bozzaArea && (bozzaArea.w ?? 0) < 150 && (bozzaArea.h ?? 0) < 150) {
      setPin({ x: bozzaArea.x, y: bozzaArea.y });
    } else if (bozzaArea) {
      setPin(bozzaArea);
      trascinamentoAppenaFatto.current = true;
    }
    setBozzaArea(null);
    dragInizio.current = null;
  };

  const placePin = (event: MouseEvent<HTMLDivElement>) => {
    if (!data || data.role === "viewer") return;
    // Il click che segue un trascinamento NON ripiazza l'ancora: l'area è
    // già quella scelta col gesto.
    if (trascinamentoAppenaFatto.current) {
      trascinamentoAppenaFatto.current = false;
      return;
    }
    setPin(ancoraDaEvento(event));
  };

  const sendComment = async (parentCommentId?: string, testo?: string) => {
    const corpoTesto = testo ?? text;
    if (!name.trim() || !corpoTesto.trim()) return;
    setSending(true);
    try {
      const ancora = parentCommentId ? null : pin;
      const response = await fetch(
        `/api/collaboration/review/${encodeURIComponent(token)}/comments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            guestName: name,
            text: corpoTesto,
            x: ancora?.x,
            y: ancora?.y,
            w: ancora?.w,
            h: ancora?.h,
            parentCommentId,
          }),
        },
      );
      if (!response.ok) throw new Error();
      try { localStorage.setItem("immaginia.reviewerName", name.trim()); } catch {}
      setText("");
      setPin(null);
      setRispostaA(null);
      await load();
      toast.success(parentCommentId ? t("review.replySent") : t("review.commentSent"));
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
          body: JSON.stringify({ guestName: name, status, revision: data?.review.revision }),
        },
      );
      if (response.status === 409) {
        await load();
        toast.error(t("workflow.reviewChanged"));
        return;
      }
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

  const commentiRadice = data.comments.filter((c) => c.status === "open" && !c.parentCommentId);
  const risposteDi = (id: string) => data.comments.filter((c) => c.parentCommentId === id);
  const date = (value: string) => new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

  // ── IL CONFRONTO (voce 268) ── l'immagine PIÙ RECENTE delle versioni contro
  // lo stato attuale del progetto: prima = la versione, dopo = adesso.
  const ultimaVersione = (data.versions ?? []).find((v) => v.thumbnailUrl);

  const filone = (comment: ReviewComment, index: number) => (
    <article key={comment.id} data-testid="review-comment-item" className={cn("rounded-xl border p-3 text-sm", comment.parentCommentId && "bg-muted/50")}>
      <div className="flex items-center gap-2">
        <span className="grid size-6 place-items-center rounded-full bg-primary/15 text-xs font-bold text-marchio-testo">{comment.x !== null ? index + 1 : comment.parentCommentId ? <Reply className="size-3" /> : "·"}</span>
        <strong className="flex-1">{comment.guestName || t("review.guest")}</strong>
        <time className="text-[11px] text-muted-foreground">{date(comment.createdAt)}</time>
      </div>
      <p className="mt-2 whitespace-pre-wrap text-foreground">{comment.text}</p>
      {data.role !== "viewer" && !comment.parentCommentId && (
        <button
          type="button"
          data-testid={`review-reply-${comment.id}`}
          onClick={() => setRispostaA(rispostaA === comment.id ? null : comment.id)}
          className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <Reply className="size-3" /> {t("review.reply")}
        </button>
      )}
      {rispostaA === comment.id && data.role !== "viewer" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendComment(comment.id, text);
          }}
          className="mt-2 space-y-2"
        >
          <textarea
            data-testid={`review-reply-input-${comment.id}`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={4000}
            rows={2}
            placeholder={t("review.replyPlaceholder")}
            className="w-full resize-none rounded-xl border p-2 text-sm"
          />
          <button
            type="submit"
            data-testid={`review-reply-send-${comment.id}`}
            disabled={sending || !name.trim() || !text.trim()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-40"
          >
            <Send className="size-3" /> {t("review.send")}
          </button>
        </form>
      )}
      {risposteDi(comment.id).map((risposta) => filone(risposta, index))}
    </article>
  );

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
          <div className="w-full max-w-5xl space-y-3">
            {/* ── IL CONFRONTO PRIMA/DOPO (voce 268) ── due immagini sovrapposte,
                il cursore taglia quella di SOPRA: a sinistra il prima, a destra
                il dopo. Niente dipendenze: un input range e un rettangolo. */}
            {confronto?.base && (
              <div className="space-y-2 rounded-xl border bg-card p-3" data-testid="review-compare">
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
                  <span>{t("review.compareHint")}</span>
                  <button type="button" onClick={() => setConfronto(null)} className="underline">{t("review.closeCompare")}</button>
                </div>
                <div className="relative overflow-hidden rounded-lg bg-muted" style={{ aspectRatio: `${data.project.width}/${data.project.height}` }}>
                  <Image src={data.project.thumbnailUrl ?? ""} alt={data.project.name} fill unoptimized className="object-contain" />
                  <div className="absolute inset-0 overflow-hidden" style={{ width: `${slider}%` }}>
                    <div className="relative h-full w-full" style={{ width: `${(100 / slider) * 100}%`, maxWidth: "none" }}>
                      <Image src={confronto.base} alt={t("review.currentVersion")} fill unoptimized className="object-contain" />
                    </div>
                  </div>
                  <div className="absolute inset-y-0 w-0.5 bg-white shadow dark:bg-white" style={{ left: `${slider}%` }} />
                </div>
                <input
                  type="range"
                  data-testid="review-compare-slider"
                  min={0}
                  max={100}
                  value={slider}
                  onChange={(e) => setSlider(Number(e.target.value))}
                  className="w-full"
                  aria-label={t("review.compareHint")}
                />
                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span>{t("review.comparePrima")}</span>
                  <span>{t("review.compareDopo")}</span>
                </div>
              </div>
            )}

            <div
              role={data.role === "viewer" ? undefined : "button"}
              tabIndex={data.role === "viewer" ? undefined : 0}
              onClick={placePin}
              onMouseDown={alGiù}
              onMouseMove={alMovimento}
              onMouseUp={alSù}
              data-testid="review-canvas"
              className={cn("relative w-full overflow-hidden bg-card shadow-xl", data.role !== "viewer" && "cursor-crosshair")}
              style={{ aspectRatio: `${data.project.width}/${data.project.height}` }}
            >
              {data.project.thumbnailUrl ? (
                <Image key={data.review.revision} src={data.project.thumbnailUrl} alt={data.project.name} fill unoptimized className="object-contain" priority onLoad={() => setLoadedPreview(data.review.revision)} onError={() => setLoadedPreview(null)} />
              ) : (
                <div className="grid h-full place-items-center p-8 text-center text-muted-foreground">{t("review.noPreview")}</div>
              )}
              {commentiRadice.filter((comment) => comment.x !== null && comment.y !== null).map((comment, index) =>
                // ── DUE FORME DI ANCORA (voce 268) ── il punto com'era, l'AREA
                // come rettangolo tratteggiato che porta lo stesso numero.
                comment.w != null && comment.w > 0 && comment.h != null && comment.h > 0 ? (
                  <span
                    key={comment.id}
                    data-testid="review-area"
                    className="absolute z-10 rounded-md border-2 border-dashed border-primary bg-primary/10"
                    style={{
                      left: `${comment.x! / 100}%`,
                      top: `${comment.y! / 100}%`,
                      width: `${comment.w / 100}%`,
                      height: `${comment.h / 100}%`,
                    }}
                    title={`${comment.guestName}: ${comment.text}`}
                  >
                    <span className="absolute -left-0.5 -top-0.5 grid size-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground shadow ring-2 ring-white">{index + 1}</span>
                  </span>
                ) : (
                  <span key={comment.id} title={`${comment.guestName}: ${comment.text}`} className="absolute z-10 grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground shadow ring-2 ring-white" style={{ left: `${comment.x! / 100}%`, top: `${comment.y! / 100}%` }}>{index + 1}</span>
                ),
              )}
              {bozzaArea && (
                <span className="absolute z-20 rounded-md border-2 border-dashed border-primary bg-primary/10" style={{ left: `${bozzaArea.x / 100}%`, top: `${bozzaArea.y / 100}%`, width: `${(bozzaArea.w ?? 0) / 100}%`, height: `${(bozzaArea.h ?? 0) / 100}%` }} />
              )}
              {pin && (
                pin.w ? (
                  <span className="absolute z-20 rounded-md border-2 border-dashed border-primary bg-primary/20" style={{ left: `${pin.x / 100}%`, top: `${pin.y / 100}%`, width: `${(pin.w ?? 0) / 100}%`, height: `${(pin.h ?? 0) / 100}%` }} />
                ) : (
                  <span className="absolute z-20 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground shadow-lg ring-2 ring-white" style={{ left: `${pin.x / 100}%`, top: `${pin.y / 100}%` }}>+</span>
                )
              )}
            </div>
          </div>
        </section>

        <aside className="min-w-0 border-l bg-card">
          <div className="space-y-4 border-b p-4 sm:p-5">
            <div className="flex items-center gap-2"><ShieldCheck className="size-5 text-marchio-testo" /><h2 className="font-semibold">{t("review.title")}</h2></div>
            <label className="block text-xs font-medium text-muted-foreground">{t("review.yourName")}<input data-testid="review-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="mt-1.5 h-10 w-full rounded-xl border px-3 text-sm text-foreground" /></label>
            {data.role !== "viewer" && (
              <div className="grid grid-cols-2 gap-2" role="group" aria-label={t("review.areaTool")}>
                <button
                  type="button"
                  data-testid="review-tool-pin"
                  onClick={() => setStrumento("pin")}
                  className={cn("inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border text-xs font-medium", strumento === "pin" ? "border-primary bg-primary/10 text-foreground" : "text-muted-foreground")}
                >
                  <MousePointerClick className="size-3.5" />{t("review.pinTool")}
                </button>
                <button
                  type="button"
                  data-testid="review-tool-area"
                  onClick={() => setStrumento("area")}
                  className={cn("inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border text-xs font-medium", strumento === "area" ? "border-primary bg-primary/10 text-foreground" : "text-muted-foreground")}
                >
                  <SlidersHorizontal className="size-3.5" />{t("review.areaTool")}
                </button>
              </div>
            )}
            {data.role === "approver" && (
              <div className="grid grid-cols-2 gap-2">
                <button data-testid="review-request-changes" type="button" disabled={sending} onClick={() => void decide("changes_requested")} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-red-200 text-sm font-medium text-red-700"><XCircle className="size-4" />{t("review.requestChanges")}</button>
                <button data-testid="review-approve" type="button" disabled={sending || !data.review.revision || loadedPreview !== data.review.revision} onClick={() => void decide("approved")} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-sm font-semibold text-primary-foreground disabled:opacity-50"><CheckCircle2 className="size-4" />{t("review.approve")}</button>
              </div>
            )}
            <ReceiptHistory review={data.review} compare={(base) => { setConfronto({ base }); setSlider(50); }} />
            {!confronto && ultimaVersione && ultimaVersione.thumbnailUrl && (
              <button
                type="button"
                data-testid="review-compare-open"
                onClick={() => { setConfronto({ base: ultimaVersione.thumbnailUrl! }); setSlider(50); }}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <SlidersHorizontal className="size-3.5" />{t("review.compare")}
              </button>
            )}
          </div>

          <div className="max-h-[48vh] space-y-3 overflow-auto p-4 sm:p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><MessageSquarePlus className="size-4" />{t("review.comments")} ({commentiRadice.length})</h3>
            {commentiRadice.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">{t("review.noComments")}</p> : commentiRadice.map((comment, index) => filone(comment, index))}
          </div>

          {data.role !== "viewer" && (
            <form onSubmit={(e) => { e.preventDefault(); void sendComment(); }} className="sticky bottom-0 space-y-2 border-t bg-card p-4 sm:p-5">
              {pin ? (
                <p className="flex items-center gap-1.5 text-xs font-medium text-marchio-testo"><MousePointerClick className="size-3.5" />{pin.w ? t("review.areaPlaced") : t("review.pinPlaced")}</p>
              ) : (
                <p className="text-xs text-muted-foreground">{strumento === "area" ? t("review.areaHint") : t("review.clickHint")}</p>
              )}
              <textarea data-testid="review-comment-input" value={text} onChange={(e) => setText(e.target.value)} maxLength={4000} rows={3} placeholder={t("review.commentPlaceholder")} className="w-full resize-none rounded-xl border p-3 text-sm" />
              <button data-testid="review-comment-send" disabled={sending || !name.trim() || !text.trim()} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-40">{sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}{t("review.send")}</button>
            </form>
          )}
        </aside>
      </div>
    </main>
  );
};
