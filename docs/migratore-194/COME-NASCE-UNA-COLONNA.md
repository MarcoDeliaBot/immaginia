# Come nasce una colonna (voce 194, dal 12/9/2026)

Una colonna nuova, una tabella nuova, un indice nuovo: **solo di qui**, mai
a mano sulla produzione.

1. **Dichiara in `src/db/schema.ts`.** Tipo, nullabilità, default e i nomi
   di vincoli e indici **come stanno in produzione** (`*_fkey`, `*_pkey`,
   `*_key`, `*_idx`): lo snapshot deve poter diventare uguale al database
   senza rinominare niente là. `$defaultFn` è un default applicativo, non
   del database: se il database ha un default SQL (per esempio
   `gen_random_uuid()::text`), dichiaralo anche con `.default(sql\`...\`)`.
2. **Genera la migrazione:** `npm run db:generate`. ⚠️ Oggi la CLI
   `drizzle-kit generate` rifiuta la catena (gli snapshot 0008-0011 sono
   copie con lo stesso `prevId`): lo **stesso diff** si ottiene senza cammino
   sulla catena con l'API che il banco usa già —
   `generateMigration(ultimo_snapshot, generateDrizzleJson(schema))`, come in
   `scripts/schema-generazione.mjs` — e scrivendo a mano `journal` (idx
   sequenziale, `when` crescente), `meta/NNNN_snapshot.json` vero (`prevId` =
   id dello snapshot precedente) e il file `drizzle/NNNN_nome.sql`. La CLI
   pretende anche una `DATABASE_URL`: per `generate` basta una URL locale
   finta, non si connette. Se esce un DROP, un RENAME o un ALTER TYPE:
   fermati, non è una migrazione additiva.
3. **Rendi il SQL idempotente e a effetto zero:** `CREATE TABLE IF NOT
   EXISTS`, `ADD COLUMN IF NOT EXISTS`, `CREATE [UNIQUE] INDEX IF NOT
   EXISTS`; per `ADD CONSTRAINT` (che non ha `IF NOT EXISTS`) un blocco
   `DO $$ ... IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '…'
   AND conrelid = '…'::regclass) $$` per **nome**. Lo snapshot non si tocca
   dopo il generate. Guardie: la prova G1
   (`tests/assorbimento-effetto-zero-194.test.ts`) pretende l'effetto zero
   sul banco della baseline; la G2 (`tests/schema-mappa-194`) pretende che
   `generate` ricominci a tacere (`futureStatements` 0).
4. **Mai una `vNN` nuova** in `admin-migrations.ts` (il bootstrap è congelato
   dall'8/9, il rito rifiuta se la firma cambia) e **mai DDL a mano in
   produzione**: neanche «solo questa volta».
5. **PR → ZCode applica dal rito.** Il passo `[db]` del rito di pubblicazione
   fa `--secco` (mostra le pendenti, prova sulla baseline isolata) e poi
   `--applica`, con le ricevute in `drizzle.__immaginia_migrations`. Fusione
   e applicazione sono due passi: il commit non scrive sul database.
