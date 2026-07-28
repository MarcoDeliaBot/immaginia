"use client";

// ─────────────────────────────────────────────────────────────────────────────
// UN BLOCCO CHE SI APRE (28/7) — Marco: «mi pulisci la pagina dalle cose che
// non servono?».
//
// Il pannello di amministrazione è una colonna unica di dodici sezioni, tutte
// aperte, tutte lunghe. Il risultato l'abbiamo visto oggi: il pulsante che
// serviva **c'era**, montato senza condizioni, e non si trovava lo stesso.
// Una cosa che esiste ma non si trova, per chi la cerca non esiste.
//
// ── PERCHÉ CHIUSE E NON ELIMINATE ──
// Nessuna di quelle sezioni è inutile: sono rare. La migrazione si lancia
// dopo un rilascio, la bonifica una volta, la diagnostica quando qualcosa non
// va. «Non serve adesso» e «non serve» sono cose diverse, e cancellare le
// seconde per risolvere le prime è il modo di perdere uno strumento il giorno
// in cui serve.
//
// Chiuse per difetto, con il titolo sempre leggibile: la pagina diventa un
// indice, e chi cerca qualcosa la trova senza scorrere venti schermate.
// ─────────────────────────────────────────────────────────────────────────────

import { ChevronRight } from "lucide-react";

interface BloccoProps {
  titolo: string;
  /** Una riga che dice a cosa serve: il titolo da solo non basta a scegliere. */
  sottotitolo?: string;
  /** Aperto di suo: solo per ciò che si guarda ogni volta. */
  apertoDiDefault?: boolean;
  children: React.ReactNode;
}

export const AdminBlocco = ({
  titolo,
  sottotitolo,
  apertoDiDefault = false,
  children,
}: BloccoProps) => (
  <details
    open={apertoDiDefault}
    data-testid="admin-blocco"
    className="group rounded-2xl border border-slate-200 bg-white [&[open]]:pb-4"
  >
    <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl px-5 py-4 transition hover:bg-slate-50">
      <ChevronRight className="size-4 shrink-0 text-slate-400 transition group-open:rotate-90" />
      <span className="min-w-0">
        <span className="block text-[16px] font-bold text-slate-900">{titolo}</span>
        {sottotitolo && (
          <span className="mt-0.5 block text-[13px] text-slate-500">{sottotitolo}</span>
        )}
      </span>
    </summary>
    <div className="px-5">{children}</div>
  </details>
);
