"use client";

import Image from "next/image";
import {Loader2, LockKeyhole, Search, Sparkles} from "lucide-react";
import { SegnoPro } from "@/components/segno-pro";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import {
  PLANNER_CATALOG,
  plannerCatalogAccessDecision,
  plannerCatalogCompatibility,
  type PlannerCatalogItem,
  type PlannerCatalogKind,
  type PlannerCatalogPlan,
} from "./planner-catalog";
import type { PlannerEntitlements } from "./planner-entitlements";
import type { PlannerRenderPolicy } from "./planner-render-policy";
import type { PlannerSpec } from "./planner-spec";
import { usePlannerCatalogPreview } from "./use-planner-catalog-preview";

interface PlannerCatalogDrawerProps {
  spec: PlannerSpec;
  renderPolicy: PlannerRenderPolicy;
  entitlements: PlannerEntitlements;
  locale: string;
  onApply: (item: PlannerCatalogItem) => void;
  onUpgrade: (plan: Exclude<PlannerCatalogPlan, "gratis">) => void;
}

const kinds: Array<PlannerCatalogKind | "all"> = ["all", "planner", "tracker", "paper", "pattern", "theme"];

export function PlannerCatalogDrawer({ spec, renderPolicy, entitlements, locale, onApply, onUpgrade }: PlannerCatalogDrawerProps) {
  const it = locale.toLowerCase().startsWith("it");
  const [kind, setKind] = useState<PlannerCatalogKind | "all">("all");
  const [query, setQuery] = useState("");
  const items = useMemo(() => PLANNER_CATALOG.filter((item) => {
    if (kind !== "all" && item.kind !== kind) return false;
    // voce 127: la ricerca legge anche il tipo
    const haystack = `${item.kind} ${item.title} ${item.description} ${item.tags.join(" ")}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  }), [kind, query]);
  return (
    <section data-testid="planner-catalog" className="space-y-4">
      <div className="rounded-[24px] border bg-[radial-gradient(circle_at_top_left,hsl(var(--primary)/.14),transparent_42%),hsl(var(--background))] p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground"><Sparkles className="size-5" /></span>
          <div>
            <h3 className="text-lg font-black">{it ? "Catalogo Planner" : "Planner catalog"}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{it ? "Planner, tracker, carta e temi che entrano davvero nell'anteprima e nel PDF." : "Planners, trackers, paper and themes that really appear in preview and PDF."}</p>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label={it ? "Filtra catalogo" : "Filter catalog"}>
        {kinds.map((value) => <button key={value} type="button" aria-pressed={kind === value} onClick={() => setKind(value)} className={cn("min-h-10 rounded-full border px-3 text-xs font-black capitalize", kind === value ? "border-primary bg-primary text-primary-foreground" : "bg-background")}>{value}</button>)}
      </div>
      <label className="relative block" htmlFor="planner-catalog-search">
        <span className="sr-only">{it ? "Cerca nel catalogo Planner" : "Search the Planner catalog"}</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input id="planner-catalog-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} className="h-11 rounded-xl pl-10" placeholder={it ? "Cerca nel catalogo" : "Search catalog"} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        {items.map((item) => <CatalogCard key={item.id} item={item} spec={spec} policy={renderPolicy} entitlements={entitlements} locale={locale} onApply={onApply} onUpgrade={onUpgrade} />)}
      </div>
    </section>
  );
}

function CatalogCard({ item, spec, policy, entitlements, locale, onApply, onUpgrade }: {
  item: PlannerCatalogItem;
  spec: PlannerSpec;
  policy: PlannerRenderPolicy;
  entitlements: PlannerEntitlements;
  locale: string;
  onApply: (item: PlannerCatalogItem) => void;
  onUpgrade: (plan: Exclude<PlannerCatalogPlan, "gratis">) => void;
}) {
  const it = locale.toLowerCase().startsWith("it");
  const access = plannerCatalogAccessDecision(entitlements, item);
  const compatibility = plannerCatalogCompatibility(spec, item);
  const compatible = compatibility.compatible;
  const allowed = access.allowed && compatible;
  const compatibilityMessage = compatibility.reason === "profile"
    ? (it ? `Non compatibile con il profilo ${spec.profile}.` : `Not compatible with the ${spec.profile} profile.`)
    : compatibility.reason === "format"
      ? (it ? `Non compatibile con il formato ${spec.format}.` : `Not compatible with the ${spec.format} format.`)
      : null;
  const preview = usePlannerCatalogPreview(item, spec, policy);
  return (
    <article
      ref={preview.targetRef}
      data-testid="planner-catalog-item"
      data-catalog-id={item.id}
      data-catalog-compatible={compatible ? "true" : "false"}
      className={cn("overflow-hidden rounded-[22px] border bg-background shadow-sm", !compatible && "border-amber-300/80")}
    >
      <div className="relative aspect-[16/9] bg-muted/40 p-3" data-preview-state={preview.state}>
        {preview.state === "loading" && <div className="flex h-full items-center justify-center"><Loader2 className="size-5 animate-spin text-marchio-testo" /></div>}
        {preview.urls.length > 0 && <div className="grid h-full grid-cols-3 gap-2">{preview.urls.map((url, index) => <div key={url} className="relative overflow-hidden rounded-lg border bg-card shadow-sm"><Image src={url} alt={`${item.title} ${index + 1}`} fill unoptimized className="object-contain" /></div>)}</div>}
        {!compatible ? (
          <div className="absolute inset-0 flex items-center justify-center bg-background/55 p-3 backdrop-blur-[2px]">
            <span className="flex items-center gap-1.5 rounded-full bg-amber-950 px-3 py-1.5 text-center text-xs font-black text-amber-50 shadow-lg">
              <LockKeyhole className="size-3.5 shrink-0" /> {it ? "Non compatibile" : "Not compatible"}
            </span>
          </div>
        ) : !access.allowed ? (
          <div className="absolute inset-0 flex items-center justify-center bg-background/45 backdrop-blur-[2px]"><span className="flex items-center gap-1.5 rounded-full bg-foreground px-3 py-1.5 text-xs font-black text-background shadow-lg"><LockKeyhole className="size-3.5" /> {item.minimumPlan.toUpperCase()}</span></div>
        ) : null}
      </div>
      <div className="space-y-3 p-4">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1"><h4 className="font-black">{item.title}</h4><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.description}</p></div>
          {item.minimumPlan !== "gratis" && <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-[10px] font-black text-amber-900"><SegnoPro taglia="s" /> {item.minimumPlan.toUpperCase()}</span>}
        </div>
        {compatibilityMessage ? (
          <>
            <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold leading-relaxed text-amber-950">
              {compatibilityMessage} {it ? "Scegli un altro profilo o formato nelle impostazioni." : "Choose another profile or format in settings."}
            </p>
            <Button type="button" variant="outline" disabled aria-disabled="true" className="min-h-11 w-full rounded-xl">
              {it ? "Non disponibile per questa scelta" : "Unavailable for this choice"}
            </Button>
          </>
        ) : allowed ? (
          <Button type="button" className="min-h-11 w-full rounded-xl" onClick={() => onApply(item)}>{it ? "Usa nel Planner" : "Use in planner"}</Button>
        ) : (
          <Button type="button" variant="outline" className="min-h-11 w-full rounded-xl" onClick={() => onUpgrade(item.minimumPlan as "pro" | "ultra")}>
            {item.minimumPlan === "ultra" ? (it ? "Ultra: in arrivo" : "Ultra: coming soon") : (it ? `Scopri ${item.minimumPlan}` : `Discover ${item.minimumPlan}`)}
          </Button>
        )}
      </div>
    </article>
  );
}
