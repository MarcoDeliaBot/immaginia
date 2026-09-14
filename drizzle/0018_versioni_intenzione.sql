-- 0018 · voce 288-r (lettera 394): le VERSIONI ricordano l'intenzione.
-- project_version salva anche unità di misura e densità: una versione aperta
-- anni dopo si presenta con l'intenzione che aveva. Le versioni vecchie (NULL)
-- ereditano l'intenzione attuale del progetto alla lettura — dichiarato.
-- Idempotente (IF NOT EXISTS). Applicata dal migratore 194.
-- ⚠️ 0018 al ribase alla fusione (regola 6 del giro).
ALTER TABLE "project_version" ADD COLUMN IF NOT EXISTS "unitaMisura" text;--> statement-breakpoint
ALTER TABLE "project_version" ADD COLUMN IF NOT EXISTS "dpi" integer;