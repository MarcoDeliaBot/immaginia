"use client";

import { Suspense, useEffect, useState } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";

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
  // APERTA DI DEFAULT dal 27/7 (riferimento approvato): la barra sola-icone
  // costringe a ricordarsi cosa fa ogni simbolo, e il riferimento mostra le
  // parole accanto. Chi la vuole stretta la chiude una volta e la scelta resta.
  //
  // Si parte comunque da `false` nel render e si legge la preferenza dopo il
  // mount: leggere `localStorage` durante il render farebbe divergere quello
  // che il server ha disegnato da quello che il browser disegna subito dopo.
  // Quindi «di default aperta» significa: **assenza di scelta = aperta**.
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    try {
      const scelta = localStorage.getItem(CHIAVE);
      setExpanded(scelta === null ? true : scelta === "1");
    } catch {
      setExpanded(true);
    }
  }, []);

  // Il contenuto della pagina segue la larghezza della barra.
  useEffect(() => {
    document.documentElement.style.setProperty(
      "--sidebar-w",
      expanded ? "196px" : "76px",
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
        "fixed inset-x-0 bottom-0 z-[70] flex h-[calc(72px+env(safe-area-inset-bottom))] min-w-0 border-t bg-muted/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:fixed lg:left-0 lg:top-[72px] lg:h-[calc(100dvh-72px)] lg:flex-col lg:border-r lg:border-t-0 lg:bg-muted lg:pb-0",
        expanded ? "lg:w-[196px]" : "lg:w-[76px]",
      )}
    >
      {/* NIENTE sopra le voci (27/7, correttivo pixel): qui c'era
          l'interruttore di apertura, e nell'angolo in alto a sinistra si
          vedevano due marchi a due centimetri l'uno dall'altro — il simbolo
          della testata e questo controllo. Nel riferimento la barra comincia
          direttamente da «Home».
          L'interruttore non e' sparito: e' sceso in fondo, sotto Impostazioni,
          dove non compete con l'identita' del prodotto. */}
      {/* ⚠️ Il confine sta QUI, e avvolge solo la barra (6/8). `SidebarRoutes`
          legge `useSearchParams()` per sapere se si e' nel cestino, e quel hook
          pretende un `Suspense` sopra di se'. Metterlo attorno alla sola barra
          e' il prezzo minimo: il timore scritto nel commento precedente era «un
          confine su tutto il ramo», e non serve. Nessun `fallback` visibile —
          la barra e' gia' resa dal server e non deve lampeggiare. */}
      <Suspense fallback={null}>
        <SidebarRoutes expanded={expanded} onToggle={cambia} />
      </Suspense>
    </aside>
  );
};
