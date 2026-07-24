"use client";

import Image from "next/image";
import { toast } from "sonner";
import { useState } from "react";
import { AlertTriangle, Loader } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { removeBackground } from "@/lib/remove-bg";
import { aiErrorDetail } from "@/lib/transformers-runtime";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

interface RemoveBgSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
};

// GRATIS: lo scontorno gira NEL BROWSER (BiRefNet Lite 512, MIT). Niente server/chiavi.
export const RemoveBgSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: RemoveBgSidebarProps) => {
  const { t } = useI18n();
  const [loading, setLoading] = useState(false);

  const selectedObject = editor?.selectedObjects[0];

  // @ts-expect-error — elemento già decodificato ("se la vedi, ce l'hai")
  const originalEl: HTMLImageElement | undefined = selectedObject?._originalElement;
  const imageSrc = originalEl?.currentSrc;

  const onClose = () => {
    onChangeActiveTool("select");
  };

  const onClick = async () => {
    if (!imageSrc) return;
    setLoading(true);
    try {
      const result = await removeBackground(imageSrc, originalEl);
      editor?.addImage(result);
    } catch (err) {
      console.error("[rimuovi-sfondo]", err);
      toast.error(t("removeBg.error") + aiErrorDetail(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "remove-bg" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title={t("removeBg.title")}
        description={t("removeBg.desc")}
      />
      {!imageSrc && (
        <div className="flex flex-col gap-y-4 items-center justify-center flex-1 px-6 text-center">
          <AlertTriangle className="size-5 text-muted-foreground" />
          <p className="text-muted-foreground text-xs">
            {t("removeBg.selectImage")}
          </p>
        </div>
      )}
      {imageSrc && (
        <ScrollArea>
          <div className="p-4 space-y-4">
            <div
              className={cn(
                "relative aspect-square rounded-md overflow-hidden transition bg-muted",
                loading && "opacity-50",
              )}
            >
              <Image
                src={imageSrc}
                fill
                alt={t("common.image")}
                className="object-cover"
              />
            </div>
            <Button
              disabled={loading}
              onClick={onClick}
              className="w-full grad-magia text-white hover:brightness-105"
            >
              {loading ? (
                <Loader className="size-4 animate-spin" />
              ) : (
                t("removeBg.action")
              )}
            </Button>
            <p className="text-[13px] leading-snug text-muted-foreground">
              {t("removeBg.local.hint")}
            </p>
          </div>
        </ScrollArea>
      )}
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
