import Link from "next/link";

import { cn } from "@/lib/utils";
import { Spark } from "./spark";

type Props = {
  href?: string;
  light?: boolean;
  className?: string;
  sparkClassName?: string;
};

/** Wordmark ufficiale: immag·i·nia (Fraunces italico, "i" viola). */
export const Wordmark = ({ href, light, className, sparkClassName }: Props) => {
  const content = (
    <span
      className={cn(
        "wm inline-flex items-center gap-2 italic tracking-tight",
        light ? "text-white" : "text-foreground",
        className,
      )}
      style={{ fontFamily: "'Fraunces', Georgia, serif" }}
    >
      <Spark className={cn("size-[0.8em]", light && "text-[#FFB13D]", sparkClassName)} />
      <span>
        immag<span className="text-primary">i</span>nia
      </span>
    </span>
  );
  return href ? (
    <Link href={href} className="hover:opacity-75 transition" aria-label="Immaginia">
      {content}
    </Link>
  ) : (
    content
  );
};
