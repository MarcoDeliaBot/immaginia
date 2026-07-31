// Catalogo dei formati di creazione (Marco 22/7, [A6]) — alimenta la ricerca
// "Crea qualsiasi design" della dashboard. Ogni voce ha una chiave i18n
// (nome tradotto in tutte le lingue) + le dimensioni. Ordine = dal più usato.
import type { TranslationKey } from "@/lib/i18n";

import { FORMATI_HERO } from "@/features/hero/formati-hero";

export interface DesignFormat {
  key: TranslationKey;
  w: number;
  h: number;
  /** parole chiave extra (accent-insensitive) per farlo trovare in ricerca */
  extra?: string[];
}

export const DESIGN_FORMATS: DesignFormat[] = [
  // ── Hero e banner web (31/7) ──
  // Si IMPORTANO, non si ricopiano: questo file e il dialogo «Crea nuovo» sono
  // due consumatori della stessa misura, ed è esattamente la situazione in cui
  // il 29/7 sono nati due elenchi che si sono disallineati. In cima perché chi
  // cerca «hero» sta cercando questo, e prima non trovava niente.
  ...FORMATI_HERO.map(({ key, w, h, extra }) => ({ key, w, h, extra })),
  { key: "format.postInstagram", w: 1080, h: 1080, extra: ["ig", "social", "quadrato"] },
  { key: "format.story", w: 1080, h: 1920, extra: ["reel", "instagram", "tiktok", "verticale"] },
  { key: "format.postFacebook", w: 1200, h: 630, extra: ["fb", "social"] },
  { key: "format.coverFacebook", w: 851, h: 315, extra: ["fb", "copertina"] },
  { key: "format.postLinkedin", w: 1200, h: 1200, extra: ["lavoro", "social"] },
  { key: "format.coverLinkedin", w: 1584, h: 396, extra: ["copertina", "lavoro"] },
  { key: "format.youtubeThumb", w: 1280, h: 720, extra: ["youtube", "video", "anteprima", "16:9"] },
  { key: "format.coverX", w: 1500, h: 500, extra: ["twitter", "copertina"] },
  { key: "format.pinPinterest", w: 1000, h: 1500, extra: ["pin"] },
  { key: "format.presentation", w: 1920, h: 1080, extra: ["slide", "slides", "16:9"] },
  { key: "format.webBanner", w: 1200, h: 628, extra: ["banner", "web", "pubblicita"] },
  { key: "format.flyerA5", w: 1748, h: 2480, extra: ["volantino", "flyer", "stampa", "a5"] },
  { key: "format.posterA4", w: 794, h: 1123, extra: ["locandina", "volantino", "a4", "stampa"] },
  { key: "format.poster", w: 900, h: 1200, extra: ["manifesto", "stampa"] },
  { key: "format.businessCard", w: 1050, h: 600, extra: ["biglietto", "visita", "business card", "stampa"] },
  { key: "format.menu", w: 1080, h: 1350, extra: ["ristorante", "bar", "listino"] },
  { key: "format.invitation", w: 1080, h: 1350, extra: ["invito", "festa", "matrimonio", "evento"] },
  { key: "format.sticker", w: 500, h: 500, extra: ["adesivo", "sticker"] },
  { key: "format.cv", w: 794, h: 1123, extra: ["curriculum", "cv", "resume", "lavoro"] },
  { key: "format.docA4", w: 794, h: 1123, extra: ["documento", "a4", "foglio"] },
];

const stripDiacritics = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/**
 * Filtra i formati per una stringa di ricerca, confrontando il nome tradotto
 * e le parole chiave extra (accent-insensitive). Con query vuota → [].
 */
export const searchFormats = (
  query: string,
  label: (key: TranslationKey) => string,
): DesignFormat[] => {
  const q = stripDiacritics(query.trim());
  if (q.length < 2) return [];
  return DESIGN_FORMATS.filter((f) => {
    const hay = stripDiacritics(
      [label(f.key), `${f.w}x${f.h}`, ...(f.extra ?? [])].join(" "),
    );
    return hay.includes(q);
  }).slice(0, 8);
};
