"use client";

import { enApps } from "@/lib/i18n/en-apps";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
registraDizionarioExtra(enApps);

import Link from "next/link";
import {
  BarChart3,
  Clapperboard,
  FileImage,
  Music,
  Scaling,
  Shapes,
  type LucideIcon,
} from "lucide-react";

import type { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import {
  REGISTRO_APPS,
  type AzioneApp,
  type VoceApp,
} from "@/features/editor/utils/apps-registro";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────────
// IL PANNELLO DELLE APP — la casa delle funzioni aggiuntive (richiesta Marco,
// 29/8): «la barra non si allarga; le funzioni nuove entrano nelle App».
//
// Una card per funzione, e per ognuna l'AZIONE VERA: aprire lo strumento
// dell'editor quando la funzione vive qui, portare alla rotta quando vive in
// un'altra stanza (Studio Video, analisi). Niente segnaposto: ogni card porta
// da qualche parte, oggi.
// ─────────────────────────────────────────────────────────────────────────────

const ICONE_APP: Record<VoceApp["id"], LucideIcon> = {
  icone: Shapes,
  musica: Music,
  video: Clapperboard,
  upscale: Scaling,
  gif: FileImage,
  analisi: BarChart3,
};

const CardApp = ({
  voce,
  onStrumento,
}: {
  voce: VoceApp;
  onStrumento: (id: ActiveTool) => void;
}) => {
  const { t } = useI18n();
  const Icona = ICONE_APP[voce.id];
  const azione: AzioneApp = voce.azione;

  const corpo = (
    <>
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-700">
        <Icona className="size-5" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-[14px] font-semibold leading-tight">
          {t(voce.titoloKey)}
        </span>
        <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">
          {t(voce.descrizioneKey)}
        </span>
      </span>
    </>
  );

  const classe =
    "flex w-full items-start gap-3 rounded-xl border bg-card p-3 text-left transition hover:border-primary/50 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2";

  if (azione.tipo === "rotta") {
    return (
      <Link href={azione.rotta} className={cn(classe)} data-testid={`app-${voce.id}`}>
        {corpo}
      </Link>
    );
  }
  return (
    <button
      type="button"
      className={classe}
      data-testid={`app-${voce.id}`}
      onClick={() => onStrumento(azione.strumento as ActiveTool)}
    >
      {corpo}
    </button>
  );
};

export const AppsSidebar = ({
  onChangeActiveTool,
}: {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}) => {
  const { t } = useI18n();
  return (
    <aside
      className="relative z-[40] flex h-full w-[360px] flex-col border-r bg-card"
      data-testid="apps-panel"
    >
      <ToolSidebarHeader title={t("apps.title")} description={t("apps.desc")} />
      <div className="flex-1 space-y-2 overflow-y-auto p-4">
        {REGISTRO_APPS.map((voce) => (
          <CardApp
            key={voce.id}
            voce={voce}
            onStrumento={(id) => onChangeActiveTool(id)}
          />
        ))}
      </div>
    </aside>
  );
};
