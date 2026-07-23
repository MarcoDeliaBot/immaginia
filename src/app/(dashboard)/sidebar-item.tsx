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
}: SidebarItemProps) => {
  return (
    <Link
      href={href}
      onClick={onClick}
      title={label}
      aria-label={label}
      className="group relative flex h-[58px] min-w-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl lg:h-auto lg:min-w-0 lg:flex-none"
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
      <span className="block max-w-full truncate px-0.5 text-[10px] font-medium leading-none text-slate-600 lg:hidden">
        {label}
      </span>
      {/* tooltip a comparsa (solo desktop, la sidebar è hidden lg:flex) */}
      <span
        role="tooltip"
        className="pointer-events-none absolute left-full top-1/2 z-50 ml-2 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-[13px] font-medium text-white opacity-0 shadow-lg transition group-hover:opacity-100 lg:block"
      >
        {label}
      </span>
    </Link>
  );
};
