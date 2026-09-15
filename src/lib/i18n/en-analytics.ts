// ──────────────────────────────────────────────────────────────────────────────
// LE STRINGHE DI ANALYTICS — FUORI DAL PACCHETTO INIZIALE (5/8, voce 32).
//
// `en.ts` e' l'unico dizionario che viaggia nel pacchetto iniziale: e' il
// fallback SINCRONO di `t()`, quindi non si carica pigramente come gli altri 31.
// Ogni chiave che vive li' dentro la pagano TUTTE le pagine, editor compreso.
//
// Queste 21 chiavi le usa la pagina Analytics, e l'editor non le mostra mai: valgono
// **1277 byte** sul pacchetto iniziale.
//
// ⚠️ **NESSUNO LE IMPORTA DA `en.ts`, NEMMENO COME TIPO.** Finche' il file che
// sta nel pacchetto iniziale TOCCA questo modulo webpack li tiene insieme e il
// risparmio sparisce — misurato due volte il 4/8 con due strade diverse prima di
// capirlo. Il tipo si compone in `chiavi.ts`, che a runtime non esiste.
//
// ⚠️ **CHI LE REGISTRA**: le superfici che le mostrano, al momento dell'import.
// Nessun `import()` dinamico, quindi nessun istante con le chiavi grezze sullo
// schermo. Che ogni consumatore sia coperto lo verifica un controllo in
// `check-quality-budgets.mjs`, che segue il grafo degli import.
// ──────────────────────────────────────────────────────────────────────────────

export const enAnalytics = {
  "an.title": "Your numbers",
  "an.subtitle": "Which of your published works get seen, opened and reused — and which don't.",
  "an.period7": "7 days",
  "an.period30": "30 days",
  "an.impressions": "Seen in the gallery",
  "an.opens": "Opened",
  "an.remixes": "Reused",
  "an.hearts": "Hearts",
  "an.exports": "Your exports",
  "an.exportsHint": "The only number here that counts even if you publish nothing.",
  "an.openRate": "Open rate",
  "an.openRateNone": "Nobody has seen it go by yet",
  "an.table": "Work by work",
  "an.published": "Published",
  "an.neverOpened": "{n} published works nobody opened in this period.",
  "an.neverOpenedWhy": "Not a failure by itself: it usually means they are not being found, not that they are not liked.",
  "an.emptyTitle": "You have not published anything yet",
  "an.emptyBody": "These numbers only exist for works published in the gallery: private projects have none, and that is what the numbers are, not a limitation.",
  "an.unavailableTitle": "The numbers are not available right now",
  "an.unavailableBody": "This is not a zero: we are showing nothing rather than showing you a page of zeroes that would read as a failure of your work.",
  "an.privateNote": "Private projects have no numbers: only what you publish in the gallery does.",
} as const;

