-- 0007 · voce 248 tranche 1 (v68) + voce 117/lettera 331 (v69)
-- DDL verbatim da src/lib/server/admin-migrations.ts (gemella, PR #44).
-- Tutte idempotenti: la colonna esiste gia nella baseline del 8/9 (no-op),
-- la tabella e l'indice sono nuovi. Applicate dal migratore 194 col
-- registro delle ricevute; il bootstrap admin resta congelato.
ALTER TABLE IF EXISTS "project_share_link" ADD COLUMN IF NOT EXISTS "lastUsedAt" timestamp
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "generazione_ai" (
  "id" text PRIMARY KEY,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "userId" text,
  "operazione" text NOT NULL,
  "modello" text NOT NULL,
  "esito" text NOT NULL,
  "costoStimatoEuro" double precision,
  "dettaglio" text NOT NULL DEFAULT ''
)
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "generazione_ai_created_idx"
ON "generazione_ai" ("createdAt" DESC)
