// ──────────────────────────────────────────────────────────────────────────────
// LE STRINGHE DELL'ASSISTENZA, FUORI DAL PACCHETTO INIZIALE (5/8, voce 32).
//
// ── PERCHE' ESISTONO QUI, E CHI LE HA FATTE USCIRE ──
// `en.ts` e' l'unico dizionario che sta nel pacchetto iniziale: e' il fallback
// SINCRONO di `t()`, quindi non si puo' caricare pigramente come gli altri 31.
// Ogni chiave che vive li' dentro la pagano TUTTE le pagine, editor compreso.
//
// Queste 29 chiavi le usano due superfici sole — la pagina Assistenza e il
// modulo di segnalazione — e l'editor non le mostra mai.
//
// ⚠️ **NON e' manutenzione opportunistica: e' un conto pagato.** Il 5/8
// spostare «Premi» e «Impostazioni» nel menu dell'avatar (voci 51 e 52) ha
// portato l'icona `Gift` dentro un chunk condiviso che l'editor scarica, e il
// budget e' diventato rosso: **423.695 su 423.500**, 195 byte oltre. La regola
// del progetto — scritta nella release 40 e ribadita da Marco il 4/8, «non
// aumentare nuovamente il budget» — dice che una funzione **paga il suo posto**
// invece di far alzare il tetto. Questo e' il pagamento.
//
// ── ⚠️ NESSUNO LE IMPORTA DA `en.ts`, NEMMENO COME TIPO ──
// Finche' il file che sta nel pacchetto iniziale TOCCA questo modulo — anche
// solo con `import type` — webpack li tiene insieme e il risparmio sparisce.
// Misurato due volte il 4/8 con due strade diverse prima di capirlo. Il tipo si
// compone in `chiavi.ts`, che a runtime non esiste.
//
// ── CHI LE REGISTRA ──
// Le due superfici che le mostrano, al momento dell'import (`support-client.tsx`
// e `report-dialog.tsx`). Nessun `import()` dinamico, quindi nessun istante con
// le chiavi grezze sullo schermo — che sarebbe il difetto peggiore per un
// risparmio di byte.
// ──────────────────────────────────────────────────────────────────────────────

export const enSupport = {
  "support.title": "Support center",
  "support.subtitle": "Report a problem, follow its progress and talk directly with the Immaginia team.",
  "support.new": "New request",
  "support.myTickets": "My requests",
  "support.empty": "No requests yet",
  "support.emptyDesc": "When you need us, open a request and track every reply here.",
  "support.unavailable": "Support is temporarily unavailable. Please try again shortly.",
  "support.created": "Request created",
  "support.subject": "Subject",
  "support.subjectPlaceholder": "Briefly describe what you need",
  "support.category": "Category",
  "support.message": "Details",
  "support.messagePlaceholder": "Tell us what happened and how we can reproduce it…",
  "support.cancel": "Cancel",
  "support.create": "Create request",
  "support.send": "Send reply",
  "support.select": "Select a request or create a new one",
  "support.team": "Immaginia team",
  "support.you": "You",
  "support.replyPlaceholder": "Write a reply…",
  "support.category.bug": "Bug",
  "support.category.suggestion": "Suggestion",
  "support.category.report": "Report",
  "support.category.account": "Account and access",
  "support.category.other": "Other",
  "support.status.open": "Open",
  "support.status.progress": "In progress",
  "support.status.resolved": "Resolved",
  "support.status.closed": "Closed",
  "support.closeTicket": "I've solved it",
  "support.closedConfirmation": "Request closed",
  "support.feedbackTitle": "How did it go?",
  "support.feedbackDescription": "Your request is already closed. If you like, tell us how the support experience was.",
  "support.rating.negative": "Not satisfied",
  "support.rating.neutral": "Okay",
  "support.rating.positive": "Satisfied",
  "support.feedbackComment": "Would you like to add anything? (optional)",
  "support.feedbackPlaceholder": "A comment helps us improve…",
  "support.notNow": "Not now",
  "support.feedbackSend": "Send feedback",
  "support.feedbackThanks": "Thank you for your feedback.",
  "support.closedTitle": "This request is closed",
  "support.closedDescription": "If you need more help, open a new request.",
} as const;

