// ─────────────────────────────────────────────────────────────────────────────
// ETICHETTE E CAMPIONI DEL PANNELLO PROPRIETÀ — estratti da
// `properties-panel.tsx` nel quarto split (24/7). Sono dati e funzioni pure:
// niente stato, niente JSX. Servono a dare un nome leggibile all'oggetto
// selezionato e a offrire i colori rapidi.
// ─────────────────────────────────────────────────────────────────────────────
import { t, type TranslationKey } from "@/lib/i18n";
import type { FrameName } from "@/features/editor/utils/frames";

/** Campioni rapidi del riempimento: la palette di Immaginia. */
export const SWATCHES = [
  "#FFFFFF",
  "#1A1533",
  "#7C3AED",
  "#FFB13D",
  "#C026D3",
  "#2BC48A",
  "#EF4444",
  "#3B82F6",
];

/** Un oggetto Fabric è testo? (i tre tipi che l'editor sa produrre) */
export const isText = (type?: string) =>
  type === "textbox" || type === "i-text" || type === "text";

/** Nome del tipo, tradotto. */
export const typeLabel = (type?: string) => {
  if (isText(type)) return t("layers.type.text");
  if (type === "image") return t("layers.type.image");
  if (type === "video") return t("layers.type.video");
  if (type === "group") return t("layers.type.group");
  if (type === "activeSelection") return t("layers.type.selection");
  return t("layers.type.shape");
};

// Cornici mascheranti: i label italiani di FRAMES (utils/frames.ts) non si
// usano in UI — ogni value è mappato alla sua chiave i18n, tradotta al render.
export const FRAME_LABEL_KEYS: Record<FrameName, TranslationKey> = {
  none: "frames.mask.none",
  cerchio: "frames.mask.circle",
  arrotondata: "frames.mask.rounded",
  rombo: "frames.mask.diamond",
  esagono: "frames.mask.hexagon",
  stella: "frames.mask.star",
  cuore: "frames.mask.heart",
};

/**
 * Nome personalizzato (rinominato nei Livelli) oppure etichetta per tipo.
 * `label` è una proprietà custom di Fabric: il campo `name` è riservato al
 * motore (clip/guide/group/table/chart/vignette), quindi i nomi scelti
 * dall'utente vivono in `label`.
 */
export const displayLabel = (object?: { label?: unknown; type?: string }) => {
  const custom = object?.label;
  if (typeof custom === "string" && custom.trim()) return custom.slice(0, 28);
  return typeLabel(object?.type);
};
