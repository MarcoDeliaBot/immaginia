// ─────────────────────────────────────────────────────────────────────────────
// LINGUA DEL DOCUMENTO DAL PERCORSO RICHIESTO (25/7).
//
// Difetto trovato ispezionando il sito in produzione dopo la verifica Search
// Console: **tutte** le pagine servivano `<html lang="en">`, anche
// `/it_it` e `/ru_ru`, che hanno titolo, descrizione e contenuto tradotti.
//
// Perché conta:
// · gli screen reader scelgono la pronuncia dall'attributo `lang` del
//   documento — un testo italiano letto con fonetica inglese è incomprensibile;
// · è il criterio WCAG 3.1.1 "Language of Page";
// · per i motori di ricerca è un segnale di lingua che contraddiceva
//   hreflang e contenuto.
//
// Perché l'audit automatico non l'aveva preso: axe controlla che `lang`
// **esista e sia valido**, non che **corrisponda** alla lingua del testo.
// Nessuno strumento può saperlo da solo; serviva guardare.
//
// Perché serve un header: in App Router i layout non ricevono il percorso —
// è una scelta di Next per poterli mettere in cache. Il middleware lo copia in
// un header della richiesta e il layout radice lo legge.
// ─────────────────────────────────────────────────────────────────────────────
import {
  LANDING_LOCALES,
  isLandingLocale,
} from "@/lib/landing-locales";

/** Header con il percorso richiesto, impostato dal middleware. */
export const PATHNAME_HEADER = "x-immaginia-pathname";

/** Lingua di default: l'app è in inglese nativo. */
export const DEFAULT_HTML_LANG = "en";

/**
 * Dal percorso alla lingua da mettere in `<html lang>`. Riusa la stessa
 * tabella dei locali che genera titoli, descrizioni e hreflang, così le tre
 * cose non possono divergere.
 *
 * Qualunque percorso non riconosciuto resta `en`: è la lingua nativa
 * dell'applicazione, non un ripiego.
 */
export const htmlLangFromPath = (pathname: string | null | undefined): string => {
  const segment = String(pathname ?? "")
    .split("?")[0]
    .split("/")
    .filter(Boolean)[0];
  if (!segment || !isLandingLocale(segment)) return DEFAULT_HTML_LANG;
  return LANDING_LOCALES[segment].language;
};
