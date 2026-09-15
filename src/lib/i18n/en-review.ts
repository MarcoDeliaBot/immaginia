// ─────────────────────────────────────────────────────────────────────────────
// LE STRINGHE DELLA REVISIONE, FUORI DAL PACCHETTO INIZIALE (voce 248, 3/9).
//
// Stessa mossa di en-collab.ts (voce 32): l'editor non mostra mai queste
// trentasette chiavi, e ogni chiave che vive in en.ts la pagano tutte le
// pagine. Le registrano all'import la pagina di revisione, il pannello
// collaborazione e la pagina dell'ospite. Le due che la navbar dell'editor
// usa (`review.linkCreated`, `review.linkError`) restano in en.ts.
// Il budget «peso totale per aprire l'editor» le ha chieste: si paga il posto.
// ─────────────────────────────────────────────────────────────────────────────
export const enReview = {
  "review.unavailable": "The review is temporarily unavailable. Please try again.",
  "review.commentSent": "Comment sent",
  "review.nameRequired": "Enter your name first",
  "review.approved": "Design approved",
  "review.changesRequested": "Changes requested",
  "review.expired": "This review link is no longer active",
  "review.expiredDesc": "Ask the project owner for a new private link.",
  "review.private": "Private review",
  "review.statusApproved": "Approved",
  "review.statusChanges": "Changes requested",
  "review.statusReview": "In review",
  "review.refresh": "Refresh review",
  "review.noPreview": "A preview is not available yet. Ask the owner to save the project again.",
  "review.title": "Review and approval",
  "review.yourName": "Your name",
  "review.requestChanges": "Request changes",
  "review.approve": "Approve",
  "review.comments": "Comments",
  "review.noComments": "No comments yet",
  "review.guest": "Guest",
  "review.pinPlaced": "Pin placed on the design",
  "review.clickHint": "Click the design to pin your comment to an exact point.",
  "review.commentPlaceholder": "Write a clear comment…",
  "review.send": "Send comment",
  "review.pinTool": "Pin",
  "review.areaTool": "Area",
  "review.areaHint": "Drag on the image to select an area",
  "review.areaPlaced": "Area selected: write the comment",
  "review.reply": "Reply",
  "review.replyPlaceholder": "Your reply…",
  "review.replySent": "Reply sent",
  "review.compare": "Compare versions",
  "review.compareHint": "Drag the slider for before/after",
  "review.closeCompare": "Close",
  "review.comparePrima": "Before",
  "review.compareDopo": "After",
  "review.currentVersion": "Current version",
} as const;

