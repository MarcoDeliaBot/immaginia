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
        "flex h-[64px] w-[72px] shrink-0 flex-col items-center justify-center gap-y-1 rounded-none p-2 transition lg:aspect-video lg:h-auto lg:w-full lg:p-3 lg:py-4 lg:gap-y-2",
        "text-muted-foreground hover:text-foreground hover:bg-muted",
        isActive && "bg-primary/10 text-marchio-testo",
      )}
    >
      <span
        className={cn(
          "grid place-items-center size-6 rounded-md transition",
          magic && "grad-magia text-primary-foreground shadow-[0_2px_10px_hsl(var(--primary)/0.5)]",
          magic && "size-7",
        )}
      >
        <Icon className={cn("size-5 stroke-2 shrink-0", magic && "size-4")} />
      </span>
      <span className="max-w-[68px] truncate text-[11.5px] leading-none lg:max-w-none lg:text-[13px]">{label}</span>
    </button>
  );
};
