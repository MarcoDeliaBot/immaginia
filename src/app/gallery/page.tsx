"use client";

// ─────────────────────────────────────────────────────────────────────────────
// SOCIAL S1+S2 — /gallery: galleria pubblica a TAB.
//   • Esplora  — i design più recenti (pubblico)          → /explore?sort=recent
//   • Seguiti  — le novità di chi segui (login)           → /feed/following
//   • Scopri   — i migliori secondo MUSA (pubblico)        → /explore?sort=quality
// Nota (27/7): «Scopri» chiedeva `sort=popular`, cioè i soli cuori. Da MUSA V2
// chiede `sort=quality` — ranking multi-obiettivo. Questa riga era rimasta a
// `popular` e raccontava una cosa che il codice sotto non fa più: il commento
// che descrive una chiamata va cambiato insieme alla chiamata.
// Slug neutro/inglese (Marco 20/7); etichette tradotte. Il vecchio /esplora è
// reindirizzato qui (next.config).
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useState, useCallback, useRef } from "react";
import { Briciole } from "@/components/briciole";
import Link from "next/link";
import { toast } from "sonner";
import { Bookmark, Compass, Flame, Loader2, Search, Sparkles, Trophy, Users, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { DesignGrid, PublicDesign } from "@/features/social/design-grid";
import { toggleLikeRequest } from "@/features/social/like";
import { SavedView } from "@/features/social/saved-view";
import { enSocial } from "@/lib/i18n/en-social";
import { enGallery } from "@/lib/i18n/en-gallery";
import {

  accodaRisposta,
  apriRichiesta,
  azzeraSeCambiata,
  chiaveScorsa,
  scorsaIniziale,
  urlScorsa,
  type StatoScorsa,
} from "@/features/social/scorsa-galleria";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enDashboard } from "@/lib/i18n/en-dashboard";

// Voce 32 (lettera 263): chi le mostra le registra — fuori dal pacchetto iniziale.
registraDizionarioExtra(enDashboard);

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enSocial);
// Le stringhe della galleria sono uscite da `en.ts` l'8/8 (voce 32): chi le
// mostra le registra, o al posto del testo comparirebbe la chiave grezza.
registraDizionarioExtra(enGallery);

type Tab = "esplora" | "seguiti" | "scopri" | "classifica" | "salvati";

// categorie = formato del foglio (stessa logica di projectKind, zero migrate)
const CATS = [
  { id: null, key: "gallery.cat.all" },
  { id: "post", key: "dash.preset.post" },
  { id: "story", key: "dash.preset.story" },
  { id: "poster", key: "dash.preset.poster" },
  { id: "presentation", key: "dash.preset.presentation" },
  { id: "card", key: "dash.preset.card" },
  { id: "a4", key: "dash.preset.a4" },
] as const;

export default function GalleryPage() {
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>("esplora");
  const [designs, setDesigns] = useState<PublicDesign[]>([]);
  const [nextPage, setNextPage] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [needLogin, setNeedLogin] = useState(false);
  // S4 — ricerca (con debounce) + categoria + hashtag, attive nel tab Esplora
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<string | null>(null);
  const [tag, setTag] = useState<string | null>(null);

  useEffect(() => {
    const tm = setTimeout(() => setQ(qInput.trim()), 350);
    return () => clearTimeout(tm);
  }, [qInput]);

  // all'apertura: raccoglie ?tag= e ?q= dall'URL (es. clic su un hashtag)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const tg = sp.get("tag");
    const qq = sp.get("q");
    if (tg) {
      setTag(tg);
      setTab("esplora");
    }
    if (qq) {
      setQInput(qq);
      setTab("esplora");
    }
  }, []);

  // ── LA SCORSA (voce 38) ───────────────────────────────────────────────────
  // Lo stato vive in un ref e non in `useState` di proposito: `load` deve
  // leggere il cursore e il gettone AGGIORNATI, non quelli catturati alla
  // creazione della funzione. Con lo stato in React servirebbero dipendenze
  // che rifanno `load` a ogni pagina, e il `useEffect` sotto ricaricherebbe da
  // capo a ogni caricamento — cioè il difetto opposto.
  const scorsa = useRef<StatoScorsa>(scorsaIniziale(chiaveScorsa("esplora", "", null, null)));
  const inVolo = useRef<AbortController | null>(null);

  const load = useCallback(
    async (tb: Tab, p: number, qv: string, kv: string | null, tv: string | null) => {
      const chiave = chiaveScorsa(tb, qv, kv, tv);
      // Cambiata la domanda, si ricomincia: cursore compreso.
      if (p === 1) scorsa.current = azzeraSeCambiata(scorsa.current, chiave);
      const aperta = apriRichiesta(scorsa.current);
      scorsa.current = aperta.stato;

      // La richiesta precedente non serve più: annullarla è ciò che impedisce a
      // una ricerca abbandonata di accodare i propri risultati dopo la nuova.
      inVolo.current?.abort();
      const controllo = new AbortController();
      inVolo.current = controllo;

      setLoading(true);
      if (p === 1) setNeedLogin(false);
      try {
        const res = await fetch(
          urlScorsa({ tab: tb, pagina: p, q: qv, kind: kv, tag: tv, cursore: scorsa.current.cursore }),
          { signal: controllo.signal },
        );
        if (res.status === 401) {
          setNeedLogin(true);
          setDesigns([]);
          setNextPage(null);
          return;
        }
        const json = await res.json();
        const experiment = json?.experiment;
        const decorati = (json?.data ?? []).map((design: PublicDesign) => ({
          ...design,
          experimentId: experiment?.id,
          rankingVariant: experiment?.variant,
        }));
        const dopo = accodaRisposta(scorsa.current, aperta.gettone, p, {
          ...json,
          data: decorati,
        });
        // Identità invariata = gettone vecchio = risposta arrivata tardi.
        if (dopo === scorsa.current) return;
        scorsa.current = dopo;
        setDesigns(dopo.elementi as unknown as PublicDesign[]);
        setNextPage(dopo.paginaSuccessiva);
      } catch (errore) {
        // Un annullamento NON è un guasto: spegnere `nextPage` qui vorrebbe
        // dire fermare la galleria ogni volta che si digita nella ricerca.
        if ((errore as Error)?.name === "AbortError") return;
        setNextPage(null);
      } finally {
        if (inVolo.current === controllo) {
          inVolo.current = null;
          setLoading(false);
        }
      }
    },
    [],
  );

  // cambio tab / ricerca / categoria → azzera e ricarica (Salvati fa da sé)
  useEffect(() => {
    if (tab === "salvati") {
      setLoading(false);
      return;
    }
    setDesigns([]);
    setNextPage(null);
    load(tab, 1, q, kind, tag);
  }, [tab, q, kind, tag, load]);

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
        const target = designs.find((design) => design.projectId === projectId);
        const res = await toggleLikeRequest(projectId, currentlyLiked, {
          source: `gallery:${tab}`,
          rankingVersion: target?.rankingVersion,
          position: target?.rankingPosition,
        });
        bump(res.liked, res.likeCount);
      } catch (e: any) {
        bump(currentlyLiked);
        toast.error(
          e?.status === 401 ? t("social.like.login") : t("social.like.failed"),
        );
      }
    },
    [designs, tab, t],
  );

  const TABS: { id: Tab; icon: typeof Compass; label: string; subtitle: string }[] = [
    { id: "esplora", icon: Compass, label: t("social.explore.title"), subtitle: t("social.explore.subtitle") },
    { id: "classifica", icon: Trophy, label: t("gallery.leaderboard"), subtitle: t("gallery.leaderboard.subtitle") },
    { id: "seguiti", icon: Users, label: t("gallery.following"), subtitle: t("gallery.following.subtitle") },
    { id: "scopri", icon: Flame, label: t("gallery.discover"), subtitle: t("gallery.discover.subtitle") },
    { id: "salvati", icon: Bookmark, label: t("gallery.saved"), subtitle: t("gallery.saved.subtitle") },
  ];
  const current = TABS.find((x) => x.id === tab)!;

  return (
    <div className="min-h-[100dvh] overflow-x-clip bg-muted">
      <header className="sticky top-0 z-10 bg-card/90 backdrop-blur border-b">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-semibold text-foreground">
            <Sparkles className="size-5 text-marchio-testo" />
            immaginia
          </Link>
          <Link
            href="/dashboard"
            data-testid="open-app"
            className="h-10 px-3 sm:px-4 rounded-full grad-magia text-primary-foreground text-[13px] sm:text-[14px] font-medium inline-flex items-center hover:brightness-105 transition"
          >
            {t("social.openApp")}
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto min-w-0 px-3 py-5 sm:px-4 sm:py-7">
        <Briciole percorso="/gallery" className="mb-3 flex flex-wrap items-center gap-1.5 text-[14px] text-muted-foreground" />
        {/* Titolo della pagina. Serviva davvero: la galleria non ne aveva
            nessuno, quindi né i motori né chi naviga con uno screen reader
            sapevano di che pagina si trattasse (audit SEO 25/7). Visibile:
            un H1 nascosto sarebbe un trucco, non un'informazione. */}
        <h1 className="mb-1 text-[26px] font-bold tracking-tight text-foreground sm:text-[30px]">
          {t("social.gallery.title")}
        </h1>
        <p className="mb-4 max-w-2xl text-[15px] leading-7 text-muted-foreground">
          {t("social.gallery.subtitle")}
        </p>

        {/* barra dei tab */}
        <div
          className="-mx-3 mb-2 flex max-w-[calc(100%+1.5rem)] items-center gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:max-w-full sm:px-0"
          data-testid="gallery-tabs"
        >
          {TABS.map((x) => (
            <button
              key={x.id}
              type="button"
              data-testid={`tab-${x.id}`}
              onClick={() => setTab(x.id)}
              className={cn(
                "h-11 shrink-0 px-4 rounded-full text-[14px] font-medium inline-flex items-center gap-2 transition",
                tab === x.id
                  ? "grad-magia text-primary-foreground shadow-sm"
                  : "bg-card border text-muted-foreground hover:text-foreground hover:border-primary/40",
              )}
            >
              <x.icon className="size-4" />
              {x.label}
            </button>
          ))}
        </div>
        <p className="text-nota text-muted-foreground mb-4 ml-1">
          {current.subtitle}
        </p>

        {/* S4 — ricerca + categorie (solo su Esplora) */}
        {tab === "esplora" && (
          <div className="mb-6 space-y-3">
            <div className="relative max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input
                data-testid="gallery-search"
                value={qInput}
                onChange={(e) => setQInput(e.target.value)}
                placeholder={t("gallery.search.placeholder")}
                className="w-full h-11 pl-10 pr-10 rounded-xl border bg-card text-nota outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15 transition"
              />
              {qInput && (
                <button
                  type="button"
                  data-testid="gallery-search-clear"
                  onClick={() => setQInput("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 size-6 rounded-full grid place-items-center text-muted-foreground hover:bg-muted transition"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
            {tag && (
              <div className="flex items-center gap-2">
                <span data-testid="tag-filter" className="inline-flex items-center gap-1 h-9 pl-3 pr-1.5 rounded-full grad-magia text-primary-foreground text-min font-medium">
                  #{tag}
                  <button
                    type="button"
                    data-testid="tag-filter-clear"
                    onClick={() => setTag(null)}
                    aria-label="x"
                    className="size-6 rounded-full grid place-items-center hover:bg-card/20 transition"
                  >
                    <X className="size-3.5" />
                  </button>
                </span>
              </div>
            )}
            <div className="flex items-center gap-2 flex-wrap" data-testid="gallery-cats">
              {CATS.map((cat) => (
                <button
                  key={cat.id ?? "all"}
                  type="button"
                  data-testid={`cat-${cat.id ?? "all"}`}
                  onClick={() => setKind(cat.id)}
                  className={cn(
                    "h-9 px-3.5 rounded-full text-min font-medium border transition",
                    kind === cat.id
                      ? "grad-magia text-primary-foreground border-transparent shadow-sm"
                      : "bg-card text-muted-foreground hover:border-primary/40",
                  )}
                >
                  {t(cat.key)}
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === "salvati" ? (
          <SavedView />
        ) : loading && designs.length === 0 ? (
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
            <p className="text-[17px] font-semibold text-foreground">
              {t("gallery.following.login")}
            </p>
            <Link
              href="/sign-in"
              className="mt-2 h-11 px-6 rounded-xl grad-magia text-primary-foreground text-[14px] font-medium inline-flex items-center hover:brightness-105 transition"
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
            <p className="text-[17px] font-semibold text-foreground">
              {tab === "seguiti" ? t("gallery.following.empty") : t("social.explore.empty")}
            </p>
            <p className="text-[14px] text-muted-foreground max-w-[380px]">
              {tab === "seguiti" ? t("gallery.following.emptyDesc") : t("social.explore.emptyDesc")}
            </p>
            {tab === "seguiti" ? (
              <button
                type="button"
                onClick={() => setTab("esplora")}
                className="mt-2 h-11 px-6 rounded-xl grad-magia text-primary-foreground text-[14px] font-medium inline-flex items-center gap-2 hover:brightness-105 transition"
              >
                <Compass className="size-4" /> {t("social.explore.title")}
              </button>
            ) : (
              <Link
                href="/dashboard"
                className="mt-2 h-11 px-6 rounded-xl grad-magia text-primary-foreground text-[14px] font-medium inline-flex items-center hover:brightness-105 transition"
              >
                {t("social.openApp")}
              </Link>
            )}
          </div>
        ) : (
          <>
            <DesignGrid
              designs={designs}
              showAuthor
              onToggleLike={onToggleLike}
              ranked={tab === "classifica"}
              analyticsSource={`gallery:${tab}`}
            />
            {nextPage && (
              <div className="flex justify-center pt-6">
                <button
                  type="button"
                  data-testid="feed-more"
                  disabled={loading}
                  onClick={() => load(tab, nextPage, q, kind, tag)}
                  className="h-10 px-6 rounded-xl border bg-card text-[14px] font-medium text-foreground hover:border-primary/40 transition inline-flex items-center gap-2 disabled:opacity-60"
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

