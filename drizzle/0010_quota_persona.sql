-- 0010 · voce 161 / lettera 218: il registro delle quote PER PERSONA.
-- La riga 161 di Marco (17/8): «regalare quota costa soldi veri all'azienda,
-- quindi non è un potere amministrativo ma un potere di spesa». Il registro
-- si aggiunge e non si riscrive (chi, quanto, a chi, quando, perché): stesso
-- patto append-only di `moderation_action`. `tipo` ∈ regalo | freno |
-- sospendi | riabilita — un registro solo per la generosità e il freno,
-- letti insieme dalla stessa lib (quota-persona.ts).
-- Il CREATE TABLE è nuovo (nessuna gemella nel bootstrap): sul banco vuoto
-- la tabella nasce qui. admin-migrations.ts resta congelato (voce 194).
-- Numeri: il primo libero al ribase era 0009, preso dalla lettera 219
-- (gemello2/219-ruoli-e-moderazione); questa branca parte dal D5 della 217
-- (che tiene 0008). Qui 0010, per non litigare alla fusione.
-- Tutte idempotenti. Applicate dal migratore 194 col registro delle ricevute.
CREATE TABLE IF NOT EXISTS "quota_persona" (
  "id" text PRIMARY KEY,
  "userId" text NOT NULL,
  "tipo" text NOT NULL,
  "unita" integer,
  "motivo" text NOT NULL,
  "attoreId" text,
  "scadeIl" timestamp,
  "createdAt" timestamp NOT NULL DEFAULT now()
)
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "quota_persona_user_idx"
ON "quota_persona" ("userId", "createdAt" DESC)
