-- 0008 · voce 162 / lettera 217: il contatore dei consumi AI per GIORNO.
-- La tabella del mese (`consumo_ai`, v45) conta il costo; questa conta la
-- finestra corta che ferma l'abuso: 5 operazioni care al giorno gratis,
-- 25 Pro. Stessa forma della gemella, `giorno` al posto di `mese`, stringa
-- UTC «2026-09-11» — stessa legge di `meseDi` (voce 82: niente fusi locali).
-- Il DDL non tocca admin-migrations.ts, congelato dall'adozione della
-- baseline (voce 194): da qui in poi le tabelle nuove nascono qui.
-- Tutte idempotenti. Applicate dal migratore 194 col registro delle ricevute.
CREATE TABLE IF NOT EXISTS "consumo_ai_giorno" (
  "userId" text NOT NULL,
  "giorno" text NOT NULL,
  "operazione" text NOT NULL,
  "n" integer NOT NULL DEFAULT 0,
  "aggiornatoIl" timestamp NOT NULL DEFAULT now(),
  PRIMARY KEY ("userId", "giorno", "operazione")
)
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "consumo_ai_giorno_giorno_idx"
ON "consumo_ai_giorno" ("giorno")
