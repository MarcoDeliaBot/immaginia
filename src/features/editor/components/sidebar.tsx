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
} from "lucide-react";

import { ActiveTool } from "@/features/editor/types";
import { SidebarItem } from "@/features/editor/components/sidebar-item";

interface SidebarProps {
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
};

export const Sidebar = ({
  activeTool,
  onChangeActiveTool,
}: SidebarProps) => {
  return (
    <aside className="bg-white border-r flex flex-col w-[92px] h-full overflow-y-auto">
      <ul className="flex flex-col">
        <SidebarItem
          icon={LayoutTemplate}
          label="Template"
          isActive={activeTool === "templates"}
          onClick={() => onChangeActiveTool("templates")}
        />
        <SidebarItem
          icon={ImageIcon}
          label="Immagini"
          isActive={activeTool === "images"}
          onClick={() => onChangeActiveTool("images")}
        />
        <SidebarItem
          icon={Type}
          label="Testo"
          isActive={activeTool === "text"}
          onClick={() => onChangeActiveTool("text")}
        />
        <SidebarItem
          icon={Shapes}
          label="Forme"
          isActive={activeTool === "shapes"}
          onClick={() => onChangeActiveTool("shapes")}
        />
        <SidebarItem
          icon={Frame}
          label="Cornici"
          isActive={activeTool === "frames"}
          onClick={() => onChangeActiveTool("frames")}
        />
        <SidebarItem
          icon={Sticker}
          label="Sticker"
          isActive={activeTool === "stickers"}
          onClick={() => onChangeActiveTool("stickers")}
        />
        <SidebarItem
          icon={Pencil}
          label="Disegna"
          isActive={activeTool === "draw"}
          onClick={() => onChangeActiveTool("draw")}
        />
        <SidebarItem
          icon={Layers}
          label="Livelli"
          isActive={activeTool === "layers"}
          onClick={() => onChangeActiveTool("layers")}
        />
        <SidebarItem
          icon={QrCode}
          label="QR"
          isActive={activeTool === "qr"}
          onClick={() => onChangeActiveTool("qr")}
        />
        <SidebarItem
          icon={Sparkles}
          label="AI"
          magic
          isActive={activeTool === "ai"}
          onClick={() => onChangeActiveTool("ai")}
        />
        <SidebarItem
          icon={Settings}
          label="Impostazioni"
          isActive={activeTool === "settings"}
          onClick={() => onChangeActiveTool("settings")}
        />
      </ul>
    </aside>
  );
};
