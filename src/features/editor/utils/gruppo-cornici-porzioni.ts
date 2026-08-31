// ─────────────────────────────────────────────────────────────────────────────
// LE PORZIONI DELLA FOTO, CORNICE PER CORNICE (voce 169, wiring del canvas).
//
// La geometria del gruppo (`gruppo-cornici-geometria.ts`, intoccata: qui è
// importata) decide come la foto copre il gruppo con `copreGruppo`. Questo
// modulo traduce quella copertura nel LINGUAGGIO delle cornici — i tre numeri
// di `frame-fit.ts` (scala, focusX, focusY) che il pattern della cornice già
// sa dipingere: stessa meccanica della voce 61, solo con la posa calcolata
// perché le finestre combacino in un mosaico.
//
// ── LA FOTO È REFERENZIATA, NON DUPLICATA ──
// Tutte le cornici ricevono la STESSA sorgente: la porzione è solo la posa
// del disegno. Il documento non cresce di un byte per cornice.
// ─────────────────────────────────────────────────────────────────────────────

import type { Bordo } from "@/features/editor/utils/gruppo-cornici-geometria";

export interface PorzioneCornice {
  /** Ingrandimento assoluto della foto: lo stesso per tutte le cornici. */
  scale: number;
  focusX: number;
  focusY: number;
}

/**
 * La posa che fa vedere, dentro questa cornice, la porzione di foto che
 * geometricamente le tocca.
 *
 * `cornice` è il rettangolo ASSOLUTO della cornice (coordinate foglio, senza
 * la trasformazione della vista); `localeW/H` sono le misure interne su cui
 * il pattern disegna; `copertura` è ciò che `copreGruppo` ha calcolato per
 * il gruppo. Restituisce null quando le misure sono degeneri: una cornice
 * senza misura non ha porzione, e non la si inventa.
 */
export const porzioneCornice = (
  cornice: Bordo,
  localeW: number,
  localeH: number,
  copertura: Bordo,
  fotoW: number,
  fotoH: number,
): PorzioneCornice | null => {
  if (!(fotoW > 0) || !(fotoH > 0)) return null;
  if (!(copertura.width > 0) || !(copertura.height > 0)) return null;
  // Zero non ha ripiego: una cornice senza misura non ha porzione.
  if (!(localeW > 0) || !(localeH > 0)) return null;
  const fw = localeW;
  const fh = localeH;
  if (!(cornice.width > 0) || !(cornice.height > 0)) return null;

  // Il gruppo può essere scalato: k è quanto il locale diventa foglio.
  const kx = cornice.width / fw;
  const ky = cornice.height / fh;

  // Lo scala del disegno in coordinate LOCALI, tale che la copertura del
  // gruppo (misurata in foglio) resti la stessa copertura vista in locale.
  const scale = Math.max(
    copertura.width / (fotoW * kx),
    copertura.height / (fotoH * ky),
  );
  if (!(scale > 0) || !Number.isFinite(scale)) return null;

  // Dov'è l'angolo della copertura nello spazio locale della cornice.
  const tx = (copertura.left - cornice.left) / kx;
  const ty = (copertura.top - cornice.top) / ky;

  // E il punto a fuoco che il frame-fit si aspetta: fw/2 - focusX·W·scale = tx
  return {
    scale,
    focusX: (fw / 2 - tx) / (fotoW * scale),
    focusY: (fh / 2 - ty) / (fotoH * scale),
  };
};
