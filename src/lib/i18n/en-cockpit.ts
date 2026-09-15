// ──────────────────────────────────────────────────────────────────────────────
// LE STRINGHE DEL CREATIVE COCKPIT — FUORI DAL PACCHETTO INIZIALE (5/8, voce 32).
//
// `en.ts` e' l'unico dizionario che viaggia nel pacchetto iniziale: e' il
// fallback SINCRONO di `t()`, quindi non si carica pigramente come gli altri 31.
// Ogni chiave che vive li' dentro la pagano TUTTE le pagine, editor compreso.
//
// Queste 27 chiavi le usa la testata della Dashboard, e l'editor non le mostra mai: valgono
// **1503 byte** sul pacchetto iniziale.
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

export const enCockpit = {
  "cockpit.greet.morning": "Good morning, {name}.",
  "cockpit.greet.afternoon": "Good afternoon, {name}.",
  "cockpit.greet.evening": "Good evening, {name}.",
  "cockpit.resume.question": "Shall we pick up where you left off?",
  "cockpit.resume.title": "Pick up where you left off",
  "cockpit.resume.continue": "Continue editing",
  "cockpit.resume.preview": "Preview",
  "cockpit.resume.duplicate": "Duplicate",
  "cockpit.resume.publish": "Publish",
  "cockpit.resume.published": "Already public",
  "cockpit.resume.state.draft": "This project is ready to be finished.",
  "cockpit.resume.state.public": "Published and visible in the gallery.",
  "cockpit.resume.state.untitled": "It has no name yet: give it one and you will find it again.",
  "cockpit.empty.title": "Your first project starts here",
  "cockpit.empty.body": "Nothing to resume yet. Choose a path on the right: a template is the fastest way to see how it works.",
  "cockpit.create.title": "Create something new",
  "cockpit.create.subtitle": "Choose how to start your next project",
  "cockpit.create.ai": "Create with AI",
  "cockpit.create.aiHint": "Describe it and get a first draft",
  "cockpit.create.template": "Start from a template",
  "cockpit.create.templateHint": "Hundreds ready to make yours",
  "cockpit.create.blank": "Create a blank project",
  "cockpit.create.blankHint": "From scratch, at the size you want",
  "cockpit.create.planner": "Planner Studio",
  "cockpit.create.plannerHint": "Build a linked planner for screen or print",
  "cockpit.create.formats": "Or pick a format",
  "cockpit.search.placeholder": "Search your projects, templates and formats…",
} as const;

