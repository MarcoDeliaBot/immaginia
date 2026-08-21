import { cn } from "@/lib/utils";

export const Spark = ({
  className,
  animated,
}: {
  className?: string;
  animated?: boolean;
}) => (
  <span
    aria-hidden
    className={cn("inline-block align-middle text-marchio-testo", animated && "spark-anim", className)}
  >
    <svg viewBox="0 0 24 24" fill="currentColor" className="size-full">
      <path d="M12 0c.55 6.1 5.85 11.4 12 12-6.15.6-11.45 5.9-12 12-.55-6.1-5.85-11.4-12-12C6.15 11.4 11.45 6.1 12 0Z" />
    </svg>
  </span>
);
