// ─────────────────────────────────────────────────────────────────────────────
// I TERMINI DELLA COMMUNITY: motivi di segnalazione e licenza dichiarata.
//
// Vivono qui, e non nel modulo server, per una ragione di confine: questi
// elenchi li usano insieme la rotta che valida e la scheda che offre le scelte.
// Scriverli due volte significherebbe che un giorno il menu offre un valore che
// il server rifiuta con un 400 che nessuno sa spiegare.
//
// ── ⚠️ «LICENZA DICHIARATA» NON E' UNA LICENZA ──
// Quello che l'autore sceglie qui e' una DICHIARAZIONE D'USO, cioe' come
// vorrebbe che il suo tema venisse usato. Non e' un contratto, non concede
// diritti e non ne toglie: il patto legale vero — con la sua traduzione in
// tutte le lingue e la revisione di un legale italiano — e' materia delle voci
// 129 e 130 della roadmap, e finche' quella non c'e' nessuna riga di codice
// puo' fabbricarla. Per questo NON esiste l'opzione «uso commerciale»: sarebbe
// esattamente la promessa che quelle voci vietano di inventare.
//
// Il valore predefinito e' `non-dichiarata`, ed e' voluto: il silenzio si dice,
// non si interpreta.
// ─────────────────────────────────────────────────────────────────────────────

export const PLANNER_COMMUNITY_REPORT_REASONS = [
  "spam",
  "inappropriate",
  "copyright",
  "impersonation",
  "other",
] as const;

export type PlannerCommunityReportReason =
  (typeof PLANNER_COMMUNITY_REPORT_REASONS)[number];

export const PLANNER_COMMUNITY_LICENSES = [
  "non-dichiarata",
  "uso-personale",
  "remix-attribuzione",
] as const;

export type PlannerCommunityLicense =
  (typeof PLANNER_COMMUNITY_LICENSES)[number];

export const PLANNER_COMMUNITY_LICENSE_DEFAULT: PlannerCommunityLicense = "non-dichiarata";

/** Una licenza che non conosciamo non diventa mai un permesso: torna il silenzio. */
export const plannerCommunityLicense = (value: unknown): PlannerCommunityLicense =>
  typeof value === "string" &&
  (PLANNER_COMMUNITY_LICENSES as readonly string[]).includes(value)
    ? (value as PlannerCommunityLicense)
    : PLANNER_COMMUNITY_LICENSE_DEFAULT;
