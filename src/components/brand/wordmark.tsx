import Link from "next/link";

import { cn } from "@/lib/utils";
import { Spark } from "./spark";

type Props = {
  href?: string;
  light?: boolean;
  className?: string;
  sparkClassName?: string;
  /** Badge BETA piccolo accanto al nome (richiesta Marco 18/7). */
  beta?: boolean;
};

/** Wordmark ufficiale: immag·i·nia (Fraunces italico, "i" viola). */
export const Wordmark = ({ href, light, className, sparkClassName, beta }: Props) => {
  const content = (
    <span
      className={cn(
        "wm inline-flex items-center gap-2 italic tracking-tight",
        light ? "text-primary-foreground" : "text-foreground",
        className,
      )}
      style={{ fontFamily: "'Fraunces', Georgia, serif" }}
    >
      <Spark className={cn("size-[0.8em]", light && "text-[#FFB13D]", sparkClassName)} />
      <span>
        immag<span className="text-marchio-testo">i</span>nia
      </span>
      {beta && (
        <span
          className={cn(
            "not-italic font-sans font-semibold uppercase tracking-wide text-[13px] leading-none px-1.5 py-0.5 rounded-full self-start mt-0.5",
            light ? "bg-primary-foreground/25 text-primary-foreground" : "bg-primary/10 text-marchio-testo",
          )}
          style={{ fontFamily: "system-ui, sans-serif" }}
        >
          beta
        </span>
      )}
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
