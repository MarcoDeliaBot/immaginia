// ─────────────────────────────────────────────────────────────────────────────
// PHOTOBOOK — IL PRIMO STADIO (voce 136, tranche 1).
//
// Da un insieme di foto si ottiene una sequenza di pagine impaginate in modo
// DETERMINISTICO: stesse foto, stesso libro, sempre. L'ordine è quello scelto
// dall'utente. Nessun riordino "intelligente", niente AI, niente rete.
//
// ── IL RIUSO DICHIARATO (proposta voce 136) ──
// Il motore di collage esiste (`collage.ts`, 196 righe, pure). Qui si riusa:
//   · `COLLAGE_LAYOUTS`      → le disposizioni per pagina
//   · `collageRects()`       → da celle proporzionali a riquadri in pixel
//   · `fitCollage()`         → il riquadro del collage nel formato pagina
// Ciò che è NUOVO: la paginazione (quante foto per pagina, quale layout di
// collage per ogni pagina, l'ordine delle pagine nel libro).
//
// ── FUORI PORTATA (dichiarato dalla proposta) ──
// PDF, preflight di stampa, copertina, rilegatura. Questo stadio produce
// dati: pagine con foto assegnate a riquadri. Il rendering è dell'editor.
// ─────────────────────────────────────────────────────────────────────────────

import {
  COLLAGE_LAYOUTS,
  collageRects,
  fitCollage,
  type CollageLayout,
  type CollageRect,
} from "../editor/utils/collage";

/** Una foto dell'utente: l'ordine nell'array È l'ordine scelto. */
export interface FotoUtente {
  id: string;
  /** Il rapporto della foto (larghezza / altezza). Serve a scegliere il
   * layout di collage che la accoglie meglio — matematica, non gusto. */
  rapporto: number;
}

/** Una pagina del photobook: il layout scelto e le foto assegnate. */
export interface PaginaPhotobook {
  numero: number;
  layout: CollageLayout;
  /** Le foto assegnate, in ordine: una per cella del collage. */
  foto: FotoUtente[];
  /** I riquadri calcolati (pixel), pronti per il rendering. */
  riquadri: CollageRect[];
}

// ── LE REGOLE DI PAGINAZIONE ────────────────────────────────────────────────

/** Le foto per pagina del photobook: A4 verticale sta bene con 1–4 foto. */
const FOTO_PER_PAGINA_MAX = 4;

/** I layout di collage ordinati per slot crescenti: il primo che ha abbastanza
 * slot per le foto rimaste sulla pagina vince. */
const LAYOUT_ORDINATI = [...COLLAGE_LAYOUTS].sort((a, b) => a.slots - b.slots);

// ── LA FUNZIONE DETERMINISTICA ──────────────────────────────────────────────

/**
 * Il photobook dalle foto dell'utente. DETERMINISTICO: stesse foto (stesso
 * ordine, stessi rapporti), stessa pagina, stesso libro — sempre.
 *
 * L'algoritmo:
 *   1. prende le foto N ALLA VOLTA (fino a FOTO_PER_PAGINA_MAX);
 *   2. per ogni gruppo sceglie il primo layout di collage che ha abbastanza
 *      slot (il più piccolo che le accoglie — meno celle vuote possibile);
 *   3. calcola i riquadri con `collageRects` (il riuso dichiarato).
 */
export const creaPhotobook = (
  foto: readonly FotoUtente[],
  formato: { larghezza: number; altezza: number },
  opzioni: { gap?: number; padding?: number } = {},
): PaginaPhotobook[] => {
  const pagine: PaginaPhotobook[] = [];
  let cursore = 0;

  while (cursore < foto.length) {
    const rimaste = Math.min(foto.length - cursore, FOTO_PER_PAGINA_MAX);
    const gruppo = foto.slice(cursore, cursore + rimaste);

    // il layout: il primo (ordine per slot crescenti) che accoglie il gruppo
    const layout = LAYOUT_ORDINATI.find((l) => l.slots >= gruppo.length)
      ?? LAYOUT_ORDINATI[LAYOUT_ORDINATI.length - 1];

    pagine.push(costruisciPagina(pagine.length, layout, gruppo, formato, opzioni));

    cursore += gruppo.length;
  }

  return pagine;
};

/**
 * VOCE 136, stadio 2 — costruire UNA pagina: il corpo della paginazione
 * estratto ed esportato, perché le modifiche dell'utente (spostare una foto,
 * cambiare il layout) ricostruiscano la pagina toccata con LA STESSA
 * matematica del generatore. Nessun secondo modo di contare i riquadri.
 */
export const costruisciPagina = (
  numero: number,
  layout: CollageLayout,
  gruppo: readonly FotoUtente[],
  formato: { larghezza: number; altezza: number },
  opzioni: { gap?: number; padding?: number } = {},
): PaginaPhotobook => {
  const gap = opzioni.gap ?? 12;
  const padding = opzioni.padding ?? 0;

  const ratio = formato.larghezza / formato.altezza;
  const riquadro = fitCollage({
    pageWidth: formato.larghezza,
    pageHeight: formato.altezza,
    ratio,
    marginRatio: 0.04,
  });

  const rettangoli = collageRects({
    layout,
    width: riquadro.width,
    height: riquadro.height,
    gap,
    padding: 0,
    originX: riquadro.left,
    originY: riquadro.top,
  });

  return {
    numero,
    layout,
    foto: [...gruppo],
    riquadri: rettangoli.slice(0, gruppo.length),
  };
};

/** La prova del determinismo: due corse sugli stessi dati producono lo stesso libro. */
export const libroDeterministico = (
  foto: readonly FotoUtente[],
  formato: { larghezza: number; altezza: number },
): boolean => {
  const a = JSON.stringify(creaPhotobook(foto, formato));
  const b = JSON.stringify(creaPhotobook(foto, formato));
  return a === b;
};
