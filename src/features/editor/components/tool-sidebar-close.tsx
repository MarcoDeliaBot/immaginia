"use client";

import { useContext } from "react";
import { ChevronDown, ChevronUp, ChevronsLeft } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { TavolaStrumentiContesto } from "@/features/editor/components/tavola-strumenti-contesto";
import { versoDellaFreccia } from "@/features/editor/utils/tavola-strumenti";

interface ToolSidebarCloseProps {
  onClick: () => void;
};

// ── ⚠️ QUI C'ERA UNA FRECCIA CHE DICEVA IL CONTRARIO (16/8, Marco) ──────────
// L'icona era `ChevronsLeft` con `rotate-90`, sempre, senza guardare niente: su
// telefono quella rotazione la fa puntare in ALTO, cioè verso la tela, mentre
// il pannello era già aperto. Chi la guardava leggeva «apri» sul comando che
// chiude — e restava senza una via per tornare al foglio.
// Adesso il verso lo decide lo STATO (`versoDellaFreccia`), e su desktop resta
// la doppia freccia orizzontale: lì il pannello non se ne va in basso, si
// richiude di lato.
export const ToolSidebarClose = ({
  onClick,
}: ToolSidebarCloseProps) => {
  const { t } = useI18n();
  const tavola = useContext(TavolaStrumentiContesto);
  const aperta = tavola?.aperta ?? true;
  // Dentro la tavola si chiude passando dal guscio, che anima l'uscita e
  // riporta il focus. Fuori (desktop, o un pannello reso da solo) vale l'azione
  // che il pannello ha sempre passato.
  const chiudi = tavola?.chiudi ?? onClick;
  const Freccia = versoDellaFreccia(aperta) === "giu" ? ChevronDown : ChevronUp;

  return (
    <button
      type="button"
      onClick={chiudi}
      data-testid="tool-sidebar-close"
      aria-expanded={aperta}
      aria-label={t(aperta ? "editor.panel.close" : "editor.panel.open")}
      className="group absolute right-2 top-2 z-10 flex size-11 items-center justify-center rounded-full border bg-card shadow-sm lg:-right-[1.80rem] lg:top-1/2 lg:h-[70px] lg:w-auto lg:-translate-y-1/2 lg:rounded-l-none lg:rounded-r-xl lg:border-l-0 lg:px-1 lg:pr-2 lg:shadow-none"
    >
      <Freccia className="size-6 text-foreground transition group-hover:opacity-75 lg:hidden" />
      <ChevronsLeft className="hidden size-4 text-foreground transition group-hover:opacity-75 lg:block" />
    </button>
  );
};
