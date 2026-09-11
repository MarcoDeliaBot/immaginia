import type { ComponentType } from "react";
import type { IconType } from "react-icons";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface ShapeToolProps {
  onClick: () => void;
  icon: ComponentType<{ className?: string }>;
  iconClassName?: string;
  testid?: string;
  label?: string;
};

export const ShapeTool = ({
  onClick,
  icon: Icon,
  iconClassName,
  testid,
  label,
}: ShapeToolProps) => {
  return (
    <button
      onClick={onClick}
      data-testid={testid}
      aria-label={label}
      className="aspect-square border rounded-md p-5"
    >
      <Icon className={cn("h-full w-full", iconClassName)} />
    </button>
  );
};
