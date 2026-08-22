"use client";

// Pannello "?" delle scorciatoie da tastiera — HOST LEGGERO (voce 95, residuo
// apertura editor). Resta eager solo lo stretto necessario: il bottone "?", lo
// stato e il listener del tasto. Il corpo pesante (isMac/MOD/ALT, le righe con
// tutte le `sc.*`, il dialogo, `createPortal`) vive nel SHELL differito
// `shortcuts-help-shell.tsx`, montato via next/dynamic SOLO a pannello aperto —
// cosi' non scende all'apertura dell'editor.
// Le scorciatoie rispecchiano src/features/editor/hooks/use-hotkeys.ts.

import { useEffect, useState } from "react";
import { Keyboard } from "lucide-react";
import dynamic from "next/dynamic";

import { useI18n } from "@/lib/i18n";

// Il corpo del pannello scende SOLO quando serve (alla prima apertura).
const ShortcutsHelpShell = dynamic(
  () =>
    import("@/features/editor/help/shortcuts-help-shell").then(
      (m) => m.ShortcutsHelpShell,
    ),
  { ssr: false, loading: () => null },
);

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

  if (typeof document === "undefined") return null;

  return (
    <>
      {/* bottoncino fluttuante sempre disponibile */}
      <button
        type="button"
        data-testid="shortcuts-open"
        onClick={() => setOpen(true)}
        title={`${t("sc.title")} (?)`}
        aria-label={t("sc.title")}
        className="fixed bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] left-4 z-[80] grid size-10 place-items-center rounded-full border border-border bg-card/90 text-muted-foreground shadow-md backdrop-blur transition hover:text-marchio-testo hover:shadow-lg lg:bottom-16 lg:left-[108px] lg:size-9"
      >
        <Keyboard className="size-4.5" />
      </button>

      {open && <ShortcutsHelpShell onClose={() => setOpen(false)} />}
    </>
  );
};
