"use client";

// ─────────────────────────────────────────────────────────────────────────────
// «CREA QUALCOSA DI NUOVO» (Creative Cockpit, intervento 1 — Marco 27/7).
//
// La colonna laterale. Il punto esatto della richiesta:
//
// > «Così l'utente non deve prima scegliere il formato e poi capire cosa fare:
// > sceglie subito il proprio percorso.»
//
// Prima la dashboard offriva **solo** la seconda metà di quella frase: sei
// icone di formato. Chi non sapeva ancora *come* cominciare doveva scegliere
// una misura in pixel per scoprirlo. Adesso i tre percorsi vengono prima, e i
// formati restano sotto per chi sa già cosa vuole — non spariscono, perché per
// chi torna sono la strada più rapida.
// ─────────────────────────────────────────────────────────────────────────────

import { useRouter } from "next/navigation";
import {
  Clapperboard,
  FileText,
  FilePlus2,
  Instagram,
  LayoutTemplate,
  Loader2,
  Presentation,
  RectangleVertical,
  Smartphone,
  Sparkles,
  StickyNote,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { useI18n, type TranslationKey } from "@/lib/i18n";

export interface Preset {
  key: TranslationKey;
  icon: LucideIcon;
  w: number;
  h: number;
}

/** I formati più usati. Erano nel blocco viola: cambiano posto, non elenco. */
export const PRESETS: Preset[] = [
  { key: "dash.preset.post", icon: Instagram, w: 1080, h: 1080 },
  { key: "dash.preset.story", icon: Smartphone, w: 1080, h: 1920 },
  { key: "dash.preset.presentation", icon: Presentation, w: 1920, h: 1080 },
  { key: "dash.preset.a4", icon: FileText, w: 794, h: 1123 },
  { key: "dash.preset.poster", icon: RectangleVertical, w: 900, h: 1200 },
  { key: "dash.preset.card", icon: StickyNote, w: 1200, h: 628 },
];

interface CreateCardProps {
  /** Crea un progetto del formato dato e apre l'editor. */
  onCreate: (preset: Preset) => void;
  /** Crea un progetto vuoto (misura predefinita) e apre l'editor. */
  onCreateBlank: () => void;
  creating: string | null;
}

const PATHS = [
  {
    id: "ai",
    href: "/genera-immagini",
    icon: Sparkles,
    labelKey: "cockpit.create.ai" as TranslationKey,
    hintKey: "cockpit.create.aiHint" as TranslationKey,
    tone: "bg-violet-100 text-violet-600",
  },
  {
    id: "template",
    href: "/modelli",
    icon: LayoutTemplate,
    labelKey: "cockpit.create.template" as TranslationKey,
    hintKey: "cockpit.create.templateHint" as TranslationKey,
    tone: "bg-sky-100 text-sky-600",
  },
] as const;

export const CreateCard = ({ onCreate, onCreateBlank, creating }: CreateCardProps) => {
  const { t } = useI18n();
  const router = useRouter();

  return (
    <section
      data-testid="cockpit-create"
      className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7"
    >
      <h2 className="text-[21px] font-bold text-slate-900">
        {t("cockpit.create.title")}
      </h2>
      <p className="mt-1 text-[15px] text-slate-600">{t("cockpit.create.subtitle")}</p>

      {/* I tre percorsi. Uno per riga: sono la scelta principale della scheda,
          e in tre colonne strette il testo d'aiuto diventerebbe micro-testo. */}
      <div className="mt-5 grid gap-3" data-testid="cockpit-paths">
        {PATHS.map((path) => (
          <button
            key={path.id}
            type="button"
            data-testid={`cockpit-path-${path.id}`}
            onClick={() => router.push(path.href)}
            className="flex items-center gap-4 rounded-xl border border-slate-200 p-4 text-left transition hover:border-violet-300 hover:bg-slate-50"
          >
            <span
              className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${path.tone}`}
            >
              <path.icon className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-[16px] font-bold text-slate-900">
                {t(path.labelKey)}
              </span>
              <span className="block text-[14px] leading-6 text-slate-600">
                {t(path.hintKey)}
              </span>
            </span>
          </button>
        ))}

        <button
          type="button"
          data-testid="cockpit-path-blank"
          onClick={onCreateBlank}
          className="flex items-center gap-4 rounded-xl border border-slate-200 p-4 text-left transition hover:border-violet-300 hover:bg-slate-50"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
            {creating === "blank" ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <FilePlus2 className="size-5" />
            )}
          </span>
          <span className="min-w-0">
            <span className="block text-[16px] font-bold text-slate-900">
              {t("cockpit.create.blank")}
            </span>
            <span className="block text-[14px] leading-6 text-slate-600">
              {t("cockpit.create.blankHint")}
            </span>
          </span>
        </button>
      </div>

      {/* I formati rapidi: stesso elenco di prima, testid invariato perché è
          contratto di test (test-format-search, test-mobile-recovery). */}
      <p className="mt-6 text-[14px] font-semibold uppercase tracking-wide text-slate-500">
        {t("cockpit.create.formats")}
      </p>
      <div
        className="mt-3 flex snap-x items-start gap-3 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden"
        data-testid="dash-presets"
      >
        {PRESETS.map((preset) => (
          <button
            key={preset.key}
            type="button"
            onClick={() => onCreate(preset)}
            className="group flex w-[74px] shrink-0 snap-start flex-col items-center gap-1.5 rounded-xl py-1"
          >
            <span className="flex size-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 shadow-sm transition-transform duration-150 group-hover:scale-110 group-hover:border-violet-300 group-hover:text-violet-600">
              {creating === preset.key ? (
                <Loader2 className="size-5 animate-spin" />
              ) : (
                <preset.icon className="size-5" />
              )}
            </span>
            <span className="text-[13.5px] font-medium leading-tight text-slate-700">
              {t(preset.key)}
            </span>
          </button>
        ))}
        {/* Studio Video (Marco 18/7: «dove sta la parte Video?») */}
        <button
          type="button"
          onClick={() => router.push("/video")}
          data-testid="dash-preset-video"
          className="group flex w-[74px] shrink-0 snap-start flex-col items-center gap-1.5 rounded-xl py-1"
        >
          <span className="flex size-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 shadow-sm transition-transform duration-150 group-hover:scale-110 group-hover:border-violet-300 group-hover:text-violet-600">
            <Clapperboard className="size-5" />
          </span>
          <span className="text-[13.5px] font-medium leading-tight text-slate-700">
            {t("dash.preset.video")}
          </span>
        </button>
      </div>
    </section>
  );
};
