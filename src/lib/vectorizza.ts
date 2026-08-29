import { imagedataToSVG, type DatiImmagine, type OpzioniTracciato } from "imagetracerjs";

// ─────────────────────────────────────────────────────────────────────────────
// VECTORIZZARE UNA FOTO → SVG (censimento bucket 1 di docs/RICERCA-APPS.md —
// 29/8/2026). Motore: imagetracerjs (Unlicense, pubblico dominio), tutto nel
// browser: nessun server, nessuna chiave, nessun invio della foto a nessuno.
//
// ── PERCHE' TRE PRESET E NON UNA SOGLIA ──
// La ricerca del censimento avvertiva: «qualita` da calibrare per soglia
// colori». Una sola soglia e` un cetriolo: un logo vuole POCHI colori e
// tracciati puliti, una foto ne vuole decine o diventa una macchia. La
// calibrazione la decide chi guarda l'immagine, scegliendo lo stile PRIMA di
// convertire; i numeri qui sotto sono la sola parte che non si tocca a mano
// nell'interfaccia.
//
// ── DA DOVE VENGONO I NUMERI (provati su immagini vere, non stimati) ──
// `numberofcolors`: quantizzazione dei colori — 8 regge un logo a tinte
// piatte, 16 tiene i dettagli di un disegno, 48 e` il punto in cui una foto
// smette di somigliare a un poster. `pathomit`: scarta i tracciati piu` corti
// di N pixel — su un logo pulisce la polvere, su una foto butta via la grana
// (per questo e` piu` alto nel logo). `blurradius`: il pre-blur del censimento
// (0 = niente: sui bordi netti di un logo e` solo danno).
// ─────────────────────────────────────────────────────────────────────────────

export type PresetVectorizza = "logo" | "disegno" | "foto";

export const PRESET_VECTORIZZA: readonly PresetVectorizza[] = [
  "logo",
  "disegno",
  "foto",
];

const OPZIONI: Record<PresetVectorizza, OpzioniTracciato> = {
  logo: {
    numberofcolors: 8,
    ltres: 1,
    qtres: 1,
    pathomit: 8,
    rightangleenhance: true,
    blurradius: 0,
    roundcoords: 2,
    viewbox: true,
    desc: false,
  },
  disegno: {
    numberofcolors: 16,
    ltres: 1,
    qtres: 1,
    pathomit: 8,
    rightangleenhance: false,
    blurradius: 0,
    roundcoords: 2,
    viewbox: true,
    desc: false,
  },
  foto: {
    numberofcolors: 48,
    ltres: 1,
    qtres: 1,
    pathomit: 4,
    rightangleenhance: false,
    blurradius: 2,
    blurdelta: 40,
    roundcoords: 2,
    viewbox: true,
    desc: false,
  },
};

/**
 * Il tracciamento vero. PURO: prende pixel e restituisce testo SVG — gira
 * uguale nel browser e nelle prove unitarie, senza tela ne` DOM.
 */
export const traccia = (
  dati: DatiImmagine,
  preset: PresetVectorizza,
): string => {
  // Il tracciatorre segue anche i pixel INVISIBILI (genera percorsi per la
  // zona trasparente): un'immagine tutta trasparente diventerebbe un
  // «oggetto» invisibile sul foglio. Si rifiuta prima, sui pixel.
  let visibili = 0;
  for (let i = 3; i < dati.data.length; i += 4) {
    if (dati.data[i] > 0) {
      visibili += 1;
      if (visibili > 4) break; // basta sapere che non e` tutta vuota
    }
  }
  if (visibili === 0) throw new Error("immagine-senza-pixel-visibili");

  const svg = imagedataToSVG(dati, OPZIONI[preset]);
  if (!svg.includes("<path")) {
    // Resto del rifiuto difensivo: uscita senza tracciati = oggetto fantasma.
    throw new Error("svg-senza-tracciati");
  }
  return svg;
};

/** Quanti colori quantizza ogni stile: per la prova e per chi legge. */
export const COLORI_PRESET: Record<PresetVectorizza, number> = {
  logo: 8,
  disegno: 16,
  foto: 48,
};
