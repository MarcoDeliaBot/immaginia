"use client";

// ─────────────────────────────────────────────────────────────────────────────
// L'ASCOLTO DI CTRL+K, E NIENT'ALTRO (voce 1b, 29/7).
//
// Questo file — e solo questo — sta nel pacchetto iniziale dell'editor. Elenco
// dei comandi, etichette e finestra vivono in `command-palette-shell.tsx`, che
// arriva alla PRIMA pressione del tasto.
//
// La divisione non è estetica, è misurata: tenendo l'elenco qui, il pacchetto
// iniziale cresceva di 1465 byte. Li pagava anche chi non preme mai Ctrl+K —
// cioè quasi tutti, il primo giorno.
// ─────────────────────────────────────────────────────────────────────────────
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";

import type { ActiveTool, Editor } from "@/features/editor/types";

const CommandPaletteShell = dynamic(
  () => import("./command-palette-shell").then((m) => m.CommandPaletteShell),
  { ssr: false },
);

interface Props {
  editor: Editor | undefined;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

export const CommandPaletteHost = ({ editor, onChangeActiveTool }: Props) => {
  const [aperta, setAperta] = useState(false);

  useEffect(() => {
    const suTasto = (e: KeyboardEvent) => {
      // Ctrl+K su Windows/Linux, Cmd+K su Mac: la stessa scorciatoia degli
      // strumenti da cui la gente arriva.
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setAperta((v) => !v);
      }
    };
    window.addEventListener("keydown", suTasto);
    return () => window.removeEventListener("keydown", suTasto);
  }, []);

  const chiudi = useCallback(() => setAperta(false), []);

  if (!aperta) return null;
  return (
    <CommandPaletteShell
      editor={editor}
      onChangeActiveTool={onChangeActiveTool}
      onClose={chiudi}
    />
  );
};
