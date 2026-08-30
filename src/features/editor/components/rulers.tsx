"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Editor } from "@/features/editor/types";
import {
  aggancia,
  daPxAUnita,
  passoRighello,
  posizioniAggancio,
  type UnitaStampa,
} from "@/features/editor/utils/grid-guides";

// ─────────────────────────────────────────────────────────────────────────────
// Righelli stile Canva/Photoshop: coordinate del foglio (0 = angolo del
// foglio), tacche adattive allo zoom, banda evidenziata sull'estensione del
// foglio. Un clic sul righello aggiunge una guida in quel punto.
// ─────────────────────────────────────────────────────────────────────────────

const THICK = 22; // spessore righelli in px

interface RulersProps {
  editor: Editor | undefined;
}

export const Rulers = ({ editor }: RulersProps) => {
  const hRef = useRef<HTMLCanvasElement>(null);
  const vRef = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(true);

  const draw = useCallback(() => {
    const canvas = editor?.canvas;
    const ws = editor?.getWorkspace();
    const h = hRef.current;
    const v = vRef.current;
    if (!canvas || !ws || !h || !v) return;

    const vpt = canvas.viewportTransform;
    if (!vpt) return;
    const zoom = vpt[0] || 1;
    const dpr = window.devicePixelRatio || 1;

    const wsL = ws.left ?? 0;
    const wsT = ws.top ?? 0;
    const wsW = ws.width ?? 0;
    const wsH = ws.height ?? 0;

    // Modalita' stampa (voce 267): tacche ed etichette nell'unita' scelta,
    // con la conversione fissa 96 px = 1 in = 25.4 mm.
    const unita: UnitaStampa = editor?.getGrid()?.unita ?? "px";
    const step = passoRighello(zoom, unita);
    const minor = step / 5;
    const etichetta = (c: number) => String(daPxAUnita(c, unita));

    const setup = (el: HTMLCanvasElement, w: number, hh: number) => {
      const bw = Math.max(1, Math.round(w * dpr));
      const bh = Math.max(1, Math.round(hh * dpr));
      if (el.width !== bw) el.width = bw;
      if (el.height !== bh) el.height = bh;
      const ctx = el.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, hh);
      ctx.fillStyle = "rgba(255,255,255,0.96)";
      ctx.fillRect(0, 0, w, hh);
      return ctx;
    };

    // ── righello orizzontale (asse X)
    {
      const wpx = h.clientWidth;
      const ctx = setup(h, wpx, THICK);

      // Il canvas del righello orizzontale è spostato di THICK px a destra
      // rispetto al canvas Fabric vero (per lasciare spazio al righello
      // verticale + all'angolo, vedi style dei due <canvas> più sotto), ma
      // `vpt` è relativo all'origine del canvas Fabric — va sottratto
      // OFFSET per riportare le coordinate nello spazio pixel del righello.
      // Bug segnalato da Marco (16/7): lo "zero" appariva 22px più a destra
      // del vero bordo sinistro del foglio. Confermato misurando i
      // getBoundingClientRect() reali dei due canvas: differiscono di
      // esattamente THICK px.
      const OFFSET = THICK;

      // banda sull'estensione del foglio
      const sx0 = wsL * zoom + vpt[4] - OFFSET;
      const sx1 = (wsL + wsW) * zoom + vpt[4] - OFFSET;
      ctx.fillStyle = "#F1EDFA";
      ctx.fillRect(sx0, 0, sx1 - sx0, THICK);

      ctx.strokeStyle = "#D9D3EA";
      ctx.fillStyle = "#5B5470";
      ctx.font = "9px Inter, system-ui, sans-serif";
      ctx.textBaseline = "top";

      const startCoord =
        Math.floor(((0 - vpt[4] + OFFSET) / zoom - wsL) / minor) * minor;
      const endCoord = (wpx - vpt[4] + OFFSET) / zoom - wsL;

      ctx.beginPath();
      for (let c = startCoord; c <= endCoord; c += minor) {
        const sx = (c + wsL) * zoom + vpt[4] - OFFSET;
        const isMajor = Math.round(c / minor) % 5 === 0;
        ctx.moveTo(sx, isMajor ? 8 : 15);
        ctx.lineTo(sx, THICK);
        if (isMajor) ctx.fillText(etichetta(c), sx + 3, 2);
      }
      ctx.stroke();

      ctx.strokeStyle = "#E7E2F3";
      ctx.beginPath();
      ctx.moveTo(0, THICK - 0.5);
      ctx.lineTo(wpx, THICK - 0.5);
      ctx.stroke();
    }

    // ── righello verticale (asse Y)
    {
      const hpx = v.clientHeight;
      const ctx = setup(v, THICK, hpx);

      // Stesso ragionamento del righello orizzontale ma sull'asse Y: il
      // canvas del righello verticale è spostato di THICK px verso il
      // basso (style top:THICK, per lasciare spazio al righello
      // orizzontale + all'angolo).
      const OFFSET = THICK;

      const sy0 = wsT * zoom + vpt[5] - OFFSET;
      const sy1 = (wsT + wsH) * zoom + vpt[5] - OFFSET;
      ctx.fillStyle = "#F1EDFA";
      ctx.fillRect(0, sy0, THICK, sy1 - sy0);

      ctx.strokeStyle = "#D9D3EA";
      ctx.fillStyle = "#5B5470";
      ctx.font = "9px Inter, system-ui, sans-serif";

      const startCoord =
        Math.floor(((0 - vpt[5] + OFFSET) / zoom - wsT) / minor) * minor;
      const endCoord = (hpx - vpt[5] + OFFSET) / zoom - wsT;

      ctx.beginPath();
      for (let c = startCoord; c <= endCoord; c += minor) {
        const sy = (c + wsT) * zoom + vpt[5] - OFFSET;
        const isMajor = Math.round(c / minor) % 5 === 0;
        ctx.moveTo(isMajor ? 8 : 15, sy);
        ctx.lineTo(THICK, sy);
        if (isMajor) {
          ctx.save();
          ctx.translate(4, sy + 3);
          ctx.rotate(-Math.PI / 2);
          // ATTENZIONE: qui serve "top", non "bottom". Dopo rotate(-90°) un
          // local-y negativo (baseline "bottom" fa crescere il testo verso
          // ly negativo) si mappa su screen-x NEGATIVO cioè fuori dal
          // canvas (che parte da x=0) — il numero risultava quasi del
          // tutto invisibile, tagliato a sinistra del righello. Con "top"
          // il testo cresce verso ly positivo → screen-x positivo, dentro
          // ai 22px del righello. Bug segnalato da Marco (16/7), verificato
          // col calcolo della matrice di trasformazione prima del fix.
          ctx.textBaseline = "top";
          ctx.textAlign = "right";
          ctx.fillText(etichetta(c), 0, 0);
          ctx.restore();
        }
      }
      ctx.stroke();

      ctx.strokeStyle = "#E7E2F3";
      ctx.beginPath();
      ctx.moveTo(THICK - 0.5, 0);
      ctx.lineTo(THICK - 0.5, hpx);
      ctx.stroke();
    }
  }, [editor]);

  useEffect(() => {
    const canvas = editor?.canvas;
    if (!canvas) return;

    // Sui telefoni i righelli sottraggono spazio prezioso al canvas e, prima
    // della Mobile Recovery, erano una delle cause principali del foglio
    // tagliato. Li disattiviamo solo all'avvio: l'utente può riaccenderli
    // manualmente senza che un successivo render li spenga di nuovo.
    if (
      window.matchMedia("(max-width: 767px)").matches &&
      editor?.getRulersVisible()
    ) {
      editor.setRulersVisible(false);
    }

    const onRender = () => {
      if (editor?.getRulersVisible()) draw();
    };
    const onToggle = () => {
      const on = editor?.getRulersVisible() ?? true;
      setVisible(on);
      if (on) requestAnimationFrame(draw);
    };

    canvas.on("after:render", onRender);
    (canvas as any).on("gridguides:changed", onToggle);
    window.addEventListener("resize", onRender);
    onToggle();
    draw();

    return () => {
      canvas.off("after:render", onRender);
      (canvas as any).off("gridguides:changed", onToggle);
      window.removeEventListener("resize", onRender);
    };
  }, [editor, draw]);

  if (!visible) return null;

  // ── TRASCINAMENTO DAL RIGHELLO (voce 267) ──
  // Premere sul righello crea la guida e la tiene APPESA al puntatore finché
  // il pulsante non si rilascia: si vede dove va a finire PRIMA di mollare.
  // Durante il drag la guida si AGGANCIA a bordi e centri del foglio e degli
  // oggetti entro 6 px a schermo (la stessa calamita degli smart guides) e,
  // se la griglia a quadretti è attiva con snap, alle sue linee.
  //
  // NB: rect è il bounding box del canvas del RIGHELLO, spostato di THICK px
  // rispetto al canvas Fabric vero — va sommato THICK prima di togliere il
  // pan (vpt[4]/vpt[5]), stessa correzione applicata in draw().
  const startDrag =
    (orientamento: "h" | "v") =>
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = editor?.canvas;
      const vpt = canvas?.viewportTransform;
      if (!canvas || !vpt || !editor) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const zoom = vpt[0] || 1;
      // Guida VERTICALE = posizione su X (clientX, vpt[4], zoom vpt[0]);
      // guida ORIZZONTALE = posizione su Y (clientY, vpt[5], zoom vpt[3]).
      // Gli assi qui sotto NON si scambiano: invertirli mette la guida a
      // mezzo schermo dal puntatore — visto in prova, non immaginato.
      const asse = orientamento === "v" ? vpt[0] : vpt[3];
      const offset = orientamento === "v" ? vpt[4] : vpt[5];
      const coordSchermo = orientamento === "v" ? e.clientX - rect.left : e.clientY - rect.top;
      const iniziale = (coordSchermo + THICK - offset) / (asse || 1);

      editor.addGuide(orientamento, iniziale);
      const guida = canvas.getActiveObject() as fabric.Line | undefined;
      if (!guida) return;

      const muovi = (ev: MouseEvent) => {
        const vp = canvas.viewportTransform;
        if (!vp) return;
        const a = orientamento === "v" ? vp[0] : vp[3];
        const off = orientamento === "v" ? vp[4] : vp[5];
        // la guida VERTICALE nasce dal righello SUPERO (hRef): è LÌ che la
        // posizione del mouse si legge. Invertire i due rettangoli sposta la
        // guida di mezzo schermo — difetto visto in prova prima che in pagina.
        const cr = (orientamento === "v" ? hRef.current : vRef.current)?.getBoundingClientRect();
        if (!cr) return;
        const s = orientamento === "v" ? ev.clientX - cr.left : ev.clientY - cr.top;
        let pos = (s + THICK - off) / (a || 1);

        // ── l'aggancio ──
        const grid = editor.getGrid();
        const candidati = posizioniAggancio(
          editor.getWorkspace() as fabric.Object,
          canvas.getObjects().filter((o) => o.name !== "clip" && o.visible !== false),
          orientamento,
        );
        if (grid.mode === "squares" && grid.snap) {
          const q = grid.size;
          const inizioFoglio = orientamento === "v"
            ? (editor.getWorkspace()?.left ?? 0)
            : (editor.getWorkspace()?.top ?? 0);
          for (let g = inizioFoglio; g < inizioFoglio + 6000; g += q) candidati.push(g);
        }
        pos = aggancia(pos, candidati, vp[0] || 1);

        if (orientamento === "v") guida.set({ x1: pos, x2: pos });
        else guida.set({ y1: pos, y2: pos });
        guida.setCoords();
        canvas.requestRenderAll();
      };

      const mollailTutto = () => {
        window.removeEventListener("mousemove", muovi);
        window.removeEventListener("mouseup", mollailTutto);
        // le guide vivono nel JSON del progetto: il salvataggio automatico
        // le prende, ma il segnale alla UI (footer/righelli) va dato.
        canvas.fire("gridguides:changed");
      };

      window.addEventListener("mousemove", muovi);
      window.addEventListener("mouseup", mollailTutto);
    };

  const onMouseDownH = startDrag("v"); // righello in alto → guida VERTICALE
  const onMouseDownV = startDrag("h"); // righello a sinistra → guida ORIZZONTALE

  // THICK guida sia il disegno (sopra) sia il posizionamento CSS qui sotto:
  // un'unica fonte di verità, per non poter più disallineare i due lati
  // come successo con l'offset a valori Tailwind fissi (bug 16/7).
  return (
    <>
      <canvas
        ref={hRef}
        onMouseDown={onMouseDownH}
        title="Clic per aggiungere una guida verticale"
        style={{ left: THICK, height: THICK, width: `calc(100% - ${THICK}px)` }}
        className="absolute top-0 right-0 z-[45] cursor-crosshair select-none"
      />
      <canvas
        ref={vRef}
        onMouseDown={onMouseDownV}
        title="Clic per aggiungere una guida orizzontale"
        style={{ top: THICK, width: THICK, height: `calc(100% - ${THICK}px)` }}
        className="absolute left-0 bottom-0 z-[45] cursor-crosshair select-none"
      />
      <div
        style={{ width: THICK, height: THICK }}
        className="absolute top-0 left-0 bg-card/95 border-b border-r border-[#E7E2F3] z-[46]"
      />
    </>
  );
};
