"use client";

// ─────────────────────────────────────────────────────────────────────────────
// SOCIAL S1 — /u/<handle>: profilo PUBBLICO (nessun login). Avatar, nome,
// @handle, bio, paese, sito e link social + griglia dei design pubblicati.
// Mostra SOLO i campi pensati per essere pubblici (mai data di nascita/gender).
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Globe, Link2, Loader2, Mail, MapPin, Sparkles, UserPlus, UserCheck } from "lucide-react";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { DesignGrid, PublicDesign } from "@/features/social/design-grid";
import { toggleLikeRequest } from "@/features/social/like";
import { toggleFollowRequest } from "@/features/social/follow";

interface Profile {
  name?: string | null;
  image?: string | null;
  handle: string;
  bio?: string | null;
  country?: string | null;
  website?: string | null;
  publicEmail?: string | null;
  links?: string[];
  followerCount?: number;
  followingCount?: number;
  isFollowing?: boolean;
  isSelf?: boolean;
}

const countryName = (code?: string | null, lang?: string) => {
  if (!code) return null;
  try {
    return (
      new Intl.DisplayNames([lang || "en"], { type: "region" }).of(code) ?? code
    );
  } catch {
    return code;
  }
};

const hostOf = (url: string) => {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
};

export default function ProfilePage({
  params,
}: {
  params: { handle: string };
}) {
  const { t, lang } = useI18n();
  const [state, setState] = useState<"loading" | "ok" | "notfound">("loading");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [designs, setDesigns] = useState<PublicDesign[]>([]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(
          `/api/social/profile/${encodeURIComponent(params.handle)}`,
        );
        if (!alive) return;
        if (res.status === 404) {
          setState("notfound");
          return;
        }
        const json = await res.json();
        if (!json?.profile) {
          setState("notfound");
          return;
        }
        setProfile(json.profile);
        setDesigns(json.designs ?? []);
        setState("ok");
      } catch {
        if (alive) setState("notfound");
      }
    })();
    return () => {
      alive = false;
    };
  }, [params.handle]);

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
                    exact ?? Math.max(0, (d.likeCount ?? 0) + (liked ? 1 : -1)),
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

  // segui / smetti di seguire — ottimista, con revert su errore
  const onToggleFollow = useCallback(async () => {
    if (!profile) return;
    const was = !!profile.isFollowing;
    setProfile((p) =>
      p
        ? {
            ...p,
            isFollowing: !was,
            followerCount: Math.max(0, (p.followerCount ?? 0) + (was ? -1 : 1)),
          }
        : p,
    );
    try {
      const res = await toggleFollowRequest(profile.handle, was);
      setProfile((p) =>
        p ? { ...p, isFollowing: res.following, followerCount: res.followerCount } : p,
      );
    } catch (e: any) {
      setProfile((p) =>
        p
          ? {
              ...p,
              isFollowing: was,
              followerCount: Math.max(0, (p.followerCount ?? 0) + (was ? 1 : -1)),
            }
          : p,
      );
      toast.error(
        e?.status === 401 ? t("social.follow.login") : t("social.follow.failed"),
      );
    }
  }, [profile, t]);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-semibold text-slate-800">
            <Sparkles className="size-5 text-primary" />
            immaginia
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/gallery" className="text-[14px] text-muted-foreground hover:text-foreground transition">
              {t("social.explore.title")}
            </Link>
            <Link
              href="/dashboard"
              className="h-9 px-4 rounded-full grad-magia text-white text-[14px] font-medium inline-flex items-center hover:brightness-105 transition"
            >
              {t("social.openApp")}
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {state === "loading" && (
          <div className="flex items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="size-6 animate-spin" />
          </div>
        )}

        {state === "notfound" && (
          <div
            data-testid="profile-notfound"
            className="flex flex-col items-center justify-center py-24 text-center gap-3"
          >
            <div className="size-20 rounded-3xl bg-slate-100 grid place-items-center text-4xl">
              🔍
            </div>
            <p className="text-[17px] font-semibold text-slate-800">
              {t("social.profile.notFound")}
            </p>
            <p className="text-[14px] text-muted-foreground">
              {t("social.profile.notFoundDesc")}
            </p>
            <Link
              href="/gallery"
              className="mt-2 h-10 px-5 rounded-xl border bg-white text-[14px] font-medium hover:border-primary/40 transition"
            >
              {t("social.explore.title")}
            </Link>
          </div>
        )}

        {state === "ok" && profile && (
          <>
            {/* intestazione profilo */}
            <div
              data-testid="profile-header"
              className="flex flex-col sm:flex-row sm:items-center gap-5 mb-8"
            >
              {profile.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.image}
                  alt={profile.name ?? profile.handle}
                  className="size-24 rounded-full object-cover ring-4 ring-white shadow-md shrink-0"
                />
              ) : (
                <span className="size-24 rounded-full bg-primary/15 text-primary text-3xl font-bold grid place-items-center ring-4 ring-white shadow-md shrink-0">
                  {(profile.name ?? profile.handle).slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="min-w-0 space-y-1.5">
                {profile.name && (
                  <h1 className="text-[24px] font-bold text-slate-900 leading-tight">
                    {profile.name}
                  </h1>
                )}
                <p className="text-[15px] text-primary font-medium" data-testid="profile-handle">
                  @{profile.handle}
                </p>
                <div className="flex items-center gap-4 text-[13.5px] text-slate-600">
                  <span data-testid="follower-count">
                    <b className="text-slate-900">{profile.followerCount ?? 0}</b>{" "}
                    {t("social.followers")}
                  </span>
                  <span>
                    <b className="text-slate-900">{profile.followingCount ?? 0}</b>{" "}
                    {t("social.follows")}
                  </span>
                </div>
                {profile.bio && (
                  <p className="text-[14.5px] text-slate-600 leading-relaxed max-w-[540px]">
                    {profile.bio}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[13.5px] text-muted-foreground">
                  {profile.country && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5" /> {countryName(profile.country, lang)}
                    </span>
                  )}
                  {profile.website && (
                    <a
                      href={profile.website}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="inline-flex items-center gap-1 hover:text-primary transition"
                    >
                      <Globe className="size-3.5" /> {hostOf(profile.website)}
                    </a>
                  )}
                  {profile.publicEmail && (
                    <a
                      href={`mailto:${profile.publicEmail}`}
                      className="inline-flex items-center gap-1 hover:text-primary transition"
                    >
                      <Mail className="size-3.5" /> {profile.publicEmail}
                    </a>
                  )}
                  {(profile.links ?? []).map((l) => (
                    <a
                      key={l}
                      href={l}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="inline-flex items-center gap-1 hover:text-primary transition"
                    >
                      <Link2 className="size-3.5" /> {hostOf(l)}
                    </a>
                  ))}
                </div>
              </div>
              {/* Segui (nascosto sul proprio profilo) — Marco S2 */}
              {!profile.isSelf && (
                <button
                  type="button"
                  data-testid="follow-btn"
                  data-following={profile.isFollowing ? "1" : "0"}
                  onClick={onToggleFollow}
                  className={cn(
                    "sm:ml-auto sm:self-start h-10 px-5 rounded-full text-[14px] font-medium inline-flex items-center gap-2 transition shrink-0",
                    profile.isFollowing
                      ? "border bg-white text-slate-700 hover:border-red-300 hover:text-red-600"
                      : "grad-magia text-white hover:brightness-105 shadow-sm",
                  )}
                >
                  {profile.isFollowing ? (
                    <>
                      <UserCheck className="size-4" /> {t("social.following")}
                    </>
                  ) : (
                    <>
                      <UserPlus className="size-4" /> {t("social.follow")}
                    </>
                  )}
                </button>
              )}
            </div>

            {/* design pubblicati */}
            <h2 className="text-[16px] font-semibold text-slate-800 mb-4">
              {t("social.profile.designs")}
            </h2>
            {designs.length === 0 ? (
              <div
                data-testid="profile-empty"
                className="flex flex-col items-center justify-center py-16 text-center gap-2 text-muted-foreground"
              >
                <div className="size-16 rounded-2xl bg-slate-100 grid place-items-center text-3xl">
                  🖼️
                </div>
                <p className="text-[15px] font-medium text-slate-700">
                  {t("social.profile.empty")}
                </p>
              </div>
            ) : (
              <DesignGrid designs={designs} onToggleLike={onToggleLike} />
            )}
          </>
        )}
      </main>
    </div>
  );
}
