// ─────────────────────────────────────────────────────────────────────────────
// PHOTOBOOK — LE MODIFICHE DELL'UTENTE COME DATO (voce 136, stadio 2).
//
// ── LA LEGGE CHE REGGE TUTTO ──
// Il generatore (stadio 1) è DETERMINISTICO e non si tocca: stesse foto,
// stesso libro, byte per byte. Le scelte dell'utente non sono una modifica
// al generatore: sono un DATO salvato ACCANTO alla generazione — un elenco
// di gesti che si applica SOPRA il libro generato, in ordine.
//
//   · nessun gesto  → il libro è byte-identico a quello generato;
//   · un gesto      → la sua scelta sopravvive a ogni rigenerazione (è un
//                     dato, non un'incisione sul risultato);
//   · annullare     → si torna ESATTAMENTE allo stato generato.
//
// I gesti rifiutati (un layout che non accoglie le foto della pagina, una
// pagina che non esiste, una foto che non c'è) si IGNORANO in modo
// deterministico: la sequenza dei gesti è essa stessa un dato riproducibile.
// ─────────────────────────────────────────────────────────────────────────────

import { COLLAGE_LAYOUTS, type CollageLayout } from "../editor/utils/collage";
import {
  costruisciPagina,
  creaPhotobook,
  type FotoUtente,
  type PaginaPhotobook,
} from "./photobook";

/** Un gesto dell'utente: la scelta minima che vale come dato. */
export type GestoPhotobook =
  | { tipo: "layout"; pagina: number; layoutId: string }
  | { tipo: "sposta"; fotoId: string; da: number; a: number };

/** Le modifiche salvate accanto alla generazione. Vuoto = libro generato. */
export interface SovrascrittiPhotobook {
  gestite: readonly GestoPhotobook[];
}

/** Il libro appena generato: nessuna modifica. */
export const NESSUNA_MODIFICA: SovrascrittiPhotobook = { gestite: [] };

const layoutPerId = (id: string): CollageLayout | undefined =>
  COLLAGE_LAYOUTS.find((l) => l.id === id);

/** Il layout che resta a una pagina dopo un gesto: quello che ha, se accoglie
 *  ancora le foto; altrimenti il più piccolo che le accoglie (la legge dello
 *  stadio 1, non una nuova). */
const layoutEffettivo = (
  attuale: CollageLayout,
  quante: number,
): CollageLayout => {
  if (attuale.slots >= quante) return attuale;
  return (
    [...COLLAGE_LAYOUTS].sort((a, b) => a.slots - b.slots).find((l) => l.slots >= quante) ??
    attuale
  );
};

/**
 * Il libro guardabile: la paginazione deterministica CON le modifiche
 * dell'utente applicate in ordine. Senza modifiche è byte-identico al libro
 * generato (l'identità è la prova, non un caso).
 */
export const libroConSovrascritti = (
  foto: readonly FotoUtente[],
  formato: { larghezza: number; altezza: number },
  sovrascritti: SovrascrittiPhotobook,
  opzioni: { gap?: number; padding?: number } = {},
): PaginaPhotobook[] => {
  const pagine = creaPhotobook(foto, formato, opzioni);

  for (const gesto of sovrascritti.gestite) {
    if (gesto.tipo === "layout") {
      if (gesto.pagina < 0 || gesto.pagina >= pagine.length) continue;
      const layout = layoutPerId(gesto.layoutId);
      if (!layout || layout.slots < pagine[gesto.pagina].foto.length) continue;
      pagine[gesto.pagina] = costruisciPagina(
        pagine[gesto.pagina].numero,
        layout,
        pagine[gesto.pagina].foto,
        formato,
        opzioni,
      );
      continue;
    }
    const { fotoId, da, a } = gesto;
    if (da === a) continue;
    if (da < 0 || da >= pagine.length || a < 0 || a >= pagine.length) continue;
    const mossa = pagine[da].foto.find((f) => f.id === fotoId);
    if (!mossa) continue;
    const rimaste = pagine[da].foto.filter((f) => f.id !== fotoId);
    const arrivo = [...pagine[a].foto, mossa];
    pagine[da] = costruisciPagina(
      pagine[da].numero,
      layoutEffettivo(pagine[da].layout, rimaste.length),
      rimaste,
      formato,
      opzioni,
    );
    pagine[a] = costruisciPagina(
      pagine[a].numero,
      layoutEffettivo(pagine[a].layout, arrivo.length),
      arrivo,
      formato,
      opzioni,
    );
  }

  return pagine;
};

/** Annullare l'ultimo gesto: indietro di UNA scelta, esattamente. */
export const annullaUltimo = (
  sovrascritti: SovrascrittiPhotobook,
): SovrascrittiPhotobook => ({
  gestite: sovrascritti.gestite.slice(0, -1),
});
