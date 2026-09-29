-- 0022 · LETTERA 424 (voce 127): la provenienza NON muore — STORICIZZARE.
-- Il buco misurato dal collaudo 127 (provenienza-ciclo-127.mock-test.ts):
-- la FK planner_style_publication_sourceStyleId_fkey è onDelete cascade, e
-- cancellando lo stile sorgente muore anche la pubblicazione RITIRATA — con
-- lei la radice della catena di provenienza delle copie circolanti
-- (planner_style.sourcePublicationId e
-- planner_style_publication.sourcePublicationId restano appesi a un id che
-- non c'è più: «provenienza sconosciuta»).
-- Marco (18/9): sì alla riparazione per STORICIZZARE. La tabella qui sotto è
-- la TOMBSTONE: ricorda la pubblicazione sorgente che la cascata porterà via
-- — id, stile sorgente (id e nome AL MOMENTO della cancellazione), date,
-- titolo e licenza. La scrive la rotta di cancellazione
-- (planner-styles.ts, rotta DELETE /:id) PRIMA del DELETE, solo per le
-- pubblicazioni RITIRATE: le attive non arrivano lì (la rotta risponde 409
-- published-style), quindi «il ciclo pubblico→ritira per i vivi resta com'è».
-- CHI GUARDA UNA COPIA IN CIRCOLAZIONE risale alla catena COMPLETA:
-- sorgente (cancellata ma ricordata) → pubblicazione → ritiro → copia.
-- Idempotente. Applicata dal migratore 194 (rit 194): qui si scrive, NON si
-- applica — nessuno script corre su produzione da questo ramo.
CREATE TABLE IF NOT EXISTS "planner_style_publication_tomba" (
  "id" text PRIMARY KEY,
  -- lo stile sorgente: l'id e il NOME che aveva quando è stato cancellato.
  -- NULL quando non si possono sapere (le tombstone degli orfani già
  -- esistenti, vedi sotto): ciò che non si sa NON si inventa.
  "sourceStyleId" text,
  "sourceStyleName" text,
  -- quando lo stile sorgente è stato cancellato. NULL = data non ricordata
  -- (orfani pre-migrazione): la riga del migratore la mette a now() solo per
  -- le tombstone scritte dal vivo.
  "sourceStyleCancellatoIl" timestamp,
  -- la pubblicazione di provenienza che questa tombstone ricorda (la radice
  -- della catena delle copie: è l'id che le copie portano in
  -- sourcePublicationId). Qui coincide con "id" per le tombstone scritte dal
  -- vivo; resta la colonna portante anche per gli orfani.
  "sourcePublicationId" text,
  -- ciò che la pubblicazione era: congelato al momento della tombstone.
  "title" text,
  "license" text,
  "withdrawnAt" timestamp,
  -- quando la tombstone è nata.
  "tombaIl" timestamp NOT NULL DEFAULT now()
);
--> statement-breakpoint
-- ── LE TOMBSTONE DEGLI ORFANI GIÀ ESISTENTI ──
-- Il buco ha già mangiato qualcosa? I riferimenti a pubblicazioni SPARITE
-- (presenti nelle copie ma senza riga in planner_style_publication) diventano
-- righe ricordate: con l'ID che c'è, e con NULL per nome e data di
-- cancellazione, che non si possono sapere e non si inventano. Idempotente:
-- un rilancio non doppia nulla.
-- ⚠️ Il blocco DO: il replay legacy del migratore 194 esegue questa storia in
-- un ordine in cui le tabelle del planner potrebbero non esistere ancora — la
-- guardia to_regclass salta il backfill (e il PLANNING della query) quando le
-- tabelle non ci sono: senza di esse non c'è nulla da ricordare.
DO $$
BEGIN
  IF to_regclass('"planner_style"') IS NOT NULL
     AND to_regclass('"planner_style_publication"') IS NOT NULL
     AND to_regclass('"planner_style_publication_tomba"') IS NOT NULL THEN
    INSERT INTO "planner_style_publication_tomba"
      ("id", "sourcePublicationId", "sourceStyleCancellatoIl", "tombaIl")
    SELECT r."rif", r."rif", NULL, now()
    FROM (
      SELECT DISTINCT "sourcePublicationId" AS "rif"
        FROM "planner_style"
        WHERE "sourcePublicationId" IS NOT NULL
      UNION
      SELECT DISTINCT "sourcePublicationId" AS "rif"
        FROM "planner_style_publication"
        WHERE "sourcePublicationId" IS NOT NULL
    ) r
    WHERE NOT EXISTS (
      SELECT 1 FROM "planner_style_publication" p WHERE p."id" = r."rif"
    )
    AND NOT EXISTS (
      SELECT 1 FROM "planner_style_publication_tomba" t WHERE t."id" = r."rif"
    );
  END IF;
END $$;
--> statement-breakpoint
