"use client";

import {
  ActiveTool,
  Editor,
  filters,
} from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { conConfronto } from "@/features/editor/utils/editor-confronto";
import {
  avviaElaborazione,
  erroreElaborazione,
  fineElaborazione,
} from "@/features/editor/utils/editor-elaborazione";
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

  // ── I TRE STATI SUGLI EFFETTI (voce 95 — nominati da Marco fra le lente) ──
  // Prima di qui un effetto non diceva NIENTE: né attesa né errore. E il modo in
  // cui fallisce davvero è descritto due riquadri più in basso, nel commento
  // dell'anteprima — «le immagini che il browser non ci lascia leggere». Su
  // quelle `applyFilters()` solleva, l'eccezione moriva in console e la foto
  // restava com'era: chi aveva cliccato non poteva distinguere «questo effetto
  // non si vede molto» da «è rotto».
  //
  // ⚠️ NON SI ASPETTA UN BEL NIENTE, E NON È UNA DIMENTICANZA.
  // `changeImageFilter` è SINCRONO: fra `avvia` e `fine` il browser non ha un
  // turno per dipingere, quindi la banda che scorre qui non comparirà mai —
  // sotto la soglia dei 400 ms per gli effetti veloci, e dietro al blocco del
  // thread per quelli lenti. Farla comparire vorrebbe dire spezzare
  // `applyFilters` in pezzi asincroni, cioè **riscrivere** l'operazione, e la
  // voce 95 dice l'opposto: «il meccanismo c'è, va collegato, non riscritto».
  // Quello che il collegamento porta davvero è altro, ed è reale:
  //  · l'ERRORE finisce sull'immagine col «Riprova», invece che in console;
  //  · l'effetto entra nella fila unica del canvas, quindi non può più partire
  //    MENTRE «Rimuovi sfondo» sta riscrivendo la stessa foto — due scritture
  //    sullo stesso oggetto erano una corsa che nessuno guardava.
  // ── ⚠️ UNA SOLA `applicaEffetto`, CON DENTRO TUTTI E DUE I MECCANISMI ──
  // L'elaborazione (fila, errore sull'immagine, completamento) è di main; il
  // confronto prima/dopo è la voce 114. Tenerne due sarebbe stato più comodo e
  // sbagliato: due strade per lo stesso clic vogliono dire che una delle due
  // non ha le protezioni dell'altra.
  //
  // ⚠️ L'istantanea si prende PRIMA e si ASPETTA. Sembra pignoleria su
  // un'operazione istantanea, e non lo è: la cattura legge `_element`, che è il
  // fotogramma che Fabric sta mostrando, e `changeImageFilter` lo riscrive.
  // Senza l'attesa le due cose corrono, e il «prima» conterrebbe l'effetto che
  // dovrebbe fare da «dopo».
  //
  // ⚠️ E si legge `_element`, non `_originalElement`: cambiando effetto due
  // volte di fila il «prima» giusto è l'immagine con l'effetto precedente,
  // quella che la persona ha davanti — non la foto pulita di partenza, che in
  // quel momento non sta guardando nessuno.
  const applicaEffetto = async (filter: string) => {
    const canvas = editor?.canvas;
    // `getActiveObject()` e non `getActiveObjects()`: con più foto selezionate
    // Fabric torna il gruppo, che è l'oggetto giusto su cui posare l'attesa —
    // `changeImageFilter` le tratta comunque tutte.
    const oggetto = canvas?.getActiveObject();
    if (!avviaElaborazione(canvas, oggetto, "elab.generico")) return;
    try {
      // Il confronto ha senso solo su un'immagine: su un gruppo o su una forma
      // non c'è nessun «prima» da catturare, e l'effetto si applica e basta.
      if (oggetto?.type === "image") {
        await conConfronto(canvas, oggetto, "confronto.op.filtro", () => {
          editor?.changeImageFilter(filter);
        });
      } else {
        editor?.changeImageFilter(filter);
      }
      fineElaborazione(canvas);
    } catch (err) {
      console.error("[effetti]", err);
      erroreElaborazione(canvas, t("toast.genericError"), () => {
        void applicaEffetto(filter);
      });
    }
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
