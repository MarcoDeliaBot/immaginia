"use client";

import { useState } from "react";
import { AlertTriangle, Loader } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { AnteprimaImmagine } from "@/features/editor/components/anteprima-immagine";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { removeBackground } from "@/lib/remove-bg";
import { aiErrorDetail } from "@/lib/transformers-runtime";
import { corsaConConfronto } from "@/features/editor/utils/editor-confronto";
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
  // ⚠️ IL «FATTO» ARRIVAVA PRIMA DEL FATTO (corretto in voce 95, trovato da
  // Codex). Qui c'era `addImage(result); fineElaborazione(canvas);` — ma
  // `addImage` rientra PRIMA che Fabric abbia caricato l'immagine: l'attesa si
  // spegneva su un foglio ancora vuoto, e un caricamento fallito passava per
  // riuscito. Ora il completamento lo dà `corsaConImmagine`, che aspetta
  // l'inserimento vero — ed è lo stesso codice che usa la barra flottante,
  // dove questo strumento ha la sua seconda porta.
  const onClick = async () => {
    if (!imageSrc) return;
    setLoading(true);
    // ── IL CONFRONTO PRIMA/DOPO (voce 114) ──
    // ⚠️ `corsaConConfronto` NON sostituisce `corsaConImmagine`: ci si avvolge
    // attorno. La fila, il completamento dopo l'inserimento vero e il «Riprova»
    // sull'immagine restano quelli della voce 95, parola per parola. Qui si
    // aggiunge soltanto l'istantanea del «prima», presa un attimo prima che i
    // pixel cambino — e buttata da sola se la corsa non parte o va male.
    // ⚠️ Il «prima» è di QUESTA operazione, non una versione salvata del
    // progetto: quella è la voce 41, e descriverebbe un altro momento.
    await corsaConConfronto({
      canvas: editor?.canvas,
      ancora: selectedObject,
      messaggio: "elab.sfondo",
      operazione: "confronto.op.sfondo",
      lavora: () => removeBackground(imageSrc, originalEl),
      // ⚠️ `?? Promise.resolve(null)` e non una promessa costruita a mano: con
      // `editor` assente l'optional chaining non chiama niente, e una
      // `new Promise` scritta qui non si risolverebbe MAI — pannello bloccato
      // in caricamento e istantanea mai revocata, senza un solo errore.
      inserisci: (src) => editor?.addImage(src) ?? Promise.resolve(null),
      // Il messaggio resta SULL'IMMAGINE con «Riprova», invece di scivolare via
      // in un angolo: chi ha aspettato dieci secondi deve trovare lì la
      // spiegazione e il modo di rifare, non doverlo ricordare.
      testoErrore: (err) => {
        console.error("[rimuovi-sfondo]", err);
        return t("removeBg.error") + aiErrorDetail(err);
      },
      riprova: () => void onClick(),
    });
    setLoading(false);
  };

  return (
    <aside
      className={cn(
        "bg-card relative border-r z-[40] w-[360px] h-full flex flex-col",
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
              className="w-full grad-magia text-primary-foreground hover:brightness-105"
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
