"use client";

import {
  LayoutTemplate,
  Frame,
  ImageIcon,
  Layers,
  Pencil,
  QrCode,
  Settings,
  Shapes,
  Sparkles,
  Sticker,
  Type,
  Waves,
} from "lucide-react";

import { ActiveTool } from "@/features/editor/types";
import { SidebarItem } from "@/features/editor/components/sidebar-item";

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

  return (
    <aside className="bg-white border-r flex flex-col w-[92px] h-full overflow-y-auto">
      <ul className="flex flex-col">
        <SidebarItem
          icon={LayoutTemplate}
          label={t("rail.templates")}
          isActive={activeTool === "templates"}
          onClick={() => onChangeActiveTool("templates")}
        />
        <SidebarItem
          icon={ImageIcon}
          label={t("rail.images")}
          isActive={activeTool === "images"}
          onClick={() => onChangeActiveTool("images")}
        />
        <SidebarItem
          icon={Type}
          label={t("rail.text")}
          isActive={activeTool === "text"}
          onClick={() => onChangeActiveTool("text")}
        />
        <SidebarItem
          icon={Shapes}
          label={t("rail.shapes")}
          isActive={activeTool === "shapes"}
          onClick={() => onChangeActiveTool("shapes")}
        />
        <SidebarItem
          icon={Waves}
          label={t("rail.decor")}
          isActive={activeTool === "decor"}
          onClick={() => onChangeActiveTool("decor")}
        />
        <SidebarItem
          icon={Frame}
          label={t("rail.frames")}
          isActive={activeTool === "frames"}
          onClick={() => onChangeActiveTool("frames")}
        />
        <SidebarItem
          icon={Sticker}
          label={t("rail.stickers")}
          isActive={activeTool === "stickers"}
          onClick={() => onChangeActiveTool("stickers")}
        />
        <SidebarItem
          icon={Pencil}
          label={t("rail.draw")}
          isActive={activeTool === "draw"}
          onClick={() => onChangeActiveTool("draw")}
        />
        <SidebarItem
          icon={Layers}
          label={t("rail.layers")}
          isActive={activeTool === "layers"}
          onClick={() => onChangeActiveTool("layers")}
        />
        <SidebarItem
          icon={QrCode}
          label={t("rail.qr")}
          isActive={activeTool === "qr"}
          onClick={() => onChangeActiveTool("qr")}
        />
        <SidebarItem
          icon={Sparkles}
          label={t("rail.ai")}
          magic
          isActive={activeTool === "ai"}
          onClick={() => onChangeActiveTool("ai")}
        />
        <SidebarItem
          icon={Settings}
          label={t("rail.settings")}
          isActive={activeTool === "settings"}
          onClick={() => onChangeActiveTool("settings")}
        />
      </ul>
    </aside>
  );
};
