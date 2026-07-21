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
      className="bg-white border-r flex flex-col w-[92px] h-full overflow-y-auto"
    >
      <ul className="flex flex-col">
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
