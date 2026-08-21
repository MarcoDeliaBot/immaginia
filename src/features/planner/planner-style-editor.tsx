"use client";

import type { ChangeEvent, ReactNode } from "react";

import {
  type PlannerBackgroundStyle,
  type PlannerBorderStyle,
  type PlannerCoverStyle,
  type PlannerCustomStyle,
  type PlannerFooterStyle,
  type PlannerHeaderStyle,
  type PlannerDayLayout,
  type PlannerModuleLayout,
  type PlannerMonthLayout,
  type PlannerMotif,
  type PlannerNotesPattern,
  type PlannerPdfFont,
  type PlannerTabsStyle,
  type PlannerWeekLayout,
} from "./planner-style";

type Copy = {
  title: string; subtitle: string; name: string; colors: string; typography: string;
  composition: string; print: string; save: string; duplicate: string; remove: string;
  publish: string; updatePublish: string; withdraw: string; published: string; updateReady: string; privateDraft: string;
  close: string; saved: string; saveError: string; safe: string; bleed: string; bleedBackground: string;
};

const COPY: Record<"it" | "en", Copy> = {
  it: { title: "Crea il mio stile", subtitle: "Ogni modifica appare subito nel PDF reale. Salva una bozza privata prima di pubblicarla.", name: "Nome del tema", colors: "Colori", typography: "Caratteri e ritmo", composition: "Copertina e dettagli", print: "Stampa e aree sicure", save: "Salva tema", duplicate: "Duplica", remove: "Elimina", publish: "Pubblica", updatePublish: "Aggiorna pubblicazione", withdraw: "Ritira", published: "Pubblicato nella community", updateReady: "Aggiornamento da pubblicare", privateDraft: "Bozza privata", close: "Chiudi atelier", saved: "Salvato nella tua libreria", saveError: "Operazione non riuscita", safe: "Mostra area sicura", bleed: "Mostra abbondanza", bleedBackground: "Sfondo nell’abbondanza" },
  en: { title: "Create my style", subtitle: "Every change appears immediately in the real PDF. Save a private draft before publishing.", name: "Theme name", colors: "Colours", typography: "Type and rhythm", composition: "Cover and details", print: "Print and safe areas", save: "Save theme", duplicate: "Duplicate", remove: "Delete", publish: "Publish", updatePublish: "Update publication", withdraw: "Withdraw", published: "Published to the community", updateReady: "Update ready to publish", privateDraft: "Private draft", close: "Close atelier", saved: "Saved to your library", saveError: "Action failed", safe: "Show safe area", bleed: "Show bleed", bleedBackground: "Extend background into bleed" },
};

const OPTIONS = {
  displayFont: ["helvetica", "times", "courier", "noto-sans", "noto-serif", "noto-sans-arabic", "noto-sans-sc", "noto-sans-tc", "noto-sans-jp", "noto-sans-kr"] as PlannerPdfFont[],
  bodyFont: ["helvetica", "times", "courier", "noto-sans", "noto-serif", "noto-sans-arabic", "noto-sans-sc", "noto-sans-tc", "noto-sans-jp", "noto-sans-kr"] as PlannerPdfFont[],
  cover: ["studio-orbs", "minimal-type", "elegant-frame", "botanical-leaves", "professional-rail", "modern-bento", "creative-collage", "playful-arches", "dark-portal", "legacy-orbs"] as PlannerCoverStyle[],
  background: ["plain", "paper", "botanical", "pinstripe", "grid", "collage", "dots", "dark-grid"] as PlannerBackgroundStyle[],
  motif: ["none", "orbs", "arches", "leaves", "rail", "blocks", "collage", "confetti", "circuit"] as PlannerMotif[],
  border: ["none", "solid", "double", "underline", "shadow"] as PlannerBorderStyle[],
  header: ["line", "quiet", "centered", "sprig", "band", "number", "offset", "banner", "breadcrumb"] as PlannerHeaderStyle[],
  footer: ["none", "brand", "folio", "centered", "document", "progress", "signature", "dots", "coordinates"] as PlannerFooterStyle[],
  tabs: ["rounded", "line", "ribbon", "leaf", "square", "edge", "tag", "bubble", "neon"] as PlannerTabsStyle[],
  monthLayout: ["sidebar-right", "sidebar-left", "bottom"] as PlannerMonthLayout[],
  weekLayout: ["cards", "bands", "columns"] as PlannerWeekLayout[],
  dayLayout: ["schedule-left", "schedule-right", "bento"] as PlannerDayLayout[],
  moduleLayout: ["hero", "grid", "dashboard"] as PlannerModuleLayout[],
  notesPattern: ["lines", "dots", "grid", "cornell", "blank"] as PlannerNotesPattern[],
};

const LABELS: Record<string, string> = {
  page: "Carta", surface: "Superficie", ink: "Testo", muted: "Testo secondario", accent: "Accento", accentAlt: "Secondo accento", accentSoft: "Accento delicato", functionalGrid: "Griglie",
  displayFont: "Font titoli", bodyFont: "Font testo", titleScale: "Dimensione titoli", bodyScale: "Dimensione testo", radius: "Angoli", lineWidth: "Spessore linee", marginScale: "Margini", spacingScale: "Spaziatura",
  cover: "Copertina", background: "Sfondo", motif: "Decorazioni", border: "Bordi", header: "Intestazione", footer: "Piè di pagina", tabs: "Linguette", extraSafeInsetPt: "Area sicura extra",
  yearColumns: "Colonne dell’anno", monthLayout: "Impaginazione mensile", weekLayout: "Impaginazione settimanale", dayLayout: "Impaginazione giornaliera", moduleLayout: "Impaginazione tracker", notesPattern: "Carta delle note",
};

const human = (value: string) => value.replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

function Group({ title, children, open }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group rounded-2xl border border-border/70 bg-background/80">
      <summary className="cursor-pointer list-none px-4 py-3 text-[13px] font-black text-foreground marker:hidden">{title}<span className="float-right text-marchio-testo transition group-open:rotate-45 motion-reduce:transform-none">+</span></summary>
      <div className="grid gap-3 border-t border-border/60 p-4 sm:grid-cols-2">{children}</div>
    </details>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid gap-1.5 text-[12px] font-bold text-muted-foreground"><span>{label}</span>{children}</label>;
}

const inputClass = "h-10 w-full rounded-xl border border-input bg-background px-3 text-[13px] font-semibold text-foreground outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15";

export function PlannerStyleEditor({
  value, locale, saveState, dirty = false, published = false, updateAvailable = false, actionPending = false,
  onChange, onSave, onDuplicate, onPublish, onWithdraw, onDelete, onClose,
}: {
  value: PlannerCustomStyle;
  locale: string;
  saveState?: "idle" | "saved" | "error";
  onChange: (style: PlannerCustomStyle) => void;
  onSave: () => void;
  onDuplicate: () => void;
  dirty?: boolean;
  published?: boolean;
  updateAvailable?: boolean;
  actionPending?: boolean;
  onPublish?: () => void;
  onWithdraw?: () => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const copy = COPY[locale.toLowerCase().startsWith("it") ? "it" : "en"];
  const patch = <K extends keyof PlannerCustomStyle>(key: K, next: PlannerCustomStyle[K]) => onChange({ ...value, [key]: next, updatedAt: Date.now() });
  const palette = (key: keyof PlannerCustomStyle["palette"], next: string) => onChange({ ...value, palette: { ...value.palette, [key]: next }, updatedAt: Date.now() });
  const select = <K extends keyof typeof OPTIONS>(key: K) => (event: ChangeEvent<HTMLSelectElement>) => patch(key as keyof PlannerCustomStyle, event.target.value as never);
  const range = (key: "titleScale" | "bodyScale" | "radius" | "lineWidth" | "marginScale" | "spacingScale" | "extraSafeInsetPt") => (event: ChangeEvent<HTMLInputElement>) => patch(key, Number(event.target.value));

  return (
    <section
      data-testid="planner-style-editor"
      data-cloud-dirty={dirty ? "true" : "false"}
      data-publication-update={updateAvailable ? "true" : "false"}
      aria-busy={actionPending}
      className="overflow-hidden rounded-[26px] border border-primary/20 bg-[linear-gradient(145deg,hsl(var(--background)),hsl(var(--muted)/.35))] shadow-[0_18px_55px_rgba(44,33,74,.1)]"
    >
      <header className="flex items-start justify-between gap-3 border-b border-border/60 px-4 py-4">
        <div><p className="text-[11px] font-black uppercase tracking-[.16em] text-marchio-testo">ATELIER IMMAGINIA</p><h3 className="mt-1 text-lg font-black">{copy.title}</h3><p className="mt-1 text-[12px] text-muted-foreground">{copy.subtitle}</p><span className={published ? "mt-2 inline-flex rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-black text-emerald-800" : "mt-2 inline-flex rounded-full bg-muted px-2 py-1 text-[10px] font-black text-muted-foreground"}>{updateAvailable ? copy.updateReady : published ? copy.published : copy.privateDraft}</span></div>
        <button type="button" data-testid="planner-style-close" disabled={actionPending} onClick={onClose} className="min-h-11 rounded-xl border px-3 text-[12px] font-bold disabled:cursor-wait disabled:opacity-50">{copy.close}</button>
      </header>
      <fieldset disabled={actionPending} className="max-h-[58vh] space-y-3 overflow-y-auto p-4 disabled:cursor-wait disabled:opacity-70">
        <Field label={copy.name}><input data-testid="planner-style-name" value={value.name} maxLength={48} onChange={(event) => patch("name", event.target.value)} className={inputClass} /></Field>
        <Group title={copy.colors} open>
          {(["page", "surface", "ink", "muted", "accent", "accentAlt", "accentSoft", "functionalGrid"] as const).map((key) => <Field key={key} label={LABELS[key]}><span className="flex h-10 items-center gap-2 rounded-xl border bg-background px-2"><input type="color" value={value.palette[key]} onChange={(event) => palette(key, event.target.value)} className="size-7 cursor-pointer rounded border-0 bg-transparent" /><input data-testid={`planner-style-color-${key}`} value={value.palette[key]} onChange={(event) => palette(key, event.target.value)} className="min-w-0 flex-1 bg-transparent font-mono text-[12px] uppercase outline-none" /></span></Field>)}
        </Group>
        <Group title={copy.typography}>
          {(["displayFont", "bodyFont"] as const).map((key) => <Field key={key} label={LABELS[key]}><select data-testid={`planner-style-${key}`} value={value[key]} onChange={select(key)} className={inputClass}>{OPTIONS[key].map((option) => <option key={option} value={option}>{human(option)}</option>)}</select></Field>)}
          {(["titleScale", "bodyScale", "radius", "lineWidth", "marginScale", "spacingScale"] as const).map((key) => {
            const [min, max, step] = key === "radius" ? [0, 24, 1] : key === "lineWidth" ? [0.5, 4, 0.25] : key === "spacingScale" ? [0.75, 1.5, 0.05] : [0.8, 1.35, 0.05];
            return <Field key={key} label={`${LABELS[key]} · ${value[key]}`}><input data-testid={`planner-style-${key}`} type="range" min={min} max={max} step={step} value={value[key]} onChange={range(key)} className="h-10 w-full accent-primary" /></Field>;
          })}
        </Group>
        <Group title={copy.composition}>
          {(["cover", "background", "motif", "border", "header", "footer", "tabs", "monthLayout", "weekLayout", "dayLayout", "moduleLayout", "notesPattern"] as const).map((key) => <Field key={key} label={LABELS[key]}><select data-testid={`planner-style-${key}`} value={value[key]} onChange={select(key)} className={inputClass}>{OPTIONS[key].map((option) => <option key={option} value={option}>{human(option)}</option>)}</select></Field>)}
          <Field label={LABELS.yearColumns}><select value={value.yearColumns} onChange={(event) => patch("yearColumns", Number(event.target.value) as 2 | 3 | 4)} className={inputClass}><option value={2}>2</option><option value={3}>3</option><option value={4}>4</option></select></Field>
        </Group>
        <Group title={copy.print}>
          <Field label={`${LABELS.extraSafeInsetPt} · ${value.extraSafeInsetPt} pt`}><input type="range" min={0} max={36} step={1} value={value.extraSafeInsetPt} onChange={range("extraSafeInsetPt")} className="h-10 w-full accent-primary" /></Field>
          <label className="flex min-h-11 items-center justify-between rounded-xl border px-3 text-[12px] font-bold"><span>{copy.safe}</span><input type="checkbox" checked={value.showSafeArea} onChange={(event) => patch("showSafeArea", event.target.checked)} className="size-5 accent-primary" /></label>
          <label className="flex min-h-11 items-center justify-between rounded-xl border px-3 text-[12px] font-bold"><span>{copy.bleed}</span><input type="checkbox" checked={value.showBleedArea} onChange={(event) => patch("showBleedArea", event.target.checked)} className="size-5 accent-primary" /></label>
          <label className="flex min-h-11 items-center justify-between rounded-xl border px-3 text-[12px] font-bold"><span>{copy.bleedBackground}</span><input type="checkbox" checked={value.extendBackgroundIntoBleed} onChange={(event) => patch("extendBackgroundIntoBleed", event.target.checked)} className="size-5 accent-primary" /></label>
        </Group>
      </fieldset>
      <footer className="flex flex-wrap items-center gap-2 border-t border-border/60 px-4 py-3">
        <button type="button" data-testid="planner-style-save" disabled={actionPending} onClick={onSave} className="min-h-11 rounded-xl bg-primary px-4 text-[13px] font-black text-primary-foreground disabled:opacity-50">{dirty ? (locale.toLowerCase().startsWith("it") ? "Aggiorna" : "Update") : copy.save}</button>
        <button type="button" data-testid="planner-style-duplicate" disabled={actionPending} onClick={onDuplicate} className="min-h-11 rounded-xl border px-3 text-[12px] font-bold disabled:opacity-50">{copy.duplicate}</button>
        {!published || updateAvailable ? <button type="button" data-testid="planner-style-publish" disabled={actionPending || !onPublish} onClick={onPublish} className="min-h-11 rounded-xl border border-primary/30 bg-primary/5 px-3 text-[12px] font-bold text-marchio-testo disabled:opacity-50">{updateAvailable ? copy.updatePublish : copy.publish}</button> : null}
        {published ? <button type="button" data-testid="planner-style-withdraw" disabled={actionPending || !onWithdraw} onClick={onWithdraw} className="min-h-11 rounded-xl border border-amber-200 bg-amber-50 px-3 text-[12px] font-bold text-amber-900 disabled:opacity-50">{copy.withdraw}</button> : null}
        <button type="button" data-testid="planner-style-delete" disabled={actionPending || published} title={published ? copy.withdraw : undefined} onClick={onDelete} className="min-h-11 rounded-xl border border-red-200 px-3 text-[12px] font-bold text-red-700 disabled:opacity-50">{copy.remove}</button>
        <span data-testid="planner-style-status" role="status" aria-live="polite" className="ml-auto text-[11px] font-bold text-muted-foreground">{saveState === "saved" ? copy.saved : saveState === "error" ? copy.saveError : ""}</span>
      </footer>
    </section>
  );
}
