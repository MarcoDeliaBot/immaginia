"use client";

// ─────────────────────────────────────────────────────────────────────────────
// «DA COMPLETARE» — la sezione (27/7, Cockpit intervento 4).
//
// È l'opposto di una notifica. Una notifica dice «è successo qualcosa»; questa
// dice **«manca qualcosa, ed ecco cosa»**. Chi apre la Dashboard non ricorda di
// avere tre bozze senza nome di due settimane fa: gliele deve dire lo schermo.
//
// ── LA REGOLA CHE LA TIENE UTILE ──
// **Se non c'è niente da dire, non compare.** Un pannello che trova sempre
// qualcosa da segnalare diventa rumore in una settimana, e da quel momento in
// poi non lo guarda più nessuno — nemmeno quando avrebbe ragione. L'assenza è
// il segnale più forte che si possa dare: vuol dire «è tutto a posto».
//
// ── E OGNI RIGA PORTA LA SUA AZIONE ──
// «Mostrameli» filtra l'elenco su quei progetti. Un avviso che dice cosa manca
// senza offrire il modo di rimediare fa fare il doppio del lavoro: leggere, e
// poi andarseli a cercare.
//
// Le regole — quali cose contano e in che ordine — stanno in `project-health.ts`,
// pure e con diciotto test.
// ─────────────────────────────────────────────────────────────────────────────

import { useMemo } from "react";
import { CircleCheck, ListChecks } from "lucide-react";

import {
  findTodos,
  TODO_LABEL_KEY,
  type ProjectLike,
} from "@/features/dashboard/project-health";
import { useI18n } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n";

interface Props {
  progetti: ProjectLike[];
  /** Mostra solo i progetti indicati: è l'azione di ogni riga. */
  onShow: (ids: string[]) => void;
}

export const TodoSection = ({ progetti, onShow }: Props) => {
  const { t } = useI18n();
  // L'orologio si legge qui e si passa alle regole: una funzione che guarda
  // l'ora da sé non si può provare due volte con lo stesso risultato.
  // L'etichetta dei progetti senza nome arriva da qui, dove si conosce la
  // lingua. Farla indovinare alle regole significherebbe non segnalarne mai
  // nessuno per chi lavora in una delle altre trenta lingue.
  const vuoto = t("dash.untitled");
  const todos = useMemo(() => findTodos(progetti, Date.now(), [vuoto]), [progetti, vuoto]);

  // Niente da dire, niente da mostrare. Vedi la nota in testa.
  if (!todos.length) return null;

  return (
    <section
      data-testid="todo-section"
      className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4"
    >
      <h3 className="flex items-center gap-2 text-[15px] font-semibold text-amber-900">
        <ListChecks className="size-4" aria-hidden="true" />
        {t("todo.title")}
      </h3>

      <ul className="mt-2 space-y-1.5">
        {todos.map((todo) => (
          <li
            key={todo.kind}
            data-testid={`todo-${todo.kind}`}
            className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] leading-6 text-amber-900"
          >
            <CircleCheck className="size-4 shrink-0 text-amber-500" aria-hidden="true" />
            <span className="min-w-0">
              {t(TODO_LABEL_KEY[todo.kind] as TranslationKey, { n: String(todo.count) })}
            </span>
            <button
              type="button"
              data-testid={`todo-show-${todo.kind}`}
              onClick={() => onShow(todo.ids)}
              className="rounded-full border border-amber-300 bg-white px-2.5 py-0.5 text-[13px] font-medium text-amber-800 transition hover:bg-amber-100"
            >
              {t("todo.show")}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};
