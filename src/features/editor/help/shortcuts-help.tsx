"use client";

// Pannello "?" delle scorciatoie da tastiera — HOST LEGGERO (voce 95, residuo
// apertura editor). Resta eager solo lo stretto necessario: lo stato, il
// listener del tasto «?» e — dalla voce 274 — il listener dell'EVENTO
// «immaginia.sc-apri» con cui il menu ? apre il pannello. Il corpo pesante
// (isMac/MOD/ALT, le righe con tutte le `sc.*`, il dialogo, `createPortal`)
// vive nel SHELL differito `shortcuts-help-shell.tsx`, montato via
// next/dynamic SOLO a pannello aperto — cosi' non scende all'apertura
// dell'editor.
// Le scorciatoie rispecchiano src/features/editor/hooks/use-hotkeys.ts.
//
// ⚠️ VOCE 274 (31/8): il BOTTONCINO fluttuante È STATO TOLTO — le scorciatoie
// si raggiungono SOLO dal menu ? (HelpAssistant), che manda l'evento
// `immaginia.sc-apri`. Il tasto «?» continua ad aprire e chiudere, come prima.

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

// Il corpo del pannello scende SOLO quando serve (alla prima apertura).
const ShortcutsHelpShell = dynamic(
  () =>
    import("@/features/editor/help/shortcuts-help-shell").then(
      (m) => m.ShortcutsHelpShell,
    ),
  { ssr: false, loading: () => null },
);

/** L'evento con cui il menu ? (HelpAssistant) apre il pannello (voce 274). */
export const SC_APRI_EVENTO = "immaginia.sc-apri";

export const ShortcutsHelp = () => {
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
    // VOCE 274: il menu ? apre il pannello con questo evento — il bottone
    // fluttuante è stato tolto dalla barra.
    const apri = () => setOpen(true);
    window.addEventListener(SC_APRI_EVENTO, apri);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(SC_APRI_EVENTO, apri);
    };
  }, []);

  if (typeof document === "undefined") return null;

  return <>{open && <ShortcutsHelpShell onClose={() => setOpen(false)} />}</>;
};
