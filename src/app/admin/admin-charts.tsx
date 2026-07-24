"use client";

// ─────────────────────────────────────────────────────────────────────────────
// GRAFICI DEL PANNELLO ADMIN — estratti da `src/app/admin/page.tsx` nel terzo
// refactoring (24/7). Zero dipendenze grafiche: sono div dimensionati in
// percentuale, così il pannello non trascina una libreria di charting nel
// bundle. Ricevono già i dati pronti e non chiamano nulla.
// ─────────────────────────────────────────────────────────────────────────────
import type { DayPoint } from "./admin-types";

/** Grafico a barre per giorno (ultimi 30), con i giorni vuoti riempiti. */
export const DayBars = ({
  data,
  color = "bg-primary",
}: {
  data: DayPoint[];
  color?: string;
}) => {
  // riempi i giorni mancanti degli ultimi 30 (i GROUP BY saltano i vuoti)
  const map = new Map(data.map((d) => [d.day, d.n]));
  const days: DayPoint[] = [];
  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    days.push({ day: key, n: map.get(key) ?? 0 });
  }
  const max = Math.max(1, ...days.map((d) => d.n));
  const tot = days.reduce((s, d) => s + d.n, 0);
  return (
    <div>
      <div className="flex items-end gap-[3px] h-24" data-testid="day-bars">
        {days.map((d) => (
          <div
            key={d.day}
            title={`${d.day.split("-").reverse().join("/")}: ${d.n}`}
            className="flex-1 flex flex-col justify-end h-full"
          >
            <div
              className={`${color} rounded-t-sm w-full transition-all`}
              style={{
                height: `${(d.n / max) * 100}%`,
                minHeight: d.n > 0 ? "4px" : "1px",
                opacity: d.n > 0 ? 1 : 0.15,
              }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[12px] text-muted-foreground">
        <span>30 giorni fa</span>
        <span className="font-medium text-slate-700">
          {tot} negli ultimi 30 giorni · max {max}/giorno
        </span>
        <span>oggi</span>
      </div>
    </div>
  );
};

/** Barre orizzontali per ripartizioni (azioni, formati, pagine…). */
export const HBars = ({ items }: { items: { label: string; n: number }[] }) => {
  const max = Math.max(1, ...items.map((i) => i.n));
  return (
    <ul className="space-y-1.5">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-2">
          <span className="w-44 shrink-0 truncate text-[14px] text-slate-700" title={i.label}>
            {i.label}
          </span>
          <div className="flex-1 h-5 rounded bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded bg-primary/70"
              style={{ width: `${Math.max(2, (i.n / max) * 100)}%` }}
            />
          </div>
          <span className="w-10 shrink-0 text-right tabular-nums text-[14px] font-medium text-slate-800">
            {i.n}
          </span>
        </li>
      ))}
    </ul>
  );
};
