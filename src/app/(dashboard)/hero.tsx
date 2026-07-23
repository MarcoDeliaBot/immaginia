"use client";

// Dashboard V2 — hero stile "Che cosa vuoi creare oggi?" (Fase 1 del
// percorso ANALISI-CANVA-2026): domanda, ricerca, scorciatoie formato.
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Clapperboard,
  FileText,
  Instagram,
  Loader2,
  Plus,
  Presentation,
  RectangleVertical,
  Search,
  Smartphone,
  StickyNote,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { useCreateProject } from "@/features/projects/api/use-create-project";
import { searchFormats, type DesignFormat } from "@/features/projects/formats";
import { useI18n, TranslationKey } from "@/lib/i18n";
import { Input } from "@/components/ui/input";

interface HeroProps {
  search: string;
  onSearch: (value: string) => void;
}

interface Preset {
  key: TranslationKey;
  icon: LucideIcon;
  w: number;
  h: number;
  color: string;
}

const PRESETS: Preset[] = [
  { key: "dash.preset.post", icon: Instagram, w: 1080, h: 1080, color: "bg-pink-100 text-pink-600" },
  { key: "dash.preset.story", icon: Smartphone, w: 1080, h: 1920, color: "bg-violet-100 text-violet-600" },
  { key: "dash.preset.presentation", icon: Presentation, w: 1920, h: 1080, color: "bg-amber-100 text-amber-600" },
  { key: "dash.preset.a4", icon: FileText, w: 794, h: 1123, color: "bg-sky-100 text-sky-600" },
  { key: "dash.preset.poster", icon: RectangleVertical, w: 900, h: 1200, color: "bg-emerald-100 text-emerald-600" },
  { key: "dash.preset.card", icon: StickyNote, w: 1200, h: 628, color: "bg-rose-100 text-rose-600" },
];

export const Hero = ({ search, onSearch }: HeroProps) => {
  const { t } = useI18n();
  const router = useRouter();
  const mutation = useCreateProject();
  const [creating, setCreating] = useState<string | null>(null);

  const createDesign = (name: string, w: number, h: number, id: string) => {
    if (mutation.isPending) return;
    setCreating(id);
    mutation.mutate(
      { name, json: "", width: w, height: h },
      {
        onSuccess: ({ data }) => router.push(`/editor/${data.id}`),
        onError: () => setCreating(null),
      },
    );
  };
  const create = (preset: Preset) =>
    createDesign(t("dash.untitled"), preset.w, preset.h, preset.key);
  const createFormat = (f: DesignFormat) =>
    createDesign(t(f.key), f.w, f.h, f.key);

  // "Crea qualsiasi design": cercando un formato (biglietto, CV, YouTube…)
  // compaiono i formati pronti da creare con un clic.
  const formatMatches = searchFormats(search, t);

  return (
    <div className="relative min-w-0 overflow-hidden rounded-2xl grad-magia">
      <div className="flex flex-col items-center px-4 pb-5 pt-5 text-center sm:px-6 sm:pb-8 sm:pt-10 md:pb-10 md:pt-14">
        <h1 className="text-2xl md:text-4xl font-bold text-white drop-shadow-sm">
          {t("dash.hero.title")}
        </h1>
        <div className="relative mt-3 w-full max-w-xl sm:mt-6">
          <Search className="size-4 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={t("dash.hero.search")}
            className="pl-10 h-11 rounded-full bg-white shadow-md border-0 focus-visible:ring-2 focus-visible:ring-white/70"
            data-testid="dash-search"
          />
        </div>

        {/* Risultati "Crea qualsiasi design": formati che corrispondono alla
            ricerca, pronti da creare. (I progetti trovati restano sotto.) */}
        {formatMatches.length > 0 && (
          <div
            className="mt-4 w-full max-w-xl rounded-2xl bg-white shadow-lg p-3 text-left"
            data-testid="format-results"
          >
            <p className="px-2 pb-2 text-xs font-medium text-muted-foreground">
              {t("dash.formats.title")}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {formatMatches.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  data-testid="format-result"
                  onClick={() => createFormat(f)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-slate-50"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    {creating === f.key ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Plus className="size-4" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-medium text-slate-800">
                      {t(f.key)}
                    </span>
                    <span className="block text-[12px] tabular-nums text-muted-foreground">
                      {f.w} × {f.h} px
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* scorciatoie formato: un clic = editor già del formato giusto */}
        <div
          className="mt-5 flex w-full snap-x items-start justify-start gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mt-7 sm:flex-wrap sm:justify-center sm:gap-4 sm:overflow-visible sm:px-0 md:gap-6"
          data-testid="dash-presets"
        >
          {PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => create(p)}
              className="group flex w-[68px] shrink-0 snap-start flex-col items-center gap-1.5 rounded-xl py-1 sm:w-[76px]"
            >
              <span
                className={`size-12 rounded-2xl ${p.color} flex items-center justify-center shadow-sm transition-transform duration-150 group-hover:scale-110 group-hover:shadow-md bg-white/95`}
              >
                {creating === p.key ? (
                  <Loader2 className="size-5 animate-spin" />
                ) : (
                  <p.icon className="size-5" />
                )}
              </span>
              <span className="text-[13px] leading-tight text-white/90 font-medium">
                {t(p.key)}
              </span>
            </button>
          ))}
          {/* Studio Video V1 (Marco 18/7: "dove sta la parte Video?") */}
          <button
            type="button"
            onClick={() => router.push("/video")}
            data-testid="dash-preset-video"
            className="group flex w-[68px] shrink-0 snap-start flex-col items-center gap-1.5 rounded-xl py-1 sm:w-[76px]"
          >
            <span className="size-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center shadow-sm transition-transform duration-150 group-hover:scale-110 group-hover:shadow-md bg-white/95">
              <Clapperboard className="size-5" />
            </span>
            <span className="text-[13px] leading-tight text-white/90 font-medium">
              {t("dash.preset.video")}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
