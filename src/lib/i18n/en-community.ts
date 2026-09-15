// ─────────────────────────────────────────────────────────────────────────────
// LE STRINGHE DELLA COMMUNITY, FUORI DAL PACCHETTO INIZIALE (15/8, voce 125).
//
// `en.ts` è l'unico dizionario dentro il pacchetto iniziale: `t()` lo usa come
// ripiego SINCRONO, quindi ogni chiave che vive lì la paga chi apre la home, la
// dashboard e l'editor — anche chi la Community non la apre mai.
//
// ⚠️ QUESTE 48 SONO USCITE PER UN NUMERO, NON PER GUSTO. Con loro dentro `en.ts`
// il tetto «Peso totale per aprire l'editor» è passato da 1.676.774 B a
// 1.679.575 B — 2.275 B sopra il limite — mentre il JavaScript **iniziale**
// della rotta editor non è cresciuto di un byte (401.701 B prima e dopo): non
// era codice dell'editor, era dizionario che viaggiava con tutti.
//
// ── PERCHÉ QUI L'ESTRAZIONE È SICURA ──
// `en-critique.ts` avverte che un pezzo differito che REGISTRA il frammento se
// lo riporta dentro al conteggio. La Community ha un solo ingresso —
// `dynamic(import("planner-studio-dialog"))` dal cockpit — e la rotta editor non
// la raggiunge. Non è una promessa: `tests/planner-community-i18n-125.test.ts`
// cammina il grafo degli import dalla pagina dell'editor e diventa rosso il
// giorno in cui qualcuno collega le due cose.
//
// ⚠️ E IL RISCHIO OPPOSTO: una chiave tolta da `en.ts` e non registrata cade sul
// proprio NOME GREZZO (terzo gradino di `translate()`). La registrazione vive in
// UN solo posto — `src/features/planner/planner-community-dictionary.ts` — e la
// importa soltanto la radice della superficie, `planner-studio-dialog.tsx`, con
// un import statico: quando la superficie è sullo schermo, le sue stringhe ci
// sono già. La presentazione (`planner-community-parts.tsx`) resta pura.
// ─────────────────────────────────────────────────────────────────────────────

export const enCommunity = {
  "planner.community.search.label": "Search community themes",
  "planner.community.search.placeholder": "Title, description or author",
  "planner.community.search.submit": "Search",
  "planner.community.search.busy": "Searching…",
  "planner.community.search.clear": "Clear",
  "planner.community.more": "Show more themes",
  "planner.community.more.busy": "Loading…",
  "planner.community.end": "You have seen every published theme.",
  "planner.community.empty": "The gallery will grow with published themes.",
  "planner.community.empty.hint": "You can keep creating and using themes offline.",
  "planner.community.none": "No themes for “{query}”.",
  "planner.community.none.hint": "Try another word, or clear the search.",
  "planner.community.by": "by",
  "planner.community.authorUnknown": "author unavailable",
  "planner.community.copies": "copies",
  "planner.community.favorites": "favourites",
  "planner.community.favorite.add": "Save to favourites",
  "planner.community.favorite.remove": "Remove from favourites",
  "planner.community.favorite.signin": "Sign in to save favourites.",
  "planner.community.use": "Use and save copy",
  "planner.community.incompatible": "Not compatible",
  "planner.community.noDescription": "A theme shared by the Immaginia community.",
  "planner.community.report": "Report",
  "planner.community.report.reason": "Reason for the report",
  "planner.community.report.send": "Send",
  "planner.community.report.cancel": "Cancel",
  "planner.community.report.sent": "Report sent: moderation will see it.",
  "planner.community.report.duplicate": "You had already reported this theme.",
  "planner.community.report.signin": "Sign in to report a theme.",
  "planner.community.report.limit": "Too many reports today: try again tomorrow.",
  "planner.community.license": "Declared use",
  "planner.community.license.none": "Not declared",
  "planner.community.license.personal": "Personal use",
  "planner.community.license.remix": "Remix with attribution",
  "planner.community.license.note": "A declaration by the author, not a licence.",
  "planner.community.description": "Description (optional)",
  "planner.community.publish": "Publish",
  "planner.community.skipped": "{n} themes could not be read and were skipped.",
  "planner.community.error": "The community could not be read: the themes shown may be out of date.",
  "planner.community.error.descriptionLong": "The description is too long.",
  "planner.community.error.license": "Choose one of the declared uses available.",
  "planner.community.report.gone": "This theme is no longer published.",
  "planner.community.report.failed": "The report could not be sent.",
  "planner.community.reason.spam": "Spam or advertising",
  "planner.community.reason.inappropriate": "Inappropriate content",
  "planner.community.reason.copyright": "Infringes my copyright",
  "planner.community.reason.impersonation": "Impersonates someone else",
  "planner.community.reason.other": "Other",
} as const;

