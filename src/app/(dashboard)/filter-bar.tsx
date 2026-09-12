"use client";

// ─────────────────────────────────────────────────────────────────────────────
// FILTRA E ORDINA — due menu al posto di dieci pulsanti (27/7, Cockpit 3).
//
// «Filtri raccolti in due menu — filtra e ordina — al posto di dieci pulsanti
// in fila.» Il problema non è estetico: dieci controlli affiancati non si
// leggono come dieci scelte, si leggono come rumore. Chi apre la Dashboard
// vuole vedere i propri lavori, non una plancia di comando.
//
// ── IL RISCHIO CHE SI CREA RACCOGLIENDOLI, E COME SI CHIUDE ──
// Nascondere i filtri sotto un pulsante rende **invisibile un filtro attivo**.
// «Non trovo più il volantino» quando in realtà è nascosto da un filtro
// dimenticato è il modo più veloce di far credere che il programma abbia perso
// il lavoro.
//
// Tre difese, tutte visibili senza aprire niente:
//   · il pulsante porta **quanti** filtri sono attivi;
//   · sotto la barra compaiono le **etichette** di quali, ognuna con la sua
//     crocetta — perché quando non trovi un file ti serve sapere *quali*, non
//     *quanti*;
//   · «togli i filtri» azzera tutto in un colpo.
//
// ── E L'ORDINAMENTO SI LEGGE SENZA APRIRLO ──
// Sul secondo pulsante c'è il criterio **corrente**, non la parola «Ordina»:
// così si sa com'è ordinato l'elenco a colpo d'occhio. È l'informazione che
// serve più spesso, e costa zero clic.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState } from "react";
import { ArrowUpDown, Check, SlidersHorizontal, Star, X } from "lucide-react";

import {
  activeFilterCount,
  describeFilters,
  removeFilter,
  SORT_LABEL_KEY,
  type ActiveFilter,
  type FilterState,
  type SortMode,
} from "@/features/dashboard/dashboard-filters";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n";
import { enDash } from "@/lib/i18n/en-dash";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enDashboard } from "@/lib/i18n/en-dashboard";

// Voce 32 (lettera 263): chi le mostra le registra — fuori dal pacchetto iniziale.
registraDizionarioExtra(enDashboard);

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enDash);

const FORMATI: TranslationKey[] = [
  "dash.preset.post",
  "dash.preset.story",
  "dash.preset.presentation",
  "dash.preset.a4",
  "dash.preset.poster",
  "dash.preset.card",
];

const ETICHETTA: Record<ActiveFilter["id"], TranslationKey> = {
  kind: "dash.filter.kind",
  starred: "dash.filter.starred",
  folder: "dash.filter.folder",
  search: "dash.filter.search",
};

interface Props {
  /**
   * Stato di archiviazione: Attivi · Archiviati · Cestino. Erano tre TAB
   * primarie della Dashboard; il correttivo del 27/7 le sposta qui, dove
   * appartengono — «Cestino» come scheda principale della schermata iniziale
   * dice che il posto dove si buttano le cose vale quanto quello dove si
   * creano. Ma tolte e basta sarebbero diventate **irraggiungibili**: e' il
   * motivo per cui stanno dentro «Filtra» invece che sparire.
   */
  tab?: "active" | "archived" | "trash";
  onTabChange?: (t: "active" | "archived" | "trash") => void;
  filters: FilterState;
  onFiltersChange: (f: FilterState) => void;
  sort: SortMode;
  onSortChange: (s: SortMode) => void;
  folders: { id: string; name: string }[];
}

/** Chiude il menu quando si clicca fuori: un menu che resta aperto copre l'elenco. */
const useChiudiFuori = (aperto: boolean, chiudi: () => void) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aperto) return;
    const fuori = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) chiudi();
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") chiudi();
    };
    document.addEventListener("mousedown", fuori);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fuori);
      document.removeEventListener("keydown", esc);
    };
  }, [aperto, chiudi]);
  return ref;
};

export const FilterBar = ({
  filters,
  onFiltersChange,
  sort,
  onSortChange,
  folders,
  tab,
  onTabChange,
}: Props) => {
  const { t } = useI18n();
  const [apertoFiltri, setApertoFiltri] = useState(false);
  const [apertoOrdine, setApertoOrdine] = useState(false);
  const refFiltri = useChiudiFuori(apertoFiltri, () => setApertoFiltri(false));
  const refOrdine = useChiudiFuori(apertoOrdine, () => setApertoOrdine(false));

  const quanti = activeFilterCount(filters);
  const attivi = describeFilters(filters, (id) => folders.find((f) => f.id === id)?.name);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {/* ── FILTRA ── */}
        <div className="relative" ref={refFiltri}>
          <button
            type="button"
            data-testid="filter-menu"
            aria-expanded={apertoFiltri}
            onClick={() => {
              setApertoFiltri((v) => !v);
              setApertoOrdine(false);
            }}
            className={cn(
              "inline-flex h-11 items-center gap-2 rounded-md border px-3 text-[13px] font-medium transition sm:h-9",
              quanti
                ? "border-primary/40 bg-primary/10 text-marchio-testo"
                : "bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            <SlidersHorizontal className="size-4" />
            {t("dash.filter")}
            {quanti > 0 && (
              <span
                data-testid="filter-count"
                className="rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground"
              >
                {quanti}
              </span>
            )}
          </button>

          {apertoFiltri && (
            <div
              data-testid="filter-panel"
              className="absolute left-0 z-30 mt-1 w-64 rounded-xl border bg-card p-3 shadow-lg"
            >
              {onTabChange && (
                <div className="mb-3 border-b pb-3">
                  <p className="text-[13px] font-medium text-muted-foreground">
                    {t("dash.filter.state")}
                  </p>
                  <div className="mt-1.5 flex gap-1">
                    {(["active", "archived", "trash"] as const).map((stato) => (
                      <button
                        key={stato}
                        type="button"
                        data-testid={`tab-${stato}`}
                        onClick={() => onTabChange(stato)}
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-min font-medium transition",
                          tab === stato
                            ? "border-violet-300 bg-primary/10 text-marchio-testo"
                            : "border-border text-muted-foreground hover:bg-muted",
                        )}
                      >
                        {t(
                          stato === "active"
                            ? "dash.tab.active"
                            : stato === "archived"
                              ? "dash.tab.archived"
                              : "dash.tab.trash",
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-[13px] font-medium text-muted-foreground">
                {t("dash.filter.kind")}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {FORMATI.map((k) => (
                  <button
                    key={k}
                    type="button"
                    data-testid={`filter-kind-${k}`}
                    onClick={() =>
                      onFiltersChange({
                        // Si salva la CHIAVE, non l'etichetta tradotta: il
                        // filtro confronta con quello che `projectKind`
                        // restituisce, che e' una chiave. Salvare l'etichetta
                        // non darebbe errore — darebbe zero progetti trovati,
                        // sempre, e in silenzio.
                        ...filters,
                        kind: filters.kind === k ? null : k,
                      })
                    }
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-min transition",
                      filters.kind === k
                        ? "border-primary/40 bg-primary/10 text-marchio-testo"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {t(k)}
                  </button>
                ))}
              </div>

              <button
                type="button"
                data-testid="filter-starred"
                onClick={() => onFiltersChange({ ...filters, starred: !filters.starred })}
                className={cn(
                  "mt-3 flex w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-min transition",
                  filters.starred
                    ? "border-amber-300 bg-amber-500/10 text-amber-700"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Star
                  className={cn("size-4", filters.starred && "fill-amber-400 text-amber-400")}
                />
                {t("dash.filter.starred")}
              </button>

              {folders.length > 0 && (
                <>
                  <p className="mt-3 text-[13px] font-medium text-muted-foreground">
                    {t("dash.filter.folder")}
                  </p>
                  <div className="mt-1.5 max-h-40 space-y-0.5 overflow-y-auto">
                    {folders.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        data-testid={`filter-folder-${f.id}`}
                        onClick={() =>
                          onFiltersChange({
                            ...filters,
                            folder: filters.folder === f.id ? null : f.id,
                          })
                        }
                        className={cn(
                          "flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-min transition hover:bg-muted",
                          filters.folder === f.id && "text-marchio-testo",
                        )}
                      >
                        <span className="truncate">{f.name}</span>
                        {filters.folder === f.id && <Check className="size-4 shrink-0" />}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <p className="mt-3 text-min leading-4 text-muted-foreground">
                {quanti === 0 ? t("dash.filter.none") : ""}
              </p>
            </div>
          )}
        </div>

        {/* ── ORDINA: sul pulsante c'è il criterio corrente ── */}
        <div className="relative" ref={refOrdine}>
          <button
            type="button"
            data-testid="sort-menu"
            aria-expanded={apertoOrdine}
            onClick={() => {
              setApertoOrdine((v) => !v);
              setApertoFiltri(false);
            }}
            className="inline-flex h-11 items-center gap-2 rounded-md border bg-card px-3 text-[13px] font-medium text-muted-foreground transition hover:text-foreground sm:h-9"
          >
            <ArrowUpDown className="size-4" />
            {t("dash.sortedBy", { what: t(SORT_LABEL_KEY[sort] as TranslationKey) })}
          </button>

          {apertoOrdine && (
            <div
              data-testid="sort-panel"
              className="absolute left-0 z-30 mt-1 w-52 rounded-xl border bg-card p-1 shadow-lg"
            >
              {(["recent", "oldest", "name"] as SortMode[]).map((modo) => (
                <button
                  key={modo}
                  type="button"
                  data-testid={`sort-${modo}`}
                  onClick={() => {
                    onSortChange(modo);
                    setApertoOrdine(false);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-min transition hover:bg-muted",
                    sort === modo && "text-marchio-testo",
                  )}
                >
                  {t(SORT_LABEL_KEY[modo] as TranslationKey)}
                  {sort === modo && <Check className="size-4 shrink-0" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── QUALI filtri, non solo quanti ── */}
      {attivi.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5" data-testid="active-filters">
          {attivi.map((f) => (
            <span
              key={f.id}
              className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/5 py-1 pl-2.5 pr-1 text-min text-marchio-testo"
            >
              {t(ETICHETTA[f.id])}
              {f.value && (
                <b className="font-medium">
                  {/* Il formato e' salvato come chiave: qui si traduce per
                      mostrarlo. Gli altri valori sono gia' testo dell'utente. */}
                  {f.id === "kind" ? t(f.value as TranslationKey) : f.value}
                </b>
              )}
              <button
                type="button"
                aria-label={t("dash.filter.clear")}
                data-testid={`filter-chip-remove-${f.id}`}
                onClick={() => onFiltersChange(removeFilter(filters, f.id))}
                className="rounded-full p-0.5 transition hover:bg-primary/15"
              >
                <X className="size-3.5" />
              </button>
            </span>
          ))}
          <button
            type="button"
            data-testid="filter-clear-all"
            onClick={() =>
              onFiltersChange({ kind: null, starred: false, folder: null, search: "" })
            }
            className="rounded-full px-2 py-1 text-min text-muted-foreground underline-offset-2 transition hover:text-foreground hover:underline"
          >
            {t("dash.filter.clear")}
          </button>
        </div>
      )}
    </div>
  );
};
