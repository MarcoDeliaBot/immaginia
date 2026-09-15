// ──────────────────────────────────────────────────────────────────────────────
// LE STRINGHE DELLE BACHECHE, FUORI DAL PACCHETTO INIZIALE (7/8, voce 32).
//
// Le bacheche sono una superficie a se': si aprono da `/board`, e l'editor non
// ne mostra **nessuna** stringa. `en.ts` e' l'unico dizionario dentro il
// pacchetto iniziale, quindi queste ventun chiavi le pagavano anche le pagine
// che non le useranno mai.
// ──────────────────────────────────────────────────────────────────────────────
export const enBoard = {
  "board.title": "Board",
  "board.subtitle": "Move each project through draft, work, review and approval.",
  "board.empty": "No projects here yet.",
  "board.emptyAll": "You have no projects yet. Create one and it will appear here.",
  "board.moveTo": "Move to",
  "board.team": "Team",
  "board.invite": "Invite by email",
  "board.inviteAction": "Invite",
  "board.remove": "Remove",
  "board.noMembers": "Only you, for now.",
  "board.openProject": "Open",
  "board.roleOwner": "Owner",
  "board.roleApprover": "Approver",
  "board.roleEditor": "Editor",
  "board.roleCommenter": "Commenter",
  "board.stageBozza": "Draft",
  "board.stageLavorazione": "In progress",
  "board.stageRevisione": "In review",
  "board.stageControlloTesti": "Proofreading",
  "board.stageApprovato": "Approved",
  "board.stagePubblicato": "Published",
} as const;

