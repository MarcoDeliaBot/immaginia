"use client";

// ─────────────────────────────────────────────────────────────────────────────
// DOCK DEL PROGETTO (Marco 19/7: "aggiungi al singolo progetto il log
// visibile in basso a sinistra + le NOTE"). Barretta in basso a sinistra
// nell'editor con due strumenti:
//  • Note   → appiccica un post-it giallo d'esempio sul foglio (le note
//             esistevano solo nel menu tasto-destro: ora hanno una porta
//             visibile). Escluse dagli export, salvate nel progetto.
//  • Log    → pannello a scomparsa con la CRONOLOGIA di questo progetto
//             (creato, rinominato, template applicato, esportato…), letta
//             da GET /api/activity?projectId=… con data e ora.
// In demo la cronologia è vuota (nessun progetto reale) ma il post-it
// funziona lo stesso, così la feature è dimostrabile.
// ─────────────────────────────────────────────────────────────────────────────

import { useQuery } from "@tanstack/react-query";
import { History, StickyNote, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { useI18n, TranslationKey } from "@/lib/i18n";
import type { Editor } from "@/features/editor/types";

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

export const ProjectDock = ({
  editor,
  projectId,
  demo,
  open,
  onToggle,
}: {
  editor: Editor | undefined;
  projectId: string;
  demo?: boolean;
  open: boolean;
  onToggle: (v: boolean) => void;
}) => {
  const { t, lang } = useI18n();

  const { data, isLoading, refetch } = useQuery<ActivityRow[]>({
    queryKey: ["project-activity", projectId],
    queryFn: async () => {
      const r = await fetch(`/api/activity?projectId=${encodeURIComponent(projectId)}`);
      if (!r.ok) return [];
      const j = await r.json();
      return j.data ?? [];
    },
    enabled: open && !demo, // demo non ha progetto reale
    staleTime: 15_000,
  });

  const rows = data ?? [];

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

  const label = (action: string) => {
    if (action.startsWith("export."))
      return t("activity.exportFmt", { fmt: action.slice(7).toUpperCase() });
    return t(ACTION_KEYS[action] ?? ("activity.other" as TranslationKey));
  };

  const addExampleNote = () => {
    editor?.addNote(t("note.example"));
  };

  return (
    <div className="absolute bottom-4 left-4 z-40 flex flex-col items-start gap-2">
      {/* pannello cronologia (si apre verso l'alto) */}
      {open && (
        <div
          data-testid="project-log"
          className="w-[320px] max-h-[46vh] overflow-y-auto rounded-2xl border bg-white p-3 shadow-2xl"
        >
          <div className="mb-2 flex items-center justify-between">
            <h4 className="flex items-center gap-2 text-[15px] font-semibold text-slate-800">
              <History className="size-4 text-primary" />
              {t("dock.historyTitle")}
            </h4>
            <button
              type="button"
              aria-label="close"
              onClick={() => onToggle(false)}
              className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
            >
              <X className="size-4" />
            </button>
          </div>
          {demo ? (
            <p className="px-1 py-3 text-[13px] leading-snug text-muted-foreground">
              {t("dock.demoHint")}
            </p>
          ) : isLoading ? (
            <p className="px-1 py-3 text-[13px] text-muted-foreground">{t("dock.loading")}</p>
          ) : rows.length === 0 ? (
            <p className="px-1 py-3 text-[13px] leading-snug text-muted-foreground">
              {t("dock.empty")}
            </p>
          ) : (
            <ul className="space-y-1">
              {rows.map((r) => (
                <li
                  key={r.id}
                  className="flex items-baseline gap-2.5 rounded-lg px-2 py-1.5 hover:bg-slate-50"
                >
                  <span className="shrink-0 tabular-nums text-[12px] text-muted-foreground">
                    {fmt(r.createdAt)}
                  </span>
                  <span className="text-[13px] text-slate-700">
                    {label(r.action)}
                    {r.meta ? (
                      <span className="font-medium text-slate-900"> · {r.meta}</span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* barretta strumenti (stile screenshot: Note · Cronologia) */}
      <div className="flex items-center gap-1 rounded-full border bg-white p-1 shadow-lg">
        <button
          type="button"
          data-testid="dock-note"
          onClick={addExampleNote}
          className="flex items-center gap-2 rounded-full px-3 py-2 text-[14px] font-medium text-slate-700 transition hover:bg-amber-50 hover:text-amber-700"
          title={t("dock.noteHint")}
        >
          <StickyNote className="size-[18px]" />
          {t("dock.notes")}
        </button>
        <div className="h-6 w-px bg-slate-200" />
        <button
          type="button"
          data-testid="dock-history"
          onClick={() => {
            const next = !open;
            onToggle(next);
            if (next && !demo) void refetch();
          }}
          className={cn(
            "flex items-center gap-2 rounded-full px-3 py-2 text-[14px] font-medium transition",
            open
              ? "bg-primary/10 text-primary"
              : "text-slate-700 hover:bg-slate-100",
          )}
        >
          <History className="size-[18px]" />
          {t("dock.history")}
        </button>
      </div>
    </div>
  );
};
