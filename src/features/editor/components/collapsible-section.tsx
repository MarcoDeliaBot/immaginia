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
  defaultOpen = true,
  sommario,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
  className?: string;
  testid?: string;
  /**
   * Da chiusa, per le voci che non servono a tutti (3/8).
   *
   * Vale solo la PRIMA volta: appena qualcuno apre o chiude, la sua scelta è
   * in localStorage e vince. Un pannello che si richiude ogni volta che lo
   * riapri fa ripetere lo stesso gesto all'infinito.
   */
  defaultOpen?: boolean;
  /**
   * Cosa c'è dentro, in due parole, letto dall'intestazione anche da chiusa.
   *
   * ⚠️ Non è decorazione: senza, chiudere una sezione NASCONDE lo stato — si
   * riaprono tutte una per una per ricordarsi quale palette era attiva, e a
   * quel punto tanto valeva lasciarle aperte. Il sommario è ciò che rende il
   * richiudere un guadagno invece di uno scambio.
   */
  sommario?: string;
}) => {
  const [open, setOpen] = useState(() => {
    try {
      const salvato = localStorage.getItem(`immaginia.props.collapsed.${id}`);
      if (salvato === null) return defaultOpen;
      return salvato !== "1";
    } catch {
      return defaultOpen;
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
        <h4 className="text-[15px] font-semibold text-foreground">{title}</h4>
        <span className="flex min-w-0 shrink items-center gap-1.5">
          {/* Il sommario si vede solo da chiusa: da aperta il valore è lì
              sotto, e ripeterlo due volte a mezzo centimetro di distanza è
              rumore. */}
          {!open && sommario && (
            <span
              data-testid={`sec-${id}-sommario`}
              className="truncate text-[13px] text-muted-foreground"
            >
              {sommario}
            </span>
          )}
          <ChevronDown
            className={cn("size-4 shrink-0 text-muted-foreground transition", !open && "-rotate-90")}
          />
        </span>
      </button>
      {open && <div className="space-y-3">{children}</div>}
    </div>
  );
};
