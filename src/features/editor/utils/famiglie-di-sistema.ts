// ─────────────────────────────────────────────────────────────────────────────
// LE FAMIGLIE CHE IL BROWSER RISOLVE DA SE' (2/9)
//
// Generiche CSS piu' i caratteri installati su quasi ogni sistema. NON hanno un
// foglio di stile in `/fonts/<slug>/`, e chiederglielo produce un 404 che Next
// serve come pagina HTML — da cui, in console:
//
//   Refused to apply style from '/fonts/arial/400.css' because its MIME type
//   ('text/html') is not a supported stylesheet MIME type
//
// ⚠️ QUESTO NON E' L'ELENCO DELLE FAMIGLIE SELF-HOSTED, e non deve diventarlo.
// Quelle sono 294, le genera `scripts/prepara-font-public.mjs`, e tenerle nel
// bundle e' esattamente cio' che il caricatore evita restando prova-per-errori:
// per una famiglia sconosciuta il 404 e' la risposta piu' economica che ci sia.
// Qui stanno soltanto le quindici che si sa GIA' che non ci sono, e che quindi
// non vale la pena di andare a chiedere.
// ─────────────────────────────────────────────────────────────────────────────

export const FAMIGLIE_DI_SISTEMA: ReadonlySet<string> = new Set([
  // Le parole chiave generiche del CSS: non sono nemmeno nomi di famiglia.
  "serif",
  "sans-serif",
  "monospace",
  "cursive",
  "fantasy",
  "system-ui",
  "ui-sans-serif",
  "ui-serif",
  "ui-monospace",
  // I caratteri di sistema che l'editor propone: installati, non scaricabili.
  "arial",
  "helvetica",
  "times new roman",
  "georgia",
  "courier new",
  "verdana",
]);

/** Il nome come lo confronta l'insieme: senza spazi ai bordi, minuscolo. */
export const normalizzaFamiglia = (nome: string): string =>
  nome.trim().toLowerCase();

/** La famiglia e' una di quelle che il browser ha gia'? */
export const eFamigliaDiSistema = (nome: string | null | undefined): boolean =>
  Boolean(nome) && FAMIGLIE_DI_SISTEMA.has(normalizzaFamiglia(nome as string));
