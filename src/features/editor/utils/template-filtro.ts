// ─────────────────────────────────────────────────────────────────────────────
// VOCE 141, tranche 1 (246) — RICERCA E CATEGORIE DEL PANNELLO MODELLI.
//
// Il pannello Modelli era una griglia muta: 28 modelli built-in e 20 dal
// database, nessuna casella di ricerca, nessuna categoria. Qui sta la
// matematica del filtro, pura e senza React: un test decide ogni ramo e il
// pannello la chiama in `useMemo`.
//
// ── LA CATEGORIA NON È UN CAMPO (D1) ──
// Si deduce dal formato con `categorySlugOf`, la STESSA funzione che /modelli
// usa per le sue quattro categorie: una sola regola per sito ed editor, e il
// registro `builtin-templates.ts` e la tabella del database restano com'erano
// — nessun campo nuovo, nessuna migrazione.
// ─────────────────────────────────────────────────────────────────────────────

import { categorySlugOf } from "@/features/templates/categorie";
import type { TranslationKey } from "@/lib/i18n";

/** Il chip «Tutti»: nessun filtro di categoria. */
export const SLUG_TUTTI = "tutti";

/**
 * Le categorie del pannello: gli STESSI slug di /modelli, con le etichette
 * del dizionario (i `title` di categorie.ts restano al sito: sono italiano
 * fisso). Sta QUI e non nel pannello perché i chip si mostrano solo quando
 * il modulo è caricato — e così il suo peso non tocca l'apertura
 * dell'editor (lettera 480: il codice nuovo arriva col gesto).
 */
export const CATEGORIE_PANELLO: { slug: string; chiave: TranslationKey }[] = [
  { slug: "post-instagram", chiave: "templates.cat.postInstagram" },
  { slug: "storie-e-reel", chiave: "templates.cat.storieReel" },
  { slug: "poster-e-volantini", chiave: "templates.cat.posterVolantini" },
  { slug: "presentazioni-e-banner", chiave: "templates.cat.presentazioniBanner" },
];

/** Quello che serve a decidere nome e categoria di una voce del catalogo. */
export interface VoceFiltrabile {
  id: string;
  name: string;
  width: number;
  height: number;
}

/**
 * Il testo della ricerca, normalizzato: senza maiuscole e senza accenti —
 * «MENÙ» e «menu» sono la stessa ricerca. Il NFD spacca le lettere
 * accentate in base+segno, e il segno va via.
 */
export const normaTesto = (testo: string): string =>
  testo
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** La categoria di una voce, dedotta dal rapporto del formato. */
export const categoriaDi = (voce: VoceFiltrabile): string =>
  categorySlugOf(voce.width, voce.height);

/**
 * Il catalogo filtrato. La ricerca guarda il NOME e anche lo SLUG della
 * categoria (scrivere «storie» trova già i verticali, senza aprire i chip);
 * la categoria è uno dei 4 slug o «tutti». Le due condizioni si sommano in E.
 */
export const filtraTemplate = <T extends VoceFiltrabile>(
  lista: readonly T[],
  opzioni: { q?: string; categoria?: string },
): T[] => {
  const q = normaTesto((opzioni.q ?? "").trim());
  const categoria = opzioni.categoria ?? SLUG_TUTTI;
  return lista.filter((voce) => {
    if (categoria !== SLUG_TUTTI && categoriaDi(voce) !== categoria) return false;
    if (!q) return true;
    return normaTesto(voce.name).includes(q) || categoriaDi(voce).includes(q);
  });
};

/**
 * Quante voci cade in ogni categoria: i numeri fra parentesi nei chip. Chi
 * non compare non ha chiave — il pannello nasconde i chip a zero.
 */
export const contaPerCategoria = <T extends VoceFiltrabile>(
  lista: readonly T[],
): Record<string, number> => {
  const conteggio: Record<string, number> = {};
  for (const voce of lista) {
    const slug = categoriaDi(voce);
    conteggio[slug] = (conteggio[slug] ?? 0) + 1;
  }
  return conteggio;
};
