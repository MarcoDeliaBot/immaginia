// ─────────────────────────────────────────────────────────────────────────────
// INDICARE L'OGGETTO COL DITO (29/7 — ultimo passo della voce 2i).
//
// ── LA SEGNALAZIONE DI MARCO, E PERCHÉ I PASSI PRIMA NON BASTAVANO ──
// «Non deve trovare solo i testi ma anche gli oggetti.» Sulla foto del paesaggio
// — l'isola col monastero — i Livelli Magici rispondevano «nessuna scritta e
// nessun soggetto da staccare»: tecnicamente vero, praticamente inutile.
//
// Il 29/7 la voce 2i ha fatto due passi che NON risolvono quel caso, e vale
// ricordare perché: il primo separa le macchie della matte in più livelli, il
// secondo le collega al foglio. Entrambi partono da una matte. Ma su un
// paesaggio senza primo piano saliente **BiRefNet non produce niente**: non c'è
// una matte da separare. Lì il modello non può indovinare cosa interessa a chi
// guarda — deve dirlo la persona.
//
// ── COSTA ZERO BYTE, ED È IL MOTIVO PER CUI SI FA COSÌ ──
// Un modello di segmentazione a punti (MobileSAM in ONNX) sta fra 25 e 40 MB
// contro i 395 kB dell'intero editor: misurato il 29/7, fuori discussione. Tutti
// i pezzi che servono esistono già:
// · `magicWandSelect` — dal clic alla maschera dei pixel simili (26/7);
// · `sheetPointToSourcePixel` — dal punto sul foglio al pixel dell'immagine;
// · `inpaintMasked` — lo sfondo ricostruito dietro l'area tolta (27/7);
// · `replaceWithDecomposition` — sfondo + livelli sul foglio (voce 2i).
// Qui non si costruisce: si collega. È la quarta volta in tre giorni.
//
// ── LE DUE GUARDIE, E PERCHÉ SENZA SAREBBE PEGGIO DEL NIENTE ──
// La bacchetta prende «i pixel simili a quello toccato». Su una foto vera due
// esiti sono comuni e vanno fermati prima di toccare il disegno:
// · **una briciola** — si è toccato un pixel di rumore, e ne esce un livello di
//   tre pixel che nel pannello Livelli sembra un guasto;
// · **quasi tutto** — si è toccato il cielo di una foto di cielo: «staccare
//   l'oggetto» svuoterebbe la foto e lascerebbe uno sfondo ricostruito da
//   niente. Il danno è irreversibile a occhio, anche se l'annulla lo ripara.
// In entrambi i casi non si fa niente e si DICE quale dei due è stato, perché
// «non riuscito» non insegna dove ritoccare la tolleranza.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import type { Editor } from "@/features/editor/types";
import { sheetPointToSourcePixel } from "@/features/editor/utils/editor-wand";
import { magicWandSelect } from "@/features/editor/utils/magic-wand";
import { inpaintMasked } from "@/lib/inpaint";

type Cropped = fabric.Image & {
  _element?: CanvasImageSource & { width: number; height: number };
  _originalElement?: CanvasImageSource & { width: number; height: number };
};

export type MotivoTocco =
  | "nessuna-immagine"
  | "fuori-immagine"
  | "non-leggibile"
  | "niente-da-fare"
  | "troppo-piccolo"
  | "quasi-tutto";

export interface EsitoTocco {
  ok: boolean;
  motivo?: MotivoTocco;
  /** Che frazione della foto era selezionata: serve a spiegare il rifiuto. */
  frazione?: number;
}

/** Sotto questa frazione dell'immagine è rumore, non un oggetto. */
export const FRAZIONE_MINIMA = 0.003;
/** Sopra questa frazione si è toccato lo sfondo, non un oggetto. */
export const FRAZIONE_MASSIMA = 0.9;

/**
 * Il giudizio sulla selezione, separato perché è la parte che ha una regola.
 *
 * Puro e senza DOM: si prova con una tabella di casi, non con un browser.
 */
export const giudicaSelezione = (
  selezionati: number,
  totale: number,
): { ok: boolean; motivo?: MotivoTocco; frazione: number } => {
  if (!totale || totale < 0) return { ok: false, motivo: "non-leggibile", frazione: 0 };
  const frazione = selezionati / totale;
  if (!selezionati) return { ok: false, motivo: "niente-da-fare", frazione };
  if (frazione < FRAZIONE_MINIMA) return { ok: false, motivo: "troppo-piccolo", frazione };
  if (frazione > FRAZIONE_MASSIMA) return { ok: false, motivo: "quasi-tutto", frazione };
  return { ok: true, frazione };
};

/**
 * Il nome del livello nuovo: «Oggetto N», contando quelli che ci sono già.
 *
 * Senza, ogni tocco creerebbe un livello chiamato «Soggetto» e tre righe uguali
 * nel pannello Livelli non si distinguono — lo stesso difetto delle sette icone
 * grigie, in un altro posto.
 */
export const prossimaEtichetta = (etichetteEsistenti: string[]): string => {
  let massimo = 0;
  for (const etichetta of etichetteEsistenti) {
    const trovato = /^Oggetto\s+(\d+)$/.exec(String(etichetta ?? "").trim());
    if (trovato) massimo = Math.max(massimo, Number(trovato[1]));
    else if (String(etichetta ?? "").trim() === "Soggetto") massimo = Math.max(massimo, 1);
  }
  return `Oggetto ${massimo + 1}`;
};

export interface OpzioniTocco {
  point: { x: number; y: number };
  /** La stessa scala 0-100 della bacchetta magica. */
  tolerance: number;
}

/**
 * Stacca in un livello nuovo l'oggetto toccato, e ricostruisce lo sfondo dietro.
 *
 * Non lancia mai: ogni rifiuto ha il suo motivo, e chi chiama lo traduce in una
 * frase. Il foglio non si tocca se non si è arrivati fino in fondo.
 */
export const estraiOggettoToccato = (
  editor: Editor | undefined,
  { point, tolerance }: OpzioniTocco,
): EsitoTocco => {
  if (!editor) return { ok: false, motivo: "nessuna-immagine" };
  const target = editor.canvas.getActiveObject() as Cropped | null;
  if (!target || target.type !== "image") {
    return { ok: false, motivo: "nessuna-immagine" };
  }

  const pixel = sheetPointToSourcePixel(target, point);
  if (!pixel) return { ok: false, motivo: "fuori-immagine" };

  const source = target._originalElement ?? target._element;
  if (!source) return { ok: false, motivo: "non-leggibile" };

  const width = source.width;
  const height = source.height;
  const scratch = document.createElement("canvas");
  scratch.width = width;
  scratch.height = height;
  const ctx = scratch.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { ok: false, motivo: "non-leggibile" };
  ctx.drawImage(source, 0, 0);

  let pixels: ImageData;
  try {
    pixels = ctx.getImageData(0, 0, width, height);
  } catch {
    // Foglio «sporcato» da un'immagine di un altro dominio: il browser vieta di
    // leggerne i pixel. Limite di sicurezza, non un guasto nostro.
    return { ok: false, motivo: "non-leggibile" };
  }

  const selezione = magicWandSelect(pixels.data, {
    width,
    height,
    x: pixel.x,
    y: pixel.y,
    tolerance,
    contiguous: true,
  });
  const giudizio = giudicaSelezione(selezione.selected, width * height);
  if (!giudizio.ok || !selezione.bounds) {
    return { ok: false, motivo: giudizio.motivo ?? "niente-da-fare", frazione: giudizio.frazione };
  }

  // ── L'OGGETTO: A PIENA MISURA, trasparente fuori dalla maschera ────────────
  // La prima versione RITAGLIAVA sul riquadro della selezione, per non lasciare
  // un livello quasi tutto trasparente con un riquadro di selezione enorme. Era
  // un'idea sensata e SBAGLIATA, e l'ha trovata la prova nel browser: a valle
  // `replaceWithDecomposition` applica al livello nuovo la geometria
  // dell'immagine di partenza — perché nasce per le matte di BiRefNet, che sono
  // grandi come tutta la foto. Un PNG da 60×60 veniva quindi **stirato** a
  // 200×200: l'oggetto compariva tre volte più grande e nel posto sbagliato.
  //
  // Restando a piena misura la geometria combacia, il livello si sovrappone
  // esattamente a dov'era l'oggetto, ed è lo stesso comportamento che hanno già
  // i soggetti scontornati dal pulsante grande.
  const ritaglio = document.createElement("canvas");
  ritaglio.width = width;
  ritaglio.height = height;
  const ctxRitaglio = ritaglio.getContext("2d");
  if (!ctxRitaglio) return { ok: false, motivo: "non-leggibile" };
  const fuori = ctxRitaglio.createImageData(width, height);
  for (let i = 0; i < selezione.mask.length; i += 1) {
    if (!selezione.mask[i]) continue;
    const p = i * 4;
    fuori.data[p] = pixels.data[p];
    fuori.data[p + 1] = pixels.data[p + 1];
    fuori.data[p + 2] = pixels.data[p + 2];
    fuori.data[p + 3] = pixels.data[p + 3];
  }
  ctxRitaglio.putImageData(fuori, 0, 0);

  // ── LO SFONDO: l'area tolta si ricostruisce, non si lascia bucata ──
  // Un buco trasparente dove c'era l'oggetto è la stessa cosa che il 27/7 si
  // chiamava «il fantasma del soggetto», al contrario. `inpaintMasked` vuole un
  // canvas coi TRATTI da cancellare: la maschera della bacchetta è già quello.
  const mascheraCanvas = document.createElement("canvas");
  mascheraCanvas.width = width;
  mascheraCanvas.height = height;
  const ctxMaschera = mascheraCanvas.getContext("2d");
  if (!ctxMaschera) return { ok: false, motivo: "non-leggibile" };
  const tratti = ctxMaschera.createImageData(width, height);
  for (let i = 0; i < selezione.mask.length; i += 1) {
    if (!selezione.mask[i]) continue;
    tratti.data[i * 4 + 3] = 255;
  }
  ctxMaschera.putImageData(tratti, 0, 0);

  let sfondo: string;
  try {
    sfondo = inpaintMasked(scratch, mascheraCanvas);
  } catch {
    return { ok: false, motivo: "non-leggibile" };
  }

  const etichette = editor.canvas
    .getObjects()
    .map((o) => String((o as unknown as { label?: string }).label ?? ""));

  editor.replaceWithDecomposition(
    {
      backgroundUrl: sfondo,
      subjectUrls: [ritaglio.toDataURL("image/png")],
      etichettaSoggetto: prossimaEtichetta(etichette),
      // Nessun testo: l'OCR è il lavoro dell'altro pulsante, e rifarlo qui
      // vorrebbe dire creare le stesse caselle una seconda volta.
      blocks: [],
      naturalWidth: width,
      naturalHeight: height,
    },
    target,
  );

  return { ok: true, frazione: giudizio.frazione };
};
