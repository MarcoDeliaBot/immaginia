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
// ── haCssFont: la scelta è PROVA-PER-ERRORI, non un elenco nel bundle ──
// Un link che dà 404 (font di sistema, slug assente) accende onerror, la
// famiglia entra in cache come «caricate» e non si riprova: zero byte di
// elenco nel bundle. La lista completa resta in
// scripts/prepara-font-public.mjs, che genera i file in public/.
// ─────────────────────────────────────────────────────────────────────────────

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
export const haCssFont = (_nome: string): boolean => true;

/** I pesi predefiniti: il pannello non ha bisogno dell'elenco completo. */
export const pesiFont = (_nome: string): readonly string[] => PESI_PREDEFINITI;

/**
 * Carica i CSS di una famiglia. Silenziosa se è di sistema o sconosciuta:
 * il 404 del link accende onerror, la famiglia entra in cache come
 * «caricate» e non si riprova.
 */
export const caricaFontFamily = (nome: string | null | undefined): Promise<void> => {
  if (!nome || caricate.has(nome)) return Promise.resolve();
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
