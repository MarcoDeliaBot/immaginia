-- 0018 · voce 151/316 tB (lettera 391): i LIBRI COLLABORATIVI non muoiono più.
-- La tappa A (285) teneva i libri in una mappa del processo, dichiarata
-- effimera: un riavvio li cancellava. La tappa B li mette in riga: una riga
-- per libro (il projectId È il libro), lo stato fuso {operazioni, pagine}
-- in jsonb — la fusione resta nel nucleo puro, la riga la scrive la rotta
-- dopo aver fuso. Idempotente. Applicata dal migratore 194.
-- ⚠️ 0018 al ribase alla fusione (regola 6 del giro): il numero si riassesta
-- se la fusione porta altre migrazioni prima.
CREATE TABLE "libro_collaborativo" (
	"id" text PRIMARY KEY NOT NULL,
	"stato" jsonb NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
