"use client";

import Image from "next/image";
import { AlertTriangle, Loader, Crown } from "lucide-react";

import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";

import { 
  ActiveTool, 
  Editor,
} from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { ResponseType, useGetTemplates } from "@/features/projects/api/use-get-templates";
import { BUILTIN_TEMPLATES } from "@/features/editor/data/builtin-templates";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useConfirm } from "@/hooks/use-confirm";

interface TemplateSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
};

export const TemplateSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: TemplateSidebarProps) => {
  const { t } = useI18n();
  const { shouldBlock, triggerPaywall } = usePaywall();

  const [ConfirmDialog, confirm] = useConfirm(
    t("common.areYouSure"),
    t("templates.replaceWarning")
  )

  const { data, isLoading, isError } = useGetTemplates({
    limit: "20",
    page: "1",
  });

  // Built-in prima (sempre disponibili, anche in demo/offline), poi quelli
  // remoti dal DB — senza doppioni per id.
  const templates = [
    ...BUILTIN_TEMPLATES,
    ...(data ?? []).filter(
      (remote) => !BUILTIN_TEMPLATES.some((b) => b.id === remote.id),
    ),
  ];

  const onClose = () => {
    onChangeActiveTool("select");
  };

  const onClick = async (template: {
    isPro: boolean | null;
    json: string;
  }) => {
    if (template.isPro && shouldBlock) {
      triggerPaywall();
      return;
    }

    const ok = await confirm();

    if (ok) {
      editor?.loadJson(template.json);
    }
  };

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "templates" ? "visible" : "hidden",
      )}
    >
      <ConfirmDialog />
      <ToolSidebarHeader
        title={t("templates.title")}
        description={t("templates.desc")}
      />
      {/* I built-in ci sono sempre: loader/errore solo come nota in coda */}
      <ScrollArea>
        <div className="p-4">
          <div className="grid grid-cols-2 gap-4">
            {templates.map((template) => {
              return (
                <button
                  style={{ 
                    aspectRatio: `${template.width}/${template.height}`
                  }}
                  onClick={() => onClick(template)}
                  key={template.id}
                  className="relative w-full group hover:opacity-75 transition bg-muted rounded-sm overflow-hidden border"
                >
                  <Image
                    fill
                    src={template.thumbnailUrl || ""}
                    alt={template.name || "Template"}
                    className="object-cover"
                  />
                  {template.isPro && (
                    <div className="absolute top-2 right-2 size-8 items-center flex justify-center bg-black/50 rounded-full">
                      <Crown className="size-4 fill-yellow-500 text-yellow-500" />
                    </div>
                  )}
                  <div
                    className="opacity-0 group-hover:opacity-100 absolute left-0 bottom-0 w-full text-[10px] truncate text-white p-1 bg-black/50 text-left"
                  >
                    {template.name}
                  </div>
                </button>
              )
            })}
          </div>
          {isLoading && (
            <div className="flex items-center justify-center py-4">
              <Loader className="size-4 text-muted-foreground animate-spin" />
            </div>
          )}
          {isError && (
            <div className="flex items-center justify-center gap-x-2 py-4">
              <AlertTriangle className="size-3.5 text-muted-foreground" />
              <p className="text-muted-foreground text-xs">
                {t("templates.loadError")}
              </p>
            </div>
          )}
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
