-- 0021 · voce 186 (incarico 14): il taccuino della rilettura delle lingue.
-- Le firme «va bene» / «corretta» del pannello di rilettura delle bozze della
-- roadmap pubblica. NON è il registro delle bozze — quello resta l'elenco
-- BOZZE_NON_VERIFICATE nei contenuti, l'unico modo ammesso di togliere una
-- lingua. Una riga per (locale, chiave), con l'eventuale testo corretto.
-- Idempotente (IF NOT EXISTS). Applicata dal migratore 194.
-- Rinumerata 0021 alla fusione (regola 6).
CREATE TABLE IF NOT EXISTS "roadmap_revisione" (
	"id" text PRIMARY KEY,
	"locale" text NOT NULL,
	"chiave" text NOT NULL,
	"stato" text NOT NULL,
	"testo" text,
	"autoreId" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "roadmap_revisione_unica" ON "roadmap_revisione" ("locale", "chiave");
