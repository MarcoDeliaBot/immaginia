"use client";

// ─────────────────────────────────────────────────────────────────────────────
// SliderField — slider + valore DIGITABILE (richiesta Marco 18/7 e 19/7:
// "tutti i dati di aggiustamento devono poter essere inseriti anche
// manualmente"). Un solo componente per tutto il programma: pannello destro
// (regolazioni immagine, stile, opacità), spessore tratto, pennelli, ecc.
// · Mentre scrivi lo stato è locale (editing): puoi cancellare tutto senza
//   che il numero "rimbalzi"; virgola accettata come punto decimale.
// · Il valore applicato è sempre bloccato dentro [min, max].
// · Invio o blur = conferma (chiama onCommit per lo snapshot di history).
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";

import { Slider } from "@/components/ui/slider";

export const SliderField = ({
  label,
  value,
  min,
  max,
  step = 1,
  decimals = 0,
  onChange,
  onCommit,
  testid,
  suffix,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  decimals?: number;
  onChange: (v: number) => void;
  onCommit?: () => void;
  testid?: string;
  suffix?: string; // es. "%" — solo visivo, accanto all'input
}) => {
  const [editing, setEditing] = useState<string | null>(null);
  const fmt = (v: number) => (decimals ? v.toFixed(decimals) : String(Math.round(v)));
  const shown = editing ?? fmt(value);
  const apply = (raw: string) => {
    setEditing(raw);
    const n = Number(raw.replace(",", "."));
    if (raw.trim() !== "" && !Number.isNaN(n)) {
      onChange(Math.max(min, Math.min(max, n)));
    }
  };
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] text-muted-foreground">{label}</span>
        <span className="flex items-center gap-1">
          <input
            type="text"
            inputMode="decimal"
            data-testid={testid}
            value={shown}
            onFocus={() => setEditing(fmt(value))}
            onChange={(e) => apply(e.target.value)}
            onBlur={() => {
              setEditing(null);
              onCommit?.();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            }}
            className="w-16 text-right text-[13px] tabular-nums rounded-md border px-2 py-1 outline-none focus:border-primary/50"
          />
          {suffix && (
            <span className="text-[13px] text-muted-foreground">{suffix}</span>
          )}
        </span>
      </div>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={(v) => onChange(v[0])}
        onValueCommit={onCommit}
      />
    </div>
  );
};
