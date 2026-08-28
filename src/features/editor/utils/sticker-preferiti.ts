// ─────────────────────────────────────────────────────────────────────────────
// PREFERITI, RECENTI E VELOCITÀ DEGLI STICKER (voce 140, terza tranche).
//
// Stesso schema di font-sidebar.tsx (imm-font-*): liste di id in localStorage,
// scritte solo al tocco dell'utente. Chiavi proprie per la superficie, così i
// preferiti dei font non si mescolano con quelli degli sticker.
//
// La regola della velocità sta TUTTA in `presetEffettivo`, ed è una funzione
// pura apposta: il pannello la chiama quando l'utente sceglie un adesivo, e le
// prove la verificano per intero senza aprire un browser. Con «riduci
// movimento» attivo restituisce undefined — il fallback statico promesso dalla
// matrice export: lo stesso SVG, nessuna animazione forzata.
// ─────────────────────────────────────────────────────────────────────────────

import type { SvgAnimationOptions } from "@/features/editor/types";
import type { AdesivoAnimatoPreset } from "@/features/editor/data/adesivi-animati";

export const STICKER_FAV_KEY = "imm-sticker-favorites";
export const STICKER_RECENT_KEY = "imm-sticker-recents";
export const STICKER_SPEED_KEY = "imm-sticker-speed";
export const RECENT_MAX = 10;
export const FAV_MAX = 50;

/** Le velocità scelgibili nel pannello (1 = la durata del preset). */
export const VELOCITA = [0.5, 1, 1.5, 2] as const;
export type Velocita = (typeof VELOCITA)[number];

const isVelocita = (v: number): v is Velocita =>
  (VELOCITA as readonly number[]).includes(v);

/** Un valore sporco dal localStorage torna a 1, mai a un moltiplicatore a caso. */
export const velocitaConsentita = (v: number | string | null): Velocita => {
  const n = typeof v === "number" ? v : parseFloat(v ?? "");
  return isVelocita(n) ? n : 1;
};

type ListaId = string[];

const readList = (key: string): ListaId => {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};

const writeList = (key: string, arr: ListaId) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(arr));
  } catch {
    /* quota piena: i preferiti non valgono un crash */
  }
};

export const leggiPreferiti = (): ListaId => readList(STICKER_FAV_KEY);

export const leggiRecenti = (): ListaId => readList(STICKER_RECENT_KEY);

/** Accende/spegne un preferito e torna la lista nuova, già capzata. */
export const alternaPreferito = (id: string): ListaId => {
  const preferiti = leggiPreferiti();
  const prossimi = preferiti.includes(id)
    ? preferiti.filter((x) => x !== id)
    : [id, ...preferiti].slice(0, FAV_MAX);
  writeList(STICKER_FAV_KEY, prossimi);
  return prossimi;
};

/** Un recente torna in cima e restano gli ultimi RECENT_MAX. */
export const aggiungiRecente = (id: string): ListaId => {
  const recenti = leggiRecenti();
  const prossimi = [id, ...recenti.filter((x) => x !== id)].slice(0, RECENT_MAX);
  writeList(STICKER_RECENT_KEY, prossimi);
  return prossimi;
};

export const leggiVelocita = (): Velocita =>
  velocitaConsentita(
    typeof window === "undefined" ? null : localStorage.getItem(STICKER_SPEED_KEY),
  );

export const scriviVelocita = (v: Velocita) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STICKER_SPEED_KEY, String(v));
  } catch {
    /* quota piena: la velocità è una preferenza, non un dato */
  }
};

/**
 * Il preset che l'adesivo porta davvero sul foglio.
 *
 * - «riduci movimento» (del sistema o del pannello) → `undefined`: l'adesivo
 *   entra statico, mai con un'animazione forzata sotto ai piedi di chi l'ha
 *   chiesta spenta;
 * - altrimenti il loop del preset con la durata divisa per la velocità scelta
 *   (2× = ciclo della metà lunghezza).
 */
export const presetEffettivo = (
  preset: AdesivoAnimatoPreset | undefined,
  velocita: number,
  movimentoRidotto: boolean,
): SvgAnimationOptions | undefined => {
  if (!preset || movimentoRidotto) return undefined;
  return {
    loop: preset.loop,
    duration: preset.duration / velocitaConsentita(velocita),
  };
};
