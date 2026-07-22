"use client";

// Sezione comprimibile riutilizzabile (Marco 22/7). Titolo grande + chevron;
// stato aperto/chiuso ricordato per-sezione in localStorage (stesso prefisso
// usato dal pannello proprietà, così lo stile è coerente in tutto l'editor).
import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

export const CollapsibleSection = ({
  id,
  title,
  children,
  className,
  testid,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
  className?: string;
  testid?: string;
}) => {
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(`immaginia.props.collapsed.${id}`) !== "1";
    } catch {
      return true;
    }
  });
  const toggle = () =>
    setOpen((o) => {
      const next = !o;
      try {
        localStorage.setItem(`immaginia.props.collapsed.${id}`, next ? "0" : "1");
      } catch {}
      return next;
    });
  return (
    <div className={cn("space-y-3", className)} data-testid={testid}>
      <button
        type="button"
        onClick={toggle}
        data-testid={`sec-${id}`}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 text-left"
      >
        <h4 className="text-[15px] font-semibold text-slate-800">{title}</h4>
        <ChevronDown
          className={cn("size-4 shrink-0 text-slate-400 transition", !open && "-rotate-90")}
        />
      </button>
      {open && <div className="space-y-3">{children}</div>}
    </div>
  );
};
