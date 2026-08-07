// ──────────────────────────────────────────────────────────────────────────────
// LE STRINGHE DEL LIVELLO SOCIALE, FUORI DAL PACCHETTO INIZIALE (7/8, voce 32).
//
// `en.ts` e' l'unico dizionario dentro il pacchetto iniziale — e' il fallback
// SINCRONO di `t()` — quindi ogni chiave che vive li' la pagano tutte le
// pagine, editor compreso. Queste le mostrano la galleria, i profili pubblici,
// i commenti, le notifiche, le amicizie: superfici che si aprono da sole.
//
// ── ⚠️ DUE CHIAVI SONO RIMASTE IN `en.ts`, ED E' IL PUNTO DI TUTTO ──
// `social.publish` e `social.unpublish` le usa la barra dell'editor. Sono 2 su
// 93. Portare fuori il gruppo INTERO e farlo registrare all'editor avrebbe
// riportato dentro tutte e 93 le chiavi: zero guadagno, con in piu' un giro di
// codice. Quindi escono le altre novantuno e quelle due restano dove sono.
//
// E' anche il motivo per cui il controllo in `check-quality-budgets.mjs` guarda
// le chiavi ESATTE e non il prefisso: per prefisso avrebbe accusato l'editor di
// non registrare un pezzo di cui non usa niente.
//
// ── CHI LE REGISTRA ──
// Le superfici che le mostrano, al momento dell'import: nessun `import()`
// dinamico, quindi nessun istante con le chiavi grezze sullo schermo.
// ──────────────────────────────────────────────────────────────────────────────
export const enSocial = {
  "social.openApp": "Open Immaginia",
  "social.explore.title": "Explore",
  "social.explore.subtitle": "Public designs from the community",
  "social.explore.empty": "No public designs yet",
  "social.explore.emptyDesc": "Publish your first one from the dashboard and it'll appear here.",
  "social.loadMore": "Load more",
  "social.profile.designs": "Public designs",
  "social.profile.empty": "No public designs yet",
  "social.profile.notFound": "Profile not found",
  "social.profile.notFoundDesc": "This @handle doesn't exist (yet).",
  "social.like": "Like",
  "social.like.login": "Sign in to like",
  "social.like.failed": "Couldn't save your like",
  "social.follow": "Follow",
  "social.following": "Following",
  "social.followers": "followers",
  "social.follows": "following",
  "social.follow.login": "Sign in to follow",
  "social.follow.failed": "Couldn't update follow",
  "social.friend.add": "Add friend",
  "social.friend.pending": "Request sent",
  "social.friend.accept": "Accept",
  "social.friend.friends": "Friends",
  "social.friends": "friends",
  "social.friend.requests": "Friend requests",
  "social.friend.reject": "Decline",
  "social.friend.login": "Sign in to add friends",
  "social.use": "Use as template",
  "social.use.desc": "Opens as a new project in your editor, ready to edit.",
  "social.use.login": "Sign in to use this template",
  "social.use.failed": "Couldn't open the template",
  "social.usedTimes": "used {n} times",
  "social.design.notFound": "Design not found",
  "social.comments.title": "Comments",
  "social.comment.placeholder": "Add a comment…",
  "social.comment.send": "Post",
  "social.comment.empty": "No comments yet — be the first!",
  "social.comment.login": "Sign in to comment",
  "social.comment.delete": "Delete",
  "social.comment.deleted": "Comment deleted",
  "social.comment.report": "Report",
  "social.comment.reported": "Reported — thanks, we'll take a look",
  "social.comment.failed": "Couldn't post your comment",
  "social.save": "Save",
  "social.save.title": "Save to collection",
  "social.save.new": "New collection…",
  "social.save.create": "Create",
  "social.save.login": "Sign in to save designs",
  "social.save.failed": "Something went wrong, try again",
  "social.saved.toast": "Saved to “{name}”",
  "social.removed.toast": "Removed from “{name}”",
  "social.message": "Message",
  "social.safety.actions": "Safety actions",
  "social.safety.mute": "Mute profile",
  "social.safety.unmute": "Unmute profile",
  "social.safety.block": "Block profile",
  "social.safety.unblock": "Unblock profile",
  "social.safety.report": "Report",
  "social.safety.reportDesign": "Report this design",
  "social.safety.reportDesc": "Your report is private and will be reviewed by the Immaginia team.",
  "social.safety.reason": "Reason",
  "social.safety.reason.spam": "Spam or scam",
  "social.safety.reason.harassment": "Harassment or bullying",
  "social.safety.reason.inappropriate": "Inappropriate content",
  "social.safety.reason.impersonation": "Impersonation",
  "social.safety.reason.copyright": "Copyright violation",
  "social.safety.reason.other": "Other",
  "social.safety.details": "Additional details (optional)",
  "social.safety.detailsPlaceholder": "Help us understand what happened…",
  "social.safety.sendReport": "Send report",
  "social.safety.reported": "Report sent. Thank you.",
  "social.safety.error": "Action failed. Please try again.",
  "social.safety.blocked": "Profile blocked",
  "social.safety.muted": "Profile muted",
  "social.safety.removed": "Restriction removed",
  "social.gallery.title": "Community gallery",
  "social.gallery.subtitle": "Public projects from the Immaginia community: open them, reuse them as a template and make them yours.",
  "social.picker.title": "Where are you posting it?",
  "social.picker.subtitle": "Pick the network first — we already know the right size.",
  "social.f.profilo": "Profile photo",
  "social.f.copertina": "Cover photo",
  "social.f.copertinaPagina": "Page cover",
  "social.f.quadrato": "Square post",
  "social.f.verticale": "Vertical post",
  "social.f.orizzontale": "Horizontal post",
  "social.f.storia": "Story / Reel",
} as const;
