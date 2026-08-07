// ──────────────────────────────────────────────────────────────────────────────
// LE STRINGHE DELLA COLLABORAZIONE, FUORI DAL PACCHETTO INIZIALE (7/8, voce 32).
//
// Il pannello che gestisce chi puo' vedere e modificare un progetto vive nella
// dashboard. `collab.manage` — la sola voce che l'editor mostra — resta in
// `en.ts`; le altre ventisette escono, perche' `en.ts` e' l'unico dizionario
// dentro il pacchetto iniziale e ogni chiave che vive li' la pagano tutte le
// pagine.
// ──────────────────────────────────────────────────────────────────────────────
export const enCollab = {
  "collab.title": "Collaboration",
  "collab.subtitle": "Private review, approvals and recoverable versions",
  "collab.openEditor": "Open editor",
  "collab.reviewState": "Review status",
  "collab.activeLinks": "Active private links",
  "collab.openComments": "Open comments",
  "collab.privateLinks": "Private review links",
  "collab.privateLinksDesc": "Each link expires automatically and can be revoked at any time.",
  "collab.role.viewer": "View only",
  "collab.role.commenter": "Can comment",
  "collab.role.approver": "Can comment and approve",
  "collab.days": "days",
  "collab.createCopy": "Create and copy link",
  "collab.active": "Active",
  "collab.inactive": "Expired or revoked",
  "collab.revoke": "Revoke link",
  "collab.comments": "Review comments",
  "collab.pinned": "Pinned",
  "collab.resolve": "Resolve",
  "collab.reopen": "Reopen",
  "collab.versions": "Versions",
  "collab.versionsDesc": "A version is saved automatically whenever a private review starts.",
  "collab.noVersions": "No versions yet",
  "collab.restore": "Restore",
  "collab.restoreConfirm": "Restore this version? Current content will be replaced, while the version history remains available.",
  "collab.restored": "Version restored",
  "collab.error": "Collaboration data is temporarily unavailable.",
} as const;
