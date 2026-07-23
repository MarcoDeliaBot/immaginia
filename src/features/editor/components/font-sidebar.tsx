"use client";

import { useState } from "react";
import { Search } from "lucide-react";

import {
  ActiveTool,
  Editor,
  fonts,
} from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface FontSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
};

export const FontSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: FontSidebarProps) => {
  const { t } = useI18n();
  const value = editor?.getActiveFontFamily();
  // Ricerca font (Marco 23/7): con 90+ famiglie scorrere era lungo. Filtro
  // live per sottostringa, accent-insensitive.
  const [query, setQuery] = useState("");

  const onClose = () => {
    onChangeActiveTool("select");
  };

  const norm = (s: string) =>
    s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const q = norm(query.trim());
  const visibleFonts = q ? fonts.filter((font) => norm(font).includes(q)) : fonts;

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "font" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title={t("font.title")}
        description={t("font.desc")}
      />
      <div className="p-4 pb-2 border-b">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("font.search")}
            aria-label={t("font.search")}
            className="pl-9"
            data-testid="font-search"
          />
        </div>
      </div>
      <ScrollArea>
        <div className="p-4 space-y-1 border-b">
          {visibleFonts.map((font) => (
            <Button
              key={font}
              variant="secondary"
              size="lg"
              className={cn(
                "w-full h-16 justify-start text-left",
                value === font && "border-2 border-primary",
              )}
              style={{
                fontFamily: font,
                fontSize: "16px",
                padding: "8px 16px"
              }}
              onClick={() => editor?.changeFontFamily(font)}
            >
              {font}
            </Button>
          ))}
          {visibleFonts.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {t("font.noResults")}
            </p>
          )}
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
