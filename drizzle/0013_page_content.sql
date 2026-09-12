-- 0013 · voce 90 tranche 2 / lettera 267: `page_content` entra in `schema.ts`
-- e nel registro del migratore. Il DDL è verbatim dal bootstrap
-- (admin-migrations.ts:593-604): in produzione la tabella esiste dal bootstrap
-- stesso, quindi qui è un no-op; sul banco vuoto la crea. Append-only: ogni
-- salvataggio dal pannello inserisce una riga nuova, così esiste sempre una
-- versione precedente a cui tornare. `page_content_latest_idx` copre la lettura
-- dell'ultima riga per pagina. admin-migrations.ts resta congelato (voce 194).
-- Tutte idempotenti. Applicate dal migratore 194 col registro delle ricevute.
CREATE TABLE IF NOT EXISTS "page_content" (
  "id" text PRIMARY KEY,
  "page" text NOT NULL,
  "content" text NOT NULL,
  "authorId" text,
  "createdAt" timestamp NOT NULL DEFAULT now()
)
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "page_content_latest_idx"
ON "page_content" ("page", "createdAt")
