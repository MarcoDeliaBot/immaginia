import { fabric } from "fabric";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  GripVertical,
  Group as GroupIcon,
  ImageIcon,
  Lock,
  LockOpen,
  Pencil,
  Square,
  Type,
  Ungroup,
} from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import {
  layerPreview,
  layerPreviewText,
} from "@/features/editor/utils/layer-preview";
import { scegliLivelli } from "@/features/editor/utils/livelli-selezione";

import { eSfondoPagina } from "@/features/editor/utils/page-background";
import { cn } from "@/lib/utils";
import { t, useI18n } from "@/lib/i18n";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { ImgSemplice } from "@/components/img-semplice";

interface LayersSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

const isText = (t?: string) =>
  t === "textbox" || t === "i-text" || t === "text";

const labelFor = (o: fabric.Object): string => {
  const custom = (o as any).label;
  if (typeof custom === "string" && custom.trim()) return custom.slice(0, 40);

  if (isText(o.type)) {
    // @ts-expect-error — i testi hanno .text
    const txt: string = o.text ?? "";
    return txt.trim() ? txt.trim().slice(0, 26) : t("layers.type.text");
  }
  if (o.type === "image") return t("layers.type.image");
  if (o.type === "group") return t("layers.type.group");
  return t("layers.type.shape");
};

const iconFor = (o: fabric.Object) => {
  if (isText(o.type)) return Type;
  if (o.type === "image") return ImageIcon;
  if (o.type === "group") return GroupIcon;
  return Square;
};

// firma economica per invalidare la cache dell'anteprima solo quando il
// contenuto cambia davvero (non ad ogni re-render, es. durante il drag).
const thumbSig = (o: fabric.Object): string =>
  [
    o.type,
    Math.round((o.width ?? 0) * 10),
    Math.round((o.height ?? 0) * 10),
    (o.scaleX ?? 1).toFixed(2),
    (o.scaleY ?? 1).toFixed(2),
    Math.round(o.angle ?? 0),
    String(o.fill ?? ""),
    (o as any).text ?? "",
    (o as any).src ?? (o as any)._element?.src ?? "",
    o.flipX ? "1" : "0",
    o.flipY ? "1" : "0",
  ].join("|");

// intersezione dei bounding-box assoluti (per la vista "Sovrapposizione")
const overlaps = (a: fabric.Object, b: fabric.Object): boolean => {
  const ra = a.getBoundingRect(true, true);
  const rb = b.getBoundingRect(true, true);
  return !(
    ra.left + ra.width <= rb.left ||
    rb.left + rb.width <= ra.left ||
    ra.top + ra.height <= rb.top ||
    rb.top + rb.height <= ra.top
  );
};

export const LayersSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: LayersSidebarProps) => {
  const { t } = useI18n();
  const [, setTick] = useState(0);
  const refresh = () => setTick((t) => t + 1);

  const [tab, setTab] = useState<"all" | "overlap">("all");
  const [expanded, setExpanded] = useState<Set<fabric.Object>>(new Set());
  const [editing, setEditing] = useState<fabric.Object | null>(null);
  const [editValue, setEditValue] = useState("");

  // cache anteprime: oggetto → { firma, url }
  const thumbCache = useRef<Map<fabric.Object, { sig: string; url: string | null }>>(
    new Map(),
  );

  const canvas = editor?.canvas;

  // VOCE 174: i bottoni Raggruppa/Separa vivono o muoiono con la selezione.
  // Il pannello si ridisegna quando la selezione cambia, non quando capita.
  useEffect(() => {
    if (!canvas) return;
    const aggiorna = () => refresh();
    canvas.on("selection:created", aggiorna);
    canvas.on("selection:updated", aggiorna);
    canvas.on("selection:cleared", aggiorna);
    return () => {
      canvas.off("selection:created", aggiorna);
      canvas.off("selection:updated", aggiorna);
      canvas.off("selection:cleared", aggiorna);
    };
  }, [canvas]);

  const thumbFor = (o: fabric.Object): string | null => {
    const sig = thumbSig(o);
    const cached = thumbCache.current.get(o);
    if (cached && cached.sig === sig) return cached.url;
    let url: string | null = null;
    try {
      const w = Math.max(1, o.getScaledWidth());
      const h = Math.max(1, o.getScaledHeight());
      // risoluzione sorgente generosa (~220px) così l'anteprima grande resta nitida
      const mult = Math.min(2, Math.max(0.05, 220 / Math.max(w, h)));
      url = o.toDataURL({ format: "png", multiplier: mult, enableRetinaScaling: false });
    } catch {
      // ── IL FOGLIO "SPORCO" (29/7, Marco: «non vedo le anteprime nei livelli») ──
      // `toDataURL` legge i pixel, e il browser lo vieta quando sul foglio c'e'
      // anche UNA sola immagine venuta da un altro dominio senza permesso: da
      // quel momento fallisce per TUTTI gli oggetti, anche quelli che col
      // problema non c'entrano. Le anteprime sparivano tutte insieme.
      //
      // Per un'immagine, pero', l'anteprima non ha bisogno di leggere niente:
      // l'immagine E' gia' l'anteprima. Si mostra il suo indirizzo e la
      // questione non si pone. Restano senza miniatura solo forme e gruppi —
      // che hanno comunque icona ed etichetta.
      const sorgente = (o as { getSrc?: () => string }).getSrc?.();
      url = o.type === "image" && sorgente ? sorgente : null;
    }
    thumbCache.current.set(o, { sig, url });
    return url;
  };

  const startRename = (o: fabric.Object) => {
    setEditing(o);
    setEditValue(labelFor(o));
  };

  const commitRename = () => {
    if (!editing) return;
    const v = editValue.trim();
    (editing as any).label = v || undefined;
    setEditing(null);
    canvas?.fire("object:modified", {});
    refresh();
  };

  // top-level, dall'alto verso il basso (l'ultimo aggiunto in cima), no
  // foglio/guide — e **niente foto di sfondo** (7/8).
  // ⚠️ Lo sfondo esce dall'elenco perche' e' gia' rappresentato dalla riga
  // «Sfondo» in fondo, che apre il pannello dove si cambia e si toglie. Prima
  // compariva in tutti e due i posti, e dalla riga normale lo si poteva
  // trascinare **davanti al disegno**: uno sfondo davanti al disegno non e'
  // uno sfondo, e' un velo che copre il lavoro. E' la stessa scelta di Canva.
  const objects = canvas
    ? canvas
        .getObjects()
        .filter((o) => o.name !== "clip" && o.name !== "guide" && !eSfondoPagina(o))
        .reverse()
    : [];
  const active = canvas?.getActiveObject();
  // VOCE 225: la scelta si legge da `getActiveObjects`, MAI dal solo
  // `getActiveObject` — per una selezione multipla quello e' l'ActiveSelection,
  // che non e' nessuna riga: era il motivo per cui scegliendo due elementi
  // «la selezione spariva» dal pannello.
  const attivi = canvas?.getActiveObjects() ?? [];
  // VOCE 174: quanta roba e' scelta, e se quella scelta e' un gruppo.
  const selezionati = attivi.length;
  const selezionatoGruppo = active?.type === "group";

  // vista "Sovrapposizione": solo i livelli che intersecano quello selezionato
  const overlapMode = tab === "overlap";
  const overlapBase =
    overlapMode && active && active.name !== "clip" && active.name !== "guide"
      ? objects.filter((o) => o === active || overlaps(o, active))
      : objects;

  // TRASCINAMENTO (solo vista "Tutti", solo top-level)
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  // ── TRASCINARE CON IL DITO (28/7, voce 2c) ────────────────────────────────
  // Marco: «da mobile puoi attivare il trascinamento delle schede?».
  // Il riordino usava il trascinamento HTML5 (`draggable` + `onDragStart`),
  // che sui dispositivi a tocco **non esiste**: non e' un difetto nostro, e'
  // una lacuna dello standard, e nessun `preventDefault` la aggira.
  // Gli eventi puntatore invece funzionano con dito, penna e mouse insieme.
  //
  // Due dettagli che fanno la differenza fra «si trascina» e «e' inutilizzabile»:
  // · si parte solo dopo 8px di movimento, altrimenti ogni tocco per
  //   SELEZIONARE un livello diventerebbe un trascinamento involontario;
  // · `touch-action: none` si mette solo mentre si trascina — metterlo sempre
  //   impedirebbe di scorrere l'elenco dei livelli con il dito.
  const tocco = useRef<{ da: number; y0: number; attivo: boolean } | null>(null);

  const rigaSottoIlDito = (x: number, y: number): number | null => {
    const elemento = document
      .elementFromPoint(x, y)
      ?.closest('[data-testid="layer-row"]') as HTMLElement | null;
    const valore = elemento?.dataset.index;
    return valore === undefined || valore === "" ? null : Number(valore);
  };
  const onDropRow = (from: number, to: number) => {
    setDragIdx(null);
    setOverIdx(null);
    if (!canvas || from === to) return;
    const dragged = objects[from];
    const target = objects[to];
    if (!dragged || !target) return;
    const tIdx = canvas.getObjects().indexOf(target);
    canvas.moveTo(dragged, tIdx);
    canvas.setActiveObject(dragged);
    canvas.requestRenderAll();
    canvas.fire("object:modified", {});
    refresh();
  };

  // ── VOCE 225: la scelta multipla dal pannello, coi tasti che chiunque si
  // aspetta — Ctrl/Cmd aggiunge o toglie, Maiusc prende l'intervallo. La
  // DECISIONE e' pura e provata in `livelli-selezione.ts`; qui si disegna:
  // una sola riga scelta e' `setActiveObject`, piu' righe un'ActiveSelection
  // nell'ordine del canvas — la stessa che nasce dal rettangolo sulla tela,
  // cosi' Raggruppa e le operazioni di gruppo funzionano identiche.
  const ancoraRef = useRef<number | null>(null);
  const applicaScelta = (scelti: fabric.Object[]) => {
    if (!canvas) return;
    canvas.discardActiveObject();
    if (scelti.length === 1) {
      canvas.setActiveObject(scelti[0]);
    } else if (scelti.length > 1) {
      const inOrdineDiCanvas = canvas.getObjects().filter((x) => scelti.includes(x));
      canvas.setActiveObject(new fabric.ActiveSelection(inOrdineDiCanvas, { canvas }));
    }
    canvas.requestRenderAll();
    refresh();
  };

  const select = (
    o: fabric.Object,
    gesto?: { ctrlKey: boolean; metaKey: boolean; shiftKey: boolean },
    indice: number | null = null,
  ) => {
    if (!canvas) return;
    const aggiungi = Boolean(gesto && (gesto.ctrlKey || gesto.metaKey));
    const intervallo = Boolean(gesto?.shiftKey);
    // Le righe dentro un gruppo restano a scelta singola: Fabric non
    // seleziona dentro i gruppi, e fingere il contrario sorprenderebbe.
    if (indice === null || (!aggiungi && !intervallo)) {
      ancoraRef.current = indice;
      canvas.setActiveObject(o);
      canvas.renderAll();
      refresh();
      return;
    }
    const esito = scegliLivelli({
      righe: objects,
      selezione: attivi.filter((x) => objects.includes(x)),
      indice,
      gesto: { aggiungi, intervallo },
      ancora: ancoraRef.current,
    });
    ancoraRef.current = esito.ancora;
    applicaScelta(esito.prossimi);
  };

  const moveUp = (o: fabric.Object) => {
    canvas?.setActiveObject(o);
    editor?.bringForward();
    refresh();
  };
  const moveDown = (o: fabric.Object) => {
    canvas?.setActiveObject(o);
    editor?.sendBackwards();
    refresh();
  };
  const toggleVisible = (o: fabric.Object) => {
    o.set({ visible: !o.visible });
    canvas?.renderAll();
    refresh();
  };
  const toggleLockRow = (o: fabric.Object) => {
    canvas?.setActiveObject(o);
    editor?.toggleLock();
    refresh();
  };
  const toggleExpand = (o: fabric.Object) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(o) ? next.delete(o) : next.add(o);
      return next;
    });
  };

  const onClose = () => onChangeActiveTool("select");

  // ── Livello SFONDO (Marco 23/7: "manca lo sfondo nei livelli", come Canva).
  // Lo sfondo è il workspace (name "clip"): non è un oggetto selezionabile, così
  // lo mostriamo come riga speciale, sempre in fondo (sta dietro a tutto). Lo
  // swatch riflette il colore/gradiente reale; il click apre le impostazioni
  // sfondo. Non è trascinabile né eliminabile.
  const backgroundSwatch = (): { style: CSSProperties; hasImage: boolean } => {
    // ⚠️ SE C'E' UNA FOTO, SI VEDE LA FOTO (9/8). Marco, con lo scatto del
    // pannello: «nei livelli non si vede che l'immagine e' stata impostata come
    // sfondo». La riga lo diceva a parole — «Sfondo · Immagine» — e il
    // quadratino restava del colore di sotto. La regola d'oro del progetto e'
    // che il contenuto E' l'interfaccia: anteprime vere ovunque, mai icone
    // generiche. Un quadratino giallo al posto della foto ne e' la violazione
    // esatta, e per giunta su una riga che deve dire «qui c'e' una foto».
    // Si riusa `thumbFor`, che sa gia' cavarsela col foglio «sporco»: se
    // `toDataURL` e' vietato ripiega sull'indirizzo dell'immagine.
    const sfondo = canvas?.getObjects().find(eSfondoPagina);
    if (sfondo) {
      const url = thumbFor(sfondo);
      if (url) {
        return {
          style: {
            backgroundImage: `url("${url}")`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          },
          hasImage: true,
        };
      }
    }
    const ws = editor?.getWorkspace() as fabric.Rect | undefined;
    const fill = ws?.fill as unknown;
    let style: CSSProperties;
    if (typeof fill === "string" && fill) {
      style = { background: fill };
    } else if (
      fill &&
      typeof fill === "object" &&
      Array.isArray((fill as any).colorStops) &&
      (fill as any).colorStops.length
    ) {
      const stops = [...(fill as any).colorStops]
        .sort((a: any, b: any) => (a.offset ?? 0) - (b.offset ?? 0))
        .map((s: any) => `${s.color} ${Math.round((s.offset ?? 0) * 100)}%`)
        .join(", ");
      style = { backgroundImage: `linear-gradient(135deg, ${stops})` };
    } else {
      // trasparente → scacchiera (come i tool di design)
      style = {
        backgroundColor: "#fff",
        backgroundImage:
          "linear-gradient(45deg,#e2e8f0 25%,transparent 25%),linear-gradient(-45deg,#e2e8f0 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#e2e8f0 75%),linear-gradient(-45deg,transparent 75%,#e2e8f0 75%)",
        backgroundSize: "12px 12px",
        backgroundPosition: "0 0,0 6px,6px -6px,-6px 0",
      };
    }
    const hasImage = !!canvas?.getObjects().some(eSfondoPagina);
    return { style, hasImage };
  };

  // riga singola (ricorsiva per i gruppi). `index` valorizzato solo per il
  // trascinamento delle righe top-level nella vista "Tutti".
  const renderRow = (
    o: fabric.Object,
    depth: number,
    index: number | null,
  ): JSX.Element => {
    const Icon = iconFor(o);
    // VOCE 225: una riga e' accesa se sta NELLA scelta, non solo se e' l'unica
    // — cosi' tela e pannello mostrano sempre la stessa selezione.
    const isActive = o === active || attivi.includes(o);
    const locked = !!(o as any).locked;
    const isGroup = o.type === "group";
    const children = isGroup
      ? [...(o as fabric.Group).getObjects()].reverse()
      : [];
    const isOpen = expanded.has(o);
    // Come mostrare questo livello: un testo come testo, una foto come
    // immagine, una linea come icona. Rasterizzare tutto tagliava i prezzi e
    // lasciava riquadri vuoti al posto delle linee (26/7).
    const modo = layerPreview({
      type: o.type,
      width: o.width,
      height: o.height,
      scaleX: o.scaleX,
      scaleY: o.scaleY,
      text: (o as { text?: string }).text,
    });
    const thumb = modo === "immagine" ? thumbFor(o) : null;
    const draggable = index !== null && tab === "all";
    const customName =
      typeof (o as any).label === "string" && (o as any).label.trim()
        ? (o as any).label.slice(0, 40)
        : "";

    return (
      <div key={(o as any).__uid ?? `${depth}-${index}-${labelFor(o)}`}>
        <div
          onClick={(e) => select(o, e, index)}
          // VOCE 225: la scelta anche da tastiera — la riga si raggiunge con
          // Tab e si sceglie con Invio o Spazio, con gli stessi tasti del
          // mouse (Ctrl/Cmd aggiunge, Maiusc prende l'intervallo).
          tabIndex={0}
          role="button"
          aria-pressed={isActive}
          onKeyDown={(e) => {
            if (e.target !== e.currentTarget) return; // rinomina e pulsanti interni
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            select(o, e, index);
          }}
          draggable={draggable}
          data-testid="layer-row"
          data-index={index ?? undefined}
          data-depth={depth}
          data-kind={o.type}
          onDragStart={(e) => {
            if (!draggable) return;
            setDragIdx(index);
            e.dataTransfer.effectAllowed = "move";
          }}
          onDragOver={(e) => {
            if (!draggable) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
            if (overIdx !== index) setOverIdx(index);
          }}
          onDragLeave={() => index !== null && overIdx === index && setOverIdx(null)}
          onDrop={(e) => {
            if (!draggable) return;
            e.preventDefault();
            if (dragIdx !== null && index !== null) onDropRow(dragIdx, index);
          }}
          onDragEnd={() => {
            setDragIdx(null);
            setOverIdx(null);
          }}
          className={cn(
            "group relative flex items-center gap-1 rounded-xl py-1.5 pl-1 pr-1.5 transition",
            isActive
              ? "bg-primary/10 ring-2 ring-primary/60"
              : "bg-muted hover:bg-primary/10",
            draggable ? "cursor-grab active:cursor-grabbing" : "cursor-pointer",
            !o.visible && "opacity-60",
            dragIdx === index && index !== null && "opacity-50",
            overIdx === index && dragIdx !== null && dragIdx !== index &&
              "ring-2 ring-primary/50 ring-inset",
          )}
        >
          {/* ── LA MANIGLIA, E PERCHE' IL TRASCINAMENTO STA QUI (29/7) ──
              Prima i gestori stavano sulla RIGA intera e il blocco dello
              scorrimento si accendeva dopo 8px di movimento. Non funzionava, e
              la prova col dito lo ha mostrato: arrivava `pointercancel`, mai
              `pointerup`. Il browser decide al PRIMO CONTATTO se il gesto e'
              suo (scorrere) o della pagina; deciderlo dopo e' sempre tardi.
              Quindi la maniglia dichiara `touch-action: none` DA SUBITO e
              sempre — e' l'unico punto in cui si trascina, il resto della riga
              resta libero di scorrere l'elenco. E' la stessa scelta di Canva e
              delle liste iOS: una presa esplicita invece di un gesto che
              indovina. */}
          <span
            data-testid="layer-grip"
            style={{ touchAction: "none" }}
            className="-my-1 shrink-0 cursor-grab px-1 py-2 text-muted-foreground group-hover:text-muted-foreground active:cursor-grabbing"
          onPointerDown={(e) => {
            // Il mouse ha gia' il trascinamento HTML5: qui si copre cio' che
            // quello non raggiunge — dito e penna.
            if (!draggable || e.pointerType === "mouse" || index === null) return;
            tocco.current = { da: index, y0: e.clientY, attivo: false };
          }}
          onPointerMove={(e) => {
            const stato = tocco.current;
            if (!stato) return;
            if (!stato.attivo) {
              if (Math.abs(e.clientY - stato.y0) < 8) return;
              stato.attivo = true;
              setDragIdx(stato.da);
              e.currentTarget.setPointerCapture(e.pointerId);
            }
            const sopra = rigaSottoIlDito(e.clientX, e.clientY);
            if (sopra !== null && sopra !== overIdx) setOverIdx(sopra);
          }}
          onPointerUp={(e) => {
            const stato = tocco.current;
            tocco.current = null;
            if (!stato?.attivo) return;
            const arrivo = rigaSottoIlDito(e.clientX, e.clientY) ?? overIdx;
            if (arrivo !== null && arrivo !== stato.da) onDropRow(stato.da, arrivo);
            setDragIdx(null);
            setOverIdx(null);
          }}
          onPointerCancel={() => {
            // Una telefonata, un cambio di app: il trascinamento si annulla e
            // l'elenco resta com'era. Non si riordina per sbaglio.
            tocco.current = null;
            setDragIdx(null);
            setOverIdx(null);
          }}
          >
            <GripVertical className="size-4" />
          </span>

          {/* freccia espansione gruppo */}
          {isGroup && (
            <button
              onClick={(e) => { e.stopPropagation(); toggleExpand(o); }}
              data-testid="layer-expand"
              className="grid size-5 shrink-0 place-items-center rounded text-muted-foreground hover:text-foreground"
              aria-label={isOpen ? t("layers.up") : t("layers.down")}
            >
              {isOpen ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
            </button>
          )}

          {editing === o ? (
            <input
              autoFocus
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onClick={(e) => e.stopPropagation()}
              onBlur={commitRename}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Enter") commitRename();
                if (e.key === "Escape") setEditing(null);
              }}
              maxLength={40}
              className="min-w-0 flex-1 rounded border border-primary/50 bg-card px-1.5 py-1 text-[13px] outline-none"
            />
          ) : (
            /* ANTEPRIMA GRANDE e leggibile: sfondo grigio medio (regge testo bianco) */
            <div
              data-testid="layer-thumb"
              data-modo={modo}
              onDoubleClick={(e) => { e.stopPropagation(); startRename(o); }}
              title={customName || t("layers.renameHint")}
              className="relative grid h-11 min-w-0 flex-1 place-items-center overflow-hidden rounded-lg bg-[#c7ccd6]"
            >
              {modo === "testo" ? (
                /* Il testo si scrive, non si fotografa: così non si taglia mai
                   e resta nitido a qualunque zoom del browser. */
                <span
                  data-testid="layer-text"
                  className="max-w-[92%] truncate px-2 text-[15px] font-semibold leading-none text-foreground"
                >
                  {layerPreviewText((o as { text?: string }).text ?? "")}
                </span>
              ) : thumb ? (
                <ImgSemplice src={thumb} className="max-h-[38px] max-w-[88%] object-contain" />
              ) : (
                <span className="flex items-center gap-1.5 text-foreground">
                  <Icon className="size-4" />
                  <span className="truncate text-[13px] font-medium">{labelFor(o)}</span>
                </span>
              )}
              {modo !== "testo" && (
                <span
                  data-testid="layer-label"
                  className="absolute inset-x-0 bottom-0 truncate bg-card/85 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                >
                  {customName || labelFor(o)}
                </span>
              )}
              {locked && (
                <span className="absolute right-1 top-1 text-marchio-testo">
                  <Lock className="size-3" />
                </span>
              )}
            </div>
          )}

          {/* azioni su hover (chip bianca per restare leggibili sopra l'anteprima) */}
          <div className="absolute right-1.5 flex items-center gap-0.5 rounded-lg bg-card/95 px-0.5 opacity-0 shadow-sm ring-1 ring-border transition group-hover:opacity-100">
            <button onClick={(e) => { e.stopPropagation(); startRename(o); }} className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={t("layers.rename")}><Pencil className="size-3.5" /></button>
            <button onClick={(e) => { e.stopPropagation(); toggleLockRow(o); }} className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={locked ? t("layers.unlock") : t("layers.lock")}>{locked ? <Lock className="size-3.5" /> : <LockOpen className="size-3.5" />}</button>
            <button onClick={(e) => { e.stopPropagation(); moveUp(o); }} className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={t("layers.up")}><ChevronUp className="size-3.5" /></button>
            <button onClick={(e) => { e.stopPropagation(); moveDown(o); }} className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={t("layers.down")}><ChevronDown className="size-3.5" /></button>
            <button onClick={(e) => { e.stopPropagation(); toggleVisible(o); }} className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={o.visible ? t("layers.hide") : t("layers.show")}>{o.visible ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}</button>
          </div>
        </div>

        {/* sottogruppi: figli del gruppo (ricorsivo). L'indent si accumula
            perché i wrapper si annidano (gruppo dentro gruppo). */}
        {isGroup && isOpen && (
          <div className="ml-4 mt-1 space-y-1 border-l border-dashed border-border pl-2">
            {children.length ? (
              children.map((child) => renderRow(child, depth + 1, null))
            ) : (
              <p className="py-1 pl-2 text-[12px] text-muted-foreground">—</p>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside
      className={cn(
        "bg-card relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "layers" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader title={t("layers.title")} description={t("layers.desc")} />

      {/* Tab Tutti / Sovrapposizione (come Canva) */}
      <div className="px-3 pt-3">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1" data-testid="layers-tabs">
          <button
            type="button"
            data-testid="layers-tab-all"
            aria-pressed={tab === "all"}
            onClick={() => setTab("all")}
            className={cn(
              "rounded-lg py-1.5 text-[13px] font-medium transition",
              tab === "all" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t("layers.tab.all")}
          </button>
          <button
            type="button"
            data-testid="layers-tab-overlap"
            aria-pressed={tab === "overlap"}
            onClick={() => setTab("overlap")}
            className={cn(
              "rounded-lg py-1.5 text-[13px] font-medium transition",
              tab === "overlap" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t("layers.tab.overlap")}
          </button>
        </div>

        {/* VOCE 174: raggruppare e separare senza lasciare il pannello. Le
            stesse funzioni della barra strumenti, non una seconda via. */}
        <div className="mt-2 flex gap-1.5" data-testid="layers-group-tools">
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="layers-group-btn"
            disabled={selezionati < 2}
            onClick={() => {
              editor?.groupSelection();
              refresh();
            }}
            title={t("layers.group")}
            className="flex-1 gap-1.5 px-2"
          >
            <GroupIcon className="size-4" /> {t("layers.group")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="layers-ungroup-btn"
            disabled={!selezionatoGruppo}
            onClick={() => {
              editor?.ungroupSelection();
              refresh();
            }}
            title={t("layers.ungroup")}
            className="flex-1 gap-1.5 px-2"
          >
            <Ungroup className="size-4" /> {t("layers.ungroup")}
          </Button>
        </div>
      </div>

      {objects.length === 0 && (
        <div className="flex flex-1 flex-col items-center justify-center gap-y-3 px-6 text-center">
          <p className="text-xs text-muted-foreground">{t("layers.empty")}</p>
        </div>
      )}

      {objects.length > 0 && overlapMode && (!active || active.name === "clip" || active.name === "guide") && (
        <div className="flex flex-1 flex-col items-center justify-center gap-y-3 px-6 text-center">
          <p className="text-xs text-muted-foreground">{t("layers.overlap.empty")}</p>
        </div>
      )}

      <ScrollArea>
        <div className="space-y-1.5 p-3" data-testid="layers-list">
          {overlapBase.map((o, i) => renderRow(o, 0, tab === "all" ? i : null))}

          {/* SFONDO: riga speciale sempre in fondo (tab "Tutti"), come Canva. */}
          {tab === "all" && canvas && (() => {
            const { style, hasImage } = backgroundSwatch();
            const inModifica = !!editor?.sfondoPaginaInModifica();
            return (
              <div
                data-testid="layer-background"
                // ⚠️ LA DESTINAZIONE DIPENDE DA COSA C'E' SOTTO (7/8). Se lo
                // sfondo e' una FOTO si va al pannello «Sfondo», che e' l'unico
                // posto dove la si cambia e la si toglie — da quando il clic le
                // passa attraverso, mandare qui a «Impostazioni» (dove c'e' il
                // colore) lascerebbe la persona senza nessuna via per levarla.
                // Se invece e' una tinta, «Impostazioni» e' il posto giusto.
                onClick={() => onChangeActiveTool(hasImage ? "background" : "settings")}
                title={t("layers.backgroundHint")}
                className={cn(
                  "group relative flex cursor-pointer items-center gap-1 rounded-xl py-1.5 pl-1 pr-1.5 transition",
                  "mt-1 border-t border-dashed border-border bg-muted hover:bg-primary/10",
                )}
              >
                {/* spazio per allinearsi alla maniglia delle altre righe */}
                <span className="w-4 shrink-0" aria-hidden />
                {/* swatch del colore/gradiente reale dello sfondo */}
                <div
                  className="relative grid h-11 min-w-0 flex-1 place-items-start overflow-hidden rounded-lg ring-1 ring-inset ring-black/10"
                  style={style}
                >
                  <span className="m-1.5 rounded bg-card/85 px-1.5 py-0.5 text-[12px] font-medium text-foreground">
                    {t("layers.background")}
                    {hasImage ? ` · ${t("layers.type.image")}` : ""}
                  </span>
                </div>
                {/* ⚠️ LA PORTA D'INGRESSO (9/8, Marco: «voglio poterla
                    aggiustare, spostare, modificare, allargare, e poi… non si
                    puo' toccare come a un altro tipo di livello»). Il blocco
                    del 7/8 aveva una via d'uscita («Togli la foto») e nessun
                    modo di correggere l'inquadratura: una foto entrata storta
                    si poteva solo buttare e rimettere. Sta al posto dell'icona
                    tratteggiata, non accanto: un solo pulsante per riga, e la
                    larghezza non cambia. Il `stopPropagation` serve perche' la
                    riga intera e' gia' cliccabile e aprirebbe il pannello. */}
                {hasImage ? (
                  <button
                    type="button"
                    data-testid={inModifica ? "layer-bg-edit-done" : "layer-bg-edit"}
                    aria-label={inModifica ? t("bg.photo.editDone") : t("bg.photo.edit")}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (inModifica) editor?.fineModificaSfondoPagina();
                      else editor?.modificaSfondoPagina();
                      refresh();
                    }}
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-lg border transition",
                      inModifica
                        ? "border-violet-500 bg-violet-100 text-violet-700 hover:bg-violet-200"
                        : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {inModifica ? <Lock className="size-4" /> : <Pencil className="size-4" />}
                  </button>
                ) : (
                  /* icona tratteggiata a destra (come Canva) */
                  <span
                    className="grid size-9 shrink-0 place-items-center rounded-lg border border-border"
                    style={{
                      backgroundImage:
                        "repeating-linear-gradient(45deg,#94a3b8 0 1.5px,transparent 1.5px 5px)",
                    }}
                    aria-hidden
                  />
                )}
              </div>
            );
          })()}
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
