import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface SidebarItemProps {
  icon: LucideIcon;
  label: string;
  /**
   * Dove porta. **Assente = è un'azione, non una destinazione** (5/8): rende un
   * `<button>` invece di un `Link`. Prima «Passa a Pro» e Feedback usavano
   * `href={pathname}` — collegamenti alla pagina corrente travestiti da azioni,
   * che un lettore di schermo annuncia come «vai a questa pagina».
   */
  href?: string;
  /**
   * La sezione in cui l'utente si trova adesso. Si vede (viola) **e si sente**:
   * rende `aria-current`, altrimenti l'informazione esiste solo per chi
   * distingue il colore. Vedi la nota accanto all'attributo, più sotto.
   */
  isActive?: boolean;
  onClick?: () => void;
  /** accento (es. Passa a Pro): icona/corona gialla */
  accent?: boolean;
  /** Barra aperta: le parole stanno accanto all'icona invece che nel tooltip. */
  expanded?: boolean;
  /** Un numero da mostrare accanto alla voce. Zero e assente non si mostrano. */
  badge?: number;
  /** Aggancio per i test, quando la voce va trovata per ruolo e non per nome. */
  testId?: string;
  /**
   * Voce mostrata ma non ancora navigabile: la pagina non esiste. Si vede la
   * struttura del menu senza che un clic porti a un 404 — che la prima volta
   * sembra un guasto e la seconda insegna a diffidare del menu intero.
   */
  disabled?: boolean;
  /**
   * Etichetta testuale accanto al nome (es. «NOVITÀ»), non un conteggio.
   * Si vede solo a barra aperta: da chiusa non c'è spazio per una parola, e
   * schiacciarla a due lettere non direbbe niente a nessuno.
   */
  badgeText?: string;
};

// Sidebar dashboard SOLO ICONE (Marco 19/7): quadrato con l'icona centrata
// + tooltip a comparsa a destra col nome (title nativo per l'accessibilità).
export const SidebarItem = ({
  icon: Icon,
  label,
  href,
  isActive,
  onClick,
  accent,
  expanded,
  badge,
  testId,
  badgeText,
  disabled,
}: SidebarItemProps) => {
  // ⚠️ Tre forme, non due (5/8): `span` se disabilitata, `Link` se porta da
  // qualche parte, `<button>` se è un'AZIONE. Prima le azioni erano `Link` con
  // `href={pathname}`, cioè «vai alla pagina in cui sei già».
  const Tag: any = disabled ? "span" : href ? Link : "button";
  return (
    <Tag
      {...(disabled
        ? { "aria-disabled": true, role: "link" }
        : href
          ? { href, onClick }
          : { type: "button", onClick })}
      // ⚠️ LO STATO ATTIVO NON PUÒ ESSERE SOLO COLORE (5/8). Fino a oggi la
      // voce corrente si riconosceva unicamente da `text-marchio-testo` /
      // `bg-primary/15`: chi usa un lettore di schermo non aveva **nessun**
      // modo di sapere in quale sezione si trovava. E le prove, non avendo
      // altro a cui aggrapparsi, leggevano quelle classi — lo stesso legame
      // fragile già pagato il 27/7 con le parole tradotte, perché una classe
      // di stile è fatta per cambiare e un attributo semantico no.
      // `page` sulle destinazioni; `true` sulle altre due forme (l'azione e la
      // voce non ancora navigabile), che non sono pagine: dire «page» di un
      // pulsante sarebbe preciso quanto la classe che ha sostituito.
      aria-current={isActive ? (href ? "page" : true) : undefined}
      data-testid={testId}
      title={label}
      aria-label={label}
      className={cn(
        "group relative flex h-[58px] min-w-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl lg:h-auto lg:min-w-0 lg:flex-none",
        disabled && "cursor-default opacity-55",
        // Aperta: icona e parola in riga. Chiusa: come prima, e il nome resta
        // nel tooltip — che pero' costringe a ricordarsi cosa fa ogni icona.
        expanded && "lg:h-[44px] lg:w-full lg:flex-row lg:justify-start lg:gap-2 lg:rounded-[11px] lg:px-2.5",
        expanded && isActive && "lg:bg-primary/15",
        expanded && !isActive && !disabled && "lg:hover:bg-card",
      )}
    >
      <div
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-xl bg-transparent transition lg:size-auto",
          !expanded && "lg:size-11 hover:bg-card",
          // Riferimento approvato: la sezione attiva ha sfondo lilla chiaro e
          // icona viola, non un bianco che su sfondo chiaro quasi non si stacca.
          isActive && !expanded && "bg-primary/15 text-marchio-testo shadow-sm",
          isActive && expanded && "text-marchio-testo",
          accent && "text-yellow-500 hover:bg-yellow-500/10",
        )}
      >
        <Icon className={cn("size-[19px] stroke-2", accent && "fill-yellow-500")} />
      </div>
      {expanded && (
        <span
          className={cn(
            "hidden min-w-0 flex-1 truncate text-min font-medium lg:block",
            // Lo stato attivo si legge anche senza colore di sfondo: il testo
            // viola e' il secondo segnale, e servono entrambi (una sezione
            // attiva riconoscibile solo dal colore sparisce a chi non lo
            // distingue).
            isActive ? "font-semibold text-marchio-testo" : "text-foreground",
          )}
        >
          {label}
        </span>
      )}
      {expanded && badgeText && (
        <span className="hidden shrink-0 rounded-full bg-primary/15 px-1 py-px text-[8.5px] font-bold uppercase leading-[13px] tracking-tight text-marchio-testo lg:block">
          {badgeText}
        </span>
      )}
      {badge !== undefined && badge > 0 && (
        <span
          data-testid="sidebar-badge"
          className={cn(
            "rounded-full bg-primary px-1.5 text-[11px] font-semibold leading-[18px] text-primary-foreground",
            !expanded && "absolute right-1 top-1 lg:right-2 lg:top-2",
          )}
        >
          {badge > 99 ? "99+" : badge}
        </span>
      )}
      <span className="block max-w-full truncate px-0.5 text-[10px] font-medium leading-none text-muted-foreground lg:hidden">
        {label}
      </span>
      {/* tooltip a comparsa (solo desktop, la sidebar è hidden lg:flex) */}
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none absolute left-full top-1/2 z-50 ml-2 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-foreground px-2.5 py-1.5 text-[13px] font-medium text-background opacity-0 shadow-lg transition group-hover:opacity-100",
          // Col nome gia' scritto accanto, il tooltip ripeterebbe la stessa cosa
          // coprendo il contenuto: si spegne.
          expanded ? "lg:hidden" : "lg:block",
        )}
      >
        {label}
      </span>
    </Tag>
  );
};
