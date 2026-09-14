import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Grid3x3, LayoutDashboard, Magnet, Minimize, Ruler } from "lucide-react";

import { Editor } from "@/features/editor/types";
import { ProjectDock } from "@/features/editor/components/project-dock";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { Hint } from "@/components/hint";
import { Button } from "@/components/ui/button";
import { percentuale, zoomDaPosizione, posizioneDaZoom } from "@/features/editor/utils/zoom-barra";

const ScorciatoieDialog = dynamic(
  () => import("./scorciatoie-dialog").then((m) => m.ScorciatoieDialog),
  { ssr: false },
);

interface FooterProps {
  editor: Editor | undefined;
  projectId?: string;
  demo?: boolean;
  dockVisibile?: boolean;
};

export const Footer = ({ editor, projectId, demo, dockVisibile }: FooterProps) => {
  const { t } = useI18n();
  // ri-legge lo stato del motore quando cambia (evento gridguides:changed)
  const [, setTick] = useState(0);
  // La scheda delle scorciatoie (138): si apre col bottone «?» qui sotto o
  // col tasto «?» (l'evento lo emette use-hotkeys). editor.tsx non si tocca.
  const [scorciatoieAperte, setScorciatoieAperte] = useState(false);
  // L'interruttore della barra delle pagine (Marco 7/9): l'icona resta qui
  // anche quando la barra e' nascosta — e' la via per richiamarla.
  const [pagineVisibili, setPagineVisibili] = useState(true);

  useEffect(() => {
    const stato = (e: Event) => {
      const dettaglio = (e as CustomEvent).detail as { visibili?: boolean } | undefined;
      setPagineVisibili(Boolean(dettaglio?.visibili));
    };
    window.addEventListener("immaginia:pagine-stato", stato);
    return () => window.removeEventListener("immaginia:pagine-stato", stato);
  }, []);

  useEffect(() => {
    const apri = () => setScorciatoieAperte(true);
    window.addEventListener("immaginia:scorciatoie", apri);
    return () => window.removeEventListener("immaginia:scorciatoie", apri);
  }, []);

  useEffect(() => {
    const canvas = editor?.canvas;
    if (!canvas) return;
    const bump = () => setTick((t) => t + 1);
    (canvas as any).on("gridguides:changed", bump);
    return () => {
      (canvas as any).off("gridguides:changed", bump);
    };
  }, [editor]);

  // ── VOCE 298/203: la percentuale della barra segue lo zoom VERO. Si rilegge
  // su `after:render` (pizzico, Adatta e barra scrivono tutti passando dal
  // render) e lo stato si muove solo se la percentuale arrotondata cambia.
  const [zoom, setZoom] = useState(1);
  // ── LETTERA 385/298 (voce 298): la maniglia tenuta DALL'UTENTE. Le frecce
  // da tastiera muovono la barra di un passo fine (1‰ della scala): senza
  // questo ricordo, l'arrotondamento del round-trip zoom→posizione la
  // riassorbe e il tasto sembra morto. La maniglia si dimentica quando lo
  // zoom cambia per altra via (pizzico, Adatta, %) oltre la sua scala:
  // allora la barra torna a seguire il valore vero.
  const [maniglia, setManiglia] = useState<number | null>(null);
  useEffect(() => {
    const canvas = editor?.canvas;
    if (!canvas) return;
    const leggi = () => {
      const z = editor?.getZoom() ?? 1;
      setManiglia((m) =>
        m !== null && Math.abs(z - zoomDaPosizione(m / 1000)) > 0.01 ? null : m,
      );
      setZoom((attuale) => (Math.round(attuale * 100) === Math.round(z * 100) ? attuale : z));
    };
    leggi();
    (canvas as any).on("after:render", leggi);
    return () => {
      (canvas as any).off("after:render", leggi);
    };
  }, [editor]);

  const rulers = editor?.getRulersVisible() ?? true;
  const smart = editor?.getSmartGuides() ?? true;
  const gridOn = (editor?.getGrid().mode ?? "off") !== "off";

  const toggleGrid = () => {
    if (!editor) return;
    editor.setGrid({ mode: gridOn ? "off" : "squares" });
  };

  return (
    <>
      <ScorciatoieDialog open={scorciatoieAperte} onOpenChange={setScorciatoieAperte} />
      <footer className="relative z-[49] flex h-12 w-full shrink-0 items-center gap-x-2 overflow-hidden border-t bg-card px-2 py-1 [scrollbar-width:none] [&_button]:size-11 [&::-webkit-scrollbar]:hidden lg:h-[52px] lg:pl-2 lg:pr-3 lg:[&_button]:h-full lg:[&_button]:w-10 [@media(max-height:500px)]:hidden">
      {dockVisibile && projectId ? (
        <div className="flex shrink-0 items-center">
          {/* Voce 305: il gruppo entra nel FLUSSO della barra (prima era
              assoluto e dipingeva sopra i comandi che lo scorrimento gli
              portava sotto): ultimo nel DOM = primo a sinistra nella
              flex-row-reverse, shrink-0 lo tiene intero. */}
          <ProjectDock editor={editor} projectId={projectId} demo={demo} />
          <div className="mx-2 h-6 w-px bg-border" />
          <Hint
            label={pagineVisibili ? t("pages.hide") : t("pages.show")}
            side="top"
            sideOffset={10}
          >
            <Button
              type="button"
              onClick={() => window.dispatchEvent(new Event("immaginia:pagine-toggle"))}
              size="icon"
              variant="ghost"
              aria-label={pagineVisibili ? t("pages.hide") : t("pages.show")}
              className={cn("h-full", !pagineVisibili && "bg-primary/10 text-marchio-testo")}
            >
              {/* Icona scelta da Marco (8/9): le pagine come composizione di
                  riquadri — una sola per entrambi gli stati, lo sfondo dice
                  se la barra è spenta. */}
              <LayoutDashboard className="size-4" />
            </Button>
          </Hint>
        </div>
      ) : null}
  <div className="flex min-w-0 flex-1 flex-row-reverse items-center gap-x-1 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&_button]:size-11 lg:[&_button]:h-full lg:[&_button]:w-10">
      {/* La tastiera delle scorciatoie non sta più qui in barra (7/9, ordine
          di Marco): si apre dal menu «?» della colonna di sinistra e dalla
          palette comandi — il dialogo e il suo evento restano qui sotto. */}
      <Hint label={t("footer.zoomFit")} side="top" sideOffset={10}>
        <Button
          onClick={() => editor?.autoZoom()}
          aria-label={t("footer.zoomFit")}
          data-testid="bottone-zoom-fit"
          size="icon"
          variant="ghost"
          className="h-full"
        >
          <Minimize className="size-4" />
        </Button>
      </Hint>
      {/* ── VOCE 298/203: la barra stile Canva. Maniglia = input range sulla
          scala logaritmica (0,2–5, i limiti del pizzico); clic sulla
          percentuale = 100 %. La barra è 96 px da md in su e nascosta sotto
          768 px: su telefono lo zoom lo fa il pizzico, la percentuale resta. ── */}
      <input
        type="range"
        min={0}
        max={1000}
        value={maniglia ?? Math.round(posizioneDaZoom(zoom) * 1000)}
        aria-label={t("footer.zoomLevel")}
        data-testid="barra-zoom"
        onChange={(e) => {
          const t = Number(e.target.value);
          setManiglia(t);
          editor?.setZoom(zoomDaPosizione(t / 1000));
        }}
        onBlur={() => setManiglia(null)}
        className="hidden h-1.5 w-24 shrink-0 cursor-pointer accent-primary md:block"
      />
      <button
        type="button"
        data-testid="zoom-percentuale"
        aria-label={t("footer.zoom100")}
        onClick={() => editor?.setZoom(1)}
        className="shrink-0 px-1 text-[12px] font-medium tabular-nums text-muted-foreground hover:text-foreground"
      >
        {percentuale(zoom)}
      </button>

      <div className="w-px h-6 bg-border mx-1" />

      <Hint label={t("footer.rulers")} side="top" sideOffset={10}>
        <Button
          onClick={() => editor?.setRulersVisible(!rulers)}
          size="icon"
          variant="ghost"
          className={cn("h-full", rulers && "bg-primary/10 text-marchio-testo")}
        >
          <Ruler className="size-4" />
        </Button>
      </Hint>
      <Hint label={t("footer.grid")} side="top" sideOffset={10}>
        <Button
          onClick={toggleGrid}
          size="icon"
          variant="ghost"
          className={cn("h-full", gridOn && "bg-primary/10 text-marchio-testo")}
        >
          <Grid3x3 className="size-4" />
        </Button>
      </Hint>
      <Hint
        label={t("footer.guides")}
        side="top"
        sideOffset={10}
      >
        <Button
          onClick={() => editor?.setSmartGuides(!smart)}
          size="icon"
          variant="ghost"
          className={cn("h-full", smart && "bg-primary/10 text-marchio-testo")}
        >
          <Magnet className="size-4" />
        </Button>
      </Hint>
      {/* Correzione di Marco (7/9, linea rossa): Note e Cronologia come icone
          ALL'INIZIO della barra sottile, a sinistra. La barra e'
          flex-row-reverse: ultimo nel DOM = primo a sinistra. */}
  </div>
    </footer>
    </>
  );
};
