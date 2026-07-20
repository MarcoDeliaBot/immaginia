"use client";

// ─────────────────────────────────────────────────────────────────────────────
// SOCIAL S1+S2 — /gallery: galleria pubblica a TAB.
//   • Esplora  — i design più recenti (pubblico)          → /explore?sort=recent
//   • Seguiti  — le novità di chi segui (login)           → /feed/following
//   • Scopri   — i più amati dalla community (pubblico)    → /explore?sort=popular
// Slug neutro/inglese (Marco 20/7); etichette tradotte. Il vecchio /esplora è
// reindirizzato qui (next.config).
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Compass, Flame, Loader2, Sparkles, Trophy, Users } from "lucide-react";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { DesignGrid, PublicDesign } from "@/features/social/design-grid";
import { toggleLikeRequest } from "@/features/social/like";

type Tab = "esplora" | "seguiti" | "scopri" | "classifica";

export default function GalleryPage() {
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>("esplora");
  const [designs, setDesigns] = useState<PublicDesign[]>([]);
  const [nextPage, setNextPage] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [needLogin, setNeedLogin] = useState(false);

  const urlFor = (tb: Tab, p: number) => {
    if (tb === "seguiti") return `/api/social/feed/following?page=${p}&limit=24`;
    if (tb === "classifica") return `/api/social/leaderboard?page=${p}&limit=24`;
    return `/api/social/explore?sort=${tb === "scopri" ? "popular" : "recent"}&page=${p}&limit=24`;
  };

  const load = useCallback(async (tb: Tab, p: number) => {
    setLoading(true);
    if (p === 1) setNeedLogin(false);
    try {
      const res = await fetch(urlFor(tb, p));
      if (res.status === 401) {
        setNeedLogin(true);
        setDesigns([]);
        setNextPage(null);
        return;
      }
      const json = await res.json();
      const data: PublicDesign[] = json?.data ?? [];
      setDesigns((cur) => (p === 1 ? data : [...cur, ...data]));
      setNextPage(json?.nextPage ?? null);
    } catch {
      setNextPage(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // cambio tab → azzera e ricarica
  useEffect(() => {
    setDesigns([]);
    setNextPage(null);
    load(tab, 1);
  }, [tab, load]);

  const onToggleLike = useCallback(
    async (projectId: string, currentlyLiked: boolean) => {
      const bump = (liked: boolean, exact?: number) =>
        setDesigns((cur) =>
          cur.map((d) =>
            d.projectId === projectId
              ? {
                  ...d,
                  liked,
                  likeCount: exact ?? Math.max(0, (d.likeCount ?? 0) + (liked ? 1 : -1)),
                }
              : d,
          ),
        );
      bump(!currentlyLiked);
      try {
        const res = await toggleLikeRequest(projectId, currentlyLiked);
        bump(res.liked, res.likeCount);
      } catch (e: any) {
        bump(currentlyLiked);
        toast.error(
          e?.status === 401 ? t("social.like.login") : t("social.like.failed"),
        );
      }
    },
    [t],
  );

  const TABS: { id: Tab; icon: typeof Compass; label: string; subtitle: string }[] = [
    { id: "esplora", icon: Compass, label: t("social.explore.title"), subtitle: t("social.explore.subtitle") },
    { id: "classifica", icon: Trophy, label: t("gallery.leaderboard"), subtitle: t("gallery.leaderboard.subtitle") },
    { id: "seguiti", icon: Users, label: t("gallery.following"), subtitle: t("gallery.following.subtitle") },
    { id: "scopri", icon: Flame, label: t("gallery.discover"), subtitle: t("gallery.discover.subtitle") },
  ];
  const current = TABS.find((x) => x.id === tab)!;

  return (
    <div className="min-h-screen bg-slate-50">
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

      <main className="max-w-6xl mx-auto px-4 py-7">
        {/* barra dei tab */}
        <div className="flex items-center gap-2 mb-2" data-testid="gallery-tabs">
          {TABS.map((x) => (
            <button
              key={x.id}
              type="button"
              data-testid={`tab-${x.id}`}
              onClick={() => setTab(x.id)}
              className={cn(
                "h-10 px-4 rounded-full text-[14px] font-medium inline-flex items-center gap-2 transition",
                tab === x.id
                  ? "grad-magia text-white shadow-sm"
                  : "bg-white border text-slate-600 hover:text-foreground hover:border-primary/40",
              )}
            >
              <x.icon className="size-4" />
              {x.label}
            </button>
          ))}
        </div>
        <p className="text-[14.5px] text-muted-foreground mb-6 ml-1">
          {current.subtitle}
        </p>

        {loading && designs.length === 0 ? (
          <div className="flex items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="size-6 animate-spin" />
          </div>
        ) : needLogin ? (
          <div
            data-testid="feed-needlogin"
            className="flex flex-col items-center justify-center py-20 text-center gap-3"
          >
            <div className="size-20 rounded-3xl bg-gradient-to-br from-violet-100 to-fuchsia-100 grid place-items-center text-4xl">
              🔒
            </div>
            <p className="text-[17px] font-semibold text-slate-800">
              {t("gallery.following.login")}
            </p>
            <Link
              href="/sign-in"
              className="mt-2 h-11 px-6 rounded-xl grad-magia text-white text-[14px] font-medium inline-flex items-center hover:brightness-105 transition"
            >
              {t("gallery.signin")}
            </Link>
          </div>
        ) : designs.length === 0 ? (
          <div
            data-testid="feed-empty"
            className="flex flex-col items-center justify-center py-20 text-center gap-3"
          >
            <div className="size-20 rounded-3xl bg-gradient-to-br from-violet-100 to-fuchsia-100 grid place-items-center text-4xl rotate-3">
              {tab === "seguiti" ? "👥" : "🎨"}
            </div>
            <p className="text-[17px] font-semibold text-slate-800">
              {tab === "seguiti" ? t("gallery.following.empty") : t("social.explore.empty")}
            </p>
            <p className="text-[14px] text-muted-foreground max-w-[380px]">
              {tab === "seguiti" ? t("gallery.following.emptyDesc") : t("social.explore.emptyDesc")}
            </p>
            {tab === "seguiti" ? (
              <button
                type="button"
                onClick={() => setTab("esplora")}
                className="mt-2 h-11 px-6 rounded-xl grad-magia text-white text-[14px] font-medium inline-flex items-center gap-2 hover:brightness-105 transition"
              >
                <Compass className="size-4" /> {t("social.explore.title")}
              </button>
            ) : (
              <Link
                href="/dashboard"
                className="mt-2 h-11 px-6 rounded-xl grad-magia text-white text-[14px] font-medium inline-flex items-center hover:brightness-105 transition"
              >
                {t("social.openApp")}
              </Link>
            )}
          </div>
        ) : (
          <>
            <DesignGrid designs={designs} showAuthor onToggleLike={onToggleLike} ranked={tab === "classifica"} />
            {nextPage && (
              <div className="flex justify-center pt-6">
                <button
                  type="button"
                  data-testid="feed-more"
                  disabled={loading}
                  onClick={() => load(tab, nextPage)}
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
