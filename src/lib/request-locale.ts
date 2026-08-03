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
/**
 * La lingua scelta dall'utente, quando il percorso non ne dichiara una.
 *
 * ── PERCHE' SERVE (29/7, Marco: «da mobile Chrome si ostina a tradurre») ──
 * Il 28/7 avevo corretto `<html lang>` DOPO il montaggio di React. Non poteva
 * bastare, e lo screenshot di Marco lo dimostra: Chrome legge l'HTML come
 * arriva dal server e decide li'. Quando il JavaScript parte, la proposta di
 * traduzione e' gia' comparsa.
 *
 * Quindi la lingua deve essere GIA' giusta nell'HTML servito. L'unica cosa che
 * il server puo' sapere e' il cookie che il selettore di lingua scrive insieme
 * a localStorage.
 *
 * ── LA REGOLA, E PERCHE' NON E' «VINCE IL COOKIE» ──
 * Sulle pagine pubbliche localizzate (`/it_it`, `/en_us`) il CONTENUTO e'
 * quello del percorso: dichiarare italiano su una pagina inglese perche'
 * l'utente preferisce l'italiano sarebbe una bugia — rompe hreflang e fa
 * leggere l'inglese con fonetica italiana agli screen reader (WCAG 3.1.1).
 * Il cookie decide solo dove il percorso tace: dashboard, editor, demo — cioe'
 * proprio dove l'interfaccia parla la lingua scelta.
 */
export const htmlLangDaCookie = (
  pathname: string | null | undefined,
  cookie: string | null | undefined,
): string => {
  const segment = String(pathname ?? "").split("?")[0].split("/").filter(Boolean)[0];
  if (segment && isLandingLocale(segment)) return LANDING_LOCALES[segment].language;
  const scelta = String(cookie ?? "").trim().toLowerCase();
  // Solo lettere e trattino: un cookie manomesso non deve poter scrivere
  // qualunque cosa dentro un attributo del documento.
  if (/^[a-z]{2}(-[a-z]{2})?$/.test(scelta)) return scelta;
  return DEFAULT_HTML_LANG;
};

export const htmlLangFromPath = (pathname: string | null | undefined): string => {
  const segment = String(pathname ?? "")
    .split("?")[0]
    .split("/")
    .filter(Boolean)[0];
  if (!segment || !isLandingLocale(segment)) return DEFAULT_HTML_LANG;
  return LANDING_LOCALES[segment].language;
};

/** Direzione del documento già nell'HTML iniziale: niente salto LTR→RTL. */
export const htmlDirFromPath = (
  pathname: string | null | undefined,
  cookie?: string | null,
): "ltr" | "rtl" => {
  const language = htmlLangDaCookie(pathname, cookie);
  return language.toLowerCase().startsWith("ar") ? "rtl" : "ltr";
};
