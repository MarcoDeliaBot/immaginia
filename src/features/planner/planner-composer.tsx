"use client";

import {
  ArrowDown,
  ArrowUp,
  ChevronsDown,
  ChevronsUp,
  CopyPlus,
  Eye,
  EyeOff,
  GripVertical,
  LibraryBig,
  ListOrdered,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { useMemo, useState, type ReactElement } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import {
  duplicatePlannerRecipe,
  movePlannerExpandedPage,
  movePlannerGroup,
  movePlannerRecipe,
  movePlannerRecipeToGroup,
  resetPlannerPageOrder,
  type PlannerCompositionV1,
  type PlannerGroupV1,
} from "./planner-composition";
import type { PlannerPage } from "./planner-spec";

interface PlannerComposerProps {
  value: PlannerCompositionV1;
  pages: readonly PlannerPage[];
  pageCount: number;
  locale: string;
  onChange: (next: PlannerCompositionV1) => void;
  onOpenCatalog: () => void;
}

const copyFor = (locale: string) => locale.toLowerCase().startsWith("it") ? {
  title: "Componi le pagine",
  description: "Riordina gruppi e ricette compatte, duplica o nascondi blocchi. Le singole occorrenze ripetute (per esempio una settimana specifica) non sono elementi separati. Anteprima e PDF seguono la stessa sequenza.",
  pages: "pagine",
  catalog: "Aggiungi dal catalogo",
  up: "Sposta su",
  down: "Sposta giu",
  duplicate: "Duplica",
  hide: "Nascondi",
  show: "Mostra",
  remove: "Elimina",
  repetitions: "Copie",
  moveToGroup: "Sposta nel blocco",
  expandedTitle: "Ordine delle singole pagine",
  expandedDescription: "Scegli una pagina gia generata e spostala senza trasformare il Planner in centinaia di blocchi. Le nuove pagine vengono aggiunte in fondo.",
  choosePage: "Pagina da spostare",
  first: "Prima",
  last: "Ultima",
  reset: "Ripristina ordine",
  customOrder: "Ordine personalizzato",
  automaticOrder: "Ordine automatico",
  physicalFirst: "Prima pagina fisica",
  physicalLast: "Ultima pagina fisica",
  freeSignature: "La firma Gratis resta sempre sulla prima e sull'ultima pagina fisica.",
} : {
  title: "Compose pages",
  description: "Reorder compact groups and recipes, duplicate or hide blocks. Repeated instances (for example one specific week) are not separate items. Preview and PDF use the same sequence.",
  pages: "pages",
  catalog: "Add from catalog",
  up: "Move up",
  down: "Move down",
  duplicate: "Duplicate",
  hide: "Hide",
  show: "Show",
  remove: "Delete",
  repetitions: "Copies",
  moveToGroup: "Move to block",
  expandedTitle: "Individual page order",
  expandedDescription: "Choose one generated page and move it without turning the Planner into hundreds of blocks. New pages are appended at the end.",
  choosePage: "Page to move",
  first: "First",
  last: "Last",
  reset: "Reset order",
  customOrder: "Custom order",
  automaticOrder: "Automatic order",
  physicalFirst: "Physical first page",
  physicalLast: "Physical last page",
  freeSignature: "The Free signature always stays on the physical first and last pages.",
};

const repeatLabel = (group: PlannerGroupV1, locale: string) => {
  const it = locale.toLowerCase().startsWith("it");
  if (group.repeat.kind === "month") return it ? "Ogni mese" : "Every month";
  if (group.repeat.kind === "week") return it ? "Ogni settimana" : "Every week";
  if (group.repeat.kind === "day") return it ? "Ogni giorno" : "Every day";
  if (group.repeat.kind === "count") return it ? `${group.repeat.count} copie` : `${group.repeat.count} copies`;
  return it ? "Una volta" : "Once";
};

export function PlannerComposer({ value, pages, pageCount, locale, onChange, onOpenCatalog }: PlannerComposerProps) {
  const copy = copyFor(locale);
  const updateGroup = (groupId: string, updater: (group: PlannerGroupV1) => PlannerGroupV1) => {
    onChange({ ...value, groups: value.groups.map((group) => group.id === groupId ? updater(group) : group) });
  };

  return (
    <section data-testid="planner-composer" className="space-y-4 rounded-[24px] border border-border/80 bg-muted/20 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-black tracking-tight">{copy.title}</h3>
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-black text-marchio-testo">{pageCount} {copy.pages}</span>
          </div>
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">{copy.description}</p>
        </div>
        <Button type="button" variant="outline" className="min-h-11 rounded-xl" onClick={onOpenCatalog}>
          <LibraryBig className="mr-2 size-4" /> {copy.catalog}
        </Button>
      </div>

      <ExpandedPageOrder
        value={value}
        pages={pages}
        locale={locale}
        onChange={onChange}
      />

      <div className="space-y-3">
        {value.groups.map((group, groupIndex) => (
          <article
            key={group.id}
            data-testid="planner-composer-group"
            data-group-id={group.id}
            className={cn("rounded-2xl border bg-background p-3 shadow-sm transition-opacity", !group.enabled && "opacity-55")}
          >
            <div className="flex flex-wrap items-center gap-2">
              <GripVertical aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-black capitalize">{group.id.replaceAll("-", " ")}</p>
                <p className="text-xs text-muted-foreground">{repeatLabel(group, locale)}</p>
              </div>
              {group.repeat.kind === "count" && (
                <label className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
                  {copy.repetitions}
                  <input
                    aria-label={copy.repetitions}
                    type="number"
                    min={1}
                    max={100}
                    value={group.repeat.count}
                    onChange={(event) => updateGroup(group.id, (current) => ({
                      ...current,
                      repeat: { kind: "count", count: Math.max(1, Math.min(100, Number(event.target.value) || 1)) },
                    }))}
                    className="h-9 w-16 rounded-lg border bg-background px-2 text-sm text-foreground"
                  />
                </label>
              )}
              <div className="ml-auto flex w-full justify-end gap-1 sm:w-auto">
                <IconAction label={copy.up} disabled={groupIndex === 0} onClick={() => onChange(movePlannerGroup(value, groupIndex, groupIndex - 1))}><ArrowUp /></IconAction>
                <IconAction label={copy.down} disabled={groupIndex === value.groups.length - 1} onClick={() => onChange(movePlannerGroup(value, groupIndex, groupIndex + 1))}><ArrowDown /></IconAction>
                <IconAction label={group.enabled ? copy.hide : copy.show} onClick={() => updateGroup(group.id, (current) => ({ ...current, enabled: !current.enabled }))}>
                  {group.enabled ? <EyeOff /> : <Eye />}
                </IconAction>
              </div>
            </div>

            <ol className="mt-3 space-y-2">
              {group.items.map((recipe, recipeIndex) => (
                <li key={recipe.id} data-testid="planner-composer-recipe" data-recipe-id={recipe.id} className={cn("flex flex-wrap items-center gap-2 rounded-xl border border-border/70 bg-muted/20 p-2", !recipe.enabled && "opacity-50")}>
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-background text-xs font-black text-marchio-testo shadow-sm">{recipeIndex + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold capitalize">{recipe.title || recipe.module || recipe.paper || recipe.kind}</p>
                    <p className="truncate text-[11px] uppercase tracking-[0.12em] text-muted-foreground">{recipe.kind} · {recipe.id}</p>
                  </div>
                  <div className="ml-auto flex w-full justify-end gap-1 sm:w-auto">
                    <IconAction label={copy.up} disabled={recipeIndex === 0} onClick={() => onChange(movePlannerRecipe(value, group.id, recipeIndex, recipeIndex - 1))}><ArrowUp /></IconAction>
                    <IconAction label={copy.down} disabled={recipeIndex === group.items.length - 1} onClick={() => onChange(movePlannerRecipe(value, group.id, recipeIndex, recipeIndex + 1))}><ArrowDown /></IconAction>
                    <IconAction label={copy.duplicate} onClick={() => onChange(duplicatePlannerRecipe(value, group.id, recipe.id, `${recipe.id}-copy`))}><CopyPlus /></IconAction>
                    <IconAction label={recipe.enabled ? copy.hide : copy.show} onClick={() => updateGroup(group.id, (current) => ({
                      ...current,
                      items: current.items.map((item) => item.id === recipe.id ? { ...item, enabled: !item.enabled } : item),
                    }))}>{recipe.enabled ? <EyeOff /> : <Eye />}</IconAction>
                    <IconAction
                      label={copy.remove}
                      disabled={value.groups.reduce((total, current) => total + current.items.length, 0) <= 1}
                      onClick={() => updateGroup(group.id, (current) => ({ ...current, items: current.items.filter((item) => item.id !== recipe.id) }))}
                    ><Trash2 /></IconAction>
                  </div>
                  {value.groups.length > 1 ? (
                    <label className="flex w-full items-center justify-end gap-2 text-[11px] font-bold text-muted-foreground">
                      <span>{copy.moveToGroup}</span>
                      <select
                        aria-label={`${copy.moveToGroup}: ${recipe.title ?? recipe.id}`}
                        value={group.id}
                        disabled={group.items.length <= 1}
                        onChange={(event) => onChange(movePlannerRecipeToGroup(value, group.id, recipe.id, event.target.value))}
                        className="h-9 min-w-36 rounded-lg border bg-background px-2 text-xs text-foreground"
                      >
                        {value.groups.map((candidate) => (
                          <option key={candidate.id} value={candidate.id} disabled={candidate.id === group.id}>
                            {candidate.id.replaceAll("-", " ")}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : null}
                </li>
              ))}
            </ol>
          </article>
        ))}
      </div>
    </section>
  );
}

function ExpandedPageOrder({ value, pages, locale, onChange }: {
  value: PlannerCompositionV1;
  pages: readonly PlannerPage[];
  locale: string;
  onChange: (next: PlannerCompositionV1) => void;
}) {
  const copy = copyFor(locale);
  const [selectedPageId, setSelectedPageId] = useState(() => pages[0]?.id ?? "");
  const pageIds = useMemo(() => pages.map((page) => page.id), [pages]);
  const storedIndex = pages.findIndex((page) => page.id === selectedPageId);
  const selectedIndex = storedIndex >= 0 ? storedIndex : pages.length > 0 ? 0 : -1;
  const activePageId = selectedIndex >= 0 ? pages[selectedIndex].id : "";

  const move = (targetIndex: number) => {
    if (selectedIndex < 0) return;
    onChange(movePlannerExpandedPage(value, pageIds, activePageId, targetIndex));
  };
  const firstPage = pages[0];
  const lastPage = pages.at(-1);

  return (
    <section data-testid="planner-expanded-page-order" className="rounded-2xl border border-primary/20 bg-background p-3 shadow-sm">
      <div className="flex flex-wrap items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-marchio-testo">
          <ListOrdered aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-sm font-black">{copy.expandedTitle}</h4>
            <span className="rounded-full bg-muted px-2 py-1 text-[10px] font-black uppercase tracking-wide text-muted-foreground">
              {value.pageOrder?.length ? copy.customOrder : copy.automaticOrder}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{copy.expandedDescription}</p>
        </div>
      </div>

      <label className="mt-3 block text-xs font-bold text-muted-foreground">
        <span>{copy.choosePage}</span>
        <select
          data-testid="planner-expanded-page-select"
          value={activePageId}
          onChange={(event) => setSelectedPageId(event.target.value)}
          className="mt-1.5 h-11 w-full rounded-xl border bg-background px-3 text-sm font-semibold text-foreground"
        >
          {pages.map((page, index) => (
            <option key={`${page.id}:${index}`} value={page.id}>
              {String(index + 1).padStart(3, "0")} · {page.title} · {page.kind}
            </option>
          ))}
        </select>
      </label>

      <div role="group" aria-label={copy.expandedTitle} className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
        <Button data-testid="planner-page-first" type="button" variant="outline" disabled={selectedIndex <= 0} onClick={() => move(0)} className="min-h-11 rounded-xl">
          <ChevronsUp className="mr-1.5 size-4" /> {copy.first}
        </Button>
        <Button data-testid="planner-page-up" type="button" variant="outline" disabled={selectedIndex <= 0} onClick={() => move(selectedIndex - 1)} className="min-h-11 rounded-xl">
          <ArrowUp className="mr-1.5 size-4" /> {copy.up}
        </Button>
        <Button data-testid="planner-page-down" type="button" variant="outline" disabled={selectedIndex < 0 || selectedIndex >= pages.length - 1} onClick={() => move(selectedIndex + 1)} className="min-h-11 rounded-xl">
          <ArrowDown className="mr-1.5 size-4" /> {copy.down}
        </Button>
        <Button data-testid="planner-page-last" type="button" variant="outline" disabled={selectedIndex < 0 || selectedIndex >= pages.length - 1} onClick={() => move(pages.length - 1)} className="min-h-11 rounded-xl">
          <ChevronsDown className="mr-1.5 size-4" /> {copy.last}
        </Button>
        <Button data-testid="planner-page-order-reset" type="button" variant="ghost" disabled={!value.pageOrder?.length} onClick={() => onChange(resetPlannerPageOrder(value))} className="col-span-2 min-h-11 rounded-xl sm:col-span-1">
          <RotateCcw className="mr-1.5 size-4" /> {copy.reset}
        </Button>
      </div>

      <p data-testid="planner-expanded-page-position" aria-live="polite" className="mt-3 text-center text-xs font-black text-marchio-testo">
        {selectedIndex >= 0 ? `${selectedIndex + 1} / ${pages.length}` : `0 / ${pages.length}`}
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <PhysicalEdge label={copy.physicalFirst} page={firstPage} />
        <PhysicalEdge label={copy.physicalLast} page={lastPage} />
      </div>
      <p className="mt-2 text-[11px] font-semibold text-muted-foreground">{copy.freeSignature}</p>
    </section>
  );
}

function PhysicalEdge({ label, page }: { label: string; page: PlannerPage | undefined }) {
  return (
    <div className="min-w-0 rounded-xl bg-muted/45 px-3 py-2">
      <p className="text-[10px] font-black uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
      <p className="mt-1 truncate text-xs font-bold text-foreground">{page ? `${page.title} · ${page.kind}` : "—"}</p>
    </div>
  );
}

function IconAction({ label, disabled, onClick, children }: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactElement<{ className?: string }>;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
    >
      {children && <span className="[&>svg]:size-4">{children}</span>}
    </button>
  );
}
