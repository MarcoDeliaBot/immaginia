"use client";

import { useEffect, useState } from "react";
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
        "fixed inset-x-0 bottom-0 z-[70] flex h-[calc(72px+env(safe-area-inset-bottom))] relative min-w-0 border-t bg-muted/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:fixed lg:left-0 lg:top-[72px] lg:h-[calc(100dvh-72px)] lg:flex-col lg:border-r lg:border-t-0 lg:bg-muted lg:pb-0",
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
      {/* ── TELEFONO: DUE CONTENITORI, NON UNO (5/8) ──────────────────────
          Per tre giri ho provato a far convivere la fila che scorre e la
          griglia che va a capo nello stesso `div`: ogni volta una vinceva
          sull'altra — barra a 802px, l'ultima voce a 382px su 320 di schermo.
          Non era un selettore da aggiustare: erano due impaginazioni
          incompatibili chieste allo stesso elemento.

          `<details>` invece di stato React: apertura e chiusura le fa il
          browser. Le classi stanno in `globals.css` perché le stringhe Tailwind
          pesano nel bundle JavaScript, e qui il margine è di poche centinaia
          di byte. */}
      <details className="nav-box">
        <summary data-testid="nav-altro" className="nav-altro-summary">
          <span className="nav-punti" aria-hidden>•••</span>
          <span className="nav-altro-testo">{t("dash.nav.more")}</span>
        </summary>
        <div data-testid="nav-pannello" className="nav-pannello">
          <SidebarRoutes expanded={expanded} onToggle={cambia} soloMobile="secondarie" />
        </div>
      </details>
      <div data-testid="nav-barra" className="nav-barra">
        <SidebarRoutes expanded={expanded} onToggle={cambia} soloMobile="principali" />
      </div>
      <div className="nav-desktop">
        <SidebarRoutes expanded={expanded} onToggle={cambia} />
      </div>
    </aside>
  );
};
