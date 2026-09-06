"use client";

// GOMMA MAGICA VERA (18/7, Fase 4 #23): pennelli l'intruso → l'area viene
// ricostruita IN LOCALE dal motore di diffusione (src/lib/inpaint.ts) e
// l'immagine è sostituita SUL POSTO (posizione/scala intatte). Niente API,
// niente chiavi, niente paywall: gratis e 100% privata — il vecchio flusso
// passava da un servizio esterno mai configurato.
import { useCallback, useEffect, useRef, useState } from "react";
import { fabric } from "fabric";
import { AlertTriangle, Layers, Loader, Palette, Wand2 } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { rasterizeElement } from "@/lib/ocr-engine";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { ricoloraMascherato } from "@/features/editor/utils/recolor-maschera";
import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";
import {
  avviaElaborazione,
  erroreElaborazione,
  fineElaborazione,
} from "@/features/editor/utils/editor-elaborazione";
import { conConfronto } from "@/features/editor/utils/editor-confronto";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { SliderField } from "@/features/editor/components/slider-field";
import { ScrollArea } from "@/components/ui/scroll-area";

interface MagicEraserSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

const MAX_W = 320;
const MAX_H = 380;
const MASK_COLOR = "rgba(192, 38, 211, 0.55)"; // fucsia del brand

export const MagicEraserSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: MagicEraserSidebarProps) => {
  const { t } = useI18n();
  const [working, setWorking] = useState(false);
  // il colore del pennello RICOLORA (voce 113)
  const [colore, setColore] = useState("#3972CB");
  const { triggerPaywall } = usePaywall();

  const selectedObject = editor?.selectedObjects[0];
  // @ts-expect-error — Fabric conserva l'elemento <img> originale
  const imageSrc: string | undefined = selectedObject?._originalElement?.currentSrc;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);

  const [brush, setBrush] = useState(28);
  const [ready, setReady] = useState(false);
  const [hasMask, setHasMask] = useState(false);
  const [notice, setNotice] = useState<null | "error">(null);

  // Dimensiona il canvas-maschera sull'immagine quando lo strumento è attivo
  useEffect(() => {
    setNotice(null);
    setHasMask(false);
    setReady(false);

    if (activeTool !== "magic-eraser" || !imageSrc) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const nw = img.naturalWidth || 1;
      const nh = img.naturalHeight || 1;
      let w = MAX_W;
      let h = (MAX_W * nh) / nw;
      if (h > MAX_H) {
        h = MAX_H;
        w = (MAX_H * nw) / nh;
      }
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = Math.round(w);
      canvas.height = Math.round(h);
      canvas.style.width = `${Math.round(w)}px`;
      canvas.style.height = `${Math.round(h)}px`;
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      setReady(true);
    };
    img.src = imageSrc;
  }, [imageSrc, activeTool]);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!ready) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const p = point(e);
    last.current = p;
    const ctx = canvasRef.current!.getContext("2d")!;
    ctx.fillStyle = MASK_COLOR;
    ctx.beginPath();
    ctx.arc(p.x, p.y, brush / 2, 0, Math.PI * 2);
    ctx.fill();
    setHasMask(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const p = point(e);
    const ctx = canvasRef.current!.getContext("2d")!;
    ctx.strokeStyle = MASK_COLOR;
    ctx.lineWidth = brush;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(last.current!.x, last.current!.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
  };

  const stop = () => {
    drawing.current = false;
    last.current = null;
  };

  const clearMask = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    setHasMask(false);
    setNotice(null);
  }, []);

  // CANCELLA IN LOCALE: motore di diffusione (chunk lazy) sui pixel GIÀ
  // decodificati; il risultato sostituisce l'immagine SUL POSTO, così
  // posizione/scala/ritagli restano identici. Autosave via object:modified.
  const onErase = async () => {
    const obj: any = selectedObject;
    if (!obj || !hasMask || working || !canvasRef.current) return;
    // ── I TRE STATI SULL'IMMAGINE (7/8, voce 55) ──
    // ⚠️ `avviaElaborazione` torna `false` se un'altra e' gia' in corso: e' la
    // difesa vera contro il doppio clic (confine 4 di Marco), perche' questo
    // strumento parte anche dalla barra flottante e dal menu contestuale, e
    // disabilitare il solo pulsante qui sotto lascerebbe due strade aperte.
    const tela = editor?.canvas;
    if (!avviaElaborazione(tela, obj, "elab.gomma")) return;
    setWorking(true);
    setNotice(null);
    // ⚠️ La maschera si prende ADESSO in una costante. Il controllo in cima
    // restringe `canvasRef.current`, ma quel restringimento non attraversa la
    // funzione asincrona qui sotto — dentro, per TypeScript, torna a poter
    // essere `null`. Catturarla è anche più giusto nei fatti: il riquadro può
    // essere smontato mentre l'operazione gira.
    const maschera = canvasRef.current;
    // Il «prima» della gomma (voce 114): è l'operazione in cui il confronto
    // serve a verificare, non ad ammirare — si guarda se al posto dell'intruso
    // è rimasta una macchia, e lo si vede solo scoprendo cosa c'era.
    try {
      await conConfronto(tela, obj, "confronto.op.gomma", async () => {
        const { inpaintMasked } = await import("@/lib/inpaint");
        const el = obj._originalElement || obj._element;
        // respiro al browser: prima disegna lo stato "working", poi calcola
        await new Promise((r) => setTimeout(r, 30));
        const out = inpaintMasked(el, maschera);
        await new Promise<void>((resolve, reject) => {
          try {
            obj.setSrc(
              out,
              () => resolve(),
              { crossOrigin: "anonymous" },
            );
          } catch (e) {
            reject(e);
          }
        });
        obj.setCoords();
        editor?.canvas.requestRenderAll();
        editor?.canvas.fire("object:modified", { target: obj });
        clearMask();
        fineElaborazione(tela);
      });
    } catch {
      setNotice("error");
      // Il messaggio resta SULL'IMMAGINE con «Riprova», invece di un avviso in
      // un angolo del pannello che chi guarda il foglio non vede (confine 5).
      erroreElaborazione(tela, t("magicEraser.error"), () => void onErase());
    }
    setWorking(false);
  };

  // MAGIC GRAB (#76-V2): stessi tratti del pennello, destino opposto —
  // l'oggetto pennellato DIVENTA UN LIVELLO (la selezione cresce da sola
  // lungo i colori simili) e il buco si richiude con la diffusione.
  const onGrab = async () => {
    const obj: any = selectedObject;
    if (!obj || !hasMask || working || !canvasRef.current || !editor) return;
    const tela = editor.canvas;
    if (!avviaElaborazione(tela, obj, "elab.estrai")) return;
    setWorking(true);
    setNotice(null);
    try {
      const { grabMasked } = await import("@/lib/inpaint");
      const el = obj._originalElement || obj._element;
      await new Promise((r) => setTimeout(r, 30));
      const res = grabMasked(el, canvasRef.current);
      if (!res) throw new Error("selezione vuota");
      const nw = el.naturalWidth || el.width;
      const nh = el.naturalHeight || el.height;
      // 1) l'originale col buco ricostruito
      await new Promise<void>((resolve, reject) => {
        try {
          obj.setSrc(res.filledDataUrl, () => resolve(), {
            crossOrigin: "anonymous",
          });
        } catch (e) {
          reject(e);
        }
      });
      // 2) il ritaglio come NUOVO livello, alla stessa posizione visiva
      //    (angolo e scala dell'originale rispettati)
      const m = obj.calcTransformMatrix();
      const corner = fabric.util.transformPoint(
        new fabric.Point(res.bbox.x - nw / 2, res.bbox.y - nh / 2),
        m,
      );
      fabric.Image.fromURL(
        res.cutoutDataUrl,
        (img: any) => {
          img.set({
            left: corner.x,
            top: corner.y,
            originX: "left",
            originY: "top",
            angle: obj.angle ?? 0,
            scaleX: obj.scaleX ?? 1,
            scaleY: obj.scaleY ?? 1,
          });
          const canvas = editor.canvas;
          canvas.add(img);
          canvas.setActiveObject(img);
          obj.setCoords();
          img.setCoords();
          canvas.requestRenderAll();
          canvas.fire("object:modified", { target: img });
        },
        { crossOrigin: "anonymous" },
      );
      clearMask();
      onChangeActiveTool("select");
      fineElaborazione(tela);
    } catch {
      setNotice("error");
      erroreElaborazione(tela, t("magicEraser.error"), () => void onGrab());
    }
    setWorking(false);
  };

  // AGGIUNGI (#113): l'area pennellata viene RICOSTRUITA dal generativo
  // (FLUX Fill, la stessa rotta-modello dell'outpaint, /api/ricostruisci).
  // Costa crediti fal.ai veri: SOLO Pro (403 → paywall), quota e rate lato
  // rotta. La maschera viaggia in bianco/nero: bianco = si ricostruisce.
  const onAggiungi = async () => {
    const obj: any = selectedObject;
    if (!obj || !hasMask || working || !canvasRef.current || !editor) return;
    const tela = editor.canvas;
    if (!avviaElaborazione(tela, obj, "elab.aggiungi")) return;
    setWorking(true);
    setNotice(null);
    try {
      const el = obj._originalElement || obj._element;
      await new Promise((r) => setTimeout(r, 30));
      // la maschera scala alla TELE NATURALE e diventa bianco su nero
      const mask = document.createElement("canvas");
      mask.width = el.naturalWidth || el.width;
      mask.height = el.naturalHeight || el.height;
      const mctx = mask.getContext("2d")!;
      mctx.fillStyle = "#000";
      mctx.fillRect(0, 0, mask.width, mask.height);
      mctx.drawImage(canvasRef.current, 0, 0, mask.width, mask.height);
      const mdata = mctx.getImageData(0, 0, mask.width, mask.height).data;
      for (let i = 0; i < mdata.length; i += 4) {
        const acceso = mdata[i + 3] > 128;
        mdata[i] = acceso ? 255 : 0;
        mdata[i + 1] = acceso ? 255 : 0;
        mdata[i + 2] = acceso ? 255 : 0;
        mdata[i + 3] = 255;
      }
      mctx.putImageData(new ImageData(mdata, mask.width, mask.height), 0, 0);

      const response = await fetch("/api/ricostruisci", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: rasterizeElement(el, Math.max(el.naturalWidth || el.width, el.naturalHeight || el.height)),
          mask: mask.toDataURL("image/png"),
        }),
      });
      const body = (await response.json().catch(() => null)) as { url?: string } | null;
      if (response.status === 403) {
        triggerPaywall();
        return;
      }
      if (!response.ok || !body?.url) throw new Error("ricostruisci-fallito");
      await new Promise<void>((resolve, reject) => {
        try {
          obj.setSrc(body.url!, () => resolve(), { crossOrigin: "anonymous" });
        } catch (e) {
          reject(e);
        }
      });
      obj.setCoords();
      editor.canvas.requestRenderAll();
      editor.canvas.fire("object:modified", { target: obj });
      clearMask();
      fineElaborazione(tela);
    } catch {
      setNotice("error");
      erroreElaborazione(tela, t("magicEraser.error"), () => void onAggiungi());
    }
    setWorking(false);
  };

  // RICOLORA (#113): cambia la tinta DENTRO l'area pennellata tenendo la
  // luminanza dei pixel (luci e ombre restano). Motore LOCALE (utils/
  // recolor-maschera.ts): gratis come i fratelli, niente rotte.
  const onRicola = async () => {
    const obj: any = selectedObject;
    if (!obj || !hasMask || working || !canvasRef.current) return;
    const tela = editor?.canvas;
    if (!avviaElaborazione(tela, obj, "elab.ricolore")) return;
    setWorking(true);
    setNotice(null);
    try {
      const el = obj._originalElement || obj._element;
      await new Promise((r) => setTimeout(r, 30));
      const out = ricoloraMascherato(el, canvasRef.current, colore);
      await new Promise<void>((resolve, reject) => {
        try {
          obj.setSrc(out, () => resolve(), { crossOrigin: "anonymous" });
        } catch (e) {
          reject(e);
        }
      });
      obj.setCoords();
      editor?.canvas.requestRenderAll();
      editor?.canvas.fire("object:modified", { target: obj });
      clearMask();
      fineElaborazione(tela);
    } catch {
      setNotice("error");
      erroreElaborazione(tela, t("magicEraser.error"), () => void onRicola());
    }
    setWorking(false);
  };

  const onClose = () => onChangeActiveTool("select");

  return (
    <aside
      className={cn(
        "bg-card relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "magic-eraser" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title={t("magicEraser.title")}
        description={t("magicEraser.desc")}
      />

      {!imageSrc && (
        <div className="flex flex-col gap-y-4 items-center justify-center flex-1 px-6 text-center">
          <AlertTriangle className="size-5 text-muted-foreground" />
          <p className="text-muted-foreground text-min">
            {t("removeBg.selectImage")}
          </p>
        </div>
      )}

      {imageSrc && (
        <ScrollArea>
          <div className="p-4 space-y-4">
            <div className="flex items-center gap-2">
              <span className="bg-emerald-500 text-primary-foreground text-[13px] font-semibold px-2 py-0.5 rounded-full tracking-wide">
                {t("magicEraser.freeBadge")}
              </span>
              <span className="text-[13px] text-muted-foreground">
                {t("magicEraser.tagline")}
              </span>
            </div>

            <div className="flex justify-center">
              <div
                className={cn(
                  "relative rounded-md overflow-hidden bg-muted border transition",
                  working && "opacity-50",
                )}
              >
{/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageSrc}
                  alt={t("common.image")}
                  className="block select-none pointer-events-none max-w-[320px] max-h-[380px]"
                  draggable={false}
                />
                <canvas
                  ref={canvasRef}
                  data-testid="eraser-canvas"
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={stop}
                  onPointerLeave={stop}
                  className="absolute inset-0 cursor-crosshair touch-none"
                />
                {!ready && (
                  <div className="absolute inset-0 grid place-items-center">
                    <Loader className="size-4 animate-spin text-muted-foreground" />
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              {/* digitabile a mano (Marco 19/7) */}
              <SliderField
                label={t("magicEraser.brush")}
                value={brush}
                min={8}
                max={80}
                step={2}
                suffix="px"
                onChange={setBrush}
              />
            </div>

            {notice === "error" && (
              <div className="flex items-start gap-2 rounded-md bg-destructive/10 p-3">
                <AlertTriangle className="size-4 mt-0.5 text-destructive" />
                <p className="text-[13px] text-muted-foreground">
                  {t("toast.genericError")}
                </p>
              </div>
            )}

            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={clearMask}
                disabled={!hasMask || working}
                data-testid="eraser-reset"
                className="flex-1"
              >
                {t("magicEraser.reset")}
              </Button>
              <Button
                onClick={onErase}
                disabled={!hasMask || working}
                data-testid="eraser-apply"
                className="flex-1 grad-magia text-primary-foreground hover:brightness-105"
              >
                {working ? (
                  <Loader className="size-4 animate-spin" />
                ) : (
                  <>
                    <Wand2 className="size-4 mr-2" />
                    {t("magicEraser.erase")}
                  </>
                )}
              </Button>
            </div>

            {/* MAGIC GRAB: stessi tratti, l'oggetto diventa un livello */}
            <Button
              variant="outline"
              onClick={onGrab}
              disabled={!hasMask || working}
              data-testid="eraser-grab"
              className="w-full justify-center gap-2 border-primary/40 text-marchio-testo hover:bg-primary/5 hover:text-marchio-testo h-11"
            >
              <Layers className="size-4" />
              {t("magicEraser.extract")}
            </Button>
            <p className="text-min leading-snug text-muted-foreground">
              {t("magicEraser.extract.hint")}
            </p>

            {/* AGGIUNGI (#113): ricostruzione generativa dell'area pennellata
                (FLUX Fill via /api/ricostruisci) — costa crediti fal.ai veri:
                SOLO Pro, gli altri intenti restano gratis */}
            <Button
              onClick={onAggiungi}
              disabled={!hasMask || working}
              data-testid="eraser-add"
              className="w-full justify-center gap-2 h-11"
            >
              {working ? (
                <Loader className="size-4 animate-spin" />
              ) : (
                <>
                  <Wand2 className="size-4" />
                  {t("magicEraser.add")}
                  <span className="ml-auto rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                    PRO
                  </span>
                </>
              )}
            </Button>
            <p className="text-min leading-snug text-muted-foreground">
              {t("magicEraser.addHint")}
            </p>

            {/* RICOLORA (#113): locale e gratis, come gli altri intenti */}
            <div className="flex items-center gap-2 pt-1">
              <label
                className="text-[13px] text-muted-foreground"
                htmlFor="eraser-recolor-pick"
              >
                {t("magicEraser.recolorPick")}
              </label>
              <input
                id="eraser-recolor-pick"
                type="color"
                value={colore}
                onChange={(e) => setColore(e.target.value)}
                className="ml-auto h-8 w-10 cursor-pointer rounded border bg-card"
                data-testid="eraser-recolor-pick"
              />
            </div>
            <Button
              variant="outline"
              onClick={onRicola}
              disabled={!hasMask || working}
              data-testid="eraser-recolor"
              className="w-full justify-center gap-2 border-primary/40 text-marchio-testo hover:bg-primary/5 hover:text-marchio-testo h-11"
            >
              <Palette className="size-4" />
              {t("magicEraser.recolor")}
            </Button>

            <p className="text-min leading-snug text-muted-foreground">
              {t("magicEraser.legal")}
            </p>
          </div>
        </ScrollArea>
      )}

      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
