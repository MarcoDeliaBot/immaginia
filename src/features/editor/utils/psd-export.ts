import type { fabric } from "fabric";

import { downloadFile, sanitizeFilename } from "@/features/editor/utils";

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT PSD A LIVELLI (voce 240) — ag-psd (MIT), import() pigro: il modulo
// pesa solo quando qualcuno esporta davvero.
//
// ── LA MAPPA DEGLI OGGETTI ──
// · testo → LIVELLO DI TESTO PSD (modificabile in Photoshop se il font è
//   installato lì; altrimenti il testo si vede col sostituto — è il meglio
//   che il formato permetta);
// · immagine → livello raster col contenuto disegnato alla misura sul foglio;
// · forma/gruppo → livello raster renderizzato da fabric (`toCanvasElement`).
//   ⚠️ I GRUPPI diventano un livello raster SINGOLO: le trasformazioni dei
//   figli (centri, rotazioni, skew) non hanno una traduzione 1:1 nei livelli
//   PSD, e un mapping a mano would inventare posizioni. Il PROMESSO è che il
//   PSD sia IDENTICO a ciò che si vede — non che ogni rettangolo resti
//   editabile in Photoshop.
// ─────────────────────────────────────────────────────────────────────────────

type OggettoPsd = Record<string, any>;

/** Il colore fabric (#hex / rgba()) nel formato che ag-psd vuole. */
const coloreAgPsd = (valore: unknown): { r: number; g: number; b: number; a: number } => {
  const difetto = { r: 0, g: 0, b: 0, a: 255 };
  if (typeof valore !== "string") return difetto;
  const v = valore.trim();
  const rgba = v.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?\s*\)/i);
  if (rgba) {
    return {
      r: Number(rgba[1]),
      g: Number(rgba[2]),
      b: Number(rgba[3]),
      a: Math.round((rgba[4] === undefined ? 1 : Number(rgba[4])) * 255),
    };
  }
  const hex = v.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const h = hex[1];
    const pieno = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
    return {
      r: parseInt(pieno.slice(0, 2), 16),
      g: parseInt(pieno.slice(2, 4), 16),
      b: parseInt(pieno.slice(4, 6), 16),
      a: 255,
    };
  }
  return difetto;
};

const bordi = (obj: OggettoPsd) => {
  const top = Math.round(obj.top ?? 0);
  const left = Math.round(obj.left ?? 0);
  const h = Math.max(2, Math.round(obj.getScaledHeight?.() ?? 2));
  const w = Math.max(2, Math.round(obj.getScaledWidth?.() ?? 2));
  return { top, left, bottom: top + h, right: left + w };
};

/** Il livello di TESTO: modificabile in Photoshop se il font c'è. */
const livelloTesto = (obj: OggettoPsd) => {
  const b = bordi(obj);
  const size = Math.max(4, Math.round((obj.fontSize ?? 24) * (obj.scaleY ?? 1)));
  const baseline = b.top + Math.round(size * 1.0);
  return {
    name: String(obj.text ?? "").slice(0, 40) || "testo",
    top: b.top,
    left: b.left,
    bottom: b.bottom,
    right: b.right,
    opacity: (obj.opacity ?? 1) * 255,
    text: {
      textContent: String(obj.text ?? ""),
      transform: [1, 0, 0, 1, b.left, baseline],
      style: {
        font: { name: String(obj.fontFamily ?? "Arial") },
        fontSize: size,
        fillColor: coloreAgPsd(obj.fill),
      },
    },
  };
};

/** Il livello RASTER: il contenuto dell'oggetto disegnato su una tela sua. */
const livelloRaster = (obj: OggettoPsd, nome: string) => {
  const b = bordi(obj);
  const elemento = (obj as any).toCanvasElement
    ? (obj as any).toCanvasElement()
    : (() => {
        const c = document.createElement("canvas");
        c.width = b.right - b.left;
        c.height = b.bottom - b.top;
        return c;
      })();
  return {
    name: nome,
    top: b.top,
    left: b.left,
    bottom: b.top + elemento.height,
    right: b.left + elemento.width,
    canvas: elemento,
  };
};

/** L'immagine: si scarica il src (data URL o percorso nostro) e si disegna. */
const livelloImmagine = (obj: OggettoPsd): Promise<Record<string, unknown>> =>
  new Promise((resolve) => {
    const b = bordi(obj);
    const tela = document.createElement("canvas");
    tela.width = b.right - b.left;
    tela.height = b.bottom - b.top;
    const ctx = tela.getContext("2d");
    const finisci = () =>
      resolve({
        name: "immagine",
        top: b.top,
        left: b.left,
        bottom: tela.height > 0 ? b.top + tela.height : b.top + 2,
        right: tela.width > 0 ? b.left + tela.width : b.left + 2,
        canvas: tela,
      });
    const src = typeof obj.src === "string" ? obj.src : "";
    if (!src || !ctx) {
      finisci();
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        ctx.drawImage(
          img,
          obj.cropX ?? 0,
          obj.cropY ?? 0,
          (obj.width ?? img.width) * 1,
          (obj.height ?? img.height) * 1,
          0,
          0,
          tela.width,
          tela.height,
        );
      } catch {}
      finisci();
    };
    img.onerror = () => finisci();
    img.src = src;
  });

const livelloDa = async (obj: OggettoPsd): Promise<Record<string, unknown>> => {
  const tipo = String(obj.type ?? "");
  if (tipo === "textbox" || tipo === "text" || tipo === "i-text") return livelloTesto(obj);
  if (tipo === "image") return livelloImmagine(obj);
  return livelloRaster(obj, tipo || "oggetto");
};

const bufferAdDataUrl = (buffer: ArrayBuffer): Promise<string> =>
  new Promise((resolve, reject) => {
    const lettore = new FileReader();
    lettore.onload = () => resolve(String(lettore.result));
    lettore.onerror = () => reject(new Error("lettura-fallita"));
    lettore.readAsDataURL(new Blob([buffer], { type: "image/vnd.adobe.photoshop" }));
  });

/**
 * Esporta il foglio come PSD a livelli e lo fa scaricare da `downloadFile`
 * (il funnello unico dell'editor — mai un `<a>` scritto a mano).
 */
export const esportaPsd = async (
  canvas: fabric.Canvas,
  workspace: fabric.Object | undefined,
  nome = "progetto",
): Promise<void> => {
  const { writePsd } = await import("ag-psd");
  const width = Math.round(workspace?.width ?? canvas.getWidth());
  const height = Math.round(workspace?.height ?? canvas.getHeight());

  const visibili = canvas.getObjects().filter((o) => {
    const custom = o as OggettoPsd;
    if (o.name === "clip" || o.name === "note") return false;
    if (o.visible === false) return false;
    if (custom.showInExport === false) return false;
    return true;
  });

  const children: Record<string, unknown>[] = [];
  for (const obj of visibili) {
    children.push(await livelloDa(obj as OggettoPsd));
  }

  const psd = {
    width,
    height,
    channels: 4,
    bitsPerChannel: 8,
    colorMode: 3,
    children,
  };
  const buffer = writePsd(psd as any, { generateThumbnail: false }) as ArrayBuffer;
  const dataUrl = await bufferAdDataUrl(buffer);
  downloadFile(dataUrl, "psd", `${sanitizeFilename(nome)}-psd`);
};
