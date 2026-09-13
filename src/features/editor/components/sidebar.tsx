"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import {
  CircleHelp,
  GraduationCap,
  Keyboard,
  Lightbulb,
  MessageSquarePlus,
  Sparkles,
} from "lucide-react";

import { ActiveTool } from "@/features/editor/types";
import { SidebarItem } from "@/features/editor/components/sidebar-item";
import { useRailPrefs } from "@/features/editor/hooks/use-rail-prefs";
import {
  EDITOR_RAIL_PLUGINS,
  type EditorRailPlugin,
} from "@/features/editor/plugins/editor-plugin-manifest";

import { useI18n } from "@/lib/i18n";

interface SidebarProps {
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
};

export const Sidebar = ({
  activeTool,
  onChangeActiveTool,
}: SidebarProps) => {
  const { t } = useI18n();
  // TUTTE le voci sono personalizzabili da Impostazioni → Barra laterale
  // (Marco 19/7). Solo Impostazioni è fissa: è la via di rientro.
  // Il «?» in fondo (Marco 7/9, screenshot Canva): apre il menu Aiuto con
  // le cinque voci — assistente AI, tutorial, scorciatoie, richieste di
  // funzioni, invio feedback — ognuna portata alla superficie vera.
  const [menuAiutoAperto, setMenuAiutoAperto] = useState(false);
  const { prefs } = useRailPrefs();

  return (
    <aside
      data-onboarding="sidebar"
      data-testid="editor-sidebar"
      className="fixed inset-x-0 bottom-0 z-[70] flex h-[calc(72px+env(safe-area-inset-bottom))] min-w-0 flex-row overflow-x-auto border-t bg-card pb-[env(safe-area-inset-bottom)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:static lg:h-full lg:w-[92px] lg:flex-col lg:overflow-y-auto lg:border-r lg:border-t-0 lg:pb-0"
    >
      <ul className="flex min-w-max flex-row lg:min-w-0 lg:flex-col">
        {EDITOR_RAIL_PLUGINS.map(({ id, rail }) => {
          const config: EditorRailPlugin = rail;
          if (rail.configurable && !prefs[rail.key]) return null;
          return (
            <SidebarItem
              key={id}
              testId={config.testId ?? `sidebar-${id}`}
              icon={rail.icon}
              label={t(rail.labelKey)}
              magic={config.magic}
              isActive={activeTool === id}
              onClick={() => onChangeActiveTool(id)}
            />
          );
        })}
        {/* ── VOCE 307 (incarico 341): il «?» si veste come le sorelle.
            Era un bottone a sé (bordo, rounded-xl, niente etichetta): ora è
            UN SidebarItem — stessa icona lucide, stesso corpo, stessa voce.
            Il clic apre e chiude il menu Aiuto esattamente come prima. ── */}
        <SidebarItem
          testId="sidebar-aiuto"
          icon={CircleHelp}
          label={t("help.title")}
          isActive={menuAiutoAperto}
          onClick={() => setMenuAiutoAperto((v) => !v)}
        />
      </ul>
      {menuAiutoAperto &&
        createPortal(
          <>
            <div
              className="fixed inset-0 z-[79]"
              onClick={() => setMenuAiutoAperto(false)}
            />
            <div
              data-testid="menu-aiuto"
              className="fixed bottom-4 left-[96px] z-[80] w-[320px] rounded-2xl border bg-card p-2 shadow-2xl"
            >
              <button
                type="button"
                data-testid="aiuto-ai"
                onClick={() => { onChangeActiveTool("ai"); setMenuAiutoAperto(false); }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-muted"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-violet-100 text-violet-600"><Sparkles className="size-4" /></span>
                <span className="min-w-0 flex-1 text-[14px] font-medium text-foreground">{t("ai.title")}</span>
              </button>
              <button
                type="button"
                data-testid="aiuto-tutorial"
                onClick={() => { window.dispatchEvent(new Event("immaginia:aiuto")); setMenuAiutoAperto(false); }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-muted"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-blue-100 text-blue-600"><GraduationCap className="size-4" /></span>
                <span className="min-w-0 flex-1 text-[14px] font-medium text-foreground">{t("help.title")}</span>
              </button>
              <button
                type="button"
                data-testid="aiuto-scorciatoie"
                onClick={() => { window.dispatchEvent(new Event("immaginia:scorciatoie")); setMenuAiutoAperto(false); }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-muted"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-violet-100 text-violet-600"><Keyboard className="size-4" /></span>
                <span className="min-w-0 flex-1 text-[14px] font-medium text-foreground">{t("sc.title")}</span>
              </button>
              <button
                type="button"
                data-testid="aiuto-richieste"
                onClick={() => { window.open("/roadmap", "_blank"); setMenuAiutoAperto(false); }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-muted"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-600"><Lightbulb className="size-4" /></span>
                <span className="min-w-0 flex-1 text-[14px] font-medium text-foreground">{t("help.richieste")}</span>
                <span className="text-muted-foreground">›</span>
              </button>
              <button
                type="button"
                data-testid="aiuto-feedback"
                onClick={() => { window.dispatchEvent(new Event("immaginia:feedback")); setMenuAiutoAperto(false); }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-muted"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-emerald-100 text-emerald-600"><MessageSquarePlus className="size-4" /></span>
                <span className="min-w-0 flex-1 text-[14px] font-medium text-foreground">{t("feedback.title")}</span>
                <span className="text-muted-foreground">›</span>
              </button>
            </div>
          </>,
          document.body,
        )}
    </aside>
  );
};
