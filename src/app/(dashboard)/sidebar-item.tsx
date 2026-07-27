import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface SidebarItemProps {
  icon: LucideIcon;
  label: string;
  href: string;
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
}: SidebarItemProps) => {
  return (
    <Link
      href={href}
      onClick={onClick}
      data-testid={testId}
      title={label}
      aria-label={label}
      className={cn(
        "group relative flex h-[58px] min-w-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl lg:h-auto lg:min-w-0 lg:flex-none",
        // Aperta: icona e parola in riga. Chiusa: come prima, e il nome resta
        // nel tooltip — che pero' costringe a ricordarsi cosa fa ogni icona.
        expanded && "lg:w-full lg:flex-row lg:justify-start lg:gap-2 lg:px-2",
      )}
    >
      <div
        className={cn(
          "flex size-9 items-center justify-center rounded-xl bg-transparent transition lg:size-11",
          "hover:bg-white",
          isActive && "bg-white shadow-sm",
          accent && "text-yellow-500 hover:bg-yellow-50",
        )}
      >
        <Icon className={cn("size-5 stroke-2", accent && "fill-yellow-500")} />
      </div>
      {expanded && (
        <span className="hidden min-w-0 flex-1 truncate text-[14px] font-medium text-slate-700 lg:block">
          {label}
        </span>
      )}
      {badge !== undefined && badge > 0 && (
        <span
          data-testid="sidebar-badge"
          className={cn(
            "rounded-full bg-primary px-1.5 text-[11px] font-semibold leading-[18px] text-white",
            !expanded && "absolute right-1 top-1 lg:right-2 lg:top-2",
          )}
        >
          {badge > 99 ? "99+" : badge}
        </span>
      )}
      <span className="block max-w-full truncate px-0.5 text-[10px] font-medium leading-none text-slate-600 lg:hidden">
        {label}
      </span>
      {/* tooltip a comparsa (solo desktop, la sidebar è hidden lg:flex) */}
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none absolute left-full top-1/2 z-50 ml-2 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-[13px] font-medium text-white opacity-0 shadow-lg transition group-hover:opacity-100",
          // Col nome gia' scritto accanto, il tooltip ripeterebbe la stessa cosa
          // coprendo il contenuto: si spegne.
          expanded ? "lg:hidden" : "lg:block",
        )}
      >
        {label}
      </span>
    </Link>
  );
};
