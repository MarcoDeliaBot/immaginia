export const RANKING_VERSION = "beauty-v1.0";
export const MUSA_RANKING_VERSION = "musa-v1.0";
// MUSA V2 (24/7): segnali visuali locali del canvas + affinità personale, con
// guardrail espliciti. L'esperimento passa a tre bracci proprio per poter
// distinguere il contributo di V2 da quello di V1.
export const MUSA_V2_RANKING_VERSION = "musa-v2.0";
export const RANKING_EXPERIMENT_ID = "musa-v2-launch";

export const PRODUCT_EVENT_NAMES = [
  "app_open",
  "gallery_impression",
  "design_open",
  "design_like",
  "design_unlike",
  "design_comment",
  "design_remix",
  "design_publish",
  "project_create",
  "project_export",
  "client_error",
  "web_performance",
  // ── Voce 131 (13/8): la conservazione di un'immagine generata ──
  // Due nomi e non uno: senza il secondo il pannello conterebbe solo i guasti,
  // e «dieci fallimenti» senza «nove recuperati» è un numero che spaventa
  // invece di informare. I due valori si leggono da
  // `lib/conservazione-generata.ts`, che è dove li usa chi registra: qui stanno
  // nell'elenco perché è **questo** l'elenco dei nomi ammessi, e una stringa
  // che non c'è dentro non compila.
  "immagine.conservazione.fallita",
  "immagine.conservazione.recuperata",
] as const;

export type ProductEventName = (typeof PRODUCT_EVENT_NAMES)[number];

export type ProductEventProperty = string | number | boolean | null;

export interface ProductEventInput {
  name: ProductEventName;
  entityType?: "design" | "project" | "gallery" | "app";
  entityId?: string;
  source?: string;
  rankingVersion?: string;
  position?: number;
  properties?: Record<string, ProductEventProperty>;
}
