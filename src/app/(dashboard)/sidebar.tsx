"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";

import { Spark } from "@/components/brand";
import { Wordmark } from "@/components/brand/wordmark";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { SidebarRoutes } from "./sidebar-routes";

// ─────────────────────────────────────────────────────────────────────────────
// BARRA LATERALE APRIBILE (27/7, Cockpit 3).
//
// «Barra laterale che si apre con le parole accanto alle icone, invece di
// chiedere di ricordarsele.» Era solo icone dal 19/7, con il nome in un
// tooltip: il tooltip funziona per chi gia' sa cosa cerca, e non serve a niente
// per chi sta imparando dove sono le cose.
//
// ── PERCHE' APRIBILE E NON APERTA E BASTA ──
// Aperta sempre costa 130 pixel di larghezza a chi la barra la conosce a
// memoria — e su un portatile quei pixel sono anteprime di progetti in meno.
// La scelta resta a chi lavora, e **si ricorda**: cambiarla a ogni apertura
// sarebbe una domanda ripetuta ogni giorno.
// ─────────────────────────────────────────────────────────────────────────────

const CHIAVE = "immaginia.sidebar.expanded";

export const Sidebar = () => {
  const { t } = useI18n();
  // Si parte SEMPRE chiusa e si legge la scelta dopo il mount: leggere
  // `localStorage` durante il render farebbe divergere quello che il server ha
  // disegnato da quello che il browser disegna subito dopo.
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    try {
      setExpanded(localStorage.getItem(CHIAVE) === "1");
    } catch {
      /* modalita' privata: resta chiusa, che e' il comportamento di prima */
    }
  }, []);

  // Il contenuto della pagina segue la larghezza della barra.
  useEffect(() => {
    document.documentElement.style.setProperty(
      "--sidebar-w",
      expanded ? "212px" : "76px",
    );
  }, [expanded]);

  const cambia = () => {
    setExpanded((prima) => {
      const dopo = !prima;
      try {
        localStorage.setItem(CHIAVE, dopo ? "1" : "0");
      } catch {
        /* la scelta vale per questa sessione invece di far fallire il clic */
      }
      return dopo;
    });
  };

  return (
    <aside
      data-testid="dashboard-mobile-nav"
      data-expanded={expanded ? "1" : "0"}
      className={cn(
        "fixed inset-x-0 bottom-0 z-[70] flex h-[calc(72px+env(safe-area-inset-bottom))] min-w-0 border-t bg-muted/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:left-0 lg:top-0 lg:h-full lg:flex-col lg:border-r lg:border-t-0 lg:bg-muted lg:pb-0",
        expanded ? "lg:w-[212px]" : "lg:w-[76px]",
      )}
    >
      <div className="hidden h-[68px] items-center justify-between px-2 lg:flex">
        <Link
          href="/dashboard"
          aria-label="Immaginia"
          className="flex min-w-0 items-center gap-2 transition hover:opacity-75"
        >
          <Spark className="size-7 shrink-0 text-primary" />
          {expanded && <Wordmark className="h-4 w-auto text-foreground" />}
        </Link>
        <button
          type="button"
          data-testid="sidebar-toggle"
          onClick={cambia}
          aria-label={t("dash.home")}
          aria-expanded={expanded}
          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white hover:text-foreground"
        >
          {expanded ? (
            <PanelLeftClose className="size-4" />
          ) : (
            <PanelLeftOpen className="size-4" />
          )}
        </button>
      </div>
      <SidebarRoutes expanded={expanded} />
    </aside>
  );
};
