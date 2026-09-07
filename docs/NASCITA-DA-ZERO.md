# NASCITA DA ZERO — il gesto unico e perché i migratori sono due (voce «nascita», incarico 125, 4/9/2026)

**Cosa fa il comando.** `npm run db:nasci` (script `scripts/nasci-db.mjs`) su un
`DATABASE_URL` dato esegue, in ordine: (a) le migrazioni drizzle
(`drizzle-kit migrate`), (b) `runAdminMigrations()` — **la stessa funzione che
chiama `admin.ts:134`**, importata, non copiata — e (c) le nove famiglie di
tabelle idempotenti di `ensure-product-tables.ts`. Stampa il conteggio di
tabelle e colonne di `project` prima e dopo.

**Il rifiuto.** Il comando non tocca niente senza `NASCITA_CONFERMA=<nome-db>`
(esattamente il nome del database in `DATABASE_URL`) e rifiuta sempre un host
che contenga `prod`. Il rifiuto avviene **prima** di aprire qualunque
connessione.

**Perché i migratori sono due** (misura 3/9, incarico 100 conferma):
`starred`, `folderId`, `archived` stanno in `drizzle/0001_security_foundation.sql`;
`note` e la quota-cancellazione stanno in `admin-migrations.ts`; nessuno dei due
da solo produce uno schema completo, insieme sì. **Quale sia il canonico non lo
decide questo documento**: lo sta misurando l'incarico 100
(`docs/DERIVA-MIGRAZIONI-100.md`).

**⚠️ Il limite di oggi (3-4/9).** La prova della nascita (`e2e/test-nascita-pg.ts`)
è consegnata **NON ESEGUISTA** (arresto 1): il Postgres di prova locale (banco
`pg125`) oggi non parte — immagini podman assenti, e il rito per costruzione non
le scarica — e il passo (b) parla col driver di produzione `neon-http`
(`src/db/drizzle.ts`), che al banco locale (TCP + wsproxy WebSocket) comunque
non arriva. Su un `DATABASE_URL` di prova Neon il comando è pronto; le prove del
rifiuto girano e sono verdi ovunque.

Base: `origin/main` `07ea69c2`.
