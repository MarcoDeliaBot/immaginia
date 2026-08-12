"use client";

import Image from "next/image";
import { useId } from "react";

import { PLANNER_FAMILIES, PLANNER_FAMILY_ORDER, PLANNER_PALETTES } from "./planner-style";

export type PlannerStyleGalleryFamilyId = keyof typeof PLANNER_FAMILIES;
export type PlannerStyleGalleryProfile = "digital" | "print" | "kdp";
export type PlannerStylePreviewState = "idle" | "loading" | "ready" | "error";

export interface PlannerStyleFamilyText {
  name: string;
  description: string;
  tags: readonly [string, string];
}

export interface PlannerStyleGalleryCopy {
  eyebrow: string;
  title: string;
  description: string;
  selected: string;
  digitalOnly: string;
  previewAlt: string;
  previewLoading: string;
  previewUnavailable: string;
  createEyebrow: string;
  createTitle: string;
  createDescription: string;
  createAction: string;
  basedOn: string;
  officialTheme: string;
  immaginiaThemes: string;
  officialBadge: string;
  useTheme: string;
  duplicateTheme: string;
  compatibility: string;
}

export interface PlannerStyleGalleryProps {
  value: PlannerStyleGalleryFamilyId;
  onValueChange: (family: PlannerStyleGalleryFamilyId) => void;
  onCreateCustomStyle: (baseFamily: PlannerStyleGalleryFamilyId) => void;
  onUseTheme?: (family: PlannerStyleGalleryFamilyId) => void;
  onDuplicateTheme?: (family: PlannerStyleGalleryFamilyId) => void;
  profile?: PlannerStyleGalleryProfile;
  familyIds?: readonly PlannerStyleGalleryFamilyId[];
  previewUrls?: Partial<Record<PlannerStyleGalleryFamilyId, string[]>>;
  previewStates?: Partial<Record<PlannerStyleGalleryFamilyId, PlannerStylePreviewState>>;
  familyText?: Partial<Record<PlannerStyleGalleryFamilyId, Partial<PlannerStyleFamilyText>>>;
  copy?: Partial<PlannerStyleGalleryCopy>;
  disabled?: boolean;
  createDisabled?: boolean;
  className?: string;
  radioName?: string;
}

const DEFAULT_COPY: PlannerStyleGalleryCopy = {
  eyebrow: "Libreria temi",
  title: "Scegli il tema del tuo planner",
  description: "Ogni tema cambia davvero copertina, griglie, caratteri e pagine interne. Selezionalo per vederlo nel PDF, poi scegli Usa.",
  selected: "In anteprima",
  digitalOnly: "Solo digitale",
  previewAlt: "Anteprima del tema",
  previewLoading: "Creo l’anteprima reale…",
  previewUnavailable: "Anteprima in preparazione",
  createEyebrow: "Atelier personale",
  createTitle: "Crea il mio stile",
  createDescription: "Parti dal tema che ami e trasformalo con la tua palette, i tuoi caratteri e i tuoi dettagli.",
  createAction: "Inizia a personalizzare",
  basedOn: "Basato su",
  officialTheme: "Tema ufficiale",
  immaginiaThemes: "Temi Immaginia",
  officialBadge: "Ufficiale",
  useTheme: "Usa",
  duplicateTheme: "Duplica",
  compatibility: "Compatibilità",
};

const DEFAULT_FAMILY_TEXT: Record<PlannerStyleGalleryFamilyId, PlannerStyleFamilyText> = {
  studio: {
    name: "Studio Immaginia",
    description: "Morbido, luminoso e ben bilanciato: la firma originale di Immaginia.",
    tags: ["Armonioso", "Versatile"],
  },
  minimal: {
    name: "Minimal",
    description: "Editoriale e arioso, lascia alle tue idee tutto lo spazio che meritano.",
    tags: ["Essenziale", "Arioso"],
  },
  elegant: {
    name: "Elegant",
    description: "Cornici sottili, ritmo classico e una presenza raffinata senza tempo.",
    tags: ["Serif", "Raffinato"],
  },
  botanical: {
    name: "Botanical",
    description: "Forme organiche e toni naturali per pianificare con calma e leggerezza.",
    tags: ["Naturale", "Morbido"],
  },
  professional: {
    name: "Professional",
    description: "Gerarchie nette e griglie rigorose per obiettivi, progetti e scadenze.",
    tags: ["Preciso", "Operativo"],
  },
  modern: {
    name: "Modern",
    description: "Numeri decisi e moduli bento per un planner contemporaneo e dinamico.",
    tags: ["Bento", "Deciso"],
  },
  creative: {
    name: "Creative",
    description: "Composizioni espressive e accenti caldi per idee che non stanno in riga.",
    tags: ["Collage", "Espressivo"],
  },
  playful: {
    name: "Playful",
    description: "Colori gioiosi e forme amichevoli che rendono piacevole ogni abitudine.",
    tags: ["Vivace", "Amichevole"],
  },
  "dark-digital": {
    name: "Dark Digital",
    description: "Contrasto profondo e dettagli luminosi, pensati per tablet e schermi.",
    tags: ["Notturno", "Digitale"],
  },
  legacy: {
    name: "Classico originale",
    description: "La composizione storica, mantenuta per i planner creati in precedenza.",
    tags: ["Classico", "Compatibile"],
  },
};

export const getPlannerThemeName = (family: PlannerStyleGalleryFamilyId) =>
  DEFAULT_FAMILY_TEXT[family].name;

const DEFAULT_FAMILY_IDS = PLANNER_FAMILY_ORDER;

const cx = (...classes: Array<string | false | null | undefined>) => classes.filter(Boolean).join(" ");

const familyTextFor = (
  family: PlannerStyleGalleryFamilyId,
  overrides?: PlannerStyleGalleryProps["familyText"],
): PlannerStyleFamilyText => ({
  ...DEFAULT_FAMILY_TEXT[family],
  ...overrides?.[family],
  tags: overrides?.[family]?.tags ?? DEFAULT_FAMILY_TEXT[family].tags,
});

function FamilyFallbackPreview({ familyId }: { familyId: PlannerStyleGalleryFamilyId }) {
  const family = PLANNER_FAMILIES[familyId];
  const palette = PLANNER_PALETTES[family.defaultTheme];
  const sidebarLeft = family.monthLayout === "sidebar-left";
  const sidebarBottom = family.monthLayout === "bottom";

  return (
    <div
      aria-hidden="true"
      className="relative h-full w-full overflow-hidden"
      style={{ backgroundColor: palette.page, color: palette.ink }}
    >
      <div
        className={cx(
          "absolute opacity-80",
          family.motif === "none" && "left-[10%] top-[13%] h-0.5 w-[22%]",
          family.motif === "rail" && "inset-y-0 left-0 w-[9%]",
          family.motif === "blocks" && "right-[7%] top-[8%] h-[27%] w-[25%] rounded-xl",
          family.motif === "leaves" && "-right-[5%] -top-[8%] size-[35%] rounded-bl-[70%]",
          family.motif === "arches" && "left-[8%] top-[8%] h-[28%] w-[22%] rounded-t-full border-[3px] bg-transparent",
          family.motif === "collage" && "-right-[4%] top-[5%] h-[29%] w-[34%] rotate-6 rounded-md",
          family.motif === "confetti" && "right-[7%] top-[8%] size-[22%] rounded-full",
          family.motif === "circuit" && "right-[7%] top-[9%] h-px w-[30%] shadow-[0_8px_0_currentColor,0_16px_0_currentColor]",
          family.motif === "orbs" && "-right-[7%] -top-[12%] size-[43%] rounded-full",
        )}
        style={{ backgroundColor: family.motif === "arches" || family.motif === "circuit" ? undefined : family.motif === "none" ? palette.accent : palette.accentSoft, borderColor: palette.accent, color: palette.accent }}
      />

      <div className="absolute inset-[9%] flex flex-col">
        <div className={cx("mb-[7%] flex items-center gap-2", family.header === "centered" && "justify-center text-center")}>
          <span className="h-2.5 w-[42%] rounded-full" style={{ backgroundColor: palette.ink }} />
          <span className="ml-auto size-2.5 rounded-full" style={{ backgroundColor: palette.accent }} />
        </div>
        <div className={cx("flex min-h-0 flex-1 gap-[5%]", sidebarBottom && "flex-col")}>
          {sidebarLeft ? <PreviewSidebar accent={palette.accentSoft} ink={palette.accentInk} /> : null}
          <div className="grid min-h-0 flex-1 grid-cols-4 grid-rows-5 gap-[3px]">
            {Array.from({ length: 20 }, (_, index) => (
              <span
                key={index}
                className="rounded-[2px] border"
                style={{
                  borderColor: palette.subtleRule,
                  backgroundColor: index === 6 || index === 13 ? palette.accentSoft : palette.surface,
                }}
              />
            ))}
          </div>
          {!sidebarLeft ? <PreviewSidebar accent={palette.accentSoft} ink={palette.accentInk} horizontal={sidebarBottom} /> : null}
        </div>
        <div className="mt-[6%] flex items-center gap-1.5">
          <span className="h-1 flex-1 rounded-full" style={{ backgroundColor: palette.subtleRule }} />
          <span className="h-1 w-[18%] rounded-full" style={{ backgroundColor: palette.accent }} />
        </div>
      </div>
    </div>
  );
}

function PreviewSidebar({ accent, ink, horizontal = false }: { accent: string; ink: string; horizontal?: boolean }) {
  return (
    <div className={cx("flex shrink-0 gap-1.5", horizontal ? "h-[22%] flex-row" : "w-[24%] flex-col")}>
      {[0, 1, 2].map((item) => (
        <span key={item} className="flex-1 rounded-md p-1" style={{ backgroundColor: accent }}>
          <span className="block h-1 w-2/3 rounded-full opacity-70" style={{ backgroundColor: ink }} />
        </span>
      ))}
    </div>
  );
}

function CheckMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="size-3.5" fill="none">
      <path d="m5 10 3 3 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PlannerStyleGallery({
  value,
  onValueChange,
  onCreateCustomStyle,
  onUseTheme,
  onDuplicateTheme,
  profile = "digital",
  familyIds = DEFAULT_FAMILY_IDS,
  previewUrls,
  previewStates,
  familyText,
  copy: copyOverrides,
  disabled = false,
  createDisabled = false,
  className,
  radioName,
}: PlannerStyleGalleryProps) {
  const generatedName = useId();
  const name = radioName ?? `planner-family-${generatedName}`;
  const copy = { ...DEFAULT_COPY, ...copyOverrides };
  const visibleFamilies = familyIds.filter((family) => family in PLANNER_FAMILIES);
  const selectedFamily = PLANNER_FAMILIES[value] ? value : visibleFamilies[0];
  const selectedText = selectedFamily ? familyTextFor(selectedFamily, familyText) : null;
  const selectedDefinition = selectedFamily ? PLANNER_FAMILIES[selectedFamily] : null;
  const selectedPalette = selectedDefinition ? PLANNER_PALETTES[selectedDefinition.defaultTheme] : null;
  const officialFamilies = visibleFamilies.filter((family) => family === "studio");
  const immaginiaFamilies = visibleFamilies.filter((family) => family !== "studio" && family !== "legacy");
  const compatibilityFamilies = visibleFamilies.filter((family) => family === "legacy");

  const renderFamilyCard = (familyId: PlannerStyleGalleryFamilyId) => {
    const definition = PLANNER_FAMILIES[familyId];
    const text = familyTextFor(familyId, familyText);
    const available = definition.profiles.includes(profile);
    const selected = value === familyId;
    const previewUrl = previewUrls?.[familyId];
    const previewState = previewStates?.[familyId] ?? (previewUrl?.length ? "ready" : "idle");
    const optionDisabled = disabled || !available;
    const descriptionId = `${generatedName}-${familyId}-description`;

    return (
      <div
        key={familyId}
        data-testid={`planner-style-${familyId}`}
        data-family-id={familyId}
        data-preview-state={previewState}
        className={cx("group relative block", optionDisabled && "opacity-55")}
      >
        <div
          className={cx(
            "relative overflow-hidden rounded-2xl border bg-background/90 shadow-sm transition duration-200",
            !optionDisabled && "group-hover:-translate-y-0.5 group-hover:border-primary/35 group-hover:shadow-lg motion-reduce:transform-none",
            selected ? "border-primary ring-2 ring-primary/15 shadow-[0_12px_34px_hsl(var(--primary)/.14)]" : "border-border/75",
          )}
        >
          <label className={cx("absolute inset-0 z-10", optionDisabled ? "cursor-not-allowed" : "cursor-pointer")}>
            <span className="sr-only">{text.name}</span>
            <input
              type="radio"
              name={name}
              value={familyId}
              checked={selected}
              disabled={optionDisabled}
              aria-describedby={descriptionId}
              onChange={() => onValueChange(familyId)}
              className="peer sr-only"
            />
            <span className="pointer-events-none absolute inset-0 rounded-2xl peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2" />
          </label>
          <div className="relative aspect-[16/10] overflow-hidden border-b border-border/60 bg-muted/45">
            {previewUrl?.length ? (
              <div className="absolute inset-2 grid grid-cols-3 gap-1.5">
                {previewUrl.map((url, index) => (
                  <span key={url} className="relative overflow-hidden rounded-md border border-black/10 bg-white shadow-sm">
                    <Image
                      src={url}
                      alt={index === 0 ? `${copy.previewAlt} ${text.name}` : ""}
                      fill
                      unoptimized
                      sizes="110px"
                      className="object-contain"
                    />
                  </span>
                ))}
              </div>
            ) : (
              <FamilyFallbackPreview familyId={familyId} />
            )}
            <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-2">
              {previewState === "loading" ? (
                <span className="rounded-full border border-white/80 bg-white/90 px-2 py-1 text-[10px] font-bold text-slate-700 shadow-sm backdrop-blur motion-safe:animate-pulse">{copy.previewLoading}</span>
              ) : previewState === "error" ? (
                <span className="rounded-full border border-amber-200 bg-amber-50/95 px-2 py-1 text-[10px] font-bold text-amber-900 shadow-sm">{copy.previewUnavailable}</span>
              ) : <span />}
              {!available ? <span className="ml-auto rounded-full bg-slate-950/85 px-2 py-1 text-[10px] font-bold text-white shadow-sm">{copy.digitalOnly}</span> : null}
            </div>
          </div>

          <div className="p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="block text-sm font-black tracking-tight text-foreground">{text.name}</span>
                <span id={descriptionId} className="mt-1 block text-[12px] leading-relaxed text-muted-foreground">{text.description}</span>
              </div>
              <span aria-hidden="true" className={cx("mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border transition", selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-transparent")}>
                <CheckMark />
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {text.tags.map((tag) => <span key={tag} className="rounded-full border border-border/65 bg-muted/45 px-2 py-1 text-[10px] font-bold text-muted-foreground">{tag}</span>)}
              {familyId === "studio" ? <span className="rounded-full bg-foreground px-2 py-1 text-[10px] font-black text-background">{copy.officialBadge}</span> : null}
              {selected ? <span className="rounded-full bg-primary/10 px-2 py-1 text-[10px] font-black text-primary">{copy.selected}</span> : null}
            </div>
            {selected ? (
              <div className="relative z-20 mt-3 flex gap-2 border-t border-border/60 pt-3">
                <button type="button" data-testid={`planner-use-theme-${familyId}`} disabled={optionDisabled} onClick={() => onUseTheme?.(familyId)} className="min-h-11 flex-1 rounded-xl bg-primary px-3 text-[12px] font-black text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">{copy.useTheme}</button>
                <button type="button" data-testid={`planner-duplicate-theme-${familyId}`} disabled={optionDisabled} onClick={() => onDuplicateTheme?.(familyId)} className="min-h-11 rounded-xl border px-3 text-[12px] font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">{copy.duplicateTheme}</button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      data-testid="planner-style-gallery"
      className={cx(
        "overflow-hidden rounded-[28px] border border-border/70 bg-[linear-gradient(145deg,hsl(var(--background)),hsl(var(--muted)/.34))] shadow-[0_18px_60px_rgba(44,33,74,.08)]",
        className,
      )}
    >
      <div className="border-b border-border/60 px-4 py-4 sm:px-5">
        <p className="text-[11px] font-black uppercase tracking-[0.18em] text-primary">{copy.eyebrow}</p>
        <h3 className="mt-1 text-lg font-black tracking-tight text-foreground sm:text-xl">{copy.title}</h3>
        <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-muted-foreground">{copy.description}</p>
      </div>

      <fieldset disabled={disabled} className="p-3 sm:p-4">
        <legend className="sr-only">{copy.title}</legend>
        {officialFamilies.length ? <section><p className="mb-2 px-1 text-[10px] font-black uppercase tracking-[0.16em] text-muted-foreground">{copy.officialTheme}</p><div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 xl:grid-cols-3">{officialFamilies.map(renderFamilyCard)}</div></section> : null}
        {immaginiaFamilies.length ? <section className={officialFamilies.length ? "mt-5" : undefined}><p className="mb-2 px-1 text-[10px] font-black uppercase tracking-[0.16em] text-muted-foreground">{copy.immaginiaThemes}</p><div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 xl:grid-cols-3">{immaginiaFamilies.map(renderFamilyCard)}</div></section> : null}
        {compatibilityFamilies.length ? <details className="mt-5 rounded-2xl border border-dashed border-border/75 bg-muted/20 p-3"><summary className="cursor-pointer text-[11px] font-black uppercase tracking-[0.14em] text-muted-foreground">{copy.compatibility}</summary><div className="mt-3 grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 xl:grid-cols-3">{compatibilityFamilies.map(renderFamilyCard)}</div></details> : null}
      </fieldset>

      <div className="border-t border-border/60 bg-background/70 p-3 sm:p-4">
        <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-[linear-gradient(115deg,hsl(var(--primary)/.10),hsl(var(--background))_50%,hsl(var(--muted)/.55))] p-4 shadow-sm sm:p-5">
          <div aria-hidden="true" className="absolute -right-12 -top-16 size-40 rounded-full bg-primary/10 blur-2xl" />
          <div className="relative grid items-center gap-4 sm:grid-cols-[96px_minmax(0,1fr)_auto]">
            <div
              aria-hidden="true"
              className="relative hidden aspect-[4/5] overflow-hidden rounded-xl border border-white/80 shadow-[0_10px_28px_rgba(31,24,55,.16)] sm:block"
              style={{ backgroundColor: selectedPalette?.page }}
            >
              {selectedFamily ? <FamilyFallbackPreview familyId={selectedFamily} /> : null}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-primary">{copy.createEyebrow}</p>
              <h4 className="mt-1 text-lg font-black tracking-tight text-foreground">{copy.createTitle}</h4>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{copy.createDescription}</p>
              {selectedText ? (
                <p className="mt-2 text-[11px] font-bold text-foreground">
                  {copy.basedOn}: <span className="text-primary">{selectedText.name}</span>
                </p>
              ) : null}
            </div>
            <button
              type="button"
              data-testid="planner-create-custom-style"
              disabled={disabled || createDisabled || !selectedFamily}
              onClick={() => selectedFamily && onCreateCustomStyle(selectedFamily)}
              className="min-h-11 rounded-xl bg-primary px-4 py-2.5 text-[13px] font-black text-primary-foreground shadow-[0_9px_24px_hsl(var(--primary)/.24)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_30px_hsl(var(--primary)/.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transform-none sm:max-w-[190px]"
            >
              {copy.createAction}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
