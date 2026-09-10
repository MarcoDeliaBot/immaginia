# Ricevuta canonica del 10 settembre 2026 — le migrazioni successive entrano nel registro

Autorizzazione: Marco, «VAI» del 10/9 (registrata in docs/RICHIESTE-DI-MARCO.md
come P15). Stato iniziale: baseline adottata l'8/9 (`immaginia-production-2026-09-08`,
manifest hash `ea93e8f3`…, legacyDdlHash `b69aa712`…), registro futuro VUOTO,
www alla revisione `892a73d8`. La fusione PR #44 aveva allungato le sorgenti del
bootstrap (v68 voce 248, v69 voce 117/lettera 331) e il passo [db] del rito
rifiutava con «bootstrap storico modificato».

## Atto eseguito, in ordine

1. **Manifest aggiornato**: `docs/migratore-194/baseline-2026-09-08.json`,
   solo `legacyDdlHash` b69aa712… → b1a896d49d788347e489fa09f810a22b96d82491d47d8dfa54c7af77005469a5
   (la firma dell'inventario B+C+altro con le funzioni v68/v69 della gemella).
   Prima del cambio, verifica che l'unica differenza fra il manifest nel DB e
   quello su disco fosse legacyDdlHash.
2. **Ricevuta baseline allineata**: `UPDATE drizzle.__immaginia_baseline` con
   guardia sull'hash vecchio; la copia del manifest dentro la ricevuta e il suo
   hash sono ora quelli del manifest su disco: `8eecf04d042385fb30c37f6f6c18af4fe4b0d0fa08a74048836f74b6543a97e5`.
3. **Tentativo evitato**: le DDL erano state applicate a mano il 9/9 sera
   (fuori dal migratore). Il flusso vuole lo schema identico alla baseline PRIMA
   di registrare le successive: la tabella `generazione_ai` (vuota, 0 righe) e
   l'indice sono stati RITIRATI, la colonna `lastUsedAt` ripristinata identica
   alla fotografia (era gia nella baseline su quattro tabelle: api_token,
   oauth_client, oauth_token, project_share_link).
4. **Migrazione drizzle CUSTOM 0007**: `drizzle/0007_registro_generazioni.sql`
   con le DDL verbatim della gemella, idempotenti (`ALTER TABLE IF EXISTS …
   ADD COLUMN IF NOT EXISTS`, `CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT
   EXISTS`); `drizzle/meta/0007_snapshot.json` = copia del 0006 con id nuovo e
   prevId = id del 0006 (convenzione drizzle per le custom: la sezione «futuro»
   continua a mostrare il diff vero di schema.ts); journal a 8 voci.
   Hash del file: `24601657ce72c9bd6a9afaf046878ab2f26f1ca46e97ea5f69290a2c17947961`.
5. **Secco**: codice 3, «migrazioni future provate sulla baseline isolata»,
   pending [`0007_registro_generazioni`], zero scritture (prova PGlite sul banco).
6. **Applica**: `node --env-file=/home/immaginia/.db-segreto scripts/migra-db.mjs
   --applica --produzione --conferma neondb` → codice 0, «migrazioni future
   applicate e verificate», instructions 3, writes 4, commitState confirmed.
7. **Idempotenza**: seconda applicazione → codice 0, zero scritture.
8. **Stato finale verificato**: `generazione_ai` esiste con l'indice;
   `lastUsedAt` su project_share_link; `drizzle.__immaginia_migrations` con una
   riga (position 1, name `0007_registro_generazioni`, hash 24601657…, statements 3);
   secco ripetuto → codice 0, «baseline verificata, nessuna migrazione futura
   pendente».

## Catena admin e prove

Le funzioni v68/v69 e le chiamate `await v68()/await v69()` restano in
`src/lib/server/admin-migrations.ts` come vuole il test strutturale della
lettera 331: dopo la registrazione sono no-op idempotenti. Le prove del
migratore sono state allineate al nuovo stato canonico: 8 pendenti, 81
istruzioni, 8 ricevute, 243 colonne nel banco vuoto; parita statico/eseguito
con normalizzazione `ALTER TABLE IF EXISTS` → `ALTER TABLE` (le due forme sono
semanticamente equivalenti per il banco); mappa rigenerata (98 tabelle, 764
colonne, ddl 388, padri-multipli 415, timbro del documento aggiornato).
Prove verdi: 76/76 sui cinque file del migratore; coerenza roadmap 1024/1024.

## Cosa NON e stato toccato

Nessun dato applicativo, nessuna riga di utenti o progetti, nessun file del
rito, nessuna chiave. Il backup del database e il ritorno allo stato
precedente restano quelli provati il 8/9 (BASELINE-8-SETTEMBRE.md): il ritorno
siglificherebbe ritirare la riga 0007 del registro e gli oggetti v68/v69.
