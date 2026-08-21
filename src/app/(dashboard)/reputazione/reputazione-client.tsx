"use client";

// ─────────────────────────────────────────────────────────────────────────────
// REPUTAZIONE E OPPORTUNITÀ (25/7).
//
// Quattro cose in una pagina, nell'ordine in cui servono:
// 1. la reputazione **con la spiegazione** riga per riga — un punteggio che non
//    si può spiegare non si può nemmeno contestare;
// 2. il portfolio, cioè i lavori pubblicati;
// 3. le critiche ricevute, con il solo giudizio che conta: «mi è stata utile»;
// 4. disponibilità e richieste aperte.
//
// Nessun prezzo, da nessuna parte: pagamenti e contratti sono una decisione
// commerciale che non è stata presa.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AXIS_LABELS, type CritiqueAxis } from "@/lib/critique";
import { enReputazione } from "@/lib/i18n/en-reputazione";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enReputazione);


interface ReputationView {
  score: number;
  levelLabel: string;
  note: string;
  enoughData: boolean;
  breakdown: { label: string; points: number; why: string }[];
}

interface PublishedItem {
  id: string;
  title?: string | null;
  name?: string | null;
  thumbnailUrl?: string | null;
}

interface CritiqueView {
  id: string;
  designId: string;
  authorName: string | null;
  authorHandle: string | null;
  axes: Record<CritiqueAxis, number>;
  strength: string;
  suggestion: string;
  helpful: boolean;
  createdAt: string;
}

interface BriefView {
  id: string;
  title: string;
  description: string;
  skills: string[];
  deadlineDays: number;
  fitsYou: boolean;
  reasons: string[];
}

const list = <T,>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);

export const ReputazioneClient = () => {
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [reputation, setReputation] = useState<ReputationView | null>(null);
  const [published, setPublished] = useState<PublishedItem[]>([]);
  const [critiques, setCritiques] = useState<CritiqueView[]>([]);
  const [briefs, setBriefs] = useState<BriefView[]>([]);
  const [availability, setAvailability] = useState("su_richiesta");
  const [skills, setSkills] = useState<string[]>([]);
  const [allSkills, setAllSkills] = useState<string[]>([]);
  const [options, setOptions] = useState<{ value: string; label: string }[]>([]);
  const [headline, setHeadline] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    const json = async (url: string) => {
      try {
        const response = await fetch(url, { cache: "no-store" });
        return await response.json();
      } catch {
        return {};
      }
    };
    const [rep, mine, avail, briefList] = await Promise.all([
      json("/api/portfolio/reputation"),
      json("/api/social/my-published"),
      json("/api/portfolio/availability"),
      json("/api/portfolio/briefs"),
    ]);

    if (rep?.ok) setReputation(rep as ReputationView);
    const items = list<PublishedItem>(mine?.data ?? mine?.designs ?? mine);
    setPublished(items);
    setOptions(list(avail?.options));
    setAllSkills(list(avail?.skills));
    if (avail?.profile) {
      setAvailability(String(avail.profile.availability ?? "su_richiesta"));
      setSkills(list<string>(avail.profile.skills));
      setHeadline(String(avail.profile.headline ?? ""));
    }
    setBriefs(list<BriefView>(briefList?.briefs));

    // Le critiche ricevute si leggono dai propri lavori pubblicati: una per
    // design, in parallelo, senza bloccare il resto della pagina.
    const received = await Promise.all(
      items.slice(0, 12).map(async (item) => {
        const data = await json(`/api/portfolio/critiques/${item.id}`);
        return list<CritiqueView>(data?.critiques);
      }),
    );
    setCritiques(received.flat());
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const saveAvailability = async () => {
    setMessage(null);
    try {
      const response = await fetch("/api/portfolio/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ availability, skills, headline }),
      });
      const data = await response.json().catch(() => ({}));
      setMessage(response.ok ? t("rep.saved") : String(data?.error ?? "Non salvato."));
    } catch {
      setMessage("Non salvato: rete non raggiungibile.");
    }
  };

  const markHelpful = async (critiqueId: string) => {
    try {
      const response = await fetch(`/api/portfolio/critiques/${critiqueId}/helpful`, {
        method: "POST",
      });
      if (response.ok) {
        setCritiques((current) =>
          current.map((item) => (item.id === critiqueId ? { ...item, helpful: true } : item)),
        );
      }
    } catch {
      /* silenzio: il pulsante resta, si riprova */
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-[15px] text-muted-foreground">
        <Loader2 className="size-5 animate-spin" aria-hidden />
        Caricamento…
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6" data-testid="reputation-page">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-foreground">{t("rep.title")}</h1>
        <p className="max-w-3xl text-[15px] leading-6 text-muted-foreground">{t("rep.subtitle")}</p>
      </header>

      {/* ── 1. Reputazione ── */}
      <section
        data-testid="reputation-card"
        className="rounded-2xl border border-border bg-card p-5"
      >
        <div className="flex flex-wrap items-baseline gap-3">
          <span data-testid="reputation-score" className="text-4xl font-semibold text-foreground">
            {reputation?.score ?? 0}
          </span>
          <span className="text-[15px] text-muted-foreground">/ 100</span>
          <span
            data-testid="reputation-level"
            className="rounded-full bg-muted px-3 py-1 text-[14px] font-medium text-foreground"
          >
            {reputation?.levelLabel ?? "—"}
          </span>
        </div>
        <p data-testid="reputation-note" className="mt-2 text-[14px] leading-6 text-muted-foreground">
          {reputation?.note ?? t("rep.notEnough")}
        </p>

        <h2 className="mt-4 text-[15px] font-semibold text-foreground">{t("rep.how")}</h2>
        <ul className="mt-2 flex flex-col gap-1.5" data-testid="reputation-breakdown">
          {(reputation?.breakdown ?? []).map((entry) => (
            <li
              key={entry.label}
              className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-1.5"
            >
              <span className="text-[14px] font-medium text-foreground">{entry.label}</span>
              <span
                className={cn(
                  "text-[14px] font-semibold",
                  entry.points < 0 ? "text-rose-700" : "text-foreground",
                )}
              >
                {entry.points > 0 ? "+" : ""}
                {entry.points}
              </span>
              <span className="w-full text-min leading-5 text-muted-foreground">{entry.why}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* ── 2. Portfolio ── */}
      <section className="rounded-2xl border border-border bg-card p-5" data-testid="portfolio">
        <h2 className="text-[16px] font-semibold text-foreground">{t("rep.portfolio")}</h2>
        {published.length === 0 ? (
          <p className="mt-2 text-[14px] leading-6 text-muted-foreground">{t("rep.portfolioEmpty")}</p>
        ) : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {published.map((item) => (
              <li key={item.id} data-testid={`portfolio-item-${item.id}`}>
                <Link
                  href={`/d/${item.id}`}
                  className="block overflow-hidden rounded-xl border border-border transition hover:border-slate-400"
                >
                  {item.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.thumbnailUrl}
                      alt=""
                      className="aspect-[4/3] w-full object-cover"
                    />
                  ) : (
                    <span className="grid aspect-[4/3] w-full place-items-center bg-muted text-[13px] text-muted-foreground">
                      —
                    </span>
                  )}
                  <span className="block px-3 py-2 text-[14px] leading-5 text-foreground">
                    {item.title || item.name || "Senza titolo"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ── 3. Critiche ricevute ── */}
      <section className="rounded-2xl border border-border bg-card p-5" data-testid="critiques">
        <h2 className="text-[16px] font-semibold text-foreground">{t("rep.critiques")}</h2>
        {critiques.length === 0 ? (
          <p className="mt-2 text-[14px] leading-6 text-muted-foreground">{t("rep.critiquesEmpty")}</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {critiques.map((critique) => (
              <li
                key={critique.id}
                data-testid={`critique-${critique.id}`}
                className="rounded-xl border border-border p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[14px] font-medium text-foreground">
                    {critique.authorHandle ? `@${critique.authorHandle}` : critique.authorName || "—"}
                  </span>
                  <span className="text-[13px] text-muted-foreground">{critique.createdAt}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(Object.keys(AXIS_LABELS) as CritiqueAxis[]).map((axis) => (
                    <span
                      key={axis}
                      className="rounded-full bg-muted px-2.5 py-0.5 text-[13px] text-foreground"
                    >
                      {AXIS_LABELS[axis]} {critique.axes?.[axis] ?? "—"}/5
                    </span>
                  ))}
                </div>
                <p className="mt-2 text-[14px] leading-6 text-foreground">{critique.strength}</p>
                <p className="mt-1 text-[14px] leading-6 text-muted-foreground">{critique.suggestion}</p>
                {critique.helpful ? (
                  <p className="mt-2 text-min font-medium text-emerald-700">
                    {t("rep.helpfulDone")}
                  </p>
                ) : (
                  <button
                    type="button"
                    data-testid={`critique-helpful-${critique.id}`}
                    onClick={() => void markHelpful(critique.id)}
                    className="mt-2 rounded-lg border border-border px-3 py-1.5 text-min font-medium text-foreground hover:bg-muted"
                  >
                    {t("rep.helpful")}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ── 4. Disponibilità ── */}
      <section
        className="rounded-2xl border border-border bg-card p-5"
        data-testid="availability"
      >
        <h2 className="text-[16px] font-semibold text-foreground">{t("rep.availability")}</h2>
        <div className="mt-3 flex flex-wrap gap-2" data-testid="availability-options">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={availability === option.value}
              data-testid={`availability-${option.value}`}
              onClick={() => setAvailability(option.value)}
              className={cn(
                "rounded-lg border px-3 py-2 text-[14px] font-medium transition",
                availability === option.value
                  ? "border-slate-900 bg-foreground text-background"
                  : "border-border text-foreground hover:bg-muted",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        <h3 className="mt-4 text-[14px] font-medium text-foreground">{t("rep.skills")}</h3>
        <div className="mt-2 flex flex-wrap gap-2" data-testid="skills">
          {allSkills.map((skill) => {
            const active = skills.includes(skill);
            return (
              <button
                key={skill}
                type="button"
                aria-pressed={active}
                data-testid={`skill-${skill}`}
                onClick={() =>
                  setSkills((current) =>
                    active ? current.filter((item) => item !== skill) : [...current, skill],
                  )
                }
                className={cn(
                  "rounded-full border px-3 py-1.5 text-min transition",
                  active
                    ? "border-slate-900 bg-foreground text-background"
                    : "border-border text-foreground hover:bg-muted",
                )}
              >
                {skill}
              </button>
            );
          })}
        </div>

        <label className="mt-4 block max-w-xl">
          <span className="text-[14px] font-medium text-foreground">{t("rep.headline")}</span>
          <input
            type="text"
            value={headline}
            maxLength={140}
            data-testid="headline"
            onChange={(event) => setHeadline(event.target.value)}
            className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-[14px]"
          />
        </label>

        <button
          type="button"
          data-testid="availability-save"
          onClick={() => void saveAvailability()}
          className="mt-3 rounded-lg bg-foreground px-4 py-2 text-[14px] font-medium text-background"
        >
          {t("rep.save")}
        </button>
        {message && (
          <p data-testid="availability-message" className="mt-2 text-[14px] text-foreground">
            {message}
          </p>
        )}
      </section>

      {/* ── 5. Richieste aperte ── */}
      <BriefsSection briefs={briefs} onCreated={setBriefs} allSkills={allSkills} />
    </div>
  );
};

const BriefsSection = ({
  briefs,
  onCreated,
  allSkills,
}: {
  briefs: BriefView[];
  onCreated: (briefs: BriefView[]) => void;
  allSkills: string[];
}) => {
  const { t } = useI18n();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [deadlineDays, setDeadlineDays] = useState(7);
  const [error, setError] = useState<string | null>(null);

  const publish = async () => {
    setError(null);
    try {
      const response = await fetch("/api/portfolio/briefs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, skills, deadlineDays }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(String(data?.error ?? "Richiesta non pubblicata."));
        return;
      }
      setTitle("");
      setDescription("");
      setSkills([]);
      onCreated(list<BriefView>(data?.briefs));
    } catch {
      setError("Richiesta non pubblicata: rete non raggiungibile.");
    }
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-5" data-testid="briefs">
      <h2 className="text-[16px] font-semibold text-foreground">{t("rep.briefs")}</h2>
      {briefs.length === 0 ? (
        <p className="mt-2 text-[14px] leading-6 text-muted-foreground">{t("rep.briefsEmpty")}</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {briefs.map((brief) => (
            <li
              key={brief.id}
              data-testid={`brief-${brief.id}`}
              className={cn(
                "rounded-xl border p-3",
                brief.fitsYou ? "border-emerald-300 bg-emerald-500/10/50" : "border-border",
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[15px] font-medium text-foreground">{brief.title}</span>
                <span className="text-min text-muted-foreground">
                  {brief.deadlineDays} {t("rep.briefDeadline").toLowerCase()}
                </span>
              </div>
              {brief.description && (
                <p className="mt-1 text-[14px] leading-6 text-foreground">{brief.description}</p>
              )}
              <p className="mt-1 text-min text-muted-foreground">{brief.skills.join(" · ")}</p>
              {brief.fitsYou && (
                <p
                  data-testid={`brief-fits-${brief.id}`}
                  className="mt-1 text-min font-medium text-emerald-800"
                >
                  {t("rep.fitsYou")} — {brief.reasons[0]}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      <h3 className="mt-5 text-[15px] font-semibold text-foreground">{t("rep.newBrief")}</h3>
      <div className="mt-2 flex flex-col gap-2">
        <label className="block max-w-xl">
          <span className="text-[14px] text-foreground">{t("rep.briefTitle")}</span>
          <input
            type="text"
            value={title}
            data-testid="brief-title"
            onChange={(event) => setTitle(event.target.value)}
            className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-[14px]"
          />
        </label>
        <label className="block max-w-xl">
          <span className="text-[14px] text-foreground">{t("rep.briefDesc")}</span>
          <textarea
            value={description}
            rows={3}
            data-testid="brief-description"
            onChange={(event) => setDescription(event.target.value)}
            className="mt-1 w-full resize-y rounded-lg border border-border px-3 py-2 text-[14px] leading-6"
          />
        </label>
        <div className="flex flex-wrap gap-2" data-testid="brief-skills">
          {allSkills.map((skill) => {
            const active = skills.includes(skill);
            return (
              <button
                key={skill}
                type="button"
                aria-pressed={active}
                data-testid={`brief-skill-${skill}`}
                onClick={() =>
                  setSkills((current) =>
                    active ? current.filter((item) => item !== skill) : [...current, skill],
                  )
                }
                className={cn(
                  "rounded-full border px-3 py-1.5 text-min transition",
                  active
                    ? "border-slate-900 bg-foreground text-background"
                    : "border-border text-foreground hover:bg-muted",
                )}
              >
                {skill}
              </button>
            );
          })}
        </div>
        <label className="flex items-center gap-2">
          <span className="text-[14px] text-foreground">{t("rep.briefDeadline")}</span>
          <input
            type="number"
            min={1}
            max={180}
            value={deadlineDays}
            data-testid="brief-deadline"
            onChange={(event) => setDeadlineDays(Math.max(1, Number(event.target.value) || 7))}
            className="w-24 rounded-lg border border-border px-3 py-2 text-[14px]"
          />
        </label>
        <button
          type="button"
          disabled={title.trim().length < 5 || skills.length === 0}
          data-testid="brief-publish"
          onClick={() => void publish()}
          className="w-fit rounded-lg bg-foreground px-4 py-2 text-[14px] font-medium text-background disabled:opacity-50"
        >
          {t("rep.publish")}
        </button>
        {error && (
          <p data-testid="brief-error" role="alert" className="text-[14px] text-rose-800">
            {error}
          </p>
        )}
      </div>
    </section>
  );
};
