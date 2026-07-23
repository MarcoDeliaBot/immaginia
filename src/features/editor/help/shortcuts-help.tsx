"use client";

// Pannello "?" delle scorciatoie da tastiera (roadmap: "un pannello ? che le
// elenchi tutte"). Componente ISOLATO: gestisce il proprio stato, si apre col
// tasto "?" o col bottoncino fluttuante, si chiude con Esc o clic fuori.
// Le scorciatoie rispecchiano src/features/editor/hooks/use-hotkeys.ts.

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Keyboard, X } from "lucide-react";

import { useI18n } from "@/lib/i18n";

const isMac =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent || "");
const MOD = isMac ? "⌘" : "Ctrl";
const ALT = isMac ? "⌥" : "Alt";

export const ShortcutsHelp = () => {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const inField =
        !!el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.isContentEditable);
      if (e.key === "?" && !inField) {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const rows: { keys: string; label: string }[] = [
    { keys: `${MOD} + Z`, label: t("sc.undo") },
    { keys: `${MOD} + Shift + Z`, label: t("sc.redo") },
    { keys: `${MOD} + C`, label: t("sc.copy") },
    { keys: `${MOD} + V`, label: t("sc.paste") },
    { keys: `${MOD} + D`, label: t("sc.duplicate") },
    { keys: `${MOD} + A`, label: t("sc.selectAll") },
    { keys: `${MOD} + G · ${MOD} + Shift + G`, label: t("sc.group") },
    { keys: `${MOD} + S`, label: t("sc.save") },
    { keys: `${MOD} + ] · ${MOD} + [`, label: t("sc.layerOrder") },
    { keys: `${MOD} + ${ALT} + ] · [`, label: t("sc.layerEnds") },
    { keys: "Delete · Backspace", label: t("sc.delete") },
    { keys: "← ↑ → ↓", label: t("sc.nudge") },
    { keys: "Shift + ← ↑ → ↓", label: t("sc.nudge10") },
  ];

  if (typeof document === "undefined") return null;

  return createPortal(
    <>
      {/* bottoncino fluttuante sempre disponibile */}
      <button
        type="button"
        data-testid="shortcuts-open"
        onClick={() => setOpen(true)}
        title={`${t("sc.title")} (?)`}
        aria-label={t("sc.title")}
        className="fixed bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] left-4 z-[80] grid size-10 place-items-center rounded-full border border-slate-200 bg-white/90 text-slate-500 shadow-md backdrop-blur transition hover:text-primary hover:shadow-lg lg:bottom-16 lg:left-[108px] lg:size-9"
      >
        <Keyboard className="size-4.5" />
      </button>

      {open && (
        <div
          data-testid="shortcuts-panel"
          role="dialog"
          aria-modal="true"
          aria-label={t("sc.title")}
          className="fixed inset-0 z-[75] flex items-center justify-center p-4"
        >
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Keyboard className="size-5" />
                </span>
                <div>
                  <h2 className="text-[16px] font-semibold text-slate-800">{t("sc.title")}</h2>
                  <p className="text-[12.5px] text-slate-400">{t("sc.hint")}</p>
                </div>
              </div>
              <button
                type="button"
                data-testid="shortcuts-close"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="grid size-8 place-items-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-4 divide-y divide-slate-100">
              {rows.map((r) => (
                <div key={r.label} className="flex items-center justify-between gap-3 py-2">
                  <span className="text-[14px] text-slate-600">{r.label}</span>
                  <kbd className="shrink-0 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[12.5px] font-medium tabular-nums text-slate-700">
                    {r.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>,
    document.body,
  );
};
