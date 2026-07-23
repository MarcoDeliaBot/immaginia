import Link from "next/link";

import { Spark, Wordmark } from "@/components/brand";

export const Logo = () => (
  <>
    <Link
      href="/dashboard"
      aria-label="Immaginia"
      data-testid="editor-back-dashboard"
      className="grid size-11 shrink-0 place-items-center rounded-xl text-primary hover:bg-primary/10 sm:hidden [@media(max-height:500px)]:grid"
    >
      <Spark className="size-6" />
    </Link>
    <span className="hidden shrink-0 sm:inline-flex [@media(max-height:500px)]:hidden">
      <Wordmark href="/dashboard" className="text-2xl" beta />
    </span>
  </>
);
