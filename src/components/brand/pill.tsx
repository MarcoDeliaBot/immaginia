import { cn } from "@/lib/utils";

type Props = {
  children: React.ReactNode;
  variant?: "default" | "magia" | "scintilla";
  className?: string;
};

export const Pill = ({ children, variant = "default", className }: Props) => (
  <span
    className={cn(
      "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs tracking-wide border",
      variant === "default" && "bg-card border-border text-muted-foreground",
      variant === "magia" && "border-transparent text-marchio-testo",
      variant === "scintilla" && "border-transparent",
      className,
    )}
    style={
      variant === "magia"
        ? { background: "color-mix(in oklab, hsl(var(--primary)) 10%, transparent)" }
        : variant === "scintilla"
          ? { background: "color-mix(in oklab, hsl(var(--scintilla)) 18%, transparent)", color: "#A25E00" }
          : undefined
    }
  >
    {children}
  </span>
);
