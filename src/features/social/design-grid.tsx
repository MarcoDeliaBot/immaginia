"use client";

// ─────────────────────────────────────────────────────────────────────────────
// SOCIAL S1 — griglia masonry (stile Pinterest) dei design pubblici, condivisa
// da /gallery e dal profilo /u/<handle>. Card con anteprima vera, titolo,
// autore (chip cliccabile → profilo) e cuore/contatore (S2 accenderà il like).
// Testi grandi e leggibili (regola permanente di Marco).
// ─────────────────────────────────────────────────────────────────────────────

import Link from "next/link";
import { Flame, Heart, Sparkles } from "lucide-react";
import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import {
  trackDesignImpression,
  trackProductEvent,
} from "@/lib/product-analytics";
import { enSocial } from "@/lib/i18n/en-social";
import { enGallery } from "@/lib/i18n/en-gallery";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enSocial);
// La griglia usa anche due stringhe della galleria, uscite da `en.ts` l'8/8:
// la registra perché compare anche fuori da `/gallery` — il gate lo pretende
// proprio per questo, e infatti l'ha trovato.
registraDizionarioExtra(enGallery);

export interface PublicDesign {
  id: string;
  projectId: string;
  title: string;
  thumbnailUrl?: string | null;
  width: number;
  height: number;
  likeCount?: number | null;
  liked?: boolean;
  useCount?: number | null;
  authorName?: string | null;
  authorHandle?: string | null;
  authorImage?: string | null;
  /** Classifica S4: mi piace ricevuti negli ultimi 7 giorni */
  weekLikes?: number | null;
  /** Hashtag S4 (dettaglio): tag dell'autore + se è il mio design */
  tags?: string[] | null;
  mine?: boolean;
  /**
   * Chi guarda ha fatto l'accesso. Lo dice il server insieme al disegno
   * (26/7): sulla pagina di dettaglio serve per sapere se offrire il modulo
   * della critica o l'invito ad entrare, e leggerlo dal client avrebbe
   * mostrato l'invito per un istante anche a chi era già dentro.
   */
  signedIn?: boolean;
  rankingVersion?: string;
  rankingPosition?: number;
  rankingScore?: number;
  feedRequestId?: string;
  experimentId?: string;
  rankingVariant?: string;
}

const rankMedal = (rank: number): string =>
  rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `#${rank}`;

const DesignCard = ({
  d,
  showAuthor,
  onToggleLike,
  rank,
  analyticsSource,
}: {
  d: PublicDesign;
  showAuthor?: boolean;
  onToggleLike?: (projectId: string, liked: boolean) => void;
  /** posizione in classifica (1-based); presente solo nella tab Classifica */
  rank?: number;
  analyticsSource?: string;
}) => {
  const { t } = useI18n();
  const cardRef = useRef<HTMLDivElement>(null);
  const ratio = d.width && d.height ? d.width / d.height : 3 / 4;
  const weekLikes = d.weekLikes ?? 0;
  const position = d.rankingPosition ?? rank;
  const rankingVersion =
    d.rankingVersion ?? (rank !== undefined ? "weekly-v1" : undefined);
  useEffect(() => {
    const node = cardRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || entry.intersectionRatio < 0.5) return;
        trackDesignImpression({
          name: "gallery_impression",
          entityType: "design",
          entityId: d.id,
          source: analyticsSource ?? "design-grid",
          rankingVersion,
          position,
          properties: {
            feedRequestId: d.feedRequestId ?? null,
            experimentId: d.experimentId ?? null,
            rankingVariant: d.rankingVariant ?? null,
          },
        });
        observer.disconnect();
      },
      { threshold: [0.5] },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [
    analyticsSource,
    d.feedRequestId,
    d.experimentId,
    d.id,
    d.rankingVariant,
    position,
    rankingVersion,
  ]);

  const trackOpen = () =>
    trackProductEvent({
      name: "design_open",
      entityType: "design",
      entityId: d.id,
      source: analyticsSource ?? "design-grid",
      rankingVersion,
      position,
      properties: {
        feedRequestId: d.feedRequestId ?? null,
        experimentId: d.experimentId ?? null,
        rankingVariant: d.rankingVariant ?? null,
      },
    });

  return (
    <div
      ref={cardRef}
      data-testid="public-design"
      className="relative mb-3 break-inside-avoid rounded-2xl border bg-card overflow-hidden shadow-sm hover:shadow-md transition-shadow sm:mb-4"
    >
      {rank !== undefined && (
        <span
          data-testid="rank-badge"
          className={cn(
            "absolute top-2 left-2 z-10 inline-flex items-center justify-center min-w-8 h-8 px-2 rounded-full text-[15px] font-bold shadow-sm",
            rank <= 3
              ? "bg-card/95 backdrop-blur"
              : "bg-palcoscenico/80 text-primary-foreground text-[13px] tabular-nums backdrop-blur",
          )}
          title={t("gallery.leaderboard.rank", { n: rank })}
        >
          {rankMedal(rank)}
        </span>
      )}
      {rank !== undefined && weekLikes > 0 && (
        <span
          data-testid="week-likes"
          className="absolute top-2 right-2 z-10 inline-flex items-center gap-1 h-7 px-2 rounded-full bg-red-500/95 text-primary-foreground text-min font-semibold shadow-sm backdrop-blur"
          title={t("gallery.leaderboard.week", { n: weekLikes })}
        >
          <Flame className="size-3.5" /> {weekLikes}
        </span>
      )}
      <Link
        href={`/d/${d.id}`}
        data-testid="design-open"
        onClick={trackOpen}
        className="block w-full bg-muted flex items-center justify-center overflow-hidden"
      >
        {d.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={d.thumbnailUrl}
            alt={d.title}
            loading="lazy"
            className="w-full object-cover"
            style={{ aspectRatio: `${ratio}` }}
          />
        ) : (
          <div
            className="w-full bg-gradient-to-br from-violet-50 to-fuchsia-50 flex flex-col items-center justify-center gap-1 text-violet-300"
            style={{ aspectRatio: `${ratio}` }}
          >
            <Sparkles className="size-6" />
            <span className="text-[13px] font-medium">
              {d.width} × {d.height}
            </span>
          </div>
        )}
      </Link>
      <div className="p-3 space-y-2">
        <Link href={`/d/${d.id}`}>
          <p
            onClick={trackOpen}
            className="text-[14px] font-medium text-foreground truncate hover:text-marchio-testo transition"
            title={d.title}
          >
            {d.title}
          </p>
        </Link>
        <div className="flex items-center justify-between gap-2">
          {showAuthor && d.authorHandle ? (
            <Link
              href={`/u/${d.authorHandle}`}
              data-testid="design-author"
              className="flex items-center gap-2 min-w-0 group"
            >
              {d.authorImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={d.authorImage}
                  alt=""
                  className="size-6 rounded-full object-cover shrink-0"
                />
              ) : (
                <span className="size-6 rounded-full bg-primary/15 text-marchio-testo text-[11px] font-semibold grid place-items-center shrink-0">
                  {(d.authorName ?? d.authorHandle ?? "?").slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="text-[13px] text-muted-foreground truncate group-hover:text-marchio-testo transition">
                @{d.authorHandle}
              </span>
            </Link>
          ) : (
            <span />
          )}
          {onToggleLike ? (
            <button
              type="button"
              data-testid="like-btn"
              data-liked={d.liked ? "1" : "0"}
              onClick={() => onToggleLike(d.projectId, !!d.liked)}
              className="inline-flex items-center gap-1 text-[13px] shrink-0 rounded-full px-1.5 py-0.5 -mr-1 hover:bg-red-50 transition group/like"
              aria-label={t("social.like")}
            >
              <Heart
                className={cn(
                  "size-4 transition",
                  d.liked
                    ? "fill-red-500 text-red-500"
                    : "text-muted-foreground group-hover/like:text-red-400",
                )}
              />
              <span
                className={cn(
                  "tabular-nums",
                  d.liked ? "text-red-500 font-medium" : "text-muted-foreground",
                )}
              >
                {d.likeCount ?? 0}
              </span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 text-[13px] text-muted-foreground shrink-0">
              <Heart className="size-3.5" /> {d.likeCount ?? 0}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export const DesignGrid = ({
  designs,
  showAuthor,
  onToggleLike,
  ranked,
  analyticsSource,
}: {
  designs: PublicDesign[];
  showAuthor?: boolean;
  onToggleLike?: (projectId: string, liked: boolean) => void;
  /** Classifica: mostra il numero di posizione su ogni card (ordine array) */
  ranked?: boolean;
  analyticsSource?: string;
}) => {
  return (
    <div
      data-testid="design-grid"
      className="columns-1 gap-3 min-[360px]:columns-2 sm:columns-3 sm:gap-4 lg:columns-4 [column-fill:_balance]"
    >
      {designs.map((d, i) => (
        <DesignCard
          key={d.id}
          d={d}
          showAuthor={showAuthor}
          onToggleLike={onToggleLike}
          rank={ranked ? i + 1 : undefined}
          analyticsSource={analyticsSource}
        />
      ))}
    </div>
  );
};
