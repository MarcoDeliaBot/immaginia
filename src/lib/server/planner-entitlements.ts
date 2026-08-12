import { createPlannerEntitlementsResolver } from "@/features/planner/planner-entitlements";
import { pianoDi, pianoDiAffidabile } from "@/lib/server/abbonamento";

/** L'unico ingresso server: il browser non decide piano, quote o firma. */
export const plannerEntitlementsForUser = createPlannerEntitlementsResolver(pianoDi);

/** L'export non puo scambiare un guasto commerciale per un account Gratis. */
export const plannerExportEntitlementsForUser = createPlannerEntitlementsResolver(pianoDiAffidabile);
