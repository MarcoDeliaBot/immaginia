-- 0009 · voce 163 / lettera 219: «chi ha proposto» distinto da «chi ha deciso».
-- La riga 163 di Marco (17/8): «il registro tiene chi ha proposto e chi ha
-- deciso in due campi distinti fin da subito, anche quando il proponente è
-- una persona». Oggi `moderation_action` ha solo `attoreId`; qui nasce
-- `propostoDa`. Fase 2 passerà un id diverso; oggi applicaModerazione scrive
-- `propostoDa ?? attoreId` (D1: quando propone e decide la stessa persona i
-- due campi portano lo stesso id).
-- Il CREATE TABLE è verbatim dalla v35 (admin-migrations.ts:1193): sul banco
-- vuoto la tabella nasce già con la colonna — lezione della 227. Il DDL non
-- tocca admin-migrations.ts, congelato dall'adozione della baseline (voce
-- 194). Il primo libero era 0008, preso dalla lettera 217 (gemello2/
-- 217-numeri-limiti-ai): qui 0009, per non litigare alla fusione.
-- Tutte idempotenti. Applicate dal migratore 194 col registro delle ricevute.
-- (Senza IF EXISTS sull'ALTER: la mappa statica non digerisce quella forma,
-- e la tabella è garantita dal CREATE sopra nella stessa migrazione.)
CREATE TABLE IF NOT EXISTS "moderation_action" (
  "id" text PRIMARY KEY,
  "userId" text NOT NULL,
  "azione" text NOT NULL,
  "motivo" text,
  "fino" timestamp,
  "attoreId" text,
  "createdAt" timestamp NOT NULL DEFAULT now()
)
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "moderation_action_user_idx"
ON "moderation_action" ("userId", "createdAt" DESC)
--> statement-breakpoint
ALTER TABLE "moderation_action" ADD COLUMN IF NOT EXISTS "propostoDa" text
