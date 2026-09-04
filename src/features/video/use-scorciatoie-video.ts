"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LE SCORCIATOIE DA TASTIERA DELLO STUDIO VIDEO (voce 6, il pezzo fuori:
// «Control+Z non è collegato a niente» — lo scrive il commit 10f5895d da solo).
//
// ── LA FORMA ──
// Stampa dell'editor (`use-hotkeys.ts`): un ascoltatore `keydown` sulla
// finestra, vivo solo mentre lo Studio è montato. La DECISIONE però è una
// funzione PURA (`scorciatoiaVideo`): si prova in test:unit con eventi finti,
// senza jsdom e senza montare la pagina (le prove di hook di casa non esistono
// — arresto 2 della lettera evitato prendendo la strada del puro).
//
// ── IGNORA I CAMPI DI TESTO ──
// Un Control+Z dentro un input deve cancellare il carattere, non il montaggio:
// gli eventi nati in `input`, `textarea` o `[contenteditable]` non arrivano
// alle azioni. È il filtro che la lettera chiede e la controprova rompe.
//
// ── TRANCHE 0, E BASTA ──
// Ogni scorciatoia chiama una funzione che esiste già nel Studio (`doUndo`,
// `doRedo`, `play`/`stop`, `seek`): qui non si aggiunge comportamento, si
// aggiungono tasti. Il passo dei Fotogramma usa `seek` con 1/30 di secondo —
// il 30 è la risoluzione con cui lo Studio stesso esporta (riga 1439), non un
// numero inventato. Lo zoom animato NON è qui: limite dichiarato della voce 6.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect } from "react";

export type AzioneVideo =
  | "undo"
  | "redo"
  | "riproduci"
  | "avanti"
  | "indietro"
  | "nessuna";

export interface AzioniVideo {
  canUndo: boolean;
  doUndo: () => void;
  canRedo: boolean;
  doRedo: () => void;
  riproduciOPausa: () => void;
  /** Sposta il playhead di `secondi` (negativo = indietro). */
  passo: (secondi: number) => void;
}

export interface Segnali {
  tasto: string;
  ctrl: boolean;
  shift: boolean;
  /** Il tasto comando del Mac (⌘), accanto a Ctrl. */
  metaKey?: boolean;
  /** Vero se l'evento nasce in un input, textarea o contenuto editabile. */
  dentroCampo: boolean;
}

/** Il passo di UN fotogramma: 30 fps è la risoluzione di esportazione dello Studio. */
export const FOTOGRAMMA_SECONDI = 1 / 30;

/**
 * La decisione pura: che azione chiede questo tasto, o «nessuna».
 * Il campo di testo vince sempre: è la prima cosa controllata.
 */
export const scorciatoiaVideo = (
  segnali: Segnali,
  azioni: AzioniVideo,
): AzioneVideo => {
  if (segnali.dentroCampo) return "nessuna";
  const combinato = segnali.ctrl || segnali.metaKey === true;
  if (combinato && !segnali.shift && segnali.tasto.toLowerCase() === "z")
    return azioni.canUndo ? "undo" : "nessuna";
  if (
    (combinato && segnali.shift && segnali.tasto.toLowerCase() === "z") ||
    (combinato && segnali.tasto.toLowerCase() === "y")
  )
    return azioni.canRedo ? "redo" : "nessuna";
  if (combinato) return "nessuna";
  if (segnali.tasto === " ") return "riproduci";
  if (segnali.tasto === "ArrowRight") return "avanti";
  if (segnali.tasto === "ArrowLeft") return "indietro";
  return "nessuna";
};

/** Applica la decisione alle azioni, e dice se il tasto era nostro. */
export const eseguiScorciatoiaVideo = (
  segnali: Segnali,
  azioni: AzioniVideo,
): boolean => {
  const azione = scorciatoiaVideo(segnali, azioni);
  switch (azione) {
    case "undo":
      azioni.doUndo();
      return true;
    case "redo":
      azioni.doRedo();
      return true;
    case "riproduci":
      azioni.riproduciOPausa();
      return true;
    case "avanti":
      azioni.passo(FOTOGRAMMA_SECONDI);
      return true;
    case "indietro":
      azioni.passo(-FOTOGRAMMA_SECONDI);
      return true;
    default:
      return false;
  }
};

const dentroCampoDiTesto = (bersaglio: EventTarget | null): boolean => {
  if (!(bersaglio instanceof HTMLElement)) return false;
  const tag = bersaglio.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || bersaglio.isContentEditable;
};

/** Ascolta i tasti dello Studio, solo mentre è montato. */
export const useScorciatoieVideo = (azioni: AzioniVideo) => {
  useEffect(() => {
    const ricevi = (evento: KeyboardEvent) => {
      const gestita = eseguiScorciatoiaVideo(
        {
          tasto: evento.key,
          ctrl: evento.ctrlKey,
          shift: evento.shiftKey,
          dentroCampo: dentroCampoDiTesto(evento.target),
        },
        azioni,
      );
      if (gestita) evento.preventDefault();
    };
    window.addEventListener("keydown", ricevi);
    return () => window.removeEventListener("keydown", ricevi);
  });
};
