// ─────────────────────────────────────────────────────────────────────────────
// DA UN FILTRO FABRIC AL SUO DESCRITTORE (voce 95).
//
// Gira sul thread principale, dove le istanze filtro di Fabric esistono. Legge
// i loro PARAMETRI VERI — le matrici Sepia/Brownie SONO le costanti di Fabric,
// non una copia — e li impacchetta in un oggetto serializzabile che il worker
// applica con la stessa aritmetica (`filtri-kernel.ts`). Cosi' l'equivalenza
// non dipende dal ricopiare bene i numeri: sono gli stessi numeri.
//
// ⚠️ SI SALTANO SOLO I FILTRI NEUTRI, esattamente come fa Fabric prima del
// backend (`filters.filter(f => !f.isNeutralState())`): stessa catena, stesso
// ordine.
//
// ⚠️ UN FILTRO NON-NEUTRO CHE NON SAPPIAMO DESCRIVERE **SOLLEVA**, non si salta.
// Saltarlo darebbe un risultato DIVERSO da Fabric — senza quel filtro — e in
// silenzio: la bugia peggiore, perche' l'immagine sarebbe sbagliata e nessuno
// lo direbbe. Chi chiama trasforma l'eccezione in uno stato di ERRORE con
// «Riprova» (mai un ripiego muto). Vale anche per `Resize` con una scala != 1,
// che nessun preset produce ma che, se comparisse, non va indovinato.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import type { FxType } from "@/features/editor/utils/fx-core";
import { FX_CLASS_NAME } from "@/features/editor/utils/fx-filters";
import type { Descrittore } from "@/features/editor/utils/filtri-kernel";

// classe fabric (es. "ImmHalftone") → chiave fx ("halftone").
const CLASSE_A_FX = Object.fromEntries(
  Object.entries(FX_CLASS_NAME).map(([fx, cls]) => [cls, fx]),
) as Record<string, Exclude<FxType, "none">>;

// Tutte le sottoclassi di ColorMatrix condividono lo stesso `applyTo2d`: cambia
// solo la matrice, che leggiamo dall'istanza.
const TIPI_COLOR_MATRIX = new Set([
  "ColorMatrix", "Sepia", "Brownie", "Vintage", "Technicolor", "Kodachrome",
  "Polaroid", "BlackWhite",
]);

const sorgenteColore = (colore: string): [number, number, number] => {
  const s = new fabric.Color(colore).getSource();
  return [s[0], s[1], s[2]];
};

/**
 * Un solo filtro → descrittore. **Solleva** se il tipo non e' fra quelli che
 * sappiamo riprodurre byte per byte: chi chiama lo trasforma in uno stato di
 * errore, invece di installare un risultato che non e' quello di Fabric.
 */
export const descrittore = (f: any): Descrittore => {
  const t = f?.type as string | undefined;
  if (!t) throw new Error("filtro senza tipo");
  if (TIPI_COLOR_MATRIX.has(t)) {
    return { k: "colorMatrix", m: (f.matrix as number[]).slice(), colorsOnly: f.colorsOnly !== false };
  }
  switch (t) {
    case "Grayscale":
      return { k: "grayscale", mode: (f.mode ?? "average") };
    case "Invert":
      return { k: "invert" };
    case "Brightness":
      return { k: "brightness", brightness: f.brightness };
    case "Contrast":
      return { k: "contrast", contrast: f.contrast };
    case "Saturation":
      return { k: "saturation", saturation: f.saturation };
    case "Vibrance":
      return { k: "vibrance", vibrance: f.vibrance };
    case "Gamma":
      return { k: "gamma", gamma: [f.gamma[0], f.gamma[1], f.gamma[2]] };
    case "HueRotation":
      // ⚠️ La matrice si calcola dai `rotation`: la stessa cos/sin di Fabric,
      // eseguita da Fabric. Poi e' un ColorMatrix come gli altri.
      f.calculateMatrix();
      return { k: "colorMatrix", m: (f.matrix as number[]).slice(), colorsOnly: true };
    case "Convolute":
      return { k: "convolute", matrix: (f.matrix as number[]).slice(), opaque: !!f.opaque };
    case "Pixelate":
      return { k: "pixelate", blocksize: f.blocksize };
    case "RemoveColor":
      return { k: "removeColor", source: sorgenteColore(f.color ?? "#FFFFFF"), distance: f.distance };
    case "BlendColor":
      return { k: "blendColor", source: sorgenteColore(f.color), mode: f.mode, alpha: f.alpha ?? 1 };
    case "Blur":
      return { k: "blur", blur: f.blur };
    default:
      if (CLASSE_A_FX[t]) return { k: "fx", fx: CLASSE_A_FX[t], amount: f.amount ?? 5 };
      // ⚠️ Non-neutro e sconosciuto (es. `Resize` con scala != 1): non si
      // indovina e non si salta. Si solleva, e diventa uno stato di errore.
      throw new Error(`filtro non supportato fuori dal thread: ${t}`);
  }
};

/**
 * L'intera catena non-neutra di un'immagine, gia' in descrittori. Lo stesso
 * insieme che `image.applyFilters()` eseguirebbe, nello stesso ordine.
 *
 * ⚠️ Solleva se un filtro non-neutro non e' descrivibile: l'equivalenza non si
 * baratta con un risultato parziale silenzioso.
 */
export const descrittoriDa = (image: any): Descrittore[] => {
  const filtri: any[] = Array.isArray(image?.filters) ? image.filters : [];
  const out: Descrittore[] = [];
  for (const f of filtri) {
    if (!f) continue;
    let neutro = false;
    try {
      neutro = typeof f.isNeutralState === "function" && f.isNeutralState();
    } catch {
      // un `isNeutralState` che esplode non deve saltare il filtro: lo teniamo.
      neutro = false;
    }
    if (neutro) continue;
    out.push(descrittore(f)); // solleva su ignoto: e' il comportamento voluto
  }
  return out;
};
