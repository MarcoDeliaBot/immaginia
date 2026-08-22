"use client";

// Corpo pesante del pannello "?" — SHELL DIFFERITO (voce 95, residuo apertura
// editor). Caricato via next/dynamic dall'host SOLO a pannello aperto: qui
// vivono isMac/MOD/ALT, le righe (tutte le `sc.*`), il dialogo e `createPortal`.
// Riceve `onClose`: clic sullo sfondo e X chiudono. Testid, testo, scorciatoie,
// ruoli/aria e comportamento sono IDENTICI alla versione non spezzata.

import { createPortal } from "react-dom";
import { Keyboard, X } from "lucide-react";

import { useI18n } from "@/lib/i18n";

const isMac =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent || "");
const MOD = isMac ? "⌘" : "Ctrl";
const ALT = isMac ? "⌥" : "Alt";

export const ShortcutsHelpShell = ({ onClose }: { onClose: () => void }) => {
  const { t } = useI18n();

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
    <div
      data-testid="shortcuts-panel"
      role="dialog"
      aria-modal="true"
      aria-label={t("sc.title")}
      className="fixed inset-0 z-[75] flex items-center justify-center p-4"
    >
      <div
        className="absolute inset-0 bg-[var(--sovrapposizione)] backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-primary/10 text-marchio-testo">
              <Keyboard className="size-5" />
            </span>
            <div>
              <h2 className="text-[16px] font-semibold text-foreground">{t("sc.title")}</h2>
              <p className="text-min text-muted-foreground">{t("sc.hint")}</p>
            </div>
          </div>
          <button
            type="button"
            data-testid="shortcuts-close"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-4 divide-y divide-slate-100">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between gap-3 py-2">
              <span className="text-[14px] text-muted-foreground">{r.label}</span>
              <kbd className="shrink-0 rounded-md border border-border bg-muted px-2 py-1 text-min font-medium tabular-nums text-foreground">
                {r.keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
};
