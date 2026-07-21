"use client";

import {
  LayoutTemplate,
  Frame,
  ImageIcon,
  Layers,
  Palette,
  Pencil,
  QrCode,
  Settings,
  Shapes,
  Sparkles,
  Sticker,
  Type,
} from "lucide-react";

import { ActiveTool } from "@/features/editor/types";
import { SidebarItem } from "@/features/editor/components/sidebar-item";
import { useRailPrefs } from "@/features/editor/hooks/use-rail-prefs";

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
        {prefs.templates && (
          <SidebarItem
            icon={LayoutTemplate}
            label={t("rail.templates")}
            isActive={activeTool === "templates"}
            onClick={() => onChangeActiveTool("templates")}
          />
        )}
        {prefs.images && (
          <SidebarItem
            icon={ImageIcon}
            label={t("rail.images")}
            isActive={activeTool === "images"}
            onClick={() => onChangeActiveTool("images")}
          />
        )}
        {prefs.text && (
          <SidebarItem
            icon={Type}
            label={t("rail.text")}
            isActive={activeTool === "text"}
            onClick={() => onChangeActiveTool("text")}
          />
        )}
        {prefs.shapes && (
          <SidebarItem
            testId="sidebar-shapes"
            icon={Shapes}
            label={t("rail.shapes")}
            isActive={activeTool === "shapes"}
            onClick={() => onChangeActiveTool("shapes")}
          />
        )}
        {prefs.styles && (
          <SidebarItem
            icon={Palette}
            label={t("rail.styles")}
            isActive={activeTool === "styles"}
            onClick={() => onChangeActiveTool("styles")}
          />
        )}
        {prefs.frames && (
          <SidebarItem
            icon={Frame}
            label={t("rail.frames")}
            isActive={activeTool === "frames"}
            onClick={() => onChangeActiveTool("frames")}
          />
        )}
        {prefs.stickers && (
          <SidebarItem
            icon={Sticker}
            label={t("rail.stickers")}
            isActive={activeTool === "stickers"}
            onClick={() => onChangeActiveTool("stickers")}
          />
        )}
        {prefs.draw && (
          <SidebarItem
            icon={Pencil}
            label={t("rail.draw")}
            isActive={activeTool === "draw"}
            onClick={() => onChangeActiveTool("draw")}
          />
        )}
        {prefs.layers && (
          <SidebarItem
            icon={Layers}
            label={t("rail.layers")}
            isActive={activeTool === "layers"}
            onClick={() => onChangeActiveTool("layers")}
          />
        )}
        {prefs.qr && (
          <SidebarItem
            icon={QrCode}
            label={t("rail.qr")}
            isActive={activeTool === "qr"}
            onClick={() => onChangeActiveTool("qr")}
          />
        )}
        {prefs.ai && (
          <SidebarItem
            icon={Sparkles}
            label={t("rail.ai")}
            magic
            isActive={activeTool === "ai"}
            onClick={() => onChangeActiveTool("ai")}
          />
        )}
        <SidebarItem
          testId="sidebar-settings"
          icon={Settings}
          label={t("rail.settings")}
          isActive={activeTool === "settings"}
          onClick={() => onChangeActiveTool("settings")}
        />
      </ul>
    </aside>
  );
};
