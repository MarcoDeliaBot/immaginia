-- 0012 · voce 10 tranche 3 / lettera 258: la tabella del freno condiviso nasce
-- dal migratore, non da un CREATE a runtime. `rate_limit_bucket` ha tre colonne
-- (chiave, conteggio, finestra_inizio timestamptz) e la chiave primaria sulla
-- chiave. Il DDL è verbatim da `rate-limit-store-pg.ts:56-60`: quel file lo
-- emetteva a runtime alla prima chiamata quando il database non era governato;
-- da questa migrazione in poi la tabella esiste per chi arriva su un banco
-- fresco, e lo store smette di emettere DDL quando il database è governato
-- (idempotente, effetto zero in produzione: la tabella c'è già o nasce qui).
-- Tutte idempotenti. Applicate dal migratore 194 col registro delle ricevute.
CREATE TABLE IF NOT EXISTS "rate_limit_bucket" (
  "chiave" text PRIMARY KEY,
  "conteggio" int NOT NULL,
  "finestra_inizio" timestamptz NOT NULL
)
