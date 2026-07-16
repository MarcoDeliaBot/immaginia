"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Editor } from "@/features/editor/types";

// ─────────────────────────────────────────────────────────────────────────────
// Righelli stile Canva/Photoshop: coordinate del foglio (0 = angolo del
// foglio), tacche adattive allo zoom, banda evidenziata sull'estensione del
// foglio. Un clic sul righello aggiunge una guida in quel punto.
// ─────────────────────────────────────────────────────────────────────────────

const THICK = 22; // spessore righelli in px

const pickStep = (zoom: number) => {
  const steps = [5, 10, 25, 50, 100, 200, 250, 500, 1000, 2000];
  for (const s of steps) {
    if (s * zoom >= 44) return s;
  }
  return steps[steps.length - 1];
};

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

    const step = pickStep(zoom);
    const minor = step / 5;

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

      // banda sull'estensione del foglio
      const sx0 = wsL * zoom + vpt[4];
      const sx1 = (wsL + wsW) * zoom + vpt[4];
      ctx.fillStyle = "#F1EDFA";
      ctx.fillRect(sx0, 0, sx1 - sx0, THICK);

      ctx.strokeStyle = "#D9D3EA";
      ctx.fillStyle = "#5B5470";
      ctx.font = "9px Inter, system-ui, sans-serif";
      ctx.textBaseline = "top";

      const startCoord =
        Math.floor(((0 - vpt[4]) / zoom - wsL) / minor) * minor;
      const endCoord = (wpx - vpt[4]) / zoom - wsL;

      ctx.beginPath();
      for (let c = startCoord; c <= endCoord; c += minor) {
        const sx = (c + wsL) * zoom + vpt[4];
        const isMajor = Math.round(c / minor) % 5 === 0;
        ctx.moveTo(sx, isMajor ? 8 : 15);
        ctx.lineTo(sx, THICK);
        if (isMajor) ctx.fillText(String(Math.round(c)), sx + 3, 2);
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

      const sy0 = wsT * zoom + vpt[5];
      const sy1 = (wsT + wsH) * zoom + vpt[5];
      ctx.fillStyle = "#F1EDFA";
      ctx.fillRect(0, sy0, THICK, sy1 - sy0);

      ctx.strokeStyle = "#D9D3EA";
      ctx.fillStyle = "#5B5470";
      ctx.font = "9px Inter, system-ui, sans-serif";

      const startCoord =
        Math.floor(((0 - vpt[5]) / zoom - wsT) / minor) * minor;
      const endCoord = (hpx - vpt[5]) / zoom - wsT;

      ctx.beginPath();
      for (let c = startCoord; c <= endCoord; c += minor) {
        const sy = (c + wsT) * zoom + vpt[5];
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
          ctx.fillText(String(Math.round(c)), 0, 0);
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

  // clic sul righello in alto → guida VERTICALE in quella X
  const onClickH = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = editor?.canvas;
    const vpt = canvas?.viewportTransform;
    if (!canvas || !vpt) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left - vpt[4]) / (vpt[0] || 1);
    editor?.addGuide("v", x);
  };

  // clic sul righello a sinistra → guida ORIZZONTALE in quella Y
  const onClickV = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = editor?.canvas;
    const vpt = canvas?.viewportTransform;
    if (!canvas || !vpt) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const y = (e.clientY - rect.top - vpt[5]) / (vpt[3] || 1);
    editor?.addGuide("h", y);
  };

  return (
    <>
      <canvas
        ref={hRef}
        onMouseDown={onClickH}
        title="Clic per aggiungere una guida verticale"
        className="absolute top-0 left-[22px] right-0 h-[22px] w-[calc(100%-22px)] z-[45] cursor-crosshair select-none"
      />
      <canvas
        ref={vRef}
        onMouseDown={onClickV}
        title="Clic per aggiungere una guida orizzontale"
        className="absolute top-[22px] left-0 bottom-0 w-[22px] h-[calc(100%-22px)] z-[45] cursor-crosshair select-none"
      />
      <div className="absolute top-0 left-0 size-[22px] bg-white/95 border-b border-r border-[#E7E2F3] z-[46]" />
    </>
  );
};
