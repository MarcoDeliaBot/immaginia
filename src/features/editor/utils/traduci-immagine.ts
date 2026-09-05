// ─────────────────────────────────────────────────────────────────────────────
// VOCE 156 — IL PONTE: OCR → traduzione → ricomposizione verificata.
//
// Gli ingranaggi esistevano tutti, ma non si toccavano:
//   1. `decomposeFlatImage` (magic-layers.ts, LA SOLA LETTURA QUI) legge le
//      scritte di un'immagine e rammenda lo sfondo senza di esse;
//   2. la rotta `/api/traduzione-immagine` traduce il quaderno di caselle in
//      UNA chiamata al gateway che l'app ha già (openrouter, voce 107);
//   3. `ricomponi` (il nucleo puro di voce-156) rimette il testo tradotto
//      nelle caselle — e la fedeltà si CONTROLLA: nomi, numeri e negazioni
//      che spariscono respingono la traduzione e tengono l'originale;
//   4. `replaceWithDecomposition` (editor-decompose.ts) applica tutto in UNA
//      transazione: sfondo ripulito + caselle di testo modificabili, un solo
//      annulla.
//
// Qui non c'è logica di traduzione né di fedeltà: solo il cablaggio onesto.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import { decomposeFlatImage, type MagicLayerBlock } from "@/lib/magic-layers";
import {
  ricomponi,
  type CasellaRilevata,
  type EsitoTraduzione,
} from "@/features/editor/utils/traduzione-immagine";

/** Il conto, casella per casella: nulla si nasconde a chi ha cliccato. */
export interface EsitoTraduciImmagine {
  readonly rilevate: number;
  readonly tradotte: number;
  /** Traduzione assente (servizio muto o riga vuota): la casella mostra l'originale. */
  readonly ripiegate: number;
  /** `verificaFedelta` ha respinto la traduzione (numero/negazione/nome perso): l'originale resta. */
  readonly infedeli: number;
  /** Entrate stringendo fino al minimo leggibile: tradotte, ma da rivedere. */
  readonly stringate: number;
  readonly servizioAssente: boolean;
  /** L'esito COMPLETO del nucleo: chi vuole può leggere le caselle una a una. */
  readonly esito: EsitoTraduzione;
}

/** Solo ciò che serve davvero dell'editor: nessuna dipendenza dall'hook intero. */
interface EditorMinimo {
  canvas: fabric.Canvas;
  getActiveFontFamily: () => string;
  replaceWithDecomposition: (
    payload: {
      backgroundUrl: string;
      blocks: MagicLayerBlock[];
      naturalWidth: number;
      naturalHeight: number;
    },
    target?: fabric.Image,
  ) => void;
}

interface Dipendenze {
  editor: EditorMinimo;
  /** Il bersaglio catturato PRIMA dell'elaborazione: la selezione può cambiare. */
  target: fabric.Image;
  originale: HTMLImageElement;
  src: string;
  /** La lingua di arrivo, in italiano com'è per il gateway («inglese»). */
  lingua: string;
}

export const traduciTestoImmagine = async (
  d: Dipendenze,
): Promise<EsitoTraduciImmagine | null> => {
  const { editor, target, originale, src, lingua } = d;

  // 1. L'OCR dei Livelli Magici: blocchi con testo, posizione e colore
  const risultato = await decomposeFlatImage(src, undefined, originale);
  if (!risultato || risultato.blocks.length === 0) return null;
  if (!editor.canvas.getObjects().includes(target)) {
    throw new Error("l'immagine selezionata non c'è più");
  }

  // 2. Le caselle nel linguaggio del nucleo. La misura di partenza è la
  // stessa che le caselle fabric ereditano dall'altezza del blocco (0,74),
  // così `adattaDimensione` ragiona sulla stessa geometria che vedrà l'utente.
  const famiglia = editor.getActiveFontFamily();
  const caselle: CasellaRilevata[] = risultato.blocks.map((b, i) => ({
    id: `c${i}`,
    testo: b.text,
    box: { x: b.x, y: b.y, larghezza: b.w, altezza: b.h },
    stile: {
      famiglia,
      dimensione: Math.max(8, Math.round(b.h * 0.74)),
      colore: b.color,
      peso: 400,
      // la casella fabric che nascerà non imposta l'allineamento: sinistra è
      // ciò che RENDERÀ davvero — lo stile dice la verità, non il desiderio
      allineamento: "sinistra",
    },
  }));

  // 3. La traduzione: una chiamata sola, al gateway che l'app ha già. Un
  // servizio muto non è un errore — è `servizioAssente`, e il nucleo decide.
  let traduzioni: Record<string, string> = {};
  let servizioAssente = true;
  try {
    const res = await fetch("/api/traduzione-immagine", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lingua,
        testi: Object.fromEntries(caselle.map((c) => [c.id, c.testo])),
      }),
    });
    if (res.ok) {
      const corpo = (await res.json()) as {
        traduzioni?: Record<string, string>;
        servizioAssente?: boolean;
      };
      traduzioni = corpo?.traduzioni ?? {};
      servizioAssente = Boolean(corpo?.servizioAssente);
    }
  } catch {
    servizioAssente = true;
  }

  // 4. La ricomposizione VERIFICATA: qui dentro `verificaFedelta` respinge le
  // traduzioni infedeli e `adattaDimensione` stringe fino al minimo leggibile.
  const esito = ricomponi(caselle, traduzioni);

  // 5. L'applicazione, in UNA transazione (un solo annulla): sfondo rammendato
  // senza scritte + le caselle nel linguaggio dei blocchi. La misura decisa
  // dal nucleo torna all'altezza del blocco (dimensione / 0,74), così la
  // casella fabric nasce con la dimensione che `adattaDimensione` ha scelto.
  const blocchi: MagicLayerBlock[] = esito.caselle.map((c) => ({
    text: c.testo,
    x: c.box.x,
    y: c.box.y,
    w: c.box.larghezza,
    h: Math.max(8, Math.round(c.stile.dimensione / 0.74)),
    color: c.stile.colore,
  }));
  editor.replaceWithDecomposition(
    {
      backgroundUrl: risultato.backgroundDataUrl,
      blocks: blocchi,
      naturalWidth: risultato.naturalWidth,
      naturalHeight: risultato.naturalHeight,
    },
    target,
  );

  return {
    rilevate: caselle.length,
    tradotte: esito.caselle.filter((c) => c.testo !== c.originale).length,
    ripiegate: esito.caselle.filter((c) => c.ripiegata).length,
    infedeli: esito.caselle.filter((c) => c.daRivedere && c.testo === c.originale).length,
    stringate: esito.caselle.filter((c) => c.daRivedere && c.testo !== c.originale).length,
    servizioAssente,
    esito,
  };
};
