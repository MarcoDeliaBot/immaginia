import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface SidebarItemProps {
  icon: LucideIcon;
  label: string;
  isActive?: boolean;
  magic?: boolean;
  onClick: () => void;
}

export const SidebarItem = ({
  icon: Icon,
  label,
  isActive,
  magic,
  onClick,
}: SidebarItemProps) => {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full aspect-video p-3 py-4 flex flex-col items-center justify-center rounded-none gap-y-2 transition",
        "text-white/55 hover:text-white hover:bg-white/[0.06]",
        isActive && "bg-primary/25 text-white",
      )}
    >
      <span
        className={cn(
          "grid place-items-center size-6 rounded-md transition",
          magic && "grad-magia text-white shadow-[0_2px_10px_hsl(var(--primary)/0.5)]",
          magic && "size-7",
        )}
      >
        <Icon className={cn("size-5 stroke-2 shrink-0", magic && "size-4")} />
      </span>
      <span className="text-[11px] leading-none">{label}</span>
    </button>
  );
};
