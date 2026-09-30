-- 0022 · LETTERA 454 — VOCE 89: LA REGISTRAZIONE DELLA CAMPAGNA.
-- Marco (21/9): SÌ alla tabella `user_campagna` (l'arresto della 443/461-bis).
-- Una riga per iscritto con la provenienza del cookie: il riquadro Admin
-- «Da dove arrivano» è una GROUP BY su questa tabella (30 giorni, per sorgente).
-- I nomi delle colonne sono il mapping dei valori del cookie
-- (s→sorgente, m→medio, c→campagna, r→riferimento — PROPOSTA-443).
--
-- ⚠️ Numero: sulla base di questo ramo il journal è contiguo fino a 0021 e il
-- validatore esige indici sequenziali, quindi qui è 0022 — lo stesso numero
-- portato dai rami 424-provenienza e 450-costo (non ancora fusi). Alla fusione
-- vale la regola 6 del giro: rinumerazione e prevId incatenati.
-- Idempotente. Applicata dal migratore 194 (rit 194): qui si scrive, NON si
-- applica — nessuno script corre su produzione da questo ramo.
CREATE TABLE IF NOT EXISTS "user_campagna" (
  -- le quattro valori del cookie, già puliti dalla cattura (trim, niente
  -- caratteri di controllo, 200 caratteri): qui non si ripulisce niente.
  "userId" text PRIMARY KEY,
  "sorgente" text,
  "medio" text,
  "campagna" text,
  "riferimento" text,
  "creatoIl" timestamp NOT NULL DEFAULT now()
);
--> statement-breakpoint
-- ── LA FK, IN UN DO CON LA GUARDIA ──
-- Il replay legacy del migratore 194 e i banchi di deriva eseguono questa
-- storia in un ordine (o su basi) in cui "user" può non esistere: senza la
-- guardia il CREATE TABLE esplode lì. In produzione la tabella c'è e il
-- vincolo entra; il nome è quello che Postgres dà al REFERENCES inline.
DO $$
BEGIN
  IF to_regclass('"user"') IS NOT NULL
     AND to_regclass('"user_campagna"') IS NOT NULL THEN
    ALTER TABLE "user_campagna" DROP CONSTRAINT IF EXISTS "user_campagna_userId_fkey";
    ALTER TABLE "user_campagna" ADD CONSTRAINT "user_campagna_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE CASCADE;
  END IF;
END $$;
--> statement-breakpoint
-- Il riquadro chiede «iscritti per sorgente, ultimi 30 giorni»: l'indice è la
-- sua scansione.
CREATE INDEX IF NOT EXISTS "user_campagna_creato_idx"
  ON "user_campagna" ("creatoIl" DESC);
