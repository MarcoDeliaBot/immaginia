"use client";

import { useState } from "react";
import { AlertTriangle, Loader } from "lucide-react";
import type { fabric } from "fabric";

import { ActiveTool, Editor } from "@/features/editor/types";
import { AnteprimaImmagine } from "@/features/editor/components/anteprima-immagine";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { removeBackground } from "@/lib/remove-bg";
import { aiErrorDetail } from "@/lib/transformers-runtime";
import {
  avviaElaborazione,
  erroreElaborazione,
  fineElaborazione,
} from "@/features/editor/utils/editor-elaborazione";
import { conConfronto } from "@/features/editor/utils/editor-confronto";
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

  // ── I TRE STATI SULL'IMMAGINE (5/8, voce 55 — chiesta da Marco) ──
  // Prima: `opacity-50` sulla MINIATURA della barra laterale e uno spinner
  // dentro il pulsante. Sul foglio, dove la persona sta guardando, non
  // succedeva niente — e l'errore era un `toast` che spariva da solo, cioè il
  // terzo stato non esisteva.
  //
  // ⚠️ `avviaElaborazione` torna `false` se un'altra e' gia' in corso: quella e'
  // la difesa vera contro il doppio clic, perche' questo strumento parte anche
  // dalla barra flottante, dal menu contestuale e dal deep-link `?strumento=`,
  // e disabilitare il solo pulsante qui sotto ne lascerebbe aperte tre.
  const onClick = async () => {
    if (!imageSrc) return;
    const canvas = editor?.canvas;
    const oggetto = selectedObject;
    if (!avviaElaborazione(canvas, oggetto, "elab.sfondo")) return;
    setLoading(true);
    // ── IL CONFRONTO PRIMA/DOPO (voce 114) ──
    // L'istantanea si prende ADESSO, prima di toccare qualsiasi cosa: è il
    // «prima» di QUESTA operazione, non una versione salvata del progetto (che
    // è invece la voce 41, e descriverebbe un altro momento). Se ne occupa
    // `conConfronto`, che è anche l'unico punto in cui il `blob:` viene
    // revocato quando l'operazione va male.
    try {
      await conConfronto(canvas, oggetto, "confronto.op.sfondo", async () => {
        const result = await removeBackground(imageSrc, originalEl);
        // ⚠️ La tenda va sopra il livello NUOVO, non sopra l'originale: lo
        // scontorno non sostituisce l'immagine, ne aggiunge una. Le due
        // combaciano lo stesso perché BiRefNet restituisce le identiche
        // dimensioni naturali della sorgente.
        // ⚠️ E si ASPETTA quel livello: `addImage` lo costruisce dentro una
        // callback di Fabric, quindi senza attesa il confronto si accenderebbe
        // sull'originale. La callback arriva anche in caso di errore, con
        // `null`, ed è ciò che impedisce di restare appesi qui per sempre.
        return await new Promise<fabric.Image | null>((risolvi) => {
          editor?.addImage(result, risolvi);
        });
      });
      fineElaborazione(canvas);
    } catch (err) {
      console.error("[rimuovi-sfondo]", err);
      // Il messaggio resta SULL'IMMAGINE con «Riprova», invece di scivolare via
      // in un angolo: chi ha aspettato dieci secondi deve trovare lì la
      // spiegazione e il modo di rifare, non doverlo ricordare.
      erroreElaborazione(canvas, t("removeBg.error") + aiErrorDetail(err), () => {
        void onClick();
      });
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
            {/* Intera e nelle sue proporzioni, con la lente: vedi il commento
                in testa a `anteprima-immagine.tsx`. */}
            <AnteprimaImmagine src={imageSrc} attenua={loading} />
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
