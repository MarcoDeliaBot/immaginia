"use client";

import { useMemo, useRef, useState } from "react";
import {
  BookOpenCheck,
  CalendarDays,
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
import {
  buildPlannerPageMap,
  defaultPlannerSpec,
  getPlannerFormat,
  normalizePlannerSpec,
  PLANNER_FORMATS,
  validatePlannerSpec,
  type PlannerProfile,
  type PlannerSpec,
  type PlannerSystem,
  type PlannerTheme,
} from "./planner-spec";
import { PLANNER_PALETTES } from "./planner-theme";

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

const ToggleRow = ({ checked, onChange, label, disabled }: { checked: boolean; onChange: (checked: boolean) => void; label: string; disabled?: boolean }) => (
  <label className={cn("flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-xl border px-3.5 py-2.5", disabled && "cursor-not-allowed opacity-50")}>
    <span className="text-[13px] font-medium text-foreground">{label}</span>
    <input
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(event) => onChange(event.target.checked)}
      className="size-4 accent-[hsl(var(--primary))]"
    />
  </label>
);

const PlannerPreview = ({ spec }: { spec: PlannerSpec }) => {
  const palette = PLANNER_PALETTES[spec.theme];
  const landscape = spec.orientation === "landscape";
  return (
    <div className="flex h-full min-h-[330px] items-center justify-center overflow-hidden rounded-[28px] bg-[radial-gradient(circle_at_top,#ffffff_0%,#eef0f5_60%,#e4e7ed_100%)] p-7">
      <div
        data-testid="planner-preview"
        className={cn("relative overflow-hidden rounded-md shadow-[0_24px_55px_rgba(19,26,42,0.22)] transition-all duration-300", landscape ? "aspect-[1.35] w-[92%]" : "aspect-[0.72] h-[92%]")}
        style={{ backgroundColor: palette.page, color: palette.ink }}
      >
        <div className="absolute -right-[12%] top-[8%] size-[42%] rounded-full opacity-80" style={{ backgroundColor: palette.accentSoft }} />
        <div className="absolute -left-[8%] bottom-[8%] size-[24%] rounded-full" style={{ backgroundColor: palette.accent }} />
        <div className="absolute inset-x-[12%] top-[34%] text-center">
          <div className="mx-auto mb-4 h-1 w-12 rounded-full" style={{ backgroundColor: palette.accent }} />
          <p className="line-clamp-2 text-xl font-bold tracking-tight sm:text-2xl">{spec.title}</p>
          <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.26em] opacity-60">Immaginia Planner Studio</p>
        </div>
        {spec.profile === "digital" && (
          <div className="absolute right-0 top-[18%] flex flex-col gap-1">
            {Array.from({ length: 8 }).map((_, index) => (
              <span key={index} className="h-3.5 w-4 rounded-l-sm" style={{ backgroundColor: index % 2 ? palette.accentSoft : palette.accent }} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export function PlannerStudioDialog({ open, onOpenChange, suggestedName }: PlannerStudioDialogProps) {
  const { lang } = useI18n();
  const copy = getPlannerCopy(lang);
  const [step, setStep] = useState(0);
  const [spec, setSpec] = useState<PlannerSpec>(() => ({
    ...defaultPlannerSpec(lang),
    title: suggestedName?.trim() || defaultPlannerSpec(lang).title,
  }));
  const [progress, setProgress] = useState(0);
  const [generating, setGenerating] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const normalized = useMemo(() => normalizePlannerSpec(spec), [spec]);
  const map = useMemo(() => buildPlannerPageMap(normalized), [normalized]);
  const format = getPlannerFormat(normalized);
  const warnings = validatePlannerSpec(spec);
  const hasErrors = warnings.some((item) => item.level === "error");

  const update = <K extends keyof PlannerSpec>(key: K, value: PlannerSpec[K]) =>
    setSpec((current) => normalizePlannerSpec({ ...current, [key]: value }));

  const chooseProfile = (profile: PlannerProfile) => {
    const preferredFormat = profile === "digital" ? "ipad" : profile === "kdp" ? "kdp-6x9" : "a4";
    setSpec((current) => normalizePlannerSpec({ ...current, profile, format: preferredFormat, theme: profile === "digital" ? current.theme : current.theme === "midnight" ? "minimal" : current.theme }));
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
      <DialogContent data-testid="planner-studio" className="h-[min(860px,92vh)] max-w-6xl gap-0 overflow-hidden p-0">
        <div className="grid min-h-0 flex-1 lg:grid-cols-[1.08fr_0.92fr]">
          <div className="flex min-h-0 flex-col border-r bg-background">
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
                      <Label>{copy.format}</Label>
                      <select data-testid="planner-format" value={normalized.format} onChange={(event) => update("format", event.target.value as PlannerSpec["format"])} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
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
                  <section>
                    <Label className="mb-3 block text-sm font-semibold">{copy.theme}</Label>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(["minimal", "botanical", "terracotta", "midnight"] as PlannerTheme[]).map((theme) => (
                        <button type="button" key={theme} onClick={() => update("theme", theme)} className={cn("flex min-h-14 items-center gap-3 rounded-xl border px-3 text-left text-[13px] font-semibold", normalized.theme === theme ? "border-primary bg-primary/5" : "border-input")}>
                          <span className="flex -space-x-1.5">
                            {[PLANNER_PALETTES[theme].page, PLANNER_PALETTES[theme].accentSoft, PLANNER_PALETTES[theme].accent].map((color) => <span key={color} className="size-5 rounded-full border border-black/10" style={{ backgroundColor: color }} />)}
                          </span>
                          {copy[theme]}
                        </button>
                      ))}
                    </div>
                  </section>
                  <section>
                    <Label className="mb-3 block text-sm font-semibold">{copy.structure}</Label>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <ToggleRow checked={normalized.includeWeeks} onChange={(value) => update("includeWeeks", value)} label={copy.weeks} />
                      <ToggleRow checked={normalized.includeDays} onChange={(value) => update("includeDays", value)} label={copy.days} />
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
          <div className="hidden min-h-0 bg-muted/30 p-5 lg:flex lg:flex-col">
            <PlannerPreview spec={normalized} />
            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-background p-3 text-center shadow-sm"><CalendarDays className="mx-auto mb-1 size-4 text-primary" /><p className="text-[11px] font-semibold">{map.pages.length} {copy.pages}</p></div>
              <div className="rounded-xl bg-background p-3 text-center shadow-sm"><FileCheck2 className="mx-auto mb-1 size-4 text-primary" /><p className="text-[11px] font-semibold">{format.label}</p></div>
              <div className="rounded-xl bg-background p-3 text-center shadow-sm"><Sparkles className="mx-auto mb-1 size-4 text-primary" /><p className="text-[11px] font-semibold">{copy.vectors}</p></div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
