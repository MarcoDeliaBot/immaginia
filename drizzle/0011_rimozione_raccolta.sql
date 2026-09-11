-- 0011 · voce 135 / lettera 227: «Rimuovi dalla mia raccolta» senza distruggere.
-- Marco, 13/8: il cliente toglie l'immagine dalla sua raccolta; Immaginia la
-- conserva in un archivio separato. Due colonne additive su `immagine_generata`:
--   · "rimossaIl": quando è uscita dalla raccolta del cliente (NULL = in raccolta);
--   · "pesoByte": il peso conteggiato fino a quel momento, per restituirlo
--     al ripristino senza dovere rileggere `user_file`.
-- Il CREATE TABLE è verbatim dalla v39 (admin-migrations.ts:1340): sul banco
-- vuoto (PGlite, db-locale-finto) le drizzle girano PRIMA del bootstrap — un
-- ALTER IF EXISTS da solo sarebbe stato un no-op e la colonna non sarebbe mai
-- nata in prova. In produzione (a) e (b) sono no-op.
-- Numeri: il primo libero al ribase era 0008 — preso dalla lettera 217
-- (gemello2/217-numeri-limiti-ai); 0009 dalla 219, 0010 dalla 218. Qui 0011.
-- Nessun DROP. admin-migrations.ts resta congelato (voce 194).
-- Tutte idempotenti. Applicate dal migratore 194 col registro delle ricevute.
CREATE TABLE IF NOT EXISTS "immagine_generata" (
  "chiave" text PRIMARY KEY,
  "userId" text NOT NULL,
  "prompt" text NOT NULL DEFAULT '',
  "width" integer NOT NULL DEFAULT 0,
  "height" integer NOT NULL DEFAULT 0,
  "createdAt" timestamp NOT NULL DEFAULT now()
)
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "immagine_generata_user_idx"
ON "immagine_generata" ("userId", "createdAt" DESC)
--> statement-breakpoint
ALTER TABLE "immagine_generata" ADD COLUMN IF NOT EXISTS "rimossaIl" timestamp
--> statement-breakpoint
ALTER TABLE "immagine_generata" ADD COLUMN IF NOT EXISTS "pesoByte" integer
