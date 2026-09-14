-- 0018 · voce 190-r (lettera 393): la provenienza delle PUBBLICAZIONI.
-- Il residuo della 297 (verdetto voce 190): le revisioni pubblicate di uno
-- stile NON ereditavano la provenienza — la catena «da dove viene» si perdeva
-- alla prima pubblicazione. La colonna eredita planner_style.sourcePublicationId
-- alla creazione e a ogni revisione (la scrive la rotta publish). NULL =
-- stile originale dell'autore. Idempotente. Applicata dal migratore 194.
-- ⚠️ 0018 al ribase alla fusione (regola 6 del giro): il numero si riassesta
-- se la fusione porta altre migrazioni prima (la 391 usa 0018 sul SUO ramo).
ALTER TABLE "planner_style_publication" ADD COLUMN IF NOT EXISTS "sourcePublicationId" text;
