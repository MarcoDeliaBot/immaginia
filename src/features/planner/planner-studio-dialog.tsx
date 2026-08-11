"use client";

import { useMemo, useRef, useState } from "react";
import {
  BookOpenCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileCheck2,
  Loader2,
  MonitorSmartphone,
  Printer,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LANGUAGES, useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { generatePlannerPdf } from "./planner-client";
import { getPlannerCopy } from "./planner-copy";
import { PlannerPreviewNavigator } from "./planner-preview";
import {
  buildPlannerPageMap,
  defaultPlannerSpec,
  getPlannerFormat,
  normalizePlannerSpec,
  PLANNER_FORMATS,
  validatePlannerSpec,
  type PlannerProfile,
  type PlannerFamily,
  type PlannerSpec,
  type PlannerSystem,
} from "./planner-spec";
import { createPlannerCustomStyle, PLANNER_FAMILIES, PLANNER_FAMILY_ORDER, type PlannerCustomStyle } from "./planner-style";
import { PlannerStyleEditor } from "./planner-style-editor";
import { PlannerStyleGallery } from "./planner-style-gallery";
import { usePlannerFamilyPreviews } from "./use-planner-family-previews";
import { usePlannerStyles } from "./use-planner-styles";

interface PlannerStudioDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  suggestedName?: string;
}

const profileIcons = {
  digital: MonitorSmartphone,
  print: Printer,
  kdp: BookOpenCheck,
} as const;

const OptionCard = ({
  selected,
  title,
  description,
  icon: Icon,
  onClick,
  testId,
}: {
  selected: boolean;
  title: string;
  description?: string;
  icon?: typeof Sparkles;
  onClick: () => void;
  testId?: string;
}) => (
  <button
    type="button"
    data-testid={testId}
    aria-pressed={selected}
    onClick={onClick}
    className={cn(
      "relative min-h-[78px] rounded-2xl border p-3.5 text-left transition-all",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
      selected
        ? "border-primary bg-primary/[0.06] shadow-[0_8px_24px_hsl(var(--primary)/0.12)]"
        : "border-border bg-background hover:border-primary/35 hover:bg-muted/40",
    )}
  >
    <div className="flex items-start gap-3">
      {Icon && (
        <span className={cn("mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl", selected ? "bg-primary text-white" : "bg-muted text-muted-foreground")}>
          <Icon className="size-4.5" />
        </span>
      )}
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-foreground">{title}</span>
        {description && <span className="mt-1 block text-[13px] leading-snug text-muted-foreground">{description}</span>}
      </span>
    </div>
    {selected && <Check className="absolute right-3 top-3 size-4 text-primary" />}
  </button>
);

const ToggleRow = ({ checked, onChange, label, disabled, testId }: { checked: boolean; onChange: (checked: boolean) => void; label: string; disabled?: boolean; testId?: string }) => (
  <label className={cn("flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-xl border px-3.5 py-2.5", disabled && "cursor-not-allowed opacity-50")}>
    <span className="text-[13px] font-medium text-foreground">{label}</span>
    <input
      type="checkbox"
      data-testid={testId}
      checked={checked}
      disabled={disabled}
      onChange={(event) => onChange(event.target.checked)}
      className="size-4 accent-[hsl(var(--primary))]"
    />
  </label>
);

export function PlannerStudioDialog({ open, onOpenChange, suggestedName }: PlannerStudioDialogProps) {
  const { lang } = useI18n();
  const copy = getPlannerCopy(lang);
  const [step, setStep] = useState(0);
  const [mobileView, setMobileView] = useState<"settings" | "preview">("settings");
  const [spec, setSpec] = useState<PlannerSpec>(() => ({
    ...defaultPlannerSpec(lang),
    title: suggestedName?.trim() || defaultPlannerSpec(lang).title,
  }));
  const [progress, setProgress] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [editingStyle, setEditingStyle] = useState(false);
  const [styleSaveState, setStyleSaveState] = useState<"idle" | "saved" | "error">("idle");
  const abortRef = useRef<AbortController | null>(null);
  const normalized = useMemo(() => normalizePlannerSpec(spec), [spec]);
  const styles = usePlannerStyles(open);
  const familyPreviews = usePlannerFamilyPreviews(normalized, open && step === 1 && !editingStyle);
  const map = useMemo(() => buildPlannerPageMap(normalized), [normalized]);
  const format = getPlannerFormat(normalized);
  const warnings = validatePlannerSpec(spec);
  const hasErrors = warnings.some((item) => item.level === "error");

  const update = <K extends keyof PlannerSpec>(key: K, value: PlannerSpec[K]) =>
    setSpec((current) => normalizePlannerSpec({ ...current, [key]: value }));

  const chooseProfile = (profile: PlannerProfile) => {
    const preferredFormat = profile === "digital" ? "ipad" : profile === "kdp" ? "kdp-6x9" : "a4";
    setSpec((current) => {
      const family = PLANNER_FAMILIES[current.family].profiles.includes(profile) ? current.family : "studio";
      return normalizePlannerSpec({
        ...current,
        profile,
        format: preferredFormat,
        family,
        theme: family === current.family ? current.theme : PLANNER_FAMILIES[family].defaultTheme,
        customStyle: family === current.family ? current.customStyle : undefined,
      });
    });
  };

  const chooseFamily = (family: PlannerFamily) => {
    const definition = PLANNER_FAMILIES[family];
    if (!definition.profiles.includes(normalized.profile)) return;
    setEditingStyle(false);
    setSpec((current) => normalizePlannerSpec({ ...current, family, theme: definition.defaultTheme, customStyle: undefined }));
  };

  const beginCustomStyle = (family: PlannerFamily) => {
    const definition = PLANNER_FAMILIES[family];
    const draft = createPlannerCustomStyle(family, definition.defaultTheme, lang === "it" ? "Il mio stile" : "My style", `style_${crypto.randomUUID()}`);
    setSpec((current) => normalizePlannerSpec({ ...current, family, theme: definition.defaultTheme, customStyle: draft }));
    setStyleSaveState("idle");
    setEditingStyle(true);
  };

  const changeCustomStyle = (draft: PlannerCustomStyle) => {
    setStyleSaveState("idle");
    setSpec((current) => normalizePlannerSpec({ ...current, family: draft.baseFamily, theme: draft.baseTheme, customStyle: draft }));
  };

  const saveCustomStyle = () => {
    const draft = normalized.customStyle;
    if (!draft) return;
    const saved = styles.library.styles.some((style) => style.id === draft.id) ? styles.update(draft) : styles.create(draft);
    setStyleSaveState(saved ? "saved" : "error");
    if (saved) setSpec((current) => normalizePlannerSpec({ ...current, customStyle: saved }));
  };

  const duplicateCustomStyle = () => {
    const draft = normalized.customStyle;
    if (!draft) return;
    const saved = styles.library.styles.some((style) => style.id === draft.id)
      ? styles.duplicate(draft)
      : styles.create({ ...draft, id: `style_${crypto.randomUUID()}`, name: `${draft.name} copia` });
    setStyleSaveState(saved ? "saved" : "error");
    if (saved) setSpec((current) => normalizePlannerSpec({ ...current, family: saved.baseFamily, theme: saved.baseTheme, customStyle: saved }));
  };

  const deleteCustomStyle = () => {
    const draft = normalized.customStyle;
    if (!draft) return;
    const stored = styles.library.styles.some((style) => style.id === draft.id);
    if (stored && !styles.remove(draft.id)) {
      setStyleSaveState("error");
      return;
    }
    setEditingStyle(false);
    setSpec((current) => normalizePlannerSpec({ ...current, family: draft.baseFamily, theme: PLANNER_FAMILIES[draft.baseFamily].defaultTheme, customStyle: undefined }));
  };

  const selectSavedStyle = (style: PlannerCustomStyle) => {
    setSpec((current) => normalizePlannerSpec({ ...current, family: style.baseFamily, theme: style.baseTheme, customStyle: style }));
    setStyleSaveState("idle");
    setEditingStyle(true);
  };

  const onGenerate = async () => {
    if (hasErrors || generating) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setGenerating(true);
    setProgress(0);
    try {
      const result = await generatePlannerPdf(normalized, {
        signal: controller.signal,
        onProgress: ({ completed, total }) => setProgress(Math.round((completed / Math.max(total, 1)) * 100)),
      });
      const blob = new Blob([result.buffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${normalized.title.replace(/[^a-z0-9À-ž_-]+/gi, "-").replace(/^-+|-+$/g, "") || "planner"}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1_000);
      toast.success(copy.downloadReady, { description: `${result.pageCount} ${copy.pages}` });
      onOpenChange(false);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) toast.error(copy.error);
    } finally {
      abortRef.current = null;
      setGenerating(false);
    }
  };

  const warningText = (code: string) => ({
    "too-many-pages": copy.tooMany,
    "large-planner": copy.large,
    "ink-heavy": copy.ink,
    "kdp-landscape": copy.landscapeKdp,
    "kdp-links": copy.noLinksKdp,
  })[code] ?? code;

  return (
    <Dialog open={open} onOpenChange={(next) => !generating && onOpenChange(next)}>
      <DialogContent data-testid="planner-studio" className="z-[150] h-[min(860px,100dvh)] max-w-6xl gap-0 overflow-hidden rounded-none p-0 sm:h-[min(860px,92vh)] sm:rounded-lg">
        <div className="flex min-h-0 min-w-0 max-w-full flex-1 flex-col overflow-hidden">
          <div className="grid min-w-0 grid-cols-2 gap-1 border-b bg-background p-2 pr-12 lg:hidden" aria-label={copy.previewTab}>
            <button
              type="button"
              data-testid="planner-mobile-settings"
              aria-pressed={mobileView === "settings"}
              onClick={() => setMobileView("settings")}
              className={cn("min-h-11 rounded-xl px-3 text-sm font-bold transition-colors", mobileView === "settings" ? "bg-primary text-white shadow-sm" : "text-muted-foreground hover:bg-muted")}
            >
              {copy.settingsTab}
            </button>
            <button
              type="button"
              data-testid="planner-mobile-preview"
              aria-pressed={mobileView === "preview"}
              onClick={() => setMobileView("preview")}
              className={cn("min-h-11 rounded-xl px-3 text-sm font-bold transition-colors", mobileView === "preview" ? "bg-primary text-white shadow-sm" : "text-muted-foreground hover:bg-muted")}
            >
              {copy.previewTab}
            </button>
          </div>
          <div className="grid min-h-0 min-w-0 flex-1 overflow-hidden lg:grid-cols-[1.08fr_0.92fr]">
          <div className={cn("min-h-0 min-w-0 flex-col bg-background lg:flex lg:border-r", mobileView === "settings" ? "flex" : "hidden")}>
            <DialogHeader className="border-b px-6 py-5 pr-14">
              <div className="mb-1 flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] text-primary">
                <Sparkles className="size-3.5" /> {copy.eyebrow}
              </div>
              <DialogTitle className="text-2xl tracking-tight">{copy.title}</DialogTitle>
              <DialogDescription className="text-[13px]">{copy.description}</DialogDescription>
            </DialogHeader>

            <div className="flex items-center gap-2 border-b px-6 py-3" aria-label="Progress">
              {[copy.step1, copy.step2, copy.step3].map((label, index) => (
                <div key={label} className="flex flex-1 items-center gap-2">
                  <span className={cn("flex size-6 items-center justify-center rounded-full text-xs font-bold", index <= step ? "bg-primary text-white" : "bg-muted text-muted-foreground")}>{index < step ? <Check className="size-3.5" /> : index + 1}</span>
                  <span className={cn("hidden text-[12px] font-semibold sm:inline", index <= step ? "text-foreground" : "text-muted-foreground")}>{label}</span>
                  {index < 2 && <span className="ml-auto h-px flex-1 bg-border" />}
                </div>
              ))}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
              {step === 0 && (
                <div className="space-y-6">
                  <section>
                    <Label className="mb-3 block text-sm font-semibold">{copy.profile}</Label>
                    <div className="grid gap-2.5">
                      {(["digital", "print", "kdp"] as PlannerProfile[]).map((profile) => {
                        const Icon = profileIcons[profile];
                        return <OptionCard key={profile} testId={`planner-profile-${profile}`} selected={normalized.profile === profile} title={copy[profile]} description={copy[`${profile}Desc` as keyof typeof copy]} icon={Icon} onClick={() => chooseProfile(profile)} />;
                      })}
                    </div>
                  </section>
                  <section>
                    <Label className="mb-3 block text-sm font-semibold">{copy.system}</Label>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(["focus", "wellness", "academic", "creator"] as PlannerSystem[]).map((system) => (
                        <OptionCard key={system} selected={normalized.system === system} title={copy[system]} onClick={() => update("system", system)} />
                      ))}
                    </div>
                  </section>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="planner-title">{copy.plannerTitle}</Label>
                      <Input id="planner-title" value={normalized.title} onChange={(event) => update("title", event.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="planner-start">{copy.start}</Label>
                      <Input id="planner-start" type="month" value={normalized.startMonth} onChange={(event) => update("startMonth", event.target.value)} />
                    </div>
                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="planner-language">{copy.language}</Label>
                      <select id="planner-language" value={normalized.locale.slice(0, 2)} onChange={(event) => update("locale", event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                        {LANGUAGES.map((language) => <option key={language.code} value={language.code}>{language.label}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-6">
                  <section className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="planner-format">{copy.format}</Label>
                      <select id="planner-format" data-testid="planner-format" value={normalized.format} onChange={(event) => update("format", event.target.value as PlannerSpec["format"])} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                        {PLANNER_FORMATS.filter((item) => item.profiles.includes(normalized.profile)).map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label>{copy.orientation}</Label>
                      <div className="grid grid-cols-2 gap-2">
                        {(["portrait", "landscape"] as const).map((orientation) => (
                          <button type="button" key={orientation} onClick={() => update("orientation", orientation)} className={cn("h-10 rounded-md border text-[13px] font-medium", normalized.orientation === orientation ? "border-primary bg-primary/5 text-primary" : "border-input")}>{copy[orientation]}</button>
                        ))}
                      </div>
                    </div>
                  </section>
                  {editingStyle && normalized.customStyle ? (
                    <PlannerStyleEditor
                      value={normalized.customStyle}
                      locale={normalized.locale}
                      saveState={styleSaveState}
                      onChange={changeCustomStyle}
                      onSave={saveCustomStyle}
                      onDuplicate={duplicateCustomStyle}
                      onDelete={deleteCustomStyle}
                      onClose={() => setEditingStyle(false)}
                    />
                  ) : (
                    <>
                      <PlannerStyleGallery
                        value={normalized.family}
                        profile={normalized.profile}
                        familyIds={PLANNER_FAMILY_ORDER}
                        previewUrls={familyPreviews.urls}
                        previewStates={familyPreviews.states}
                        onValueChange={chooseFamily}
                        onCreateCustomStyle={beginCustomStyle}
                        copy={lang === "en" ? {
                          eyebrow: "Immaginia collection",
                          title: "Choose your planner personality",
                          description: "Every family changes the real cover, grids, type, tabs and internal pages.",
                          createEyebrow: "Personal atelier",
                          createTitle: "Create my style",
                          createDescription: "Start from a family and customise every detail in the real PDF.",
                          createAction: "Start customising",
                        } : undefined}
                      />
                      {styles.library.styles.length ? (
                        <section className="rounded-2xl border border-border/70 p-4">
                          <Label className="mb-3 block text-sm font-semibold">{lang === "it" ? "I miei stili salvati" : "My saved styles"}</Label>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {styles.library.styles.map((style) => (
                              <button key={style.id} type="button" data-testid="planner-saved-style" data-style-id={style.id} onClick={() => selectSavedStyle(style)} className="flex min-h-11 items-center justify-between rounded-xl border px-3 text-left text-[12px] font-bold transition hover:border-primary/40 hover:bg-primary/5">
                                <span className="truncate">{style.name}</span><span className="ml-2 shrink-0 text-[10px] uppercase text-muted-foreground">{style.baseFamily}</span>
                              </button>
                            ))}
                          </div>
                        </section>
                      ) : null}
                      {styles.error ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] font-semibold text-amber-900">{lang === "it" ? "La libreria degli stili non è disponibile in questo browser. Puoi continuare senza salvare." : "The style library is unavailable in this browser. You can continue without saving."}</p> : null}
                    </>
                  )}
                  <section>
                    <Label className="mb-3 block text-sm font-semibold">{copy.structure}</Label>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <ToggleRow checked={normalized.includeWeeks} onChange={(value) => update("includeWeeks", value)} label={copy.weeks} />
                      <ToggleRow checked={normalized.includeDays} onChange={(value) => update("includeDays", value)} label={copy.days} testId="planner-include-days" />
                      <ToggleRow checked={normalized.includeTrackers} onChange={(value) => update("includeTrackers", value)} label={copy.trackers} />
                      <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border px-3.5 py-2">
                        <span className="text-[13px] font-medium">{copy.notes}</span>
                        <Input type="number" min={0} max={100} value={normalized.notesPages} onChange={(event) => update("notesPages", Number(event.target.value))} className="h-8 w-20" />
                      </label>
                      {normalized.profile === "digital" && <ToggleRow checked={normalized.hyperlinks} onChange={(value) => update("hyperlinks", value)} label={copy.links} />}
                      {normalized.profile === "digital" && <ToggleRow checked={normalized.bookmarks} onChange={(value) => update("bookmarks", value)} label={copy.bookmarks} />}
                      {normalized.profile === "digital" && <ToggleRow checked={normalized.calendarLinks} onChange={(value) => update("calendarLinks", value)} label={copy.calendar} />}
                      {normalized.profile === "kdp" && <ToggleRow checked={normalized.bleed} onChange={(value) => update("bleed", value)} label={copy.bleed} />}
                    </div>
                  </section>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-base font-bold">{copy.summary}</h3>
                    <p className="mt-1 text-[13px] text-muted-foreground">{copy.compact}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-2xl border bg-muted/30 p-4"><p className="text-2xl font-bold">{map.pages.length}</p><p className="text-[12px] text-muted-foreground">{copy.pages}</p></div>
                    <div className="rounded-2xl border bg-muted/30 p-4"><p className="text-sm font-bold">{format.label}</p><p className="mt-1 text-[12px] text-muted-foreground">{Math.round(format.widthPt)} × {Math.round(format.heightPt)} pt</p></div>
                  </div>
                  <div className="space-y-2 rounded-2xl border p-4">
                    {[copy.vectors, normalized.profile === "digital" ? copy.internalLinks : copy.physicalSize, normalized.profile === "kdp" ? copy.safeMargins : copy.compact].map((item) => (
                      <div key={item} className="flex items-center gap-2 text-[13px]"><Check className="size-4 text-emerald-600" /><span>{item}</span></div>
                    ))}
                    {normalized.profile === "kdp" && <div className="flex items-start gap-2 text-[13px] text-muted-foreground"><FileCheck2 className="mt-0.5 size-4 shrink-0" /><span>{copy.noLinksKdp}</span></div>}
                  </div>
                  {warnings.map((warning) => (
                    <div key={warning.code} className={cn("rounded-xl border px-4 py-3 text-[13px]", warning.level === "error" ? "border-red-300 bg-red-50 text-red-800" : warning.level === "warning" ? "border-amber-300 bg-amber-50 text-amber-900" : "border-blue-200 bg-blue-50 text-blue-800")}>{warningText(warning.code)}</div>
                  ))}
                  {generating && (
                    <div data-testid="planner-progress" className="rounded-2xl border bg-muted/30 p-4">
                      <div className="mb-2 flex items-center justify-between text-[13px] font-semibold"><span className="flex items-center gap-2"><Loader2 className="size-4 animate-spin" />{copy.generating}</span><span>{progress}%</span></div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${progress}%` }} /></div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t px-6 py-4">
              <Button variant="outline" onClick={() => setStep((current) => Math.max(0, current - 1))} disabled={step === 0 || generating}><ChevronLeft className="mr-1 size-4" />{copy.back}</Button>
              {step < 2 ? (
                <Button data-testid="planner-next" onClick={() => setStep((current) => Math.min(2, current + 1))}>{copy.next}<ChevronRight className="ml-1 size-4" /></Button>
              ) : generating ? (
                <Button variant="destructive" onClick={() => abortRef.current?.abort()}>{copy.cancel}</Button>
              ) : (
                <Button data-testid="planner-generate" onClick={onGenerate} disabled={hasErrors} className="grad-magia text-white"><Download className="mr-2 size-4" />{copy.generate}</Button>
              )}
            </div>
          </div>
          <div className={cn("min-h-0 min-w-0 overflow-hidden flex-col bg-muted/30 p-2 sm:p-4 lg:flex", mobileView === "preview" ? "flex" : "hidden")}>
            <PlannerPreviewNavigator spec={normalized} map={map} copy={copy} />
          </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
