// ─────────────────────────────────────────────────────────────────────────────
// ADESIVI ANIMATI (#140) — collezione con provenienza e preset di movimento.
//
// ── DA DOVE VENGONO ──
// Nessun asset nuovo importato: la voce 140 impone che i formati esterni
// entrino solo dopo verifica commerciale. Questa collezione riusa gli sticker
// vettoriali MIT di Vijay Verma (public/stickers/LICENSE.md, verificata il
// 16/7/2026) e le icone MIT del catalogo react-icons (vedi
// src/features/editor/utils/icone-licenze.ts per la provenienza per-famiglia).
// L'animazione è UN PRESET del modello temporale del documento
// (src/features/editor/utils/animation.ts), non un file Lottie: lo stesso
// SVG nasce Fermo, Pulsa, Fluttua o Oscilla — mai fuso dentro il file.
//
// ── COME SI MOSTRA LA PROVENIENZA ──
// Ogni voce porta la sua licenza (token SPDX esatto), la sorgente e l'URL di
// verifica. Quando la licenza chiede attribuzione, il testo viaggia con
// l'export (stessa onestà di icone-licenze.ts). La collezione è filtrata a
// monte: solo licenze libere per uso commerciale (MIT, CC0, CC-BY).
// ─────────────────────────────────────────────────────────────────────────────

import type { LoopKind } from "@/features/editor/utils/animation";
import {
  PROVENIENZA_STICKER,
  type StickerCategory,
  type StickerLicense,
} from "@/features/editor/data/stickers";

/** Preset di animazione del documento applicato all'adesivo. */
export interface AdesivoAnimatoPreset {
  loop: LoopKind;
  /** Durata del ciclo in secondi. */
  duration: number;
  /** Velocità di riproduzione (1 = normale). */
  speed: number;
}

export interface AdesivoAnimato {
  /** Id stabile (es. "anim-firework"). */
  id: string;
  /** Etichetta cercabile. */
  label: string;
  /** Parole chiave per la ricerca. */
  keywords: string[];
  /** Categoria di appartenenza (per il filtro). */
  category: StickerCategory;
  /** File sorgente (SVG MIT esistente, caricato come per gli sticker). */
  file: string;
  /** Sorgente di provenienza (percorso asset o prefisso icona react-icons). */
  src: string;
  /** Preset di animazione consigliato. */
  preset: AdesivoAnimatoPreset;
  /**
   * VOCE 140, tranche 5 (253): l'id del `<g>` dentro l'SVG che si muove DA
   * SOLO nel preset (il resto dell'adesivo sta fermo). Assente = tutto
   * l'adesivo si anima, com'è oggi. D2: l'id è un dato scelto a occhio sul
   * file — per il firework, il raggio più alto della scoppio.
   */
  gruppoAnimato?: string;
  /** Licenza e origine — sempre presente, sempre leggibile. */
  license: StickerLicense;
}

// ── LA LICENZA DEGLI STICKER MIT (Vijay Verma) ──────────────────────────────
const MIT_VIJAY_VERMA: StickerLicense = PROVENIENZA_STICKER;

/**
 * La collezione. Ogni voce riusa UN file già in `public/stickers/` (MIT) e gli
 * associa un preset: il documento lo anima con loop senza duplicare l'asset.
 * Le etichette rispecchiano quelle di stickers.ts — sono gli stessi file,
 * quindi i nomi mostrati all'utente non devono sorprendere.
 */
/**
 * La guardia della provenienza (incarico 63): un adesivo senza licenza
 * completa (SPDX, sorgente, URL) NON entra nella libreria, anche se qualcuno
 * lo aggiunge al catalogo per errore. Pura: la prova la esercita con una voce
 * difettosa finta senza toccare il catalogo vero.
 */
export const adesiviConProvenienza = (
  voci: readonly AdesivoAnimato[] = ADESIVI_ANIMATI,
): AdesivoAnimato[] =>
  voci.filter(
    (a) =>
      a.license.spdx.trim().length > 0 &&
      a.license.source.trim().length > 0 &&
      a.license.url.trim().length > 0,
  );

export const ADESIVI_ANIMATI: AdesivoAnimato[] = [
  {
    id: "anim-firework",
    label: "Fuochi d'artificio",
    keywords: ["fuoco", "festa", "pulsa", "brillante"],
    category: "animati",
    file: "day35-firework.svg",
    src: "/stickers/day35-firework.svg",
    preset: { loop: "pulsa", duration: 1.1, speed: 1 },
    // D2: l'id scelto a occhio sui 18 candidati. I gruppi con id del file
    // sono tutti raggi della scoppio (un `<path>` ciascuno, attorno al centro
    // 500,320): XMLID_22_ è il raggio PIÙ ALTO (y≈305) — farlo pulsare legge
    // come uno sfarfallio sulla punta della scoppio, razzo e raggi fermi.
    gruppoAnimato: "XMLID_22_",
    license: MIT_VIJAY_VERMA,
  },
  {
    id: "anim-rainbow",
    label: "Arcobaleno",
    keywords: ["arcobaleno", "colori", "ondeggia", "natura"],
    category: "animati",
    file: "day26-rainbow.svg",
    src: "/stickers/day26-rainbow.svg",
    preset: { loop: "ondeggia", duration: 2.2, speed: 1 },
    license: MIT_VIJAY_VERMA,
  },
  {
    id: "anim-cat",
    label: "Gatto felice",
    keywords: ["gatto", "animale", "ondeggia", "pet"],
    category: "animati",
    file: "day68-happy-cat.svg",
    src: "/stickers/day68-happy-cat.svg",
    preset: { loop: "ondeggia", duration: 2.4, speed: 1 },
    license: MIT_VIJAY_VERMA,
  },
  {
    id: "anim-ice-cream",
    label: "Gelato",
    keywords: ["gelato", "cibo", "pulsa", "dolce"],
    category: "animati",
    file: "day81-ice-cream.svg",
    src: "/stickers/day81-ice-cream.svg",
    preset: { loop: "pulsa", duration: 1.6, speed: 1 },
    license: MIT_VIJAY_VERMA,
  },
  {
    id: "anim-gift",
    label: "Regalo di Natale",
    keywords: ["natale", "regalo", "pulsa", "festa"],
    category: "animati",
    file: "day89-christmas-gift.svg",
    src: "/stickers/day89-christmas-gift.svg",
    preset: { loop: "pulsa", duration: 1.4, speed: 1 },
    license: MIT_VIJAY_VERMA,
  },
];


// ─────────────────────────────────────────────────────────────────────────────
// MATRICE EXPORT (#140) — dice PRIMA quali uscite conservano il movimento.
//
// Video e GIF conservano il loop; SVG/PNG/PDF la congelano. Le pause con
// «riduci movimento» attivo ricadono sul fallback statico (lo stesso SVG del
// primo fotogramma), mai su un'animazione forzata.
// (Voce 140, quarta tranche — incarico 208: la matrice esce dal file di prova
// e diventa dato di casa, leggibile dal pannello Sticker.)
// ─────────────────────────────────────────────────────────────────────────────

export interface RigaMatriceExport {
  video: boolean;
  gif: boolean;
  pdf: boolean;
  staticFallback: boolean;
}

export const EXPORT_CON_MOVIMENTO = new Set(["video", "gif"]);

/** Le uscite raster/documento dove l'adesivo esce FERMO (senza `gif`, che muove). */
// il `psd` c'è nel pannello Scarica (scarica-fmt-psd) e viene coperto:
// l'adesivo animato in PSD esce fermo, come negli altri raster/documenti.
export const EXPORT_FERMI = ["png", "jpg", "webp", "svg", "pdf", "psd", "pptx"] as const;

export function matriceExport(voci: AdesivoAnimato[]): Record<string, RigaMatriceExport> {
  const out: Record<string, RigaMatriceExport> = {};
  for (const a of voci) {
    out[a.id] = {
      video: true,
      gif: true,
      pdf: false,
      staticFallback: a.preset.loop !== "nessuno",
    };
  }
  return out;
}
