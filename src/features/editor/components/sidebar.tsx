"use client";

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
  const { prefs } = useRailPrefs();

  return (
    <aside
      data-onboarding="sidebar"
      data-testid="editor-sidebar"
      className="fixed inset-x-0 bottom-0 z-[70] flex h-[calc(72px+env(safe-area-inset-bottom))] min-w-0 flex-row overflow-x-auto border-t bg-white pb-[env(safe-area-inset-bottom)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:static lg:h-full lg:w-[92px] lg:flex-col lg:overflow-y-auto lg:border-r lg:border-t-0 lg:pb-0"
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
      </ul>
    </aside>
  );
};
