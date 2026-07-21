import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface SidebarItemProps {
  testId?: string;
  icon: LucideIcon;
  label: string;
  isActive?: boolean;
  magic?: boolean;
  onClick: () => void;
}

export const SidebarItem = ({
  testId,
  icon: Icon,
  label,
  isActive,
  magic,
  onClick,
}: SidebarItemProps) => {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={isActive}
      onClick={onClick}
      className={cn(
        "w-full aspect-video p-3 py-4 flex flex-col items-center justify-center rounded-none gap-y-2 transition",
        "text-muted-foreground hover:text-foreground hover:bg-muted",
        isActive && "bg-primary/10 text-primary",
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
      <span className="text-[13px] leading-none">{label}</span>
    </button>
  );
};
