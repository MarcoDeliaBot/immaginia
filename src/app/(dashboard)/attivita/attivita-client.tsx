"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LA TUA ATTIVITÀ — pagina dedicata (26/7, richiesta di Marco).
//
// Prima era un accordion chiuso in fondo alla Dashboard: competeva con
// progetti e modelli per l'attenzione, allungava la pagina che si apre più
// spesso, e per vederlo bisognava sapere che c'era. La Dashboard è il posto
// dove si crea; guardarsi indietro è un'altra cosa e merita una pagina sua.
//
// Il raggruppamento per giorno sta in `lib/activity-view.ts` (puro, con test):
// «che cosa ho fatto martedì» è la domanda vera, e un elenco piatto non la
// lascia rispondere.
// ─────────────────────────────────────────────────────────────────────────────

import { useQuery } from "@tanstack/react-query";
import { History, Lock } from "lucide-react";

import { useI18n, type TranslationKey } from "@/lib/i18n";
import {

  busiestDay,
  countByAction,
  groupActivityByDay,
  type ActivityRow,
} from "@/lib/activity-view";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enDashboard } from "@/lib/i18n/en-dashboard";

// Voce 32 (lettera 263): chi le mostra le registra — fuori dal pacchetto iniziale.
registraDizionarioExtra(enDashboard);

const ACTION_KEYS: Record<string, TranslationKey> = {
  "project.create": "activity.create",
  "project.rename": "activity.rename",
  "project.duplicate": "activity.duplicate",
  "project.delete": "activity.delete",
  "template.use": "activity.template",
};

const actionLabel = (
  t: ReturnType<typeof useI18n>["t"],
  action: string,
): string => {
  if (action.startsWith("export."))
    return t("activity.exportFmt", { fmt: action.slice(7).toUpperCase() });
  if (action === "export") return t("activity.exportFmt", { fmt: "" }).trim();
  return t(ACTION_KEYS[action] ?? ("activity.other" as TranslationKey));
};

export const AttivitaClient = () => {
  const { t, lang } = useI18n();

  const { data, isLoading } = useQuery<ActivityRow[]>({
    queryKey: ["activity", "full"],
    queryFn: async () => {
      try {
        const response = await fetch("/api/activity?limit=200", { cache: "no-store" });
        if (!response.ok) return [];
        const body = await response.json();
        return Array.isArray(body?.data) ? body.data : [];
      } catch {
        return [];
      }
    },
    staleTime: 30_000,
  });

  const rows = data ?? [];
  // `new Date()` una volta sola qui: il modulo puro riceve l'istante da fuori.
  const groups = groupActivityByDay(rows, new Date());
  const busiest = busiestDay(groups);
  const counts = countByAction(rows);

  const dayLabel = (group: (typeof groups)[number]) => {
    if (group.kind === "today") return t("attivita.today");
    if (group.kind === "yesterday") return t("attivita.yesterday");
    try {
      const [year, month, date] = group.day.split("-").map(Number);
      return new Date(year, month - 1, date).toLocaleDateString(lang, {
        weekday: "long",
        day: "numeric",
        month: "long",
      });
    } catch {
      return group.day;
    }
  };

  const time = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString(lang, {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  };

  return (
    <div className="flex flex-col gap-6" data-testid="attivita-page">
      <header className="flex flex-col gap-1">
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-foreground">
          <History className="size-6 text-marchio-testo" aria-hidden />
          {t("attivita.title")}
        </h1>
        <p className="max-w-3xl text-[15px] leading-6 text-muted-foreground">
          {t("attivita.subtitle")}
        </p>
      </header>

      {rows.length > 0 && (
        <section
          data-testid="attivita-riepilogo"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-border bg-muted px-4 py-3"
        >
          <span className="text-nota font-medium text-foreground">
            {t("attivita.total", { n: rows.length })}
          </span>
          {busiest && (
            <span className="text-[14px] text-muted-foreground">
              {t("attivita.busiest", { day: dayLabel(busiest) })}
            </span>
          )}
          {counts.slice(0, 3).map((entry) => (
            <span
              key={entry.action}
              data-testid={`attivita-conta-${entry.action}`}
              className="rounded-full bg-card px-2.5 py-0.5 text-min text-foreground ring-1 ring-border"
            >
              {actionLabel(t, entry.action)} · {entry.count}
            </span>
          ))}
        </section>
      )}

      {isLoading ? (
        <p className="text-[15px] text-muted-foreground">Caricamento…</p>
      ) : groups.length === 0 ? (
        <p data-testid="attivita-empty" className="text-[15px] leading-6 text-muted-foreground">
          {t("attivita.empty")}
        </p>
      ) : (
        <div className="flex flex-col gap-6">
          {groups.map((group) => (
            <section key={group.day} data-testid={`attivita-giorno-${group.day}`}>
              <h2 className="text-[15px] font-semibold capitalize text-foreground">
                {dayLabel(group)}
              </h2>
              <ul className="mt-2 flex flex-col gap-1.5">
                {group.rows.map((row) => (
                  <li
                    key={row.id}
                    className="flex items-baseline gap-3 rounded-lg border border-border bg-card px-3 py-2"
                  >
                    <span className="shrink-0 tabular-nums text-min text-muted-foreground">
                      {time(row.createdAt)}
                    </span>
                    <span className="text-nota leading-6 text-foreground">
                      {actionLabel(t, row.action)}
                      {row.meta ? (
                        <span className="font-medium text-foreground"> · {row.meta}</span>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {/* Una cronologia delle proprie azioni va spiegata: chi la legge, a che
          serve. Dirlo dove sta il dato, non solo nell'informativa. */}
      <p className="flex items-start gap-2 text-min leading-6 text-muted-foreground">
        <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
        {t("attivita.privacy")}
      </p>
    </div>
  );
};
