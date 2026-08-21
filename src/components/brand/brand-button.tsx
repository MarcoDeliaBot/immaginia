import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const brandButton = cva(
  "inline-flex items-center justify-center gap-2 rounded-xl font-medium tracking-tight transition active:translate-y-px whitespace-nowrap",
  {
    variants: {
      variant: {
        magia: "grad-magia text-primary-foreground shadow-[0_8px_24px_hsl(var(--primary)/0.34)] hover:brightness-105",
        solid: "bg-foreground text-background hover:bg-foreground/90",
        ghost: "bg-card text-foreground border border-border shadow-sm hover:border-primary hover:text-marchio-testo",
        quiet: "text-muted-foreground hover:text-foreground",
      },
      size: {
        default: "px-5 py-3 text-[15px]",
        lg: "px-[26px] py-[15px] text-base rounded-[14px]",
        sm: "px-3.5 py-2 text-min rounded-[9px]",
      },
    },
    defaultVariants: { variant: "magia", size: "default" },
  },
);

export type BrandButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof brandButton>;

export const BrandButton = ({ className, variant, size, ...props }: BrandButtonProps) => (
  <button className={cn(brandButton({ variant, size }), className)} {...props} />
);

export { brandButton };
