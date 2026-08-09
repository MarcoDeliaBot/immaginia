"use client";

// ─────────────────────────────────────────────────────────────────────────────
// GRAFICI DEL PANNELLO ADMIN
//
// Estratti da `page.tsx` nel terzo refactoring (24/7). Zero dipendenze
// grafiche: il pannello non trascina una libreria di charting nel pacchetto.
// Ricevono i dati gia' pronti e non chiamano niente.
//
// ⚠️ RIFATTI L'8/8 (fase 4 della grafica nuova), e questo file e' il posto con
// piu' leva di tutta la console: `DayBars` e `HBars` sono usati in SEI punti di
// `admin-sections.tsx`, quindi riscriverli qui converte sei schermate senza
// toccare un solo punto di chiamata. Erano `div` dimensionati in percentuale con
// colori Tailwind scritti a mano (`bg-primary`, `bg-slate-100`): su fondo scuro
// restavano chiari, ed e' esattamente il difetto che i token esistono per
// impedire. Adesso passano da `GraficoArea` e `GraficoBarre`, che leggono i
// token e valgono nei due temi.
//
// ⚠️ LA PROPRIETA' `color` E' STATA TOLTA, non ignorata. Prendeva una classe
// Tailwind (`bg-violet-500`) che nel disegno nuovo non ha piu' un posto: il
// colore dell'andamento e' uno solo, quello dell'accento. Una proprieta' che
// resta nella firma e non fa niente e' una bugia che il compilatore non vede;
// toglierla ha fatto emergere l'unico punto che la passava.
// ─────────────────────────────────────────────────────────────────────────────
import { GraficoArea, GraficoBarre } from "./admin-ui-numeri";
import type { DayPoint } from "./admin-types";

/** Andamento per giorno sugli ultimi 30, coi giorni vuoti riempiti. */
export const DayBars = ({ data }: { data: DayPoint[] }) => {
  // I `GROUP BY` saltano i giorni senza righe: senza riempirli, trenta giorni
  // con due eventi diventerebbero un grafico di due punti — cioe' una linea che
  // sale, che e' il contrario di quello che e' successo.
  const map = new Map(data.map((d) => [d.day, d.n]));
  const giorni: DayPoint[] = [];
  const oggi = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(oggi);
    d.setDate(d.getDate() - i);
    const chiave = d.toISOString().slice(0, 10);
    giorni.push({ day: chiave, n: map.get(chiave) ?? 0 });
  }
  const massimo = Math.max(1, ...giorni.map((d) => d.n));
  const totale = giorni.reduce((s, d) => s + d.n, 0);
  return (
    // ⚠️ `day-bars` resta l'identificativo, anche se adesso non sono piu' barre:
    // `test-analytics` lo cerca dal 24/7 per verificare che il grafico delle
    // iscrizioni ci sia. Il grafico c'e' ancora, e' cambiato solo come e'
    // disegnato — rinominarlo renderebbe rossa una prova per una ragione di
    // grafica, che e' esattamente la deriva che i `data-testid` esistono per
    // evitare.
    <div data-testid="day-bars">
      <GraficoArea
        dati={giorni.map((d) => d.n)}
        etichetta={`Andamento degli ultimi 30 giorni: ${totale} in tutto, al massimo ${massimo} al giorno`}
        altezza={110}
      />
      <div className="adm-asse">
        <span className="adm-meta">30 giorni fa</span>
        <span className="adm-meta adm-asse-conto">
          {totale} negli ultimi 30 giorni · max {massimo}/giorno
        </span>
        <span className="adm-meta">oggi</span>
      </div>
    </div>
  );
};

/** Barre orizzontali per le ripartizioni (azioni, formati, pagine…). */
export const HBars = ({ items }: { items: { label: string; n: number }[] }) => (
  <GraficoBarre righe={items.map((i) => ({ etichetta: i.label, valore: i.n }))} />
);
