-- 0022 · LETTERA 452 — VOCE 151: IL LIBRO È DEL PROPRIETARIO + GLI INVITATI.
-- Marco (21/9): il modello è binario, dentro/fuori — niente ruoli a gradi.
-- Una riga per invito: chi compare in `invito_libro` vede e scrive il libro
-- (dopo il proprietario, che c'è sempre); chi non c'è prende 404 senza
-- sapere che il libro esiste — il tampone del 15/9 resta il muro, il
-- verdetto non si sposta: resta l'UNICO punto di `libro-collaborativo.ts`.
-- PK doppia: lo stesso utente non si invita due volte allo stesso libro.
-- Il proprietario non ha riga qui: il suo diritto passa da `projects.userId`.
--
-- ⚠️ Numero: sulla base di questo ramo il journal è contiguo fino a 0021 e il
-- validatore esige indici sequenziali, quindi qui è 0022 — lo stesso numero
-- portato dai rami 424, 450 e 454 (non ancora fusi). Alla fusione vale la
-- regola 6 del giro: rinumerazione e prevId incatenati.
-- DOTTRINA RAW (0021/424/450/454): la tabella vive SOLO in questo SQL, non è
-- dichiarata in schema.ts — il tentativo spezzava il replay dello stage B del
-- banco. Snapshot = copia secca della precedente (id nuovo + prevId).
-- Idempotente. Applicata dal migratore (rito 194): qui si scrive, NON si
-- applica — nessuno script corre su produzione da questo ramo.
CREATE TABLE IF NOT EXISTS "invito_libro" (
	"libroId" text NOT NULL,
	"userId" text NOT NULL,
	"invitatoDa" text NOT NULL,
	"creatoIl" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "invito_libro_libroId_userId_pk" PRIMARY KEY ("libroId", "userId")
);
--> statement-breakpoint
-- ── LE FK, IN UN DO CON LA GUARDIA ──
-- Il replay legacy del migratore e i banchi di deriva eseguono questa storia
-- in un ordine (o su basi) dove "user" o "projects" possono non esistere:
-- senza la guardia il blocco esplode lì (l'errore «relation does not exist»
-- smascherato dalla 454). In produzione le tabelle ci sono e i vincoli
-- entrano; il nome è quello che Postgres dà al REFERENCES inline.
DO $$
BEGIN
  IF to_regclass('"projects"') IS NOT NULL
     AND to_regclass('"invito_libro"') IS NOT NULL THEN
    ALTER TABLE "invito_libro" DROP CONSTRAINT IF EXISTS "invito_libro_libroId_fkey";
    ALTER TABLE "invito_libro" ADD CONSTRAINT "invito_libro_libroId_fkey"
      FOREIGN KEY ("libroId") REFERENCES "projects" ("id") ON DELETE CASCADE;
  END IF;
  IF to_regclass('"user"') IS NOT NULL
     AND to_regclass('"invito_libro"') IS NOT NULL THEN
    ALTER TABLE "invito_libro" DROP CONSTRAINT IF EXISTS "invito_libro_userId_fkey";
    ALTER TABLE "invito_libro" ADD CONSTRAINT "invito_libro_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE CASCADE;
  END IF;
END $$;
