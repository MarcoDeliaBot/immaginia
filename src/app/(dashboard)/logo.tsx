import Link from "next/link";
import { Fraunces } from "next/font/google";

import { cn } from "@/lib/utils";

const font = Fraunces({ weight: ["500"], style: ["italic"], subsets: ["latin"] });

export const Logo = () => {
  return (
    <Link href="/dashboard">
      <div className="flex items-center gap-x-2 hover:opacity-75 transition h-[68px] px-4">
        <span
          aria-hidden
          className="grad-magia inline-block size-5 rounded-[6px] rotate-45"
        />
        <h1 className={cn(font.className, "text-2xl italic tracking-tight")}>
          immag<span className="text-primary">i</span>nia
        </h1>
      </div>
    </Link>
  );
};
