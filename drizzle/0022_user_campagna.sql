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
  "userId" text PRIMARY KEY REFERENCES "user" ("id") ON DELETE CASCADE,
  -- le quattro valori del cookie, già puliti dalla cattura (trim, niente
  -- caratteri di controllo, 200 caratteri): qui non si ripulisce niente.
  "sorgente" text,
  "medio" text,
  "campagna" text,
  "riferimento" text,
  "creatoIl" timestamp NOT NULL DEFAULT now()
);
--> statement-breakpoint
-- Il riquadro chiede «iscritti per sorgente, ultimi 30 giorni»: l'indice è la
-- sua scansione.
CREATE INDEX IF NOT EXISTS "user_campagna_creato_idx"
  ON "user_campagna" ("creatoIl" DESC);
