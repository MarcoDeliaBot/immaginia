"use client";

// ─────────────────────────────────────────────────────────────────────────────
// WIDGET «CONTROLLO QUALITÀ» (27/7, riferimento approvato).
//
// Accanto a Quest nella riga finale. Il calcolo — e soprattutto il perché due
// voci restano dichiarate non misurabili invece di essere verdi — sta in
// `features/dashboard/quality-score.ts`.
//
// Qui c'è solo la presentazione, con due scelte:
//
// **L'anello mostra il punteggio, e il numero lo ripete.** Un anello da solo
// va letto a occhio: «più o meno tre quarti». Il numero da solo non si coglie
// di sfianco. Insieme si leggono in un colpo e da qualunque distanza.
//
// **Le voci non misurabili hanno un'icona diversa, non solo un colore diverso.**
// Un orologio grigio dice «non ancora»; un punto grigio direbbe soltanto
// «qualcosa», e a chi non distingue i colori non direbbe niente.
// ─────────────────────────────────────────────────────────────────────────────

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowRight, Check, Clock3, TriangleAlert } from "lucide-react";

import type { ProjectLike } from "@/features/dashboard/project-health";
import {
  QUALITY_LABEL_KEY,
  qualityMoodKey,
  qualityReport,
} from "@/features/dashboard/quality-score";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n";
import { enDashboard } from "@/lib/i18n/en-dashboard";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Voce 32 (lettera 263): chi le mostra le registra — fuori dal pacchetto iniziale.
registraDizionarioExtra(enDashboard);

export const QualityPanel = ({ progetti }: { progetti: ProjectLike[] }) => {
  const { t } = useI18n();
  const untitled = t("dash.untitled");
  // I VERDETTI DEL MOTORE (28/7, blocco 1b). Poche decine di byte per
  // progetto: il disegno non passa mai di qui. Se la rotta non risponde si
  // resta senza verdetti, e le voci tornano a dire «Non verificato» — che è
  // vero, non un ripiego.
  const { data: audits } = useQuery<Record<string, string>>({
    queryKey: ["quality-audits"],
    staleTime: 60_000,
    queryFn: async () => {
      const risposta = await fetch("/api/quality");
      if (!risposta.ok) return {};
      const corpo = await risposta.json().catch(() => null);
      return (corpo?.data as Record<string, string>) ?? {};
    },
  });

  const report = useMemo(
    () => qualityReport(progetti, [untitled], audits),
    [progetti, untitled, audits],
  );

  const nd = report.checks.filter((check) => check.state === "nd").length;
  // Circonferenza di un cerchio di raggio 34: serve al tratteggio che disegna
  // l'arco. Scritta una volta invece che ripetuta a mano nei due `stroke`.
  const giro = 2 * Math.PI * 34;
  const quota = report.score === null ? 0 : report.score / 100;

  return (
    <section
      data-testid="quality-panel"
      className="flex flex-col rounded-[18px] border border-[#e7e8ef] bg-card p-[22px] shadow-[0_1px_2px_rgba(16,24,40,0.025)]"
    >
      <h2 className="text-[21px] font-bold text-foreground">{t("quality.title")}</h2>

      <div className="mt-3.5 flex flex-1 flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex shrink-0 items-center gap-4">
          <div className="relative size-[84px]">
            <svg viewBox="0 0 80 80" className="size-full -rotate-90" aria-hidden="true">
              <circle cx="40" cy="40" r="34" fill="none" stroke="#EEF0F5" strokeWidth="9" />
              <circle
                cx="40"
                cy="40"
                r="34"
                fill="none"
                stroke={report.score !== null && report.score >= 70 ? "#0E9F6E" : "#B26A00"}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={`${giro * quota} ${giro}`}
              />
            </svg>
            <span className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[27px] font-extrabold leading-none text-foreground">
                {report.score ?? "—"}
              </span>
              {report.score !== null && (
                <span className="text-[12px] font-semibold text-muted-foreground">/100</span>
              )}
            </span>
          </div>
          <div>
            <p className="text-[14px] font-semibold text-muted-foreground">
              {t("quality.scoreLabel")}
            </p>
            <p
              data-testid="quality-mood"
              className="mt-0.5 text-[16px] font-bold text-foreground"
            >
              {t(qualityMoodKey(report.score) as TranslationKey)}
            </p>
          </div>
        </div>

        <ul data-testid="quality-checks" className="min-w-0 flex-1 space-y-[5px]">
          {report.checks.map((check) => (
            <li
              key={check.id}
              data-testid={`quality-check-${check.id}`}
              data-state={check.state}
              className="flex items-center justify-between gap-2 text-[13px]"
            >
              <span className={cn("truncate", check.state === "nd" ? "text-muted-foreground" : "text-foreground")}>
                {t(QUALITY_LABEL_KEY[check.id] as TranslationKey)}
              </span>
              {check.state === "ok" && (
                <Check className="size-5 shrink-0 text-emerald-600" aria-label="ok" />
              )}
              {check.state === "warn" && (
                <TriangleAlert
                  className="size-5 shrink-0 text-amber-500"
                  aria-label={String(check.failing ?? "")}
                />
              )}
              {check.state === "nd" && (
                <span className="flex shrink-0 items-center gap-1 text-[11.5px] font-medium text-muted-foreground">
                  {t("quality.nv")}
                  <Clock3 className="size-4" aria-hidden="true" />
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>

      {/* Dichiarato dentro il widget, non in una nota di rilascio: chi guarda
          un punteggio deve sapere che cosa NON è stato guardato. */}
      {nd > 0 && (
        <p data-testid="quality-nd-note" className="mt-auto pt-3 text-[12px] leading-[1.4] text-muted-foreground">
          {t("quality.ndNote", { n: String(nd) })}
        </p>
      )}

      <Link
        href="/attivita"
        data-testid="quality-open"
        className="mt-3 inline-flex items-center gap-1 text-[14px] font-semibold text-marchio-testo transition hover:text-marchio-testo"
      >
        {t("quality.open")}
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </section>
  );
};
