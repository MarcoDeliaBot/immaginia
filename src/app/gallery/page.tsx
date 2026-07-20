"use client";

// ─────────────────────────────────────────────────────────────────────────────
// SOCIAL S1 — /gallery: galleria pubblica (stile Pinterest) dei design
// pubblicati dalla community. Pagina PUBBLICA (nessun login). È anche la
// vetrina SEO del prodotto. Slug neutro/inglese (prodotto mondiale, Marco
// 20/7); l'etichetta resta tradotta ("Esplora"/"Explore"). Il vecchio
// /esplora è reindirizzato qui (next.config). Carica da /api/social/explore.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Compass, Loader2, Sparkles } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { DesignGrid, PublicDesign } from "@/features/social/design-grid";
import { toggleLikeRequest } from "@/features/social/like";

export default function GalleryPage() {
  const { t } = useI18n();
  const [designs, setDesigns] = useState<PublicDesign[]>([]);
  const [page, setPage] = useState(1);
  const [nextPage, setNextPage] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (p: number) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/social/explore?page=${p}&limit=24`);
      const json = await res.json();
      const data: PublicDesign[] = json?.data ?? [];
      setDesigns((cur) => (p === 1 ? data : [...cur, ...data]));
      setNextPage(json?.nextPage ?? null);
      setPage(p);
    } catch {
      setNextPage(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(1);
  }, [load]);

  // mi piace: aggiornamento OTTIMISTA, poi riconciliato col conteggio vero
  const onToggleLike = useCallback(
    async (projectId: string, currentlyLiked: boolean) => {
      const bump = (liked: boolean, exact?: number) =>
        setDesigns((cur) =>
          cur.map((d) =>
            d.projectId === projectId
              ? {
                  ...d,
                  liked,
                  likeCount:
                    exact ??
                    Math.max(0, (d.likeCount ?? 0) + (liked ? 1 : -1)),
                }
              : d,
          ),
        );
      bump(!currentlyLiked); // ottimista
      try {
        const res = await toggleLikeRequest(projectId, currentlyLiked);
        bump(res.liked, res.likeCount);
      } catch (e: any) {
        bump(currentlyLiked); // revert
        toast.error(
          e?.status === 401 ? t("social.like.login") : t("social.like.failed"),
        );
      }
    },
    [t],
  );

  return (
    <div className="min-h-screen bg-slate-50">
      {/* header pubblico */}
      <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-semibold text-slate-800">
            <Sparkles className="size-5 text-primary" />
            immaginia
          </Link>
          <Link
            href="/dashboard"
            data-testid="open-app"
            className="h-9 px-4 rounded-full grad-magia text-white text-[14px] font-medium inline-flex items-center hover:brightness-105 transition"
          >
            {t("social.openApp")}
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-1">
          <span className="size-10 rounded-2xl bg-primary/10 text-primary grid place-items-center">
            <Compass className="size-5" />
          </span>
          <h1 className="text-[26px] font-bold text-slate-900">
            {t("social.explore.title")}
          </h1>
        </div>
        <p className="text-[15px] text-muted-foreground mb-7">
          {t("social.explore.subtitle")}
        </p>

        {loading && designs.length === 0 ? (
          <div className="flex items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="size-6 animate-spin" />
          </div>
        ) : designs.length === 0 ? (
          <div
            data-testid="explore-empty"
            className="flex flex-col items-center justify-center py-20 text-center gap-3"
          >
            <div className="size-20 rounded-3xl bg-gradient-to-br from-violet-100 to-fuchsia-100 grid place-items-center text-4xl rotate-3">
              🎨
            </div>
            <p className="text-[17px] font-semibold text-slate-800">
              {t("social.explore.empty")}
            </p>
            <p className="text-[14px] text-muted-foreground max-w-[360px]">
              {t("social.explore.emptyDesc")}
            </p>
            <Link
              href="/dashboard"
              className="mt-2 h-11 px-6 rounded-xl grad-magia text-white text-[14px] font-medium inline-flex items-center hover:brightness-105 transition"
            >
              {t("social.openApp")}
            </Link>
          </div>
        ) : (
          <>
            <DesignGrid designs={designs} showAuthor onToggleLike={onToggleLike} />
            {nextPage && (
              <div className="flex justify-center pt-6">
                <button
                  type="button"
                  data-testid="explore-more"
                  disabled={loading}
                  onClick={() => load(nextPage)}
                  className="h-10 px-6 rounded-xl border bg-white text-[14px] font-medium text-slate-700 hover:border-primary/40 transition inline-flex items-center gap-2 disabled:opacity-60"
                >
                  {loading && <Loader2 className="size-4 animate-spin" />}
                  {t("social.loadMore")}
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
