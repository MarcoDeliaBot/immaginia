import { useState } from "react";
import { toast } from "sonner";
import {
  ChevronLeft,
  Expand,
  ImagePlus,
  Loader,
  Sparkles,
  SquareSplitHorizontal,
  Type,
  Wand2,
} from "lucide-react";

import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { useGenerateImage } from "@/features/ai/api/use-generate-image";
import { useWriteText } from "@/features/ai/api/use-write-text";
import { useMagicDesign } from "@/features/ai/api/use-magic-design";
import {
  buildMagicDesign,
  sanitizeSpec,
} from "@/features/editor/utils/magic-design";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";

interface AiSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

type Mode = "menu" | "genera" | "scrivi" | "magic";

const Action = ({
  icon: Icon,
  title,
  subtitle,
  onClick,
}: {
  icon: typeof Wand2;
  title: string;
  subtitle: string;
  onClick: () => void;
}) => (
  <button
    onClick={onClick}
    className="w-full text-left flex items-center gap-3 rounded-xl border p-3 hover:border-primary/50 hover:bg-primary/[0.03] transition"
  >
    <span className="grid place-items-center size-10 rounded-lg bg-primary/10 text-primary shrink-0">
      <Icon className="size-5" />
    </span>
    <span className="flex-1 min-w-0">
      <span className="block text-sm font-semibold">{title}</span>
      <span className="block text-xs text-muted-foreground truncate">
        {subtitle}
      </span>
    </span>
  </button>
);

export const AiSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: AiSidebarProps) => {
  const { shouldBlock, triggerPaywall } = usePaywall();
  const generate = useGenerateImage();
  const write = useWriteText();
  const magic = useMagicDesign();

  const [mode, setMode] = useState<Mode>("menu");
  const [imgPrompt, setImgPrompt] = useState("");
  const [txtPrompt, setTxtPrompt] = useState("");
  const [magicPrompt, setMagicPrompt] = useState("");

  // Magic Design (#43): l'AI progetta, il fallback locale garantisce
  const applyMagic = (raw: unknown) => {
    if (!editor) return;
    const spec = sanitizeSpec(raw, magicPrompt);
    buildMagicDesign(editor, spec);
    toast.success("Progetto creato! Ogni pezzo è un livello modificabile ✨");
    onChangeActiveTool("select");
  };

  const onMagic = (e: React.FormEvent) => {
    e.preventDefault();
    magic.mutate(
      { prompt: magicPrompt },
      {
        onSuccess: (res) => applyMagic((res as any)?.data ?? null),
        onError: () => applyMagic(null),
      },
    );
  };

  const guard = () => {
    if (shouldBlock) {
      triggerPaywall();
      return false;
    }
    return true;
  };

  const onGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guard()) return;
    generate.mutate(
      { prompt: imgPrompt },
      {
        onSuccess: ({ data }) => {
          if (data) editor?.addImage(data);
          else toast.error("Generazione non riuscita, riprova");
        },
        onError: () => toast.error("Generazione non riuscita, riprova"),
      },
    );
  };

  const onWrite = (e: React.FormEvent) => {
    e.preventDefault();
    // "Scrivi il testo" è GRATIS (niente paywall)
    write.mutate(
      { prompt: txtPrompt },
      {
        onSuccess: ({ data }) => {
          if (data) {
            editor?.addText(data, { fontSize: 40 });
            toast.success("Testo aggiunto al foglio ✨");
          } else {
            toast.error("Non sono riuscito a scrivere, riprova");
          }
        },
        onError: () => toast.error("Non sono riuscito a scrivere, riprova"),
      },
    );
  };

  const onClose = () => onChangeActiveTool("select");

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "ai" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title="Magia AI"
        description="Un gesto, una scintilla. La parte noiosa la facciamo noi."
      />
      <ScrollArea>
        {mode === "menu" && (
          <div className="p-4 space-y-3">
            <div className="grad-magia text-white rounded-xl p-4">
              <div className="flex items-center gap-2 font-semibold">
                <Sparkles className="size-4" /> Magia AI
              </div>
              <p className="text-xs text-white/85 mt-1">
                Scegli una magia: la parte noiosa la facciamo noi.
              </p>
            </div>

            <Action
              icon={Sparkles}
              title="Magic Design (beta)"
              subtitle="Un progetto intero da una frase"
              onClick={() => setMode("magic")}
            />
            <Action
              icon={ImagePlus}
              title="Genera immagine"
              subtitle="Dal testo, in pochi secondi"
              onClick={() => setMode("genera")}
            />
            <Action
              icon={Type}
              title="Scrivi il testo"
              subtitle="Titoli e caption in italiano"
              onClick={() => setMode("scrivi")}
            />
            <Action
              icon={SquareSplitHorizontal}
              title="Rimuovi sfondo"
              subtitle="Scontorna il soggetto"
              onClick={() => onChangeActiveTool("remove-bg")}
            />
            <Action
              icon={Wand2}
              title="Gomma magica"
              subtitle="Rimuovi elementi indesiderati"
              onClick={() => onChangeActiveTool("magic-eraser")}
            />
            <Action
              icon={Expand}
              title="Espandi immagine"
              subtitle="Da verticale a orizzontale"
              onClick={() => toast("Espandi immagine: in arrivo ✨")}
            />
          </div>
        )}

        {mode === "magic" && (
          <div className="p-4 space-y-3">
            <button
              onClick={() => setMode("menu")}
              className="text-xs text-muted-foreground flex items-center gap-1 hover:text-foreground"
            >
              <ChevronLeft className="size-3" /> Magia AI
            </button>
            <form onSubmit={onMagic} className="space-y-3">
              <Textarea
                disabled={magic.isPending}
                placeholder={'Es: "un post per un idraulico a Roma" oppure "promo -20% gelateria"'}
                rows={5}
                required
                minLength={3}
                value={magicPrompt}
                onChange={(e) => setMagicPrompt(e.target.value)}
              />
              <p className="text-[11px] text-muted-foreground -mt-1">
                L&apos;AI sceglie palette, titolo, sottotitolo e pulsante — e
                li costruisce come livelli veri, tutti modificabili.
              </p>
              <Button
                disabled={magic.isPending}
                type="submit"
                className="w-full grad-magia text-white hover:brightness-105"
              >
                {magic.isPending ? (
                  <Loader className="size-4 animate-spin" />
                ) : (
                  "Crea il progetto ✨"
                )}
              </Button>
            </form>
          </div>
        )}

        {mode === "genera" && (
          <div className="p-4 space-y-3">
            <button
              onClick={() => setMode("menu")}
              className="text-xs text-muted-foreground flex items-center gap-1 hover:text-foreground"
            >
              <ChevronLeft className="size-3" /> Magia AI
            </button>
            <form onSubmit={onGenerate} className="space-y-3">
              <Textarea
                disabled={generate.isPending}
                placeholder="Un astronauta a cavallo su Marte, luce drammatica, alta qualità"
                rows={7}
                required
                minLength={3}
                value={imgPrompt}
                onChange={(e) => setImgPrompt(e.target.value)}
              />
              <p className="text-[11px] text-muted-foreground -mt-1">
                Scrivi in italiano o in inglese. Richiede qualche secondo.
              </p>
              <Button
                disabled={generate.isPending}
                type="submit"
                className="w-full grad-magia text-white hover:brightness-105"
              >
                {generate.isPending ? (
                  <Loader className="size-4 animate-spin" />
                ) : (
                  "Genera immagine"
                )}
              </Button>
            </form>
          </div>
        )}

        {mode === "scrivi" && (
          <div className="p-4 space-y-3">
            <button
              onClick={() => setMode("menu")}
              className="text-xs text-muted-foreground flex items-center gap-1 hover:text-foreground"
            >
              <ChevronLeft className="size-3" /> Magia AI
            </button>
            <form onSubmit={onWrite} className="space-y-3">
              <Textarea
                disabled={write.isPending}
                placeholder="Es: post per una gelateria artigianale, tono allegro"
                rows={5}
                required
                minLength={3}
                value={txtPrompt}
                onChange={(e) => setTxtPrompt(e.target.value)}
              />
              <p className="text-[11px] text-muted-foreground -mt-1">
                Descrivi cosa ti serve: creo un titolo/caption in italiano.
              </p>
              <Button
                disabled={write.isPending}
                type="submit"
                className="w-full grad-magia text-white hover:brightness-105"
              >
                {write.isPending ? (
                  <Loader className="size-4 animate-spin" />
                ) : (
                  "Scrivi il testo"
                )}
              </Button>
            </form>
          </div>
        )}
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
