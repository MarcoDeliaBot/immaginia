"use client";

// Menu azioni su un elemento della libreria (Marco 23/7: "il menu deve
// permettere di trovare contenuti simili e di segnalare con il ticket").
// Come su Canva: un "…" che apre tag + "Trova contenuti simili" (ricerca per
// tag) + "Segnala" (crea un ticket via /api/tickets, categoria segnalazione).
import { useState, type MouseEvent } from "react";
import { Flag, MoreHorizontal, Search } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

interface ElementActionMenuProps {
  /** etichetta leggibile dell'elemento (per la segnalazione) */
  label: string;
  /** tag dell'elemento (mostrati come chip + usati per "trova simili") */
  tags: string[];
  /** avvia la ricerca di contenuti simili (di solito setQ(primo tag utile)) */
  onFindSimilar: () => void;
  className?: string;
}

export const ElementActionMenu = ({
  label,
  tags,
  onFindSimilar,
  className,
}: ElementActionMenuProps) => {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);

  const stop = (e: MouseEvent) => e.stopPropagation();

  const report = async (e: MouseEvent) => {
    e.stopPropagation();
    if (reporting) return;
    setReporting(true);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: `${t("elements.reportSubject")}: ${label}`,
          category: "segnalazione",
          message: `${t("elements.reportBody")} "${label}".${tags.length ? ` Tag: ${tags.join(", ")}.` : ""}`,
        }),
      });
      if (!res.ok) throw new Error();
      toast.success(t("elements.reported"));
    } catch {
      toast.error(t("elements.reportFailed"));
    } finally {
      setReporting(false);
      setOpen(false);
    }
  };

  const findSimilar = (e: MouseEvent) => {
    e.stopPropagation();
    onFindSimilar();
    setOpen(false);
  };

  const shownTags = tags.filter(Boolean).slice(0, 6);

  return (
    <div className={cn("absolute right-1 top-1 z-10", className)} onClick={stop}>
      <button
        type="button"
        data-testid="element-menu-trigger"
        aria-label={t("elements.more")}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        className={cn(
          "grid size-6 place-items-center rounded-md bg-card/95 text-muted-foreground shadow-sm ring-1 ring-border transition hover:text-foreground",
          !open && "opacity-0 group-hover:opacity-100",
        )}
      >
        <MoreHorizontal className="size-4" />
      </button>

      {open && (
        <>
          {/* click-away */}
          <div
            className="fixed inset-0 z-40"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
            }}
          />
          <div
            data-testid="element-menu-popover"
            onClick={stop}
            className="absolute right-0 top-7 z-50 w-56 rounded-xl border bg-card p-2 shadow-[0_10px_30px_rgba(26,21,51,0.16)]"
          >
            {shownTags.length > 0 && (
              <div className="mb-1 flex flex-wrap gap-1 px-1 pb-1">
                {shownTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
            <button
              type="button"
              data-testid="element-menu-similar"
              onClick={findSimilar}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-foreground hover:bg-muted"
            >
              <Search className="size-4 text-muted-foreground" />
              {t("elements.findSimilar")}
            </button>
            <button
              type="button"
              data-testid="element-menu-report"
              onClick={report}
              disabled={reporting}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-foreground hover:bg-muted disabled:opacity-50"
            >
              <Flag className="size-4 text-muted-foreground" />
              {t("elements.report")}
            </button>
          </div>
        </>
      )}
    </div>
  );
};
