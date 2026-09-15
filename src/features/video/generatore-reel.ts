// ─────────────────────────────────────────────────────────────────────────────
// DALLO STORYBOARD AL MONTAGGIO (voce 4 — incarico 339).
//
// `regole-ritmo.ts` decide il ritmo; QUI le decisioni diventano i parametri
// che la timeline esistente sa leggere: per ogni scena una clip immagine con
// la sua transizione d'ingresso e i suoi keyframe d'inquadratura, per ogni
// scena di testo un testo che cade a tempo.
//
// ⚠️ PURE ANCHE QUESTE: qui non esiste né un `File` né un canvas. I byte dei
// fondi li dipinge la pagina (chi li crea è chi li possiede in IndexedDB); qui
// si decide SOLO che forma hanno clip, testi e movimenti.
//
// Il movimento di una scena è il Ken Burns della casa: l'inquadratura parte
// PIENA e si stringe a `ZOOM_FINALE` (o il contrario), con il rapporto del
// ritaglio sempre uguale a quello del fotogramma 9:16 — un ritaglio di
// proporzione diversa deformerebbe l'immagine, e la deformazione non era nella
// richiesta di nessuno.
// ─────────────────────────────────────────────────────────────────────────────
import type { KeyframeInquadratura } from "./keyframe";
import type { Inquadratura } from "./inquadratura";
import {
  DISSOLVENZA,
  ZOOM_FINALE,
  tempiScene,
  type StoryboardReel,
} from "./regole-ritmo";

/** Il fotogramma del reel: 9 di larghezza, 16 di altezza. */
export const RAPPORTO_REEL = 9 / 16;

export interface ClipReel {
  /** Il nome che la clip porta sulla timeline. */
  nome: string;
  durata: number;
  /** La transizione che ENTRA in questa clip (sulla prima non ha effetto). */
  transition: { tipo: "dissolvenza"; durata: number };
  keyframes: KeyframeInquadratura[];
  /** I due colori del gradiente da dipingere (null = la scena è una foto). */
  fondo: { da: string; a: string } | null;
  /** Il testo della scena, se ne ha uno. */
  testo: string | null;
}

export interface OverlayReel {
  testo: string;
  /** Secondi sul montaggio: gli stessi che `tempiScene` ha già calcolato. */
  start: number;
  end: number;
}

/**
 * Il ritaglio 9:16 più largo che sta dentro una sorgente di rapporto `r`
 * (larghezza/altezza della sorgente), pieno e stretto: i due keyframe del
 * movimento.
 *
 * La proporzione è la legge, non una preferenza: il ritaglio renderizzato a
 * fotogramma 9:16 deve avere ESATTAMENTE quel rapporto, o l'immagine esce
 * stirata. Per questo il lato limitante comanda: su una foto orizzontale è la
 * larghezza a stringersi, su una verticale l'altezza.
 *
 * VOCE 22-t1: la legge ora è generalizzata in `ritaglioPer` (qualunque
 * cornice); questa resta la sua forma 9:16, perché il reel non deve cambiare
 * di un pixel.
 */
export const ritaglioReel = (rapportoSorgente: number): Inquadratura =>
  ritaglioPer(rapportoSorgente, 9 / 16);

/**
 * VOCE 22-t1 — la stessa legge, per QUALUNQUE cornice: il ritaglio pieno e
 * centrato di rapporto `rapportoCornice` che sta dentro una sorgente di
 * rapporto `rapportoSorgente`. Il lato limitante comanda (sorgente più larga
 * della cornice → si stringe la larghezza; più stretta → l'altezza), quindi
 * il render a quel fotogramma non stira mai. Niente secondo Ken Burns: è il
 * calcolo del reel con la cornice come parametro.
 */
export const ritaglioPer = (
  rapportoSorgente: number,
  rapportoCornice: number,
): Inquadratura => {
  const r = rapportoSorgente > 0 ? rapportoSorgente : 1;
  const c = rapportoCornice > 0 ? rapportoCornice : 9 / 16;
  return r > c
    ? { x: (1 - c / r) / 2, y: 0, w: c / r, h: 1 }
    : { x: 0, y: (1 - r / c) / 2, w: 1, h: r / c };
};

/** I due keyframe del movimento, sul tempo LOCALE della clip. */
export const keyframesReel = (
  movimento: "zoom-out" | "zoom-in" | "pan",
  durata: number,
  rapportoSorgente: number,
  // VOCE 22-t1: la cornice del progetto (9:16 per il reel, com'era — la
  // mancanza del parametro non cambia nulla di ciò che esisteva).
  rapportoCornice = 9 / 16,
): KeyframeInquadratura[] => {
  const piena = ritaglioPer(rapportoSorgente, rapportoCornice);
  const stretta: Inquadratura = {
    x: piena.x + (piena.w * (1 - ZOOM_FINALE)) / 2,
    y: piena.y + (piena.h * (1 - ZOOM_FINALE)) / 2,
    w: piena.w * ZOOM_FINALE,
    h: piena.h * ZOOM_FINALE,
  };
  const panDa: Inquadratura = { ...piena, x: 0 };
  const panA: Inquadratura = { ...piena, x: 1 - piena.w };

  switch (movimento) {
    case "zoom-out":
      return [
        { t: 0, v: stretta, easing: "morbido" },
        { t: durata, v: piena, easing: "morbido" },
      ];
    case "zoom-in":
      return [
        { t: 0, v: piena, easing: "morbido" },
        { t: durata, v: stretta, easing: "morbido" },
      ];
    case "pan":
      return [
        { t: 0, v: panDa, easing: "morbido" },
        { t: durata, v: panA, easing: "morbido" },
      ];
  }
};

/**
 * VOCE 22, tranche 1 (LETTERA-408) — IL PERCORSO FOTO→CLIP: da UNA foto e
 * dalla cornice d'uscita del progetto, i keyframe del reel per la sua clip
 * immagine. È l'unico pezzo che l'azione «Anima» nello Studio Video chiama:
 * il movimento è QUELLO del reel (nessun secondo Ken Burns), il ritaglio
 * segue la cornice (il lato limitante comanda, niente stirature), l'easing
 * è il morbido di casa. Puro e senza rete: il costo è zero per costruzione.
 */
export const animaFotoClip = (
  movimento: "zoom-in" | "pan",
  durata: number,
  rapportoSorgente: number,
  rapportoCornice: number,
): KeyframeInquadratura[] =>
  keyframesReel(movimento, Math.max(0.2, durata), rapportoSorgente, rapportoCornice);

/** Le clip del montaggio, nell'ordine dello storyboard. `rapportiSorgente`
 *  sono i rapporti larghezza/altezza delle sorgenti (i fondi generati dalla
 *  pagina nascono già 9:16: rapporto RAPPORTO_REEL — si passano da fuori, così
 *  la regola resta pura e misurabile anche su foto vere di qualunque forma). */
export const clipReelDa = (
  sb: StoryboardReel,
  rapportiSorgente: number[],
): ClipReel[] =>
  sb.scene.map((scena, i) => ({
    nome: scena.testo ? `Reel — ${scena.testo.slice(0, 40)}` : `Reel — foto ${i + 1}`,
    durata: scena.durata,
    transition: { tipo: "dissolvenza", durata: DISSOLVENZA },
    keyframes: keyframesReel(
      scena.movimento,
      scena.durata,
      rapportiSorgente[i] ?? RAPPORTO_REEL,
    ),
    fondo: scena.fondo,
    testo: scena.testo,
  }));

/** I testi a tempo: uno per scena che ne ha, dal via della scena al suo stop.
 *  Posizione e stile NON sono qui: sono scelte dell'interfaccia (che usa i
 *  valori predefiniti del documento), qui si decide solo QUANDO. */
export const overlayReelDa = (sb: StoryboardReel): OverlayReel[] => {
  const tempi = tempiScene(sb);
  return sb.scene
    .filter((scena) => scena.testo)
    .map((scena) => {
      const t = tempi[scena.indice];
      return {
        testo: scena.testo as string,
        start: t?.start ?? 0,
        end: t?.end ?? scena.durata,
      };
    });
};
