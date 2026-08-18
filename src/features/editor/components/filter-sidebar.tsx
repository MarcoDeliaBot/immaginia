"use client";

import {
  ActiveTool,
  Editor,
} from "@/features/editor/types";
import { filters } from "@/features/editor/catalogs/filters";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { ImgSemplice } from "@/components/img-semplice";

interface FilterSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
};

// Ogni effetto, tradotto nel filtro corrispondente del browser. Non e' la
// stessa matematica di Fabric — «brownie» e «technicolor» sono matrici di
// colore che il CSS non ha — ma per capire DOVE va a parare un effetto basta e
// avanza: caldo, freddo, spento, contrastato.
const CSS_EFFETTI: Record<string, string> = {
  none: "none",
  polaroid: "contrast(1.1) saturate(1.3) sepia(0.2)",
  sepia: "sepia(1)",
  kodachrome: "saturate(1.6) contrast(1.15) hue-rotate(-8deg)",
  contrast: "contrast(1.45)",
  brightness: "brightness(1.3)",
  greyscale: "grayscale(1)",
  brownie: "sepia(0.6) saturate(1.3) hue-rotate(-15deg)",
  vintage: "sepia(0.45) contrast(0.9) brightness(1.05)",
  technicolor: "saturate(2.2) contrast(1.2)",
  pixelate: "blur(1.5px) contrast(1.1)",
  invert: "invert(1)",
  blur: "blur(3px)",
  sharpen: "contrast(1.35) saturate(1.1)",
  emboss: "grayscale(1) contrast(2.2) brightness(1.2)",
  removecolor: "saturate(0.2)",
  blacknwhite: "grayscale(1) contrast(1.6)",
  vibrance: "saturate(1.6)",
  blendcolor: "hue-rotate(30deg) saturate(1.2)",
  huerotate: "hue-rotate(90deg)",
  resize: "none",
  saturation: "saturate(1.8)",
  gamma: "brightness(1.15) contrast(1.1)",
};

export const FilterSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: FilterSidebarProps) => {
  const { t } = useI18n();

  // La foto selezionata: e' lei che si mostra in miniatura sotto ogni effetto.
  const attivo = editor?.canvas?.getActiveObject();
  const sorgente =
    attivo?.type === "image"
      ? (attivo as unknown as { getSrc?: () => string }).getSrc?.()
      : undefined;

  const onClose = () => {
    onChangeActiveTool("select");
  };

  // ── EFFETTI: SI INVOCA E BASTA IL METODO ASYNC DELL'EDITOR (voce 95) ─────────
  // Il metodo `changeImageFilter` porta il lavoro FUORI dal thread e possiede,
  // tramite il runner, i tre stati (in corso / completata / errore), il mutex,
  // «Riprova», il worker, il render e UN salvataggio atteso. Qui NON si
  // reimplementa niente di tutto questo: si chiama e si aspetta.
  const applicaEffetto = async (filter: string) => {
    await editor?.changeImageFilter(filter);
  };

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "filter" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title={t("filters.title")}
        description={t("filters.desc")}
      />
      <ScrollArea>
        <div className="p-4 space-y-1 border-b">
          {filters.map((filter) => (
            <Button
              key={filter}
              variant="secondary"
              size="lg"
              className="w-full h-16 justify-start gap-3 text-left"
              // ⚠️ La CHIAVE dell'effetto in un attributo suo: la prova in
              // browser deve poter chiedere «premi invert» senza contare le
              // posizioni nella lista (si rompe in silenzio al primo riordino)
              // e senza leggere il testo, che in altre lingue è tradotto.
              data-effetto={filter}
              onClick={() => void applicaEffetto(filter)}
            >
              {/* ── ANTEPRIMA DELL'EFFETTO (29/7, Marco: «negli effetti non ci
                  sono le anteprime») ──
                  Qui non c'erano: solo il nome. E un nome come «kodachrome» o
                  «brownie» non dice niente a chi non li ha mai visti — si
                  provavano a uno a uno sul disegno vero, annullando ogni volta.

                  L'anteprima si fa con i filtri del BROWSER applicati alla
                  foto, non ricalcolando i pixel: e' un'approssimazione, ma
                  costa zero, resta istantanea su venticinque effetti, e
                  soprattutto funziona anche sulle immagini che il browser non
                  ci lascia leggere — le stesse che avevano fatto sparire le
                  anteprime dei livelli. Il risultato vero lo dà il clic. */}
              {/* ⚠️ `object-contain`, non `cover` (9/8 — Marco): il riquadro
                  resta 48x48 perche' la fila di nomi deve restare allineata, ma
                  la foto ci sta DENTRO INTERA invece di essere ritagliata al
                  centro. Su una foto verticale il ritaglio mostrava una fascia,
                  e un effetto si giudica su quello che si vede. E' lo stesso
                  difetto trovato in «Rimozione sfondo». */}
              {sorgente ? (
                <ImgSemplice
                  src={sorgente}
                  testid="filter-preview"
                  style={{ filter: CSS_EFFETTI[filter] ?? "none" }}
                  className="size-12 shrink-0 rounded-md bg-muted object-contain"
                />
              ) : null}
              <span className="truncate">{filter}</span>
            </Button>
          ))}
        </div>
        <div className="p-4">
          <Button
            variant="outline"
            className="w-full"
            onClick={() => editor?.addVignette()}
          >
            {t("filters.vignette.add")}
          </Button>
          <p className="text-[13px] text-muted-foreground mt-2">
            {t("filters.vignette.hint")}
          </p>
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
