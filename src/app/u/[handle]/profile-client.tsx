"use client";

// ─────────────────────────────────────────────────────────────────────────────
// SOCIAL S1 — /u/<handle>: profilo PUBBLICO (nessun login). Avatar, nome,
// @handle, bio, paese, sito e link social + griglia dei design pubblicati.
// Mostra SOLO i campi pensati per essere pubblici (mai data di nascita/gender).
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Ban, Check, Clock, Flag, Globe, Link2, Loader2, Mail, MapPin, MoreHorizontal, Send, Sparkles, UserPlus, UserCheck, Users, Volume2, VolumeX, X as XIcon } from "lucide-react";
// (Mail riusata anche per il bottone Messaggio S4)

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { DesignGrid, PublicDesign } from "@/features/social/design-grid";
import { toggleLikeRequest } from "@/features/social/like";
import { toggleFollowRequest } from "@/features/social/follow";
import { friendAction, fetchFriendRequests, FriendRequest } from "@/features/social/friend";
import { ReportDialog } from "@/features/social/report-dialog";
import { ContactDialog } from "@/features/social/contact-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { enSocial } from "@/lib/i18n/en-social";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { descriviAttestato } from "@/lib/quest-certificate-labels";

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enSocial);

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
  friendStatus?: string; // none | pending_out | pending_in | friends
  friendCount?: number;
  blockedByMe?: boolean;
  mutedByMe?: boolean;
  // Voce 36: che cosa si puo' fare, riguardo al contatto, DA QUI.
  // ⚠️ `puoi: false` non dice mai perche': tre motivi diversi — porta chiusa,
  // «solo chi seguo», blocco — arrivano identici, e devono restare identici.
  // Un'interfaccia che li distingue diventa un modo per scoprire chi ti ha
  // bloccato. Il perche' vero resta sul server, che e' anche l'unico a
  // rifiutare davvero: qui si spegne un bottone, la' si nega l'azione.
  contatti?: {
    aperti: boolean;
    puoi: boolean;
    inAttesa: boolean;
    accettata: boolean;
  };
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

// bottone amicizia a 4 stati (none / pending_out / pending_in / friends)
const FriendButton = ({
  status,
  onClick,
}: {
  status: string;
  onClick: () => void;
}) => {
  const { t } = useI18n();
  const conf =
    status === "friends"
      ? { Icon: UserCheck, label: t("social.friend.friends"), cls: "border bg-card text-emerald-700 hover:border-red-300 hover:text-red-600" }
      : status === "pending_out"
      ? { Icon: Clock, label: t("social.friend.pending"), cls: "border bg-muted text-muted-foreground hover:text-red-600 hover:border-red-300" }
      : status === "pending_in"
      ? { Icon: Check, label: t("social.friend.accept"), cls: "grad-magia text-primary-foreground hover:brightness-105 shadow-sm" }
      : { Icon: Users, label: t("social.friend.add"), cls: "border bg-card text-foreground hover:border-primary/40 hover:text-marchio-testo" };
  const { Icon } = conf;
  return (
    <button
      type="button"
      data-testid="friend-btn"
      data-fstatus={status}
      onClick={onClick}
      className={cn(
        "h-10 px-4 rounded-full text-[14px] font-medium inline-flex items-center gap-2 transition",
        conf.cls,
      )}
    >
      <Icon className="size-4" /> {conf.label}
    </button>
  );
};

export function ProfileClient({
  params,
}: {
  params: { handle: string };
}) {
  const { t, lang } = useI18n();
  const [state, setState] = useState<"loading" | "ok" | "notfound">("loading");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [designs, setDesigns] = useState<PublicDesign[]>([]);
  // Gli attestati arrivano dalla stessa risposta del profilo: una lettura, non
  // due. Sono in cache lato server (30/7), quindi non costano per visitatore.
  const [attestati, setAttestati] = useState<
    { kind: string; subject: string; token: string; xp: number }[]
  >([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [reportOpen, setReportOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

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
        setAttestati(Array.isArray(json.attestati) ? json.attestati : []);
        setState("ok");
        // sul PROPRIO profilo carico le richieste di amicizia in arrivo
        if (json.profile.isSelf) {
          fetchFriendRequests().then((r) => alive && setRequests(r));
        }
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

  // amicizia: dal bottone del profilo. POST = aggiungi/accetta, DELETE = via.
  const onFriend = useCallback(async () => {
    if (!profile) return;
    const status = profile.friendStatus ?? "none";
    const method: "POST" | "DELETE" = status === "none" ? "POST" : status === "pending_in" ? "POST" : "DELETE";
    // POST accetta anche quando pending_in; DELETE annulla/rimuove
    const optimistic =
      status === "none" ? "pending_out" : status === "pending_in" ? "friends" : "none";
    const prev = status;
    setProfile((p) => (p ? { ...p, friendStatus: optimistic } : p));
    try {
      const res = await friendAction(profile.handle, method);
      setProfile((p) => (p ? { ...p, friendStatus: res.friendStatus } : p));
    } catch (e: any) {
      setProfile((p) => (p ? { ...p, friendStatus: prev } : p));
      toast.error(
        e?.status === 401 ? t("social.friend.login") : t("social.follow.failed"),
      );
    }
  }, [profile, t]);

  // rispondi a una richiesta in arrivo (dalla lista sul proprio profilo)
  const respondRequest = useCallback(
    async (handle: string, accept: boolean) => {
      setRequests((rs) => rs.filter((r) => r.handle !== handle));
      try {
        await friendAction(handle, accept ? "POST" : "DELETE");
        if (accept) toast.success(t("social.friend.friends"));
      } catch {
        toast.error(t("social.follow.failed"));
      }
    },
    [t],
  );

  const toggleSafety = useCallback(async (kind: "block" | "mute") => {
    if (!profile) return;
    const active = kind === "block" ? !!profile.blockedByMe : !!profile.mutedByMe;
    try {
      const response = await fetch(
        `/api/social/safety/${encodeURIComponent(profile.handle)}${active ? `?kind=${kind}` : ""}`,
        {
          method: active ? "DELETE" : "POST",
          headers: active ? undefined : { "Content-Type": "application/json" },
          body: active ? undefined : JSON.stringify({ kind }),
        },
      );
      if (!response.ok) throw new Error();
      toast.success(t(active ? "social.safety.removed" : kind === "block" ? "social.safety.blocked" : "social.safety.muted"));
      window.location.reload();
    } catch {
      toast.error(t("social.safety.error"));
    }
  }, [profile, t]);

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
            <Link
              href="/dashboard"
              className="h-10 px-3 sm:px-4 rounded-full grad-magia text-primary-foreground text-[13px] sm:text-[14px] font-medium inline-flex items-center hover:brightness-105 transition"
            >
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
          <div
            data-testid="profile-notfound"
            className="flex flex-col items-center justify-center py-24 text-center gap-3"
          >
            <div className="size-20 rounded-3xl bg-muted grid place-items-center text-4xl">
              🔍
            </div>
            <p className="text-[17px] font-semibold text-foreground">
              {t("social.profile.notFound")}
            </p>
            <p className="text-[14px] text-muted-foreground">
              {t("social.profile.notFoundDesc")}
            </p>
            <Link
              href="/gallery"
              className="mt-2 h-10 px-5 rounded-xl border bg-card text-[14px] font-medium hover:border-primary/40 transition"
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
                <span className="size-24 rounded-full bg-primary/15 text-marchio-testo text-3xl font-bold grid place-items-center ring-4 ring-white shadow-md shrink-0">
                  {(profile.name ?? profile.handle).slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="min-w-0 space-y-1.5">
                {profile.name && (
                  <h1 className="text-[24px] font-bold text-foreground leading-tight">
                    {profile.name}
                  </h1>
                )}
                <p className="text-[15px] text-marchio-testo font-medium" data-testid="profile-handle">
                  @{profile.handle}
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-min text-muted-foreground">
                  <span data-testid="follower-count">
                    <b className="text-foreground">{profile.followerCount ?? 0}</b>{" "}
                    {t("social.followers")}
                  </span>
                  <span>
                    <b className="text-foreground">{profile.followingCount ?? 0}</b>{" "}
                    {t("social.follows")}
                  </span>
                  <span data-testid="friend-count">
                    <b className="text-foreground">{profile.friendCount ?? 0}</b>{" "}
                    {t("social.friends")}
                  </span>
                </div>
                {profile.bio && (
                  <p className="text-nota text-muted-foreground leading-relaxed max-w-[540px]">
                    {profile.bio}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-min text-muted-foreground">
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
                      className="inline-flex items-center gap-1 hover:text-marchio-testo transition"
                    >
                      <Globe className="size-3.5" /> {hostOf(profile.website)}
                    </a>
                  )}
                  {profile.publicEmail && (
                    <a
                      href={`mailto:${profile.publicEmail}`}
                      className="inline-flex items-center gap-1 hover:text-marchio-testo transition"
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
                      className="inline-flex items-center gap-1 hover:text-marchio-testo transition"
                    >
                      <Link2 className="size-3.5" /> {hostOf(l)}
                    </a>
                  ))}
                </div>
              </div>
              {/* Segui + Amicizia (ibrido) — nascosti sul proprio profilo */}
              {!profile.isSelf && (
                <div className="flex flex-wrap items-center gap-2 sm:ml-auto sm:self-start">
                  {!profile.blockedByMe && <button
                    type="button"
                    data-testid="follow-btn"
                    data-following={profile.isFollowing ? "1" : "0"}
                    onClick={onToggleFollow}
                    className={cn(
                      "h-10 px-4 rounded-full text-[14px] font-medium inline-flex items-center gap-2 transition",
                      profile.isFollowing
                        ? "border bg-card text-foreground hover:border-red-300 hover:text-red-600"
                        : "grad-magia text-primary-foreground hover:brightness-105 shadow-sm",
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
                  </button>}
                  {!profile.blockedByMe && <FriendButton status={profile.friendStatus ?? "none"} onClick={onFriend} />}
                  {/* Voce 36 — «Contatta»: la via di chi cerca qualcuno con cui
                      lavorare e non e' un amico. Compare solo se quella persona
                      riceve richieste E chi guarda ne puo' aprire una adesso;
                      con una gia' in attesa il bottone lascia il posto allo
                      stato, perche' insistere non e' un'azione. */}
                  {!profile.blockedByMe && profile.contatti?.puoi && (
                    <button
                      type="button"
                      data-testid="contact-btn"
                      onClick={() => setContactOpen(true)}
                      className="h-10 px-4 rounded-full border bg-card text-[14px] font-medium text-foreground inline-flex items-center gap-2 hover:border-primary/50 hover:text-marchio-testo transition"
                    >
                      <Send className="size-4" /> {t("contatti.bottone")}
                    </button>
                  )}
                  {!profile.blockedByMe && profile.contatti?.inAttesa && (
                    <span
                      data-testid="contact-pending"
                      className="h-10 px-4 rounded-full border border-amber-200 bg-amber-500/10 text-[14px] font-medium text-amber-800 inline-flex items-center gap-2"
                    >
                      <Clock className="size-4" /> {t("contatti.inAttesa")}
                    </span>
                  )}
                  {/* S4 — messaggi privati: solo tra amici */}
                  {!profile.blockedByMe &&
                    (profile.friendStatus === "friends" || profile.contatti?.accettata) && (
                    <Link
                      href={`/messages?to=${profile.handle}`}
                      data-testid="msg-btn"
                      className="h-10 px-4 rounded-full border bg-card text-[14px] font-medium text-foreground inline-flex items-center gap-2 hover:border-primary/50 hover:text-marchio-testo transition"
                    >
                      <Mail className="size-4" /> {t("social.message")}
                    </Link>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button type="button" data-testid="profile-safety-menu" aria-label={t("social.safety.actions")} className="grid size-10 place-items-center rounded-full border bg-card text-muted-foreground hover:border-primary/40">
                        <MoreHorizontal className="size-5" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="min-w-52">
                      <DropdownMenuItem onClick={() => void toggleSafety("mute")}>
                        {profile.mutedByMe ? <Volume2 className="mr-2 size-4" /> : <VolumeX className="mr-2 size-4" />}
                        {t(profile.mutedByMe ? "social.safety.unmute" : "social.safety.mute")}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => void toggleSafety("block")} className={profile.blockedByMe ? "" : "text-red-600"}>
                        <Ban className="mr-2 size-4" />
                        {t(profile.blockedByMe ? "social.safety.unblock" : "social.safety.block")}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => setReportOpen(true)} className="text-red-600">
                        <Flag className="mr-2 size-4" /> {t("social.safety.report")}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              )}
            </div>

            {/* richieste di amicizia in arrivo (solo sul proprio profilo) */}
            {profile.isSelf && requests.length > 0 && (
              <div className="mb-8 rounded-2xl border bg-card p-4" data-testid="friend-requests">
                <h2 className="text-[15px] font-semibold text-foreground mb-3">
                  {t("social.friend.requests")} ({requests.length})
                </h2>
                <div className="space-y-2">
                  {requests.map((r) => (
                    <div key={r.id} className="flex flex-wrap items-center gap-3">
                      {r.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={r.image} alt="" className="size-9 rounded-full object-cover shrink-0" />
                      ) : (
                        <span className="size-9 rounded-full bg-primary/15 text-marchio-testo text-[13px] font-semibold grid place-items-center shrink-0">
                          {(r.name ?? r.handle ?? "?").slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-[130px] flex-1">
                        {r.name && <p className="text-[14px] font-medium text-foreground truncate">{r.name}</p>}
                        {r.handle && (
                          <Link href={`/u/${r.handle}`} className="text-[13px] text-muted-foreground hover:text-marchio-testo truncate">
                            @{r.handle}
                          </Link>
                        )}
                      </div>
                      <button
                        type="button"
                        data-testid={`req-accept-${r.handle}`}
                        onClick={() => r.handle && respondRequest(r.handle, true)}
                        className="h-9 px-3.5 rounded-full grad-magia text-primary-foreground text-min font-medium inline-flex items-center gap-1.5 hover:brightness-105"
                      >
                        <Check className="size-4" /> {t("social.friend.accept")}
                      </button>
                      <button
                        type="button"
                        data-testid={`req-reject-${r.handle}`}
                        onClick={() => r.handle && respondRequest(r.handle, false)}
                        className="h-9 px-3 rounded-full border text-muted-foreground text-min hover:text-red-600 hover:border-red-300 inline-flex items-center gap-1.5"
                      >
                        <XIcon className="size-4" /> {t("social.friend.reject")}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── GLI ATTESTATI (30/7) ──
                Stanno PRIMA dei design, e non e' un vezzo: chi arriva qui dal
                link di un attestato ha in mano un traguardo e sta cercando gli
                altri. Se la persona non ne ha, la sezione non si disegna: un
                titolo con niente sotto sembra che il contenuto sia sparito. */}
            {attestati.length > 0 && (
              <section data-testid="profile-attestati" className="mb-8">
                <h2 className="mb-3 text-[16px] font-semibold text-foreground">
                  Traguardi verificabili
                </h2>
                <div className="flex flex-wrap gap-2">
                  {attestati.map((a) => (
                    <a
                      key={a.token}
                      href={`/attestato/${encodeURIComponent(a.token)}`}
                      data-testid={`profile-attestato-${a.kind}`}
                      className="group flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-500/10 px-3.5 py-2.5 transition hover:border-emerald-300 hover:bg-emerald-500/15 dark:border-emerald-800 dark:hover:border-emerald-700"
                    >
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-emerald-600 text-[15px] text-primary-foreground">
                        {a.kind === "level" ? "\u2605" : "\u2713"}
                      </span>
                      <span className="min-w-0">
                        {/* \u26a0\ufe0f `descriviAttestato`, NON `a.subject` (23/8). Il
                            soggetto e' il dato GREZZO che ha firmato il token:
                            per un livello e' la chiave i18n `quest.level.*`,
                            per un percorso l'identificativo `create`. Qui
                            finiva a schermo tale e quale, su una pagina che
                            legge chiunque senza account: Marco ha visto
                            \u00abquest.level.artisan\u00bb sul sito vero. La pagina di
                            verifica e l'immagine dell'anteprima passavano gia'
                            da questa funzione \u2014 mancava solo la terza
                            superficie, che e' anche la piu' esposta. */}
                        <span className="block text-nota font-bold leading-tight text-emerald-900 dark:text-emerald-100">
                          {descriviAttestato(a.kind === "level" ? "level" : "path", a.subject)}
                        </span>
                        {/* Verde scuro su fondo scuro: di notte questa riga
                            misurava 2,29 e il nome sopra 1,29. La velatura
                            `bg-emerald-500/10` segue il tema, l'inchiostro no. */}
                        <span className="block text-min text-emerald-700 dark:text-emerald-300">
                          {a.xp} XP &middot; verifica
                        </span>
                      </span>
                    </a>
                  ))}
                </div>
              </section>
            )}

            {/* design pubblicati */}
            <h2 className="text-[16px] font-semibold text-foreground mb-4">
              {t("social.profile.designs")}
            </h2>
            {designs.length === 0 ? (
              <div
                data-testid="profile-empty"
                className="flex flex-col items-center justify-center py-16 text-center gap-2 text-muted-foreground"
              >
                <div className="size-16 rounded-2xl bg-muted grid place-items-center text-3xl">
                  🖼️
                </div>
                <p className="text-[15px] font-medium text-foreground">
                  {t("social.profile.empty")}
                </p>
              </div>
            ) : (
              <DesignGrid designs={designs} onToggleLike={onToggleLike} />
            )}
          </>
        )}
      </main>
      {profile && (
        <ReportDialog
          open={reportOpen}
          onClose={() => setReportOpen(false)}
          targetType="profile"
          targetId={profile.handle}
        />
      )}
      {profile && (
        <ContactDialog
          open={contactOpen}
          onClose={() => setContactOpen(false)}
          handle={profile.handle}
          nome={profile.name}
          onInviata={() =>
            setProfile((p) =>
              p
                ? { ...p, contatti: { ...(p.contatti ?? { aperti: true, accettata: false }), puoi: false, inAttesa: true } }
                : p,
            )
          }
        />
      )}
    </div>
  );
}
