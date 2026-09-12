"use client";

/* Il pannello sta tutto sopra un gradiente del marchio, identico di giorno e di
 * notte: i colori chiari e i veli qui dentro sono fissi a posta. Se prendessero
 * il tema, di notte si schiarirebbero sopra un fondo che non cambia. */

import Link from "next/link";
import {
  Award,
  BadgeCheck,
  BriefcaseBusiness,
  Compass,
  LoaderCircle,
  MessageCircleHeart,
  Palette,
  Sparkles,
  Target,
} from "lucide-react";
import { useEffect, useState } from "react";

import { useI18n, type TranslationKey } from "@/lib/i18n";
import type { QuestPath } from "@/lib/quest";
import { PACCHETTI_PREMIO } from "@/features/editor/utils/premi-livello";

import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enQuest } from "@/lib/i18n/en-quest";
import { enDashboard } from "@/lib/i18n/en-dashboard";

// Voce 32 (lettera 263): chi le mostra le registra — fuori dal pacchetto iniziale.
registraDizionarioExtra(enDashboard);

// Le stringhe di Quest stanno fuori dal pacchetto iniziale (voce 32): chi le
// usa se le porta dietro, cosi' l'editor non le scarica mai.
registraDizionarioExtra(enQuest);

interface QuestChallenge {
  id: string;
  titleKey: string;
  target: number;
  xp: number;
  progress: number;
  achieved: boolean;
  ratio: number;
}

interface QuestPayload {
  /** Quest V2 (24/7): sfide della settimana e attestati verificabili. */
  weekly?: {
    weekKey: string;
    challenges: QuestChallenge[];
    xpEarned: number;
    completed: number;
  };
  certificates?: { kind: "level" | "path"; subject: string; token: string }[];
  quest: {
    xp: number;
    level: { name: string; xp: number };
    nextLevel: { name: string; xp: number } | null;
    paths: { path: QuestPath; achieved: number; total: number; xp: number }[];
    next: {
      id: string;
      progress: number;
      target: number;
      ratio: number;
    } | null;
    achievements: {
      id: string;
      path: QuestPath;
      achieved: boolean;
      progress: number;
      target: number;
    }[];
  };
}

const PATH_ICONS = {
  create: Palette,
  explore: Compass,
  contribute: MessageCircleHeart,
  work: BriefcaseBusiness,
} satisfies Record<QuestPath, typeof Palette>;

// ─────────────────────────────────────────────────────────────────────────────
// COMPRESSO IL 27/7 (Creative Cockpit, intervento 2 — Marco).
//
// > «Il blocco gamification è enorme, molto saturo e interrompe completamente
// > il flusso tra progetti e template. Visivamente sembra quasi una seconda
// > homepage dentro la dashboard. […] La gamification deve sostenere
// > l'esperienza, non dominare la pagina.»
//
// Aveva ragione: erano oltre 180 righe di gradiente viola fra i progetti e i
// template, sempre tutte aperte.
//
// Adesso di suo mostra una scheda sola — livello, XP, barra, «Vedi missioni» —
// e il resto si apre su richiesta. **Niente è stato rimosso**: sfide,
// attestati e Sala dei Trofei sono gli stessi di prima, dietro un clic.
// Comprimere non è tagliare: se avessi buttato le sfide avrei risolto il
// problema dello spazio creando quello di una funzione sparita.
//
// Conseguenza dichiarata: `test-quest-v2` e `test-dashboard-pages` ora aprono
// il pannello prima di guardarci dentro. Non è un test aggiustato per far
// passare il codice — è il flusso che è cambiato, e il test lo segue.
// ─────────────────────────────────────────────────────────────────────────────

export const QuestPanel = () => {
  const { t } = useI18n();
  const [data, setData] = useState<QuestPayload | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/quest")
      .then(async (response) => {
        if (!response.ok) throw new Error("quest-unavailable");
        return (await response.json()) as QuestPayload;
      })
      .then((payload) => {
        if (alive) setData(payload);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (failed) return null;
  if (!data) {
    return (
      // ⚠️ `bg-card`, non `bg-primary-foreground` (22/8). Il secondo è il token
      // del TESTO sopra il viola, ed è bianco puro in tutti e due i temi: di
      // notte questa carta d'attesa restava l'unica cosa bianca del cruscotto,
      // in mezzo a carte col fondo `--card`, che di notte e' scuro. Di giorno i
      // due token coincidono, quindi il difetto non si vedeva mai di giorno.
      <section
        aria-label={t("quest.title")}
        className="flex min-h-20 items-center justify-center rounded-2xl border bg-card"
      >
        <LoaderCircle className="size-6 animate-spin text-violet-500" />
      </section>
    );
  }

  const { quest, weekly, certificates } = data;
  const nextLevelProgress = quest.nextLevel
    ? Math.min(
        100,
        Math.max(
          0,
          ((quest.xp - quest.level.xp) /
            Math.max(1, quest.nextLevel.xp - quest.level.xp)) *
            100,
        ),
      )
    : 100;
  const trophies = quest.achievements.filter((item) => item.achieved);

  return (
    <section
      data-testid="quest-panel"
      // GRADIENTE (27/7, riferimento approvato): nella riga finale sta accanto
      // al Controllo qualita', che e' bianco. Due schede bianche affiancate si
      // leggono come una sola cosa divisa in due; il colore le separa e da' a
      // Quest il peso che il riferimento le assegna — compatta, ma non spenta.
      className="overflow-hidden rounded-[18px] bg-[linear-gradient(135deg,#7738f4_0%,#942be7_50%,#c520c5_100%)] text-primary-foreground shadow-sm"
    >
      {/* CARD VERA, non una barra (27/7, correttivo di Marco).
          Era una striscia alta un centinaio di pixel con «291 XP · 1 traguardi
          su 2» scritto di fianco: le informazioni c'erano tutte e non se ne
          leggeva nessuna. Il riferimento le vuole **strutturate** — titolo e XP
          sulla prima riga, livello e barra sulla seconda, tre statistiche sulla
          terza, azione in fondo. Resta compatta (circa 200px) e resta
          comprimibile: «non dominare la pagina» non voleva dire «sparire». */}
      <div
        data-testid="quest-compact"
        className="flex min-h-[190px] flex-col gap-3 p-[22px]"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-[11px] bg-su-scuro/15 text-primary-foreground">
              <Sparkles className="size-5" />
            </span>
            <p className="text-[17px] font-bold text-primary-foreground">{t("quest.title")}</p>
          </div>
          <p className="shrink-0 text-[20px] font-extrabold tabular-nums text-amber-200">
            {quest.xp} XP
          </p>
        </div>

        <div>
          <p className="text-[13px] font-medium uppercase tracking-wide text-violet-200">
            {t("quest.level")}
          </p>
          <p className="text-[19px] font-bold text-primary-foreground">
            {t(quest.level.name as TranslationKey)}
          </p>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-palcoscenico/25">
            <div
              className="h-full rounded-full bg-amber-300 transition-all"
              style={{ width: `${nextLevelProgress}%` }}
            />
          </div>
          {/* VOCE 35, tranche 1 (incarico 230): il premio concreto che il
              livello porta. Sopra la barra si vede il progresso; qui si vede
              COSA si prende raggiungendolo. */}
          {PACCHETTI_PREMIO.map((pacchetto) => (
            <p
              key={pacchetto.id}
              data-testid="quest-premio"
              className="mt-1 text-[13px] font-medium text-violet-100"
            >
              {quest.xp >= pacchetto.xpMinimo
                ? t("quest.premio.tuo", { n: pacchetto.templateIds.length })
                : t("quest.premio.prossimo", {
                    livello: t(pacchetto.livello as TranslationKey),
                    n: pacchetto.templateIds.length,
                  })}
            </p>
          ))}
        </div>

        {/* Le tre statistiche del riferimento, affiancate e con l'etichetta
            sopra il numero: un numero senza nome non si legge, si indovina. */}
        <div className="grid grid-cols-3 gap-3">
          {[
            {
              k: "quest.stat.next",
              v: quest.next
                ? `${quest.next.progress}/${quest.next.target}`
                : "—",
            },
            {
              k: "quest.stat.missions",
              v: `${trophies.length}/${quest.achievements.length}`,
            },
            {
              k: "quest.stat.streak",
              v: String(quest.paths.filter((path) => path.achieved > 0).length),
            },
          ].map((stat) => (
            <div
              key={stat.k}
              className="rounded-[11px] border border-white/15 bg-palcoscenico/15 px-3 py-2"
            >
              <p className="truncate text-min font-medium text-violet-200">
                {t(stat.k as TranslationKey)}
              </p>
              <p className="text-[16px] font-bold tabular-nums text-primary-foreground">{stat.v}</p>
            </div>
          ))}
        </div>

        <button
          type="button"
          data-testid="quest-toggle"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="mt-auto h-[38px] self-start rounded-[10px] bg-su-scuro px-5 text-min font-semibold text-su-chiaro-marchio transition hover:bg-su-scuro/90"
        >
          {open ? t("quest.compact.close") : t("quest.compact.open")}
        </button>
      </div>

      {/* ── Tutto il resto, invariato, dietro un clic ──────────────────────── */}
      {!open ? null : (
      <div data-testid="quest-details" className="border-t border-white/20 bg-palcoscenico/15 text-primary-foreground">
      <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-su-scuro/15">
              <Sparkles className="size-6" />
            </span>
            <div>
              <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-violet-200">
                {t("quest.eyebrow")}
              </p>
              <h2 className="text-[25px] font-bold">{t("quest.title")}</h2>
            </div>
          </div>
          <div className="mt-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-[14px] text-violet-200">{t("quest.level")}</p>
              <p className="text-[22px] font-bold">
                {t(quest.level.name as TranslationKey)}
              </p>
            </div>
            <p className="text-[18px] font-bold tabular-nums">{quest.xp} XP</p>
          </div>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-palcoscenico/25">
            <div
              className="h-full rounded-full bg-amber-300 transition-all"
              style={{ width: `${nextLevelProgress}%` }}
            />
          </div>
          {quest.next && (
            <div className="mt-5 rounded-2xl border border-white/15 bg-su-scuro/10 p-4">
              <p className="text-[13px] font-semibold uppercase tracking-wide text-violet-200">
                {t("quest.next")}
              </p>
              <p className="mt-1 text-[17px] font-semibold">
                {t(quest.next.id as TranslationKey)}
              </p>
              <p className="mt-1 text-[14px] text-violet-100">
                {t("quest.progress", {
                  current: quest.next.progress,
                  target: quest.next.target,
                })}
              </p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {quest.paths.map((path) => {
            const Icon = PATH_ICONS[path.path];
            return (
              <div
                key={path.path}
                className="rounded-2xl border border-white/15 bg-palcoscenico/15 p-4"
              >
                <Icon className="size-5 text-amber-300" />
                <p className="mt-3 text-[15px] font-semibold">
                  {t(`quest.path.${path.path}` as TranslationKey)}
                </p>
                <p className="mt-1 text-[13px] text-violet-200">
                  {t("quest.completed", {
                    current: path.achieved,
                    total: path.total,
                  })}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── LA PORTA VERSO LA PAGINA DEI TRAGUARDI (1/8, voce 3) ──
          Questo pannello dice come si sta ADESSO; la pagina dice cosa e'
          successo e quando. Senza un collegamento sarebbe una pagina che
          nessuno trova, cioe' il difetto della «funzione senza porta» che in
          questo progetto e' gia' costato tre volte. */}
      <div className="border-t border-white/15 bg-palcoscenico/20 px-5 py-3 sm:px-7">
        <Link
          href="/traguardi"
          data-testid="quest-vai-traguardi"
          className="inline-flex min-h-11 items-center gap-2 text-nota font-semibold text-violet-100 underline-offset-4 hover:underline"
        >
          <Award className="size-4.5 text-amber-300" aria-hidden="true" />
          Vedi tutti i tuoi traguardi, in ordine di tempo
        </Link>
      </div>

      {weekly && weekly.challenges.length > 0 && (
        <div
          data-testid="quest-challenges"
          className="border-t border-white/15 bg-palcoscenico/20 px-5 py-5 sm:px-7"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="flex items-center gap-2 text-[17px] font-semibold">
              <Target className="size-5 text-amber-300" aria-hidden="true" />
              {t("quest.challenge.title")}
            </h3>
            <p className="text-[13px] text-violet-200">
              {t("quest.challenge.week", { week: weekly.weekKey })} ·{" "}
              {t("quest.challenge.done", {
                current: weekly.completed,
                total: weekly.challenges.length,
                xp: weekly.xpEarned,
              })}
            </p>
          </div>
          <p className="mt-1 text-[14px] text-violet-200">
            {t("quest.challenge.subtitle")}
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-3">
            {weekly.challenges.map((challenge) => (
              <li
                key={challenge.id}
                data-testid={`quest-challenge-${challenge.id}`}
                className={`rounded-2xl border p-4 ${
                  challenge.achieved
                    ? "border-amber-300/50 bg-amber-300/10"
                    : "border-white/15 bg-palcoscenico/15"
                }`}
              >
                <p className="text-[15px] font-semibold">
                  {challenge.achieved ? "✓ " : ""}
                  {t(challenge.titleKey as TranslationKey)}
                </p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-palcoscenico/30">
                  <div
                    className="h-full rounded-full bg-amber-300 transition-all"
                    style={{ width: `${Math.round(challenge.ratio * 100)}%` }}
                  />
                </div>
                <p className="mt-2 text-[13px] text-violet-200">
                  {t("quest.progress", {
                    current: challenge.progress,
                    target: challenge.target,
                  })}{" "}
                  · {challenge.xp} XP
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {certificates && certificates.length > 0 && (
        <div
          data-testid="quest-certificates"
          className="border-t border-white/15 bg-palcoscenico/25 px-5 py-5 sm:px-7"
        >
          <h3 className="flex items-center gap-2 text-[17px] font-semibold">
            <BadgeCheck className="size-5 text-emerald-300" aria-hidden="true" />
            {t("quest.certificate.title")}
          </h3>
          <p className="mt-1 text-[14px] text-violet-200">
            {t("quest.certificate.subtitle")}
          </p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {certificates.map((certificate) => (
              <li key={certificate.token}>
                <a
                  data-testid={`quest-certificate-${certificate.kind}`}
                  href={`/attestato/${encodeURIComponent(certificate.token)}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-emerald-300/40 bg-emerald-300/10 px-4 text-[14px] font-semibold transition hover:bg-emerald-300/20"
                >
                  {certificate.kind === "level"
                    ? t("quest.certificate.level")
                    : t("quest.certificate.path")}
                  <span className="text-violet-100">
                    {t("quest.certificate.open")}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <details className="border-t border-white/15 bg-palcoscenico/15 px-5 py-4 sm:px-7">
        <summary className="flex cursor-pointer list-none items-center gap-2 text-[15px] font-semibold">
          <Award className="size-5 text-amber-300" />
          {t("quest.trophyRoom")} ({trophies.length}/{quest.achievements.length})
        </summary>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {quest.achievements.map((achievement) => (
            <div
              key={achievement.id}
              className={`rounded-xl border px-3 py-2 text-[13px] ${
                achievement.achieved
                  ? "border-amber-300/40 bg-amber-300/10 text-primary-foreground"
                  : "border-white/10 bg-palcoscenico/10 text-violet-200"
              }`}
            >
              {achievement.achieved ? "✓ " : ""}
              {t(achievement.id as TranslationKey)}
            </div>
          ))}
        </div>
      </details>
      </div>
      )}
    </section>
  );
};
