// ─────────────────────────────────────────────────────────────────────────────
// LIMITI DI TITOLO E DESCRIZIONE (25/7).
//
// Non sono preferenze estetiche: sono le lunghezze oltre le quali Google
// **tronca** il testo nei risultati di ricerca. Un titolo di 75 caratteri non
// è "più informativo": è un titolo tagliato a metà parola davanti a chi deve
// decidere se cliccare.
//
// Trovati dall'audit del sito live (`scripts/seo-audit.mjs`): tutte le pagine
// modello avevano titoli 62-75 e descrizioni 164-182. Non era un caso isolato,
// era il generatore.
// ─────────────────────────────────────────────────────────────────────────────

export const SEO_TITLE_MAX = 60;
export const SEO_DESCRIPTION_MAX = 160;

/**
 * Accorcia **solo se serve**, sul confine di parola, aggiungendo un'ellissi.
 * Chi sta già sotto la soglia non viene toccato: accorciare un titolo corto
 * per uniformità significherebbe buttare via informazione utile.
 */
export const clampMeta = (text: string, max: number): string => {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  // -1 per l'ellissi finale
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  // se non c'è spazio nell'ultimo terzo, tagliamo secco: è una parola sola
  const base = lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut;
  return `${base.replace(/[\s,;:.–—-]+$/, "")}…`;
};
