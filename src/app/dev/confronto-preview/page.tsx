"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fabric } from "fabric";

import { ConfrontoPrimaDopo } from "@/features/editor/components/confronto-prima-dopo";
import {
  mostraConfronto,
  preparaConfronto,
  scartaIstantanea,
} from "@/features/editor/utils/editor-confronto";

// ─────────────────────────────────────────────────────────────────────────────
// IL CONFRONTO PRIMA/DOPO, GUARDATO DAVVERO (voce 114)
//
// ── PERCHÉ UNA PAGINA APPOSTA, E PERCHÉ NON È UNA FINTA ──
// Le quattro operazioni vere pretendono modelli da centinaia di megabyte
// (BiRefNet per lo sfondo, Swin2SR per l'ingrandimento): una prova che li
// aspetta sarebbe lenta, fragile e dipendente dalla rete. È la stessa ragione
// per cui esiste `/dev/elaborazione-preview`.
//
// ⚠️ Ma quello che si salta è **il modello, non l'operazione**. Qui ogni
// pulsante fa alle immagini esattamente ciò che fa il codice vero — e sono
// quattro forme DIVERSE, che è il motivo per cui non basta provarne una:
//  · sfondo      → crea un OGGETTO NUOVO e la tenda va sopra quello;
//  · ingrandisci → `setSrc` con il DOPPIO dei pixel e la scala dimezzata;
//  · gomma       → `setSrc` con le stesse misure, sullo stesso oggetto;
//  · filtro      → non tocca la sorgente: cambia `filters` e ridisegna.
// Se una di queste quattro forme rompesse l'allineamento, le altre tre
// resterebbero verdi.
//
// Il canvas è vero, gli oggetti sono veri, la cronologia fa `clear()` +
// `loadFromJSON` come `use-history` — cioè distrugge e ricostruisce gli
// oggetti, che è il caso in cui il confronto deve sparire da solo.
//
// ⚠️ Rende solo in sviluppo (`NEXT_PUBLIC_E2E`), come le altre `/dev/*`.
// ─────────────────────────────────────────────────────────────────────────────

const LARGO = 240;
const ALTO = 160;

/** Un'immagine riconoscibile: quattro quadranti di colore netto. Serve a
 *  misurare l'allineamento, perché un bordo netto si vede spostato di un pixel. */
const disegnaSorgente = (largo: number, alto: number, tinta: string): string => {
  const c = document.createElement("canvas");
  c.width = largo;
  c.height = alto;
  const x = c.getContext("2d")!;
  x.fillStyle = tinta;
  x.fillRect(0, 0, largo, alto);
  x.fillStyle = "#0ea5e9";
  x.fillRect(0, 0, largo / 2, alto / 2);
  x.fillStyle = "#f59e0b";
  x.fillRect(largo / 2, alto / 2, largo / 2, alto / 2);
  return c.toDataURL("image/png");
};

/** Copia i pixel di un elemento in una misura data. È il gesto comune a
 *  «ingrandisci» (raddoppia) e «gomma» (stessa misura, con una toppa). */
const ridisegna = (
  sorgente: CanvasImageSource,
  largo: number,
  alto: number,
  toppa?: () => void,
  ctxOut?: (c: CanvasRenderingContext2D) => void,
): string => {
  const c = document.createElement("canvas");
  c.width = largo;
  c.height = alto;
  const x = c.getContext("2d")!;
  x.drawImage(sorgente, 0, 0, largo, alto);
  toppa?.();
  ctxOut?.(x);
  return c.toDataURL("image/png");
};

/**
 * I pixel che Fabric sta mostrando adesso.
 *
 * ⚠️ `_element` è interno e i tipi di Fabric non lo dichiarano. Si passa da
 * `unknown` a una forma NOMINATA invece che da `any`: la differenza è che qui
 * il campo resta tipizzato, e se domani cambia nome il compilatore lo dice —
 * con `any` scivolerebbe via in silenzio, che è esattamente il modo in cui
 * questa pagina smetterebbe di misurare qualcosa senza diventare rossa.
 */
const pixelDi = (oggetto: fabric.Object): CanvasImageSource =>
  (oggetto as unknown as { _element: CanvasImageSource })._element;

/** Lo sportello che la prova interroga. Dichiarato, non improvvisato. */
interface SportelloProva {
  riquadroOggetto: () => { left: number; top: number; width: number; height: number } | null;
  contaOggetti: () => number;
  json: () => string;
  pixelEsportato: (fx: number, fy: number) => Promise<number[]>;
}

declare global {
  interface Window {
    confrontoProva?: SportelloProva;
  }
}

export default function ConfrontoPreview() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [canvas, setCanvas] = useState<fabric.Canvas | null>(null);
  const [oggetto, setOggetto] = useState<fabric.Image | null>(null);
  const storia = useRef<string[]>([]);
  const indice = useRef(0);

  const salva = useCallback((c: fabric.Canvas) => {
    storia.current = storia.current.slice(0, indice.current + 1);
    storia.current.push(JSON.stringify(c.toJSON()));
    indice.current = storia.current.length - 1;
  }, []);

  useEffect(() => {
    if (!ref.current) return;
    const c = new fabric.Canvas(ref.current, { width: 700, height: 460 });
    fabric.Image.fromURL(
      disegnaSorgente(LARGO, ALTO, "#4c1d95"),
      (img) => {
        img.set({ left: 150, top: 120, originX: "left", originY: "top" });
        c.add(img);
        c.setActiveObject(img);
        c.requestRenderAll();
        setOggetto(img);
        storia.current = [JSON.stringify(c.toJSON())];
        indice.current = 0;
      },
      { crossOrigin: "anonymous" },
    );
    setCanvas(c);
    return () => {
      c.dispose();
    };
  }, []);

  /** L'oggetto su cui si lavora: sempre quello attivo, come nell'editor vero. */
  const attivo = () => (canvas?.getActiveObject() as fabric.Image | null) ?? oggetto;

  // ── LE QUATTRO OPERAZIONI, NELLE LORO QUATTRO FORME ──────────────────────

  const opSfondo = async () => {
    const c = canvas;
    const obj = attivo();
    if (!c || !obj) return;
    const prima = await preparaConfronto(c, obj);
    // Come `removeBackground` + `addImage`: stesse dimensioni naturali della
    // sorgente, ma un OGGETTO NUOVO, che è dove va posata la tenda.
    const el = pixelDi(obj);
    const fuori = ridisegna(el, LARGO, ALTO, undefined, (x) => {
      x.globalCompositeOperation = "destination-in";
      x.beginPath();
      x.ellipse(LARGO / 2, ALTO / 2, LARGO / 2.4, ALTO / 2.4, 0, 0, Math.PI * 2);
      x.fill();
    });
    fabric.Image.fromURL(
      fuori,
      (nuova) => {
        nuova.set({
          left: obj.left,
          top: obj.top,
          originX: obj.originX,
          originY: obj.originY,
          angle: obj.angle,
          scaleX: obj.scaleX,
          scaleY: obj.scaleY,
        });
        c.add(nuova);
        c.setActiveObject(nuova);
        c.requestRenderAll();
        salva(c);
        mostraConfronto(c, nuova, prima, "confronto.op.sfondo");
      },
      { crossOrigin: "anonymous" },
    );
  };

  const opIngrandisci = async () => {
    const c = canvas;
    const obj = attivo();
    if (!c || !obj) return;
    const prima = await preparaConfronto(c, obj);
    const el = pixelDi(obj);
    const doppio = ridisegna(el, LARGO * 2, ALTO * 2);
    await new Promise<void>((r) => {
      obj.setSrc(doppio, () => r(), { crossOrigin: "anonymous" });
    });
    // Esattamente come `use-upscale`: il doppio dei pixel, metà della scala.
    obj.set({ scaleX: (obj.scaleX ?? 1) / 2, scaleY: (obj.scaleY ?? 1) / 2 });
    obj.setCoords();
    c.requestRenderAll();
    salva(c);
    mostraConfronto(c, obj, prima, "confronto.op.ingrandisci");
  };

  const opGomma = async () => {
    const c = canvas;
    const obj = attivo();
    if (!c || !obj) return;
    const prima = await preparaConfronto(c, obj);
    const el = pixelDi(obj);
    const nat = (el as HTMLImageElement).naturalWidth || (el as HTMLCanvasElement).width;
    const natH = (el as HTMLImageElement).naturalHeight || (el as HTMLCanvasElement).height;
    const pulito = ridisegna(el, nat, natH, undefined, (x) => {
      x.fillStyle = "#22c55e";
      x.fillRect(nat * 0.1, natH * 0.1, nat * 0.35, natH * 0.35);
    });
    await new Promise<void>((r) => {
      obj.setSrc(pulito, () => r(), { crossOrigin: "anonymous" });
    });
    obj.setCoords();
    c.requestRenderAll();
    salva(c);
    mostraConfronto(c, obj, prima, "confronto.op.gomma");
  };

  const opFiltro = async () => {
    const c = canvas;
    const obj = attivo();
    if (!c || !obj) return;
    const prima = await preparaConfronto(c, obj);
    // Il filtro non tocca la sorgente: `_originalElement` resta pulito e
    // `_element` diventa il risultato. È il caso in cui prendere l'originale
    // invece dell'ultimo fotogramma darebbe un «prima» mai visto da nessuno.
    obj.filters = [new fabric.Image.filters.Invert()];
    obj.applyFilters();
    c.requestRenderAll();
    salva(c);
    mostraConfronto(c, obj, prima, "confronto.op.filtro");
  };

  /** Un'operazione che va male: l'istantanea si butta e non compare niente. */
  const opFallita = async () => {
    const c = canvas;
    const obj = attivo();
    if (!c || !obj) return;
    const prima = await preparaConfronto(c, obj);
    try {
      throw new Error("finta rottura");
    } catch {
      scartaIstantanea(prima);
    }
  };

  // ── LA CRONOLOGIA, COME QUELLA VERA ──────────────────────────────────────
  // ⚠️ `clear()` + `loadFromJSON` non modifica gli oggetti: li DISTRUGGE e ne
  // costruisce di nuovi. È il motivo per cui il confronto deve accorgersi da
  // solo che l'oggetto a cui era appeso non sta più sul foglio.
  const vai = (delta: number) => {
    const c = canvas;
    if (!c) return;
    const prossimo = indice.current + delta;
    if (prossimo < 0 || prossimo >= storia.current.length) return;
    indice.current = prossimo;
    c.clear().renderAll();
    c.loadFromJSON(JSON.parse(storia.current[prossimo]), () => {
      c.renderAll();
    });
  };

  /** Gira e ingrandisce l'oggetto: è il caso in cui il rettangolo allineato
   *  agli assi mentirebbe, e la trasformazione completa no. */
  const ruota = () => {
    const c = canvas;
    const obj = attivo();
    if (!c || !obj) return;
    obj.set({ angle: (obj.angle ?? 0) === 0 ? 24 : 0, scaleX: 1.4, scaleY: 1.4 });
    obj.setCoords();
    c.requestRenderAll();
  };

  const specchia = () => {
    const c = canvas;
    const obj = attivo();
    if (!c || !obj) return;
    obj.set({ flipX: !obj.flipX });
    obj.setCoords();
    c.requestRenderAll();
  };

  // ── LO SPORTELLO PER LE MISURE ───────────────────────────────────────────
  // La prova non deve indovinare dove sta l'oggetto: glielo chiede a Fabric,
  // che è la stessa fonte da cui il livello calcola la sua posizione — se i due
  // numeri divergono, l'allineamento è rotto davvero.
  useEffect(() => {
    if (!canvas) return;
    window.confrontoProva = {
      /** Il rettangolo dell'oggetto attivo, in pixel di finestra. */
      riquadroOggetto: () => {
        const obj = canvas.getActiveObject();
        if (!obj) return null;
        const el = canvas.getElement();
        const r = el.getBoundingClientRect();
        const b = obj.getBoundingRect();
        return { left: r.left + b.left, top: r.top + b.top, width: b.width, height: b.height };
      },
      /** Quanti oggetti ci sono sul foglio: il confronto non deve aggiungerne. */
      contaOggetti: () => canvas.getObjects().length,
      /** Il documento salvato: non deve contenere traccia del confronto. */
      json: () => JSON.stringify(canvas.toJSON()),
      /** Un pixel dell'ESPORTAZIONE, per provare che esce solo il risultato. */
      pixelEsportato: (fx: number, fy: number) => {
        const url = canvas.toDataURL({ format: "png" });
        return new Promise<number[]>((resolve, reject) => {
          const i = new Image();
          i.onload = () => {
            const c2 = document.createElement("canvas");
            c2.width = i.naturalWidth;
            c2.height = i.naturalHeight;
            const x = c2.getContext("2d")!;
            x.drawImage(i, 0, 0);
            const d = x.getImageData(
              Math.round(i.naturalWidth * fx),
              Math.round(i.naturalHeight * fy),
              1,
              1,
            ).data;
            resolve([d[0], d[1], d[2], d[3]]);
          };
          i.onerror = () => reject(new Error("export illeggibile"));
          i.src = url;
        });
      },
    };
  }, [canvas]);

  if (process.env.NEXT_PUBLIC_E2E !== "true" && process.env.NODE_ENV !== "development") {
    return null;
  }

  const pulsante = "rounded-lg border px-3 py-2 text-[14px]";

  return (
    <div className="p-6">
      <h1 className="mb-4 text-[20px] font-semibold">Confronto prima/dopo — anteprima</h1>
      <div className="mb-4 flex flex-wrap gap-2">
        <button type="button" data-testid="op-sfondo" onClick={() => void opSfondo()} className={pulsante}>
          Rimuovi sfondo
        </button>
        <button type="button" data-testid="op-ingrandisci" onClick={() => void opIngrandisci()} className={pulsante}>
          Ingrandisci
        </button>
        <button type="button" data-testid="op-gomma" onClick={() => void opGomma()} className={pulsante}>
          Gomma magica
        </button>
        <button type="button" data-testid="op-filtro" onClick={() => void opFiltro()} className={pulsante}>
          Filtro
        </button>
        <button type="button" data-testid="op-fallita" onClick={() => void opFallita()} className={pulsante}>
          Operazione fallita
        </button>
        <button type="button" data-testid="prova-annulla" onClick={() => vai(-1)} className={pulsante}>
          Annulla
        </button>
        <button type="button" data-testid="prova-rifai" onClick={() => vai(1)} className={pulsante}>
          Rifai
        </button>
        <button type="button" data-testid="prova-ruota" onClick={ruota} className={pulsante}>
          Gira l&apos;immagine
        </button>
        <button type="button" data-testid="prova-specchia" onClick={specchia} className={pulsante}>
          Specchia
        </button>
      </div>
      <div className="relative inline-block border" data-testid="prova-tela">
        <canvas ref={ref} />
        <ConfrontoPrimaDopo canvas={canvas} />
      </div>
    </div>
  );
}
