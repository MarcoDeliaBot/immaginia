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
import {
  ArrowRight,
  FileQuestion,
  ImageOff,
  ListChecks,
  Smartphone,
  Tag,
} from "lucide-react";

import {
  findTodos,
  TODO_CTA_KEY,
  TODO_LABEL_KEY,
  type ProjectLike,
} from "@/features/dashboard/project-health";
import { useI18n } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n";
import { enTodo } from "@/lib/i18n/en-todo";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Le stringhe di «Da completare» sono uscite da `en.ts` l'8/8 (voce 32): le
// mostra solo la Dashboard, e `en.ts` lo scarica ogni pagina. Chi le usa le
// registra, o al posto del testo comparirebbe la chiave grezza.
registraDizionarioExtra(enTodo);

/** Titolo breve della scheda: dice DI COSA si tratta prima del dettaglio. */
const TODO_HEAD_KEY: Record<string, string> = {
  "senza-nome": "todo.head.unnamed",
  "pubblico-senza-verticale": "todo.head.noVertical",
  "bozza-ferma": "todo.head.stale",
  "senza-anteprima": "todo.head.noThumb",
  "senza-copertina": "todo.head.noCover",
  "non-completati": "todo.head.wip",
};

/**
 * Icona e colore per tipo. Il colore non è l'unico segnale — c'è sempre
 * un'icona diversa e un titolo diverso — perché uno stato comunicato dal solo
 * colore non arriva a chi non lo distingue.
 */
const TONE: Record<string, { icon: typeof Tag; box: string }> = {
  "senza-nome": { icon: Tag, box: "bg-[#f1eaff] text-[#7c3aed]" },
  "pubblico-senza-verticale": { icon: Smartphone, box: "bg-[#fff0dc] text-[#f59e0b]" },
  "bozza-ferma": { icon: FileQuestion, box: "bg-[#e8f0ff] text-[#3b82f6]" },
  "senza-anteprima": { icon: ImageOff, box: "bg-rose-500/15 text-rose-600" },
  "senza-copertina": { icon: ImageOff, box: "bg-[#e6f8f4] text-[#1aa785]" },
  "non-completati": { icon: FileQuestion, box: "bg-[#e8f0ff] text-[#3b82f6]" },
};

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
    <section data-testid="todo-section">
      {/* SEZIONE VERA, non una barra (27/7, riferimento approvato).
          Era un unico riquadro ambra con tre righe di testo: si leggeva come un
          avviso di sistema — quel genere di striscia gialla che si impara a
          saltare con gli occhi. Nel riferimento sono **tre schede** allineate
          alla griglia del resto della pagina, ognuna con la sua icona, la sua
          frase e la sua azione. Stessa informazione, peso completamente
          diverso: si legge come «ecco cosa puoi fare adesso», non come «errore».

          Restano al massimo tre: la quarta segnalazione esiste ancora nei dati
          e si raggiunge da «Vedi tutto». Quattro schede farebbero due righe, e
          una sezione che cresce da sola torna a essere una lista di lamentele. */}
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="flex items-center gap-2 text-[19px] font-bold text-foreground">
          <ListChecks className="size-5 text-marchio-testo" aria-hidden="true" />
          {t("todo.title")}
        </h2>
        {todos.length > 3 && (
          <button
            type="button"
            data-testid="todo-see-all"
            onClick={() => onShow(todos.flatMap((todo) => todo.ids))}
            className="inline-flex items-center gap-1 text-[14px] font-semibold text-marchio-testo transition hover:text-marchio-testo"
          >
            {t("todo.seeAll")}
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {todos.slice(0, 3).map((todo) => {
          const tone = TONE[todo.kind] ?? TONE["senza-nome"];
          const Icon = tone.icon;
          return (
            <article
              key={todo.kind}
              data-testid={`todo-${todo.kind}`}
              className="flex min-h-[120px] gap-4 rounded-[16px] border border-border bg-background p-[18px]"
            >
              <span
                className={`flex size-[46px] shrink-0 items-center justify-center rounded-[12px] ${tone.box}`}
              >
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 className="text-nota font-bold text-foreground">
                  {t(TODO_HEAD_KEY[todo.kind] as TranslationKey)}
                </h3>
                <p className="mt-1 text-[13px] leading-[1.45] text-muted-foreground">
                  {t(TODO_LABEL_KEY[todo.kind] as TranslationKey, {
                    n: String(todo.count),
                  })}
                </p>
                <button
                  type="button"
                  data-testid={`todo-show-${todo.kind}`}
                  onClick={() => onShow(todo.ids)}
                  className="mt-2.5 inline-flex items-center gap-1 text-min font-semibold text-marchio-testo transition hover:text-marchio-testo"
                >
                  {t(TODO_CTA_KEY[todo.kind] as TranslationKey)}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
