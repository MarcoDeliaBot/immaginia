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
      className="group relative flex justify-center"
    >
      <div
        className={cn(
          "flex items-center justify-center size-11 rounded-xl bg-transparent transition",
          "hover:bg-white",
          isActive && "bg-white shadow-sm",
          accent && "text-yellow-500 hover:bg-yellow-50",
        )}
      >
        <Icon className={cn("size-5 stroke-2", accent && "fill-yellow-500")} />
      </div>
      {/* tooltip a comparsa (solo desktop, la sidebar è hidden lg:flex) */}
      <span
        role="tooltip"
        className="pointer-events-none absolute left-full top-1/2 z-50 ml-2 -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-[13px] font-medium text-white opacity-0 shadow-lg transition group-hover:opacity-100"
      >
        {label}
      </span>
    </Link>
  );
};
