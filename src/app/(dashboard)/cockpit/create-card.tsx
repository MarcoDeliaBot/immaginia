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
// una misura in pixel per scoprirlo. Adesso i quattro percorsi vengono prima, e i
// formati restano sotto per chi sa già cosa vuole — non spariscono, perché per
// chi torna sono la strada più rapida.
// ─────────────────────────────────────────────────────────────────────────────

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  CalendarDays,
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

import type { PlannerEntitlements } from "@/features/planner/planner-entitlements";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { enCockpit } from "@/lib/i18n/en-cockpit";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enDashboard } from "@/lib/i18n/en-dashboard";

// Voce 32 (lettera 263): chi le mostra le registra — fuori dal pacchetto iniziale.
registraDizionarioExtra(enDashboard);

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enCockpit);

const PlannerStudioDialog = dynamic(
  () =>
    import("@/features/planner/planner-studio-dialog").then(
      (module) => module.PlannerStudioDialog,
    ),
  { ssr: false },
);

export interface Preset {
  key: TranslationKey;
  icon: LucideIcon;
  w: number;
  h: number;
  /**
   * Colore proprio del formato. Erano tutte grigie: sette icone identiche non
   * si distinguono, si contano. Nel riferimento ogni formato ha una tinta
   * riconoscibile e vicina al canale a cui serve — il rosa di Instagram per il
   * post social non è decorazione, è il modo in cui si trova senza leggere.
   */
  tone: string;
}

/** I formati più usati. Erano nel blocco viola: cambiano posto, non elenco. */
export const PRESETS: Preset[] = [
  { key: "dash.preset.post", icon: Instagram, w: 1080, h: 1080, tone: "bg-[#ffe8f0] text-[#f43f73]" },
  { key: "dash.preset.story", icon: Smartphone, w: 1080, h: 1920, tone: "bg-[#efe7ff] text-[#8b5cf6]" },
  { key: "dash.preset.presentation", icon: Presentation, w: 1920, h: 1080, tone: "bg-[#fff0dc] text-[#f59e0b]" },
  { key: "dash.preset.a4", icon: FileText, w: 794, h: 1123, tone: "bg-[#e6f8f4] text-[#1aa785]" },
  { key: "dash.preset.poster", icon: RectangleVertical, w: 900, h: 1200, tone: "bg-[#e6f7ef] text-[#22a06b]" },
  { key: "dash.preset.card", icon: StickyNote, w: 1200, h: 628, tone: "bg-[#eee9ff] text-[#7357eb]" },
];

interface CreateCardProps {
  /** Crea un progetto del formato dato e apre l'editor. */
  onCreate: (preset: Preset) => void;
  /** Crea un progetto vuoto (misura predefinita) e apre l'editor. */
  onCreateBlank: () => void;
  creating: string | null;
  /**
   * «Post social» CHIEDE dove pubblichi, invece di creare (29/7, Marco).
   *
   * È l'unico formato per cui una misura sola è una scelta sbagliata: un post
   * per TikTok, uno per Instagram e uno per LinkedIn non hanno le stesse
   * proporzioni, e chi pubblica non deve saperlo a memoria. Prima questo
   * pulsante creava direttamente 1080×1080 — il quadrato di Instagram — e lo
   * scoprivi a lavoro finito.
   *
   * Facoltativo perché l'anteprima di sviluppo monta questa scheda senza il
   * menu: se manca, il pulsante torna a creare come prima invece di non fare
   * niente. Un pulsante che tace è il difetto che stiamo togliendo, non uno da
   * introdurre altrove.
   */
  onPickSocial?: () => void;
  plannerEntitlements: PlannerEntitlements;
}

/** Il formato che apre il menu delle reti invece di creare direttamente. */
export const PRESET_SOCIAL: TranslationKey = "dash.preset.post";

const PATHS = [
  {
    id: "ai",
    href: "/genera-immagini",
    icon: Sparkles,
    labelKey: "cockpit.create.ai" as TranslationKey,
    hintKey: "cockpit.create.aiHint" as TranslationKey,
    tone: "bg-[#f1eaff] text-[#7c3aed]",
  },
  {
    id: "template",
    href: "/modelli",
    icon: LayoutTemplate,
    labelKey: "cockpit.create.template" as TranslationKey,
    hintKey: "cockpit.create.templateHint" as TranslationKey,
    tone: "bg-[#fff0df] text-[#f28c28]",
  },
] as const;

export const CreateCard = ({
  onCreate,
  onCreateBlank,
  creating,
  onPickSocial,
  plannerEntitlements,
}: CreateCardProps) => {
  const { t } = useI18n();
  const router = useRouter();
  const [plannerOpen, setPlannerOpen] = useState(false);

  return (
    <section
      data-testid="cockpit-create"
      className="flex flex-col rounded-[20px] border border-border bg-card p-5 sm:p-5"
    >
      <h2 className="text-[21px] font-bold text-foreground">
        {t("cockpit.create.title")}
      </h2>
      <p className="mt-0.5 text-min text-muted-foreground">{t("cockpit.create.subtitle")}</p>

      {/* QUATTRO PERCORSI IN UNA GRIGLIA (12/8). I tre originali erano
          affiancati; Planner Studio si aggiunge senza comprimere i testi:
          due colonne alle larghezze intermedie, quattro solo sui monitor larghi.
          Erano impilate una
          per riga: sembrava una scelta ragionevole — «in tre colonne strette il
          testo d'aiuto diventa micro-testo» — ed era sbagliata per una ragione
          che si vede solo guardando la pagina intera. Impilate, questa scheda
          diventava alta il doppio della scheda accanto, e siccome le due
          colonne hanno la stessa altezza, il gradiente a sinistra si allungava
          lasciando **duecento pixel di viola vuoto** sotto i pulsanti.
          Affiancate, le due colonne finiscono insieme. Il testo d'aiuto ci sta
          perché va a capo: resta a 13,5px, sopra la soglia. */}
      <div
        className="mt-4 grid gap-3 sm:grid-cols-2 2xl:grid-cols-4"
        data-testid="cockpit-paths"
      >
        {PATHS.map((path) => (
          <button
            key={path.id}
            type="button"
            data-testid={`cockpit-path-${path.id}`}
            onClick={() => router.push(path.href)}
            className="flex h-full min-h-[100px] flex-col gap-2 rounded-[14px] border border-border p-4 text-left transition hover:border-primary/50 hover:bg-primary/5 hover:shadow-sm"
          >
            <span
              className={`flex size-10 shrink-0 items-center justify-center rounded-[11px] ${path.tone}`}
            >
              <path.icon className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-nota font-bold leading-tight text-foreground">
                {t(path.labelKey)}
              </span>
              <span className="mt-1 block text-min leading-[1.45] text-muted-foreground">
                {t(path.hintKey)}
              </span>
            </span>
          </button>
        ))}

        <button
          type="button"
          data-testid="cockpit-path-blank"
          onClick={onCreateBlank}
          className="flex h-full min-h-[100px] flex-col gap-2 rounded-[14px] border border-border p-4 text-left transition hover:border-primary/50 hover:bg-primary/5 hover:shadow-sm"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-[11px] bg-[#f0edff] text-[#6d4cf5]">
            {creating === "blank" ? (
              <Loader2 className="size-[21px] animate-spin" />
            ) : (
              <FilePlus2 className="size-5" />
            )}
          </span>
          <span className="min-w-0">
            <span className="block text-nota font-bold leading-tight text-foreground">
              {t("cockpit.create.blank")}
            </span>
            <span className="mt-1 block text-min leading-[1.45] text-muted-foreground">
              {t("cockpit.create.blankHint")}
            </span>
          </span>
        </button>

        <button
          type="button"
          data-testid="cockpit-path-planner"
          data-planner-attribution={plannerEntitlements.attribution}
          data-planner-access-plan={plannerEntitlements.accessPlan}
          data-planner-paid-plan={plannerEntitlements.paidPlan}
          aria-haspopup="dialog"
          onClick={() => setPlannerOpen(true)}
          className="group flex h-full min-h-[100px] flex-col gap-2 rounded-[14px] border border-emerald-200 bg-[linear-gradient(145deg,#ffffff_0%,#f0fdf7_100%)] p-4 text-left transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-[0_12px_30px_rgba(16,185,129,.12)] motion-reduce:transform-none"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-[11px] bg-emerald-500/15 text-emerald-700 transition group-hover:scale-105 motion-reduce:transform-none">
            <CalendarDays className="size-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-nota font-bold leading-tight text-foreground">
              {t("cockpit.create.planner")}
            </span>
            <span className="mt-1 block text-min leading-[1.45] text-muted-foreground">
              {t("cockpit.create.plannerHint")}
            </span>
          </span>
        </button>
      </div>

      {/* I formati rapidi: stesso elenco di prima, testid invariato perché è
          contratto di test (test-format-search, test-mobile-recovery). */}
      {/* Griglia a 7 colonne, non una fila a scorrimento: in `flex-wrap` le
          etichette lunghe si toccavano e si leggeva «PresentazioneDocumento A4».
          Ogni formato ha adesso la sua colonna e il testo va a capo dentro. */}
      <p className="mt-auto pt-5 text-[11px] font-bold uppercase tracking-[0.04em] text-[#667085]">
        {t("cockpit.create.formats")}
      </p>
      <div
        className="mt-2.5 grid grid-cols-4 gap-x-1 gap-y-2 sm:grid-cols-7"
        data-testid="dash-presets"
      >
        {PRESETS.map((preset) => (
          <button
            key={preset.key}
            type="button"
            data-testid={`dash-preset-${preset.key}`}
            onClick={() =>
              preset.key === PRESET_SOCIAL && onPickSocial
                ? onPickSocial()
                : onCreate(preset)
            }
            className="group flex min-w-0 flex-col items-center gap-1.5 rounded-xl py-1"
          >
            <span className={`flex size-[42px] items-center justify-center rounded-[10px] transition group-hover:scale-105 ${preset.tone}`}>
              {creating === preset.key ? (
                <Loader2 className="size-[21px] animate-spin" />
              ) : (
                <preset.icon className="size-[21px]" />
              )}
            </span>
            <span className="mt-[7px] w-full hyphens-auto break-words text-center text-[11.5px] font-medium leading-[1.2] text-foreground">
              {t(preset.key)}
            </span>
          </button>
        ))}
        {/* Studio Video (Marco 18/7: «dove sta la parte Video?») */}
        <button
          type="button"
          onClick={() => router.push("/video")}
          data-testid="dash-preset-video"
          className="group flex min-w-0 flex-col items-center gap-1.5 rounded-xl py-1"
        >
          <span className="flex size-[42px] items-center justify-center rounded-[10px] bg-[#ffe8f1] text-[#ec407a] transition group-hover:scale-105">
            <Clapperboard className="size-[21px]" />
          </span>
          <span className="mt-[7px] w-full hyphens-auto break-words text-center text-[11.5px] font-medium leading-[1.2] text-foreground">
            {t("dash.preset.video")}
          </span>
        </button>
      </div>
      {plannerOpen ? (
        <PlannerStudioDialog
          open={plannerOpen}
          onOpenChange={setPlannerOpen}
          entitlements={plannerEntitlements}
        />
      ) : null}
    </section>
  );
};
