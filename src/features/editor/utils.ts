import { fabric } from "fabric";
import { bloccaInDemo } from "@/features/editor/utils/demo-blocco";

// Tipo RGB strutturale locale, equivalente a react-color RGBColor ({ a?, r, g, b }).
// rgbaObjectToString vive nel grafo INIZIALE dell editor: un import type dal pacchetto
// react-color, pur cancellato a runtime, terrebbe react-color come dipendenza
// nominata di utils e lo riporterebbe nel grafo dei moduli iniziali. Per gli usi
// di questa funzione (.r/.g/.b/.a) i due tipi sono strutturalmente identici.
type RGBColor = { r: number; g: number; b: number; a?: number };

export function transformText(objects: any) {
  if (!objects) return;

  objects.forEach((item: any) => {
    if (item.objects) {
      transformText(item.objects);
    } else {
      item.type === "text" && (item.type === "textbox");
    }
  });
};

// Il nome del file scaricato è quello del progetto (come fa Canva), non un
// ID a caso: un dettaglio piccolo ma è quello che si vede per primo dopo
// il download. Se il nome è vuoto o il progetto non ha un nome, si torna
// a un ID univoco così il file ha comunque un nome valido.
export function sanitizeFilename(name: string | undefined | null): string {
  const cleaned = (name ?? "").replace(/[\\/:*?"<>|]/g, "").trim();
  return cleaned || crypto.randomUUID();
};

// I data: URI per lo scarico hanno un difetto noto dei browser: con nomi
// file non-ASCII (accenti italiani compresi: "Società", "Città"…) Chrome a
// volte ignora il download attribute e salva un generico "download" senza
// estensione. Un url oggetto da Blob è molto più affidabile — stesso
// principio dietro FileSaver.js — quindi si converte il data: URI in Blob
// prima di scaricare, con il vecchio comportamento come rete di sicurezza.
const dataUrlToBlob = (dataUrl: string): Blob => {
  const commaIndex = dataUrl.indexOf(",");
  const header = dataUrl.slice(0, commaIndex);
  const body = dataUrl.slice(commaIndex + 1);
  const mime = header.match(/data:([^;]+)/)?.[1] ?? "application/octet-stream";

  if (header.includes("base64")) {
    const binary = atob(body);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }
  return new Blob([decodeURIComponent(body)], { type: mime });
};

/**
 * Scarica un file. Torna `false` se il divieto della demo l'ha fermato.
 *
 * ── ⚠️ PERCHÉ TORNA UN VALORE, E NON È DECORAZIONE ──
 * Chi scarica **registra** subito dopo: `logClientActivity("export.png")` e
 * `trackExport(...)`, cioè una POST verso `/api/activity`. Con una funzione
 * che non dice niente, un export bloccato lasciava comunque partire quella
 * richiesta: zero file prodotti e una riga «esportato PNG» nel registro —
 * un evento inventato, per giunta dalla superficie che deve dimostrare di
 * non mandare niente. Chi chiama guarda l'esito prima di raccontare.
 */
export function downloadFile(
  file: string,
  type: string,
  filename?: string,
): boolean {
  // ── ⚠️ L'IMBUTO DELLA VOCE 105 ────────────────────────────────────────
  // PNG, PNG trasparente, JPG, WebP, SVG, il JSON del foglio e la copia di
  // soccorso dell'uscita passano tutti di qui. In demo nessuno di loro
  // produce un file: il divieto sta sotto le funzioni, non sopra i
  // pulsanti, quindi vale anche per la via che qualcuno aprira' domani
  // senza sapere che la demo esiste.
  // ⚠️ PDF e PPTX NON passano di qui — jsPDF e pptxgenjs scrivono il file
  // da soli — e per quelli il rifiuto sta in `editor-export-bridge.ts`.
  if (bloccaInDemo("esporta")) return false;
  const name = `${sanitizeFilename(filename)}.${type}`;
  const anchorElement = document.createElement("a");

  if (file.startsWith("data:")) {
    try {
      const url = URL.createObjectURL(dataUrlToBlob(file));
      anchorElement.href = url;
      anchorElement.download = name;
      document.body.appendChild(anchorElement);
      anchorElement.click();
      anchorElement.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      return true;
    } catch {
      // se qualcosa va storto nella conversione, si torna al data: URI
      // diretto — meglio un nome file un po' meno affidabile che nessun file
    }
  }

  anchorElement.href = file;
  anchorElement.download = name;
  document.body.appendChild(anchorElement);
  anchorElement.click();
  anchorElement.remove();
  return true;
};

export function isTextType(type: string | undefined) {
  return type === "text" || type === "i-text" || type === "textbox";
};

export function rgbaObjectToString(rgba: RGBColor | "transparent") {
  if (rgba === "transparent") {
    return `rgba(0,0,0,0)`;
  }

  const alpha = rgba.a === undefined ? 1 : rgba.a;

  return `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${alpha})`;
};

export const createFilter = (value: string) => {
  let effect;

  switch (value) {
    case "greyscale":
      effect = new fabric.Image.filters.Grayscale();
      break;
    case "polaroid":
      // @ts-expect-error
      effect = new fabric.Image.filters.Polaroid();
      break;
    case "sepia":
      effect = new fabric.Image.filters.Sepia();
      break;
    case "kodachrome":
      // @ts-expect-error
      effect = new fabric.Image.filters.Kodachrome();
      break;
    case "contrast":
      effect = new fabric.Image.filters.Contrast({ contrast: 0.3 });
      break;
    case "brightness":
      effect = new fabric.Image.filters.Brightness({ brightness: 0.8 });
      break;
    case "brownie":
      // @ts-expect-error
      effect = new fabric.Image.filters.Brownie();
      break;
    case "vintage":
      // @ts-expect-error
      effect = new fabric.Image.filters.Vintage();
      break;
    case "technicolor":
      // @ts-expect-error
      effect = new fabric.Image.filters.Technicolor();
      break;
    case "pixelate":
      effect = new fabric.Image.filters.Pixelate();
      break;
    case "invert":
      effect = new fabric.Image.filters.Invert();
      break;
    case "blur":
      effect = new fabric.Image.filters.Blur();
      break;
    case "sharpen":
      effect = new fabric.Image.filters.Convolute({
        matrix: [0, -1, 0, -1, 5, -1, 0, -1, 0],
      });
      break;
    case "emboss":
      effect = new fabric.Image.filters.Convolute({
        matrix: [1, 1, 1, 1, 0.7, -1, -1, -1, -1],
      });
      break;
    case "removecolor":
      // @ts-expect-error
      effect = new fabric.Image.filters.RemoveColor({
        threshold: 0.2,
        distance: 0.5
      });
      break;
    case "blacknwhite":
      // @ts-expect-error
      effect = new fabric.Image.filters.BlackWhite();
      break;
    case "vibrance":
      // @ts-expect-error
      effect = new fabric.Image.filters.Vibrance({ 
        vibrance: 1,
      });
      break;
    case "blendcolor":
      effect = new fabric.Image.filters.BlendColor({ 
        color: "#00ff00",
        mode: "multiply",
      });
      break;
    case "huerotate":
      effect = new fabric.Image.filters.HueRotation({ 
        rotation: 0.5,
      });
      break;
    case "resize":
      effect = new fabric.Image.filters.Resize();
      break;
    case "gamma":
      // @ts-expect-error
      effect = new fabric.Image.filters.Gamma({
        gamma: [1, 0.5, 2.1]
      });
      break;
    case "saturation":
      effect = new fabric.Image.filters.Saturation({
        saturation: 0.7,
      });
      break;
    // Duotone (#66): bianco/nero + tinta colore — palette Immaginia
    case "duotone-viola":
      return [
        new fabric.Image.filters.Grayscale(),
        new fabric.Image.filters.BlendColor({ color: "#7C3AED", mode: "tint", alpha: 0.75 }),
      ];
    case "duotone-fucsia":
      return [
        new fabric.Image.filters.Grayscale(),
        new fabric.Image.filters.BlendColor({ color: "#C026D3", mode: "tint", alpha: 0.75 }),
      ];
    case "duotone-oro":
      return [
        new fabric.Image.filters.Grayscale(),
        new fabric.Image.filters.BlendColor({ color: "#FFB13D", mode: "tint", alpha: 0.8 }),
      ];
    // VOCE 112-t1: «Ritratto morbido» — blur leggero + calore. Il ritocco
    // dolce che NON finge di capire la pelle (la maschera pelle è la tranche
    // 2, strada locale): qui la resa è un fiatone caldo e i contorni che
    // si addolciscono.
    case "ritratto-morbido":
      return [
        new fabric.Image.filters.Blur({ blur: 0.12 }),
        new fabric.Image.filters.HueRotation({ rotation: -0.06 }),
        new fabric.Image.filters.BlendColor({ color: "#FFA864", mode: "tint", alpha: 0.18 }),
      ];
    default:
      effect = null;
      return;
  };

  return effect;
};
