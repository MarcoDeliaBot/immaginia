// ──────────────────────────────────────────────────────────────────────────────
// LE STRINGHE DELLA REPUTAZIONE — FUORI DAL PACCHETTO INIZIALE (5/8, voce 32).
//
// `en.ts` e' l'unico dizionario che viaggia nel pacchetto iniziale: e' il
// fallback SINCRONO di `t()`, quindi non si carica pigramente come gli altri 31.
// Ogni chiave che vive li' dentro la pagano TUTTE le pagine, editor compreso.
//
// Queste 24 chiavi le usa la pagina Reputazione, e l'editor non le mostra mai: valgono
// **1059 byte** sul pacchetto iniziale.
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

export const enReputazione = {
  "rep.title": "Reputation and opportunities",
  "rep.subtitle": "Built on verified facts: helpful critiques, approved projects, published work. Not on likes.",
  "rep.how": "Where it comes from",
  "rep.portfolio": "Your portfolio",
  "rep.portfolioEmpty": "Nothing published yet. Publishing is what makes work visible.",
  "rep.critiques": "Critiques you received",
  "rep.critiquesEmpty": "No critiques yet. Ask for one on a published work.",
  "rep.helpful": "This helped me",
  "rep.helpfulDone": "Marked as helpful",
  "rep.availability": "Your availability",
  "rep.skills": "What you can do",
  "rep.headline": "One line about you",
  "rep.save": "Save",
  "rep.saved": "Saved",
  "rep.briefs": "Open requests",
  "rep.briefsEmpty": "No open requests right now.",
  "rep.newBrief": "Post a request",
  "rep.briefTitle": "What do you need",
  "rep.briefDesc": "Details",
  "rep.briefDeadline": "Days to deliver",
  "rep.publish": "Publish",
  "rep.matches": "Suitable people",
  "rep.fitsYou": "This one is for you",
  "rep.notEnough": "Not enough data yet for a judgement.",
} as const;

