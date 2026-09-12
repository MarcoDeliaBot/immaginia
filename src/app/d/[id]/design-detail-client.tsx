"use client";

// ─────────────────────────────────────────────────────────────────────────────
// SOCIAL S3 — /d/<id>: dettaglio di un design pubblico. Anteprima GRANDE,
// autore, "mi piace", contatore "usato N volte" e il bottone chiave del social:
// "USA COME MODELLO" (apre il design come base nel TUO editor). Pagina pubblica
// (vetrina SEO / link condivisibile). Il "usa come modello" richiede login.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Bookmark, Flag, Heart, Loader2, Plus, Sparkles, Wand2, Copy, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { PublicDesign } from "@/features/social/design-grid";
import { toggleLikeRequest } from "@/features/social/like";
import { createFromDesign } from "@/features/social/use-template";
import { CommentsSection } from "@/features/social/comments-section";
import { CritiqueSection } from "@/features/social/critique-section";
import {
  Collection,
  fetchCollections,
  createCollection,
  addToCollection,
  removeFromCollection,
} from "@/features/social/collections";
import { cleanTag, saveTags } from "@/features/social/tags";
import { ReportDialog } from "@/features/social/report-dialog";
import { enSocial } from "@/lib/i18n/en-social";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enMessaggi } from "@/lib/i18n/en-messaggi";

// Voce 32 (lettera 263): chi le mostra le registra — fuori dal pacchetto iniziale.
registraDizionarioExtra(enMessaggi);

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enSocial);

export function DesignDetailClient({
  params,
}: {
  params: { id: string };
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [state, setState] = useState<"loading" | "ok" | "notfound">("loading");
  const [design, setDesign] = useState<PublicDesign | null>(null);
  const [using, setUsing] = useState(false);
  // S4 — hashtag (l'autore li modifica dal proprio dettaglio)
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  // S4 — Salva nelle raccolte (alla Pinterest)
  const [saveOpen, setSaveOpen] = useState(false);
  const [cols, setCols] = useState<Collection[]>([]);
  const [newName, setNewName] = useState("");
  const [savingNew, setSavingNew] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const saved = cols.some((x) => x.has);

  const loadCols = useCallback(async () => {
    try {
      setCols(await fetchCollections(params.id));
    } catch {
      /* sloggato: nessun segnalibro acceso, il click inviterà ad accedere */
    }
  }, [params.id]);

  useEffect(() => {
    loadCols();
  }, [loadCols]);

  const onToggleSave = useCallback(
    async (col: Collection) => {
      // ottimistico
      setCols((cur) =>
        cur.map((x) =>
          x.id === col.id
            ? { ...x, has: !col.has, itemCount: Math.max(0, x.itemCount + (col.has ? -1 : 1)) }
            : x,
        ),
      );
      try {
        if (col.has) {
          await removeFromCollection(col.id, params.id);
          toast.success(t("social.removed.toast", { name: col.name }));
        } else {
          await addToCollection(col.id, params.id);
          toast.success(t("social.saved.toast", { name: col.name }));
        }
      } catch (e: any) {
        setCols((cur) => cur.map((x) => (x.id === col.id ? col : x)));
        if (e?.status === 401) {
          toast.error(t("social.save.login"));
          router.push("/sign-in");
        } else {
          toast.error(t("social.save.failed"));
        }
      }
    },
    [params.id, router, t],
  );

  const onCreateAndSave = useCallback(async () => {
    const name = newName.trim();
    if (!name || savingNew) return;
    setSavingNew(true);
    try {
      const col = await createCollection(name);
      await addToCollection(col.id, params.id);
      setNewName("");
      toast.success(t("social.saved.toast", { name }));
      await loadCols();
    } catch (e: any) {
      if (e?.status === 401) {
        toast.error(t("social.save.login"));
        router.push("/sign-in");
      } else {
        toast.error(t("social.save.failed"));
      }
    } finally {
      setSavingNew(false);
    }
  }, [newName, savingNew, params.id, loadCols, router, t]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`/api/social/design/${encodeURIComponent(params.id)}`);
        if (!alive) return;
        if (res.status === 404) return setState("notfound");
        const json = await res.json();
        if (!json?.design) return setState("notfound");
        setDesign(json.design);
        setTags(Array.isArray(json.design.tags) ? json.design.tags : []);
        setState("ok");
      } catch {
        if (alive) setState("notfound");
      }
    })();
    return () => {
      alive = false;
    };
  }, [params.id]);

  const onLike = useCallback(async () => {
    if (!design) return;
    const was = !!design.liked;
    setDesign((d) =>
      d ? { ...d, liked: !was, likeCount: Math.max(0, (d.likeCount ?? 0) + (was ? -1 : 1)) } : d,
    );
    try {
      const res = await toggleLikeRequest(design.projectId, was, {
        source: "design-detail",
        rankingVersion: design.rankingVersion,
        position: design.rankingPosition,
      });
      setDesign((d) => (d ? { ...d, liked: res.liked, likeCount: res.likeCount } : d));
    } catch (e: any) {
      setDesign((d) =>
        d ? { ...d, liked: was, likeCount: Math.max(0, (d.likeCount ?? 0) + (was ? 1 : -1)) } : d,
      );
      toast.error(e?.status === 401 ? t("social.like.login") : t("social.like.failed"));
    }
  }, [design, t]);

  // hashtag: aggiungi/rimuovi (solo l'autore) → salva sul server, ottimistico
  const persistTags = useCallback(
    async (next: string[], prev: string[]) => {
      setTags(next);
      try {
        const saved = await saveTags(params.id, next);
        setTags(saved);
      } catch (e: any) {
        setTags(prev);
        toast.error(e?.status === 401 ? t("social.save.login") : t("social.save.failed"));
      }
    },
    [params.id, t],
  );

  const addTag = useCallback(
    (raw: string) => {
      const tg = cleanTag(raw);
      setTagInput("");
      if (!tg || tags.includes(tg) || tags.length >= 10) return;
      void persistTags([...tags, tg], tags);
    },
    [tags, persistTags],
  );

  const removeTag = useCallback(
    (tg: string) => void persistTags(tags.filter((x) => x !== tg), tags),
    [tags, persistTags],
  );

  const onUse = useCallback(async () => {
    if (!design || using) return;
    setUsing(true);
    try {
      const res = await createFromDesign(design.id);
      router.push(`/editor/${res.projectId}`);
    } catch (e: any) {
      setUsing(false);
      if (e?.status === 401) {
        toast.error(t("social.use.login"));
        router.push("/sign-in");
      } else {
        toast.error(t("social.use.failed"));
      }
    }
  }, [design, using, router, t]);

  return (
    <div className="min-h-[100dvh] overflow-x-clip bg-muted">
      <header className="sticky top-0 z-10 bg-card/90 backdrop-blur border-b">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between">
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

      <main className="max-w-5xl mx-auto min-w-0 px-3 py-5 sm:px-4 sm:py-8">
        {state === "loading" && (
          <div className="flex items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="size-6 animate-spin" />
          </div>
        )}

        {state === "notfound" && (
          <div data-testid="design-notfound" className="flex flex-col items-center justify-center py-24 text-center gap-3">
            <div className="size-20 rounded-3xl bg-muted grid place-items-center text-4xl">🔍</div>
            <p className="text-[17px] font-semibold text-foreground">{t("social.design.notFound")}</p>
            <Link href="/gallery" className="mt-2 h-10 px-5 rounded-xl border bg-card text-[14px] font-medium hover:border-primary/40 transition">
              {t("social.explore.title")}
            </Link>
          </div>
        )}

        {state === "ok" && design && (
          <>
          <div className="grid min-w-0 gap-5 items-start sm:gap-8 md:grid-cols-2">
            {/* anteprima grande */}
            <div className="rounded-2xl border bg-card overflow-hidden shadow-sm">
              {design.thumbnailUrl ? (
// eslint-disable-next-line @next/next/no-img-element
                <img src={design.thumbnailUrl} alt={design.title} className="w-full object-contain" style={{ aspectRatio: `${design.width}/${design.height}` }} />
              ) : (
                <div className="w-full bg-gradient-to-br from-violet-50 to-fuchsia-50 flex items-center justify-center text-violet-300" style={{ aspectRatio: `${design.width}/${design.height}` }}>
                  <Sparkles className="size-10" />
                </div>
              )}
            </div>

            {/* info + azioni */}
            <div className="space-y-5 md:pt-2">
              <h1 className="text-[24px] font-bold text-foreground leading-tight" data-testid="design-title">
                {design.title}
              </h1>

              {design.authorHandle && (
                <Link href={`/u/${design.authorHandle}`} className="inline-flex items-center gap-2 group">
                  {design.authorImage ? (
// eslint-disable-next-line @next/next/no-img-element
                    <img src={design.authorImage} alt="" className="size-8 rounded-full object-cover" />
                  ) : (
                    <span className="size-8 rounded-full bg-primary/15 text-marchio-testo text-[13px] font-semibold grid place-items-center">
                      {(design.authorName ?? design.authorHandle).slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="text-[14px] text-muted-foreground group-hover:text-marchio-testo transition">
                    {design.authorName ?? `@${design.authorHandle}`}
                  </span>
                </Link>
              )}

              {/* HASHTAG (S4): chip cliccabili → ricerca; l'autore li modifica */}
              {(tags.length > 0 || design.mine) && (
                <div className="space-y-2" data-testid="tags-section">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {tags.map((tg) => (
                      <span key={tg} data-testid="tag-chip" className="inline-flex items-center rounded-full bg-primary/10 text-marchio-testo text-min font-medium h-7 pl-2.5 pr-1 gap-0.5">
                        <Link href={`/gallery?tag=${encodeURIComponent(tg)}`} className="hover:underline">
                          #{tg}
                        </Link>
                        {design.mine && (
                          <button
                            type="button"
                            data-testid={`tag-remove-${tg}`}
                            onClick={() => removeTag(tg)}
                            aria-label={`x ${tg}`}
                            className="size-5 rounded-full grid place-items-center hover:bg-primary/20 transition"
                          >
                            <X className="size-3" />
                          </button>
                        )}
                      </span>
                    ))}
                    {tags.length === 0 && !design.mine && null}
                  </div>
                  {design.mine && tags.length < 10 && (
                    <input
                      data-testid="tag-input"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === ",") {
                          e.preventDefault();
                          addTag(tagInput);
                        }
                      }}
                      onBlur={() => tagInput.trim() && addTag(tagInput)}
                      placeholder={t("tags.add")}
                      className="h-8 w-full max-w-xs px-3 rounded-lg border text-min outline-none focus:border-primary/50 transition"
                    />
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px] text-muted-foreground">
                <button
                  type="button"
                  data-testid="detail-like"
                  data-liked={design.liked ? "1" : "0"}
                  onClick={onLike}
                  className="inline-flex items-center gap-1.5 hover:text-red-500 transition"
                >
                  <Heart className={cn("size-5", design.liked && "fill-red-500 text-red-500")} />
                  <span className={cn("tabular-nums", design.liked && "text-red-500 font-medium")}>
                    {design.likeCount ?? 0}
                  </span>
                </button>
                <span className="inline-flex items-center gap-1.5" data-testid="use-count">
                  <Copy className="size-4" /> {t("social.usedTimes", { n: design.useCount ?? 0 })}
                </span>
                <span className="text-muted-foreground">{design.width} × {design.height}</span>
              </div>

              {/* IL bottone del social: usa come modello */}
              <button
                type="button"
                data-testid="use-template"
                disabled={using}
                onClick={onUse}
                className="w-full h-12 rounded-xl grad-magia text-primary-foreground text-[15px] font-semibold inline-flex items-center justify-center gap-2 hover:brightness-105 shadow-sm transition disabled:opacity-70"
              >
                {using ? <Loader2 className="size-5 animate-spin" /> : <Wand2 className="size-5" />}
                {t("social.use")}
              </button>
              <p className="text-[13px] text-muted-foreground -mt-2">
                {t("social.use.desc")}
              </p>

              {!design.mine && (
                <button
                  type="button"
                  data-testid="report-design"
                  onClick={() => setReportOpen(true)}
                  className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-red-600"
                >
                  <Flag className="size-3.5" /> {t("social.safety.reportDesign")}
                </button>
              )}

              {/* S4 — Salva nelle raccolte */}
              <button
                type="button"
                data-testid="save-btn"
                data-saved={saved ? "1" : "0"}
                onClick={() => setSaveOpen((v) => !v)}
                className="w-full h-11 rounded-xl border bg-card text-nota font-medium inline-flex items-center justify-center gap-2 text-foreground hover:border-primary/50 hover:bg-muted transition"
              >
                <Bookmark className={cn("size-4", saved && "fill-primary text-marchio-testo")} />
                {t("social.save")}
              </button>
              {saveOpen && (
                <div data-testid="save-panel" className="rounded-xl border bg-card p-3 space-y-1.5">
                  <p className="text-[13px] font-semibold text-foreground px-1 pb-1">
                    {t("social.save.title")}
                  </p>
                  {cols.map((col) => (
                    <button
                      key={col.id}
                      type="button"
                      data-testid={`save-col-${col.id}`}
                      onClick={() => onToggleSave(col)}
                      className="w-full h-10 px-3 rounded-lg text-left text-[14px] inline-flex items-center gap-2 hover:bg-muted transition"
                    >
                      <Bookmark className={cn("size-4 shrink-0", col.has ? "fill-primary text-marchio-testo" : "text-muted-foreground")} />
                      <span className="flex-1 truncate">{col.name}</span>
                      <span className="text-[12px] text-muted-foreground tabular-nums">{col.itemCount}</span>
                    </button>
                  ))}
                  <div className="flex items-center gap-2 pt-1.5">
                    <input
                      data-testid="save-new-input"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder={t("social.save.new")}
                      maxLength={60}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") onCreateAndSave();
                      }}
                      className="flex-1 h-10 px-3 rounded-lg border text-[14px] outline-none focus:border-primary/50 transition"
                    />
                    <button
                      type="button"
                      data-testid="save-create"
                      disabled={savingNew || !newName.trim()}
                      onClick={onCreateAndSave}
                      className="h-10 px-3.5 rounded-lg grad-magia text-primary-foreground text-min font-medium inline-flex items-center gap-1 hover:brightness-105 transition disabled:opacity-50"
                    >
                      {savingNew ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                      {t("social.save.create")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* commenti (Fase S3) */}
          <CommentsSection designId={design.id} />

          {/* «Chiedo una critica» (26/7): la critica va chiesta DOVE il lavoro
              si guarda, non solo elencata dopo su /reputazione. `design.mine`
              dice se sei l'autore: a te il modulo non serve. */}
          <CritiqueSection
            designId={design.id}
            isOwner={!!design.mine}
            isLoggedIn={!!design.signedIn}
          />
          </>
        )}
      </main>
      <ReportDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="design"
        targetId={params.id}
      />
    </div>
  );
}
