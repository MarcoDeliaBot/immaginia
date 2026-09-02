// ─────────────────────────────────────────────────────────────────────────────
// IL CARICATORE ON-DEMAND DEI FONT (voce 37, TRANCHE 1).
//
// Prima: 231 @import statici che partivano all'apertura dell'editor. Ora: il
// CSS di una famiglia entra con un <link> SOLO quando la famiglia serve —
// anteprima visibile, selezione, testo già sul foglio che la cita.
//
// Memoizzato per famiglia; il CSS usa font-display:swap, quindi la riga si
// vede subito col font di ripiego e scatta al font vero.
//
// ── haCssFont: PROVA-PER-ERRORI per le sconosciute, elenco per le note ──
// Per una famiglia che non si conosce il 404 resta la risposta più
// economica: accende onerror, la famiglia entra in cache come «caricate» e
// non si riprova, senza un elenco di 294 nomi nel bundle. La lista completa
// resta in scripts/prepara-font-public.mjs, che genera i file in public/.
// ⚠️ MA PER LE FAMIGLIE DI SISTEMA IL 404 NON ERA GRATIS (misurato il 2/9).
// `haCssFont` diceva sempre `true` ignorando il nome — il suo stesso
// commento diceva «i font di sistema: no», e nessuno la chiamava — quindi
// l'editor chiedeva `/fonts/arial/400.css`, Next rispondeva col 404 in HTML
// e il browser scriveva in console «Refused to apply style … MIME type
// ('text/html')». Quattro prove smoke — editor-split, export,
// project-colors, split2 — cadevano su «nessun errore console», e la
// pubblicazione del 2/9 si e' fermata anche per questo.
// Le quindici famiglie che il browser ha già si sanno in anticipo: chiederle
// è l'unico caso in cui la prova-per-errori costa più di quanto risparmi.
// ─────────────────────────────────────────────────────────────────────────────

import { eFamigliaDiSistema } from "./famiglie-di-sistema";

const caricate = new Set<string>();
const inCorso = new Map<string, Promise<void>>();

const slugDi = (nome: string): string => nome.toLowerCase().replace(/\s+/g, "-");

const PESI_PREDEFINITI = ["400", "700"];

const iniettaLink = (href: string): Promise<void> =>
  new Promise((risolvi) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.onload = () => risolvi();
    link.onerror = () => risolvi(); // un 404 di un peso non blocca gli altri
    document.head.appendChild(link);
  });

/** La famiglia ha css scaricabile da /fonts/? (i font di sistema: no) */
export const haCssFont = (nome: string): boolean => !eFamigliaDiSistema(nome);

/** I pesi predefiniti: il pannello non ha bisogno dell'elenco completo. */
export const pesiFont = (_nome: string): readonly string[] => PESI_PREDEFINITI;

/**
 * Carica i CSS di una famiglia. Silenziosa se è di sistema o sconosciuta:
 * il 404 del link accende onerror, la famiglia entra in cache come
 * «caricate» e non si riprova.
 */
export const caricaFontFamily = (nome: string | null | undefined): Promise<void> => {
  if (!nome || caricate.has(nome)) return Promise.resolve();
  // Le famiglie che il browser ha già non si vanno a chiedere: il 404 in HTML
  // costerebbe un errore in console su ogni pagina dell'editor.
  if (!haCssFont(nome)) {
    caricate.add(nome);
    return Promise.resolve();
  }
  const giaInCorso = inCorso.get(nome);
  if (giaInCorso) return giaInCorso;
  if (typeof document === "undefined") return Promise.resolve();
  const slug = slugDi(nome);
  const promessa = Promise.all([
    iniettaLink(`/fonts/${slug}/400.css`),
    iniettaLink(`/fonts/${slug}/700.css`),
  ]).then(() => {
    caricate.add(nome);
    inCorso.delete(nome);
  });
  inCorso.set(nome, promessa);
  return promessa;
};

/** Le famiglie già scaricate in questa sessione. */
export const fontCaricato = (nome: string): boolean => caricate.has(nome);

/** Carica le famiglie citate da una lista di nomi (dedup inclusa). */
export const caricaFontFamiglie = (
  nomi: readonly (string | null | undefined)[],
): Promise<void> =>
  Promise.all(
    [...new Set(nomi)].filter(Boolean).map((n) => caricaFontFamily(n as string)),
  ).then(() => undefined);
