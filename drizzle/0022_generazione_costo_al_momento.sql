-- 0022 · LETTERA 450 — VOCE 117, STRADA B: il costo al momento.
-- Marco (21/9): una sola colonna di collegamento `generazione_ai.chiave` (il
-- JOIN invece del duplicato: una sola fonte del vero) e il costo SCRITTO nella
-- generazione quando avviene — il listino vivo non riscrive la storia.
--
-- ⚠️ Numero: il numero è il prossimo contiguo del journal SU QUESTA BASE (la 424-
-- provenienza, non ancora fusa, porterà la sua e alla fusione vale la
-- regola 6 del giro: rinumerazione e prevId incatenato).
--
-- NULL per le righe vecchie, DUE volte: il retro-collegamento onesto della
-- misura 447 — NESSUNA retro-popolazione né per chiave (non è derivabile con
-- certezza) né per costo (il costo di ieri non si riscrive).
-- Idempotente. Applicata dal migratore 194 (rit 194): qui si scrive, NON si
-- applica — nessuno script corre su produzione da questo ramo.
ALTER TABLE "generazione_ai" ADD COLUMN IF NOT EXISTS "chiave" text;
--> statement-breakpoint
ALTER TABLE "generazione_ai" ADD COLUMN IF NOT EXISTS "costoEuro" numeric;
--> statement-breakpoint
-- La FK verso la giacenza, con ON DELETE SET NULL: la potatura e la rimozione
-- dalla raccolta cancellano la riga di `immagine_generata` e NON devono
-- bloccarsi né cancellare la cronologia del costo — la generazione resta, il
-- suo collegamento alla foto sparisce (la foto non c'è più: è il verso onesto).
-- Il blocco DO con la guardia to_regclass: il replay legacy del migratore 194
-- esegue questa storia in un ordine in cui le due tabelle possono non esistere
-- ancora — senza di esse non c'è vincolo da porre.
DO $$
BEGIN
  IF to_regclass('"generazione_ai"') IS NOT NULL
     AND to_regclass('"immagine_generata"') IS NOT NULL THEN
    ALTER TABLE "generazione_ai" DROP CONSTRAINT IF EXISTS "generazione_ai_chiave_fkey";
    ALTER TABLE "generazione_ai" ADD CONSTRAINT "generazione_ai_chiave_fkey"
      FOREIGN KEY ("chiave") REFERENCES "immagine_generata" ("chiave") ON DELETE SET NULL;
  END IF;
END $$;
--> statement-breakpoint
-- L'indice del join: le domande dell'Admin (il costo della singola immagine)
-- partono dalla chiave.
CREATE INDEX IF NOT EXISTS "generazione_ai_chiave_idx" ON "generazione_ai" ("chiave");
