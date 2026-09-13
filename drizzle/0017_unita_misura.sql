-- 0017 · voce 288/184 Fase 1 (lettera 372): IL DOCUMENTO SA CHI È.
-- `unitaMisura` dichiara l'intenzione (px = schermo, mm/cm/in = carta),
-- `dpi` la densità di partenza (96 schermo, 300 stampa): tutto il resto
-- (fisico da pixel e viceversa) deriva da qui, in src/lib/server/misura-fisica.ts.
-- I progetti esistenti restano px/96 (no-op di fatto). NOT NULL con default:
-- nessuna riga da riscrivere. `project_version` NON si tocca in questa fase
-- (le versioni ereditano l'intenzione del progetto — lettera 372, Passo 0.3).
-- Idempotente. Applicata dal migratore 194 col registro delle ricevute.
-- ⚠️ `ALTER TABLE "project"` SENZA `IF EXISTS` sulla tabella (idioma 0009):
-- la mappa statica non digerisce quella forma, e la tabella è garantita dal
-- CREATE di 0000 nella stessa catena.
ALTER TABLE "project" ADD COLUMN IF NOT EXISTS "unitaMisura" text NOT NULL DEFAULT 'px'
--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN IF NOT EXISTS "dpi" integer NOT NULL DEFAULT 96
