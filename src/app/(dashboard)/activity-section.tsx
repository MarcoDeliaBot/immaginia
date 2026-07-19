"use client";

// ─────────────────────────────────────────────────────────────────────────────
// ATTIVITÀ RECENTE (Marco 18-19/7: "tieni traccia di chi fa cosa, con
// orario"): timeline delle ultime azioni sui progetti — creazione,
// rinomina, duplicazione, eliminazione — con data e ora locali.
// Collassata di default per non rubare spazio; il log completo vive in
// tabella activity_log (GET /api/activity).
// ─────────────────────────────────────────────────────────────────────────────

import { useQuery } from "@tanstack/react-query";
import { ChevronDown, History } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";
import { useI18n, TranslationKey } from "@/lib/i18n";

interface ActivityRow {
  id: string;
  action: string;
  targetId: string | null;
  meta: string | null;
  createdAt: string;
}

const ACTION_KEYS: Record<string, TranslationKey> = {
  "project.create": "activity.create",
  "project.rename": "activity.rename",
  "project.duplicate": "activity.duplicate",
  "project.delete": "activity.delete",
  "template.use": "activity.template",
};

// "export.png" → "Design esportato (PNG)": una sola chiave i18n col
// formato come parametro, invece di una chiave per formato
const actionLabel = (
  t: ReturnType<typeof useI18n>["t"],
  action: string,
): string => {
  if (action.startsWith("export.")) {
    return t("activity.exportFmt", { fmt: action.slice(7).toUpperCase() });
  }
  return t(ACTION_KEYS[action] ?? ("activity.other" as TranslationKey));
};

export const ActivitySection = () => {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(false);

  const { data } = useQuery<ActivityRow[]>({
    queryKey: ["activity"],
    queryFn: async () => {
      const r = await fetch("/api/activity");
      if (!r.ok) return [];
      const j = await r.json();
      return j.data ?? [];
    },
    staleTime: 30_000,
  });

  const rows = data ?? [];
  if (!rows.length) return null;

  const fmt = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(lang, {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="mt-8" data-testid="activity-section">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 text-[17px] font-semibold text-slate-800"
      >
        <History className="size-5 text-primary" />
        {t("activity.title")}
        <ChevronDown className={cn("size-4 text-muted-foreground transition", open && "rotate-180")} />
      </button>
      {open && (
        <ul className="mt-3 space-y-1.5">
          {rows.slice(0, 20).map((r) => (
            <li
              key={r.id}
              className="flex items-baseline gap-3 rounded-lg border bg-white px-3 py-2"
            >
              <span className="shrink-0 tabular-nums text-[13px] text-muted-foreground">
                {fmt(r.createdAt)}
              </span>
              <span className="text-[14px] text-slate-700">
                {actionLabel(t, r.action)}
                {r.meta ? (
                  <span className="font-medium text-slate-900"> · {r.meta}</span>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
