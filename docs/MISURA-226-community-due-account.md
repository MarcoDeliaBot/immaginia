# MISURA 226 — la Community a due account veri: perché oggi non gira, e cosa la sblocca

> Incarico 226 · voce **122** tranche 1 · misurato su `origin/main`@`ff3492c3`.
> **Verdetto: arresto alla misura** (condizioni previste dalla lettera:
> «l'arresto con la misura è una consegna»). Il banco finto (PGlite dietro
> l'endpoint HTTP di Neon) copre le LETTURE delle rotte della Community, ma
> **ogni scrittura** del percorso richiesto passa da `getDbTx()`, che pretende
> un Postgres «wire» (WebSocket): su questo box non ne esiste nessuno, e
> `package.json` (dipendenze) non si tocca per mandato.

## 1 · Cosa è stato misurato

### 1.1 Il banco parte e le migrazioni Admin girano (il §2.6 NON è il blocco)

`spawn node scripts/db-locale-finto.mjs --porta=N` + attesa di «database finto
pronto» + `runAdminMigrations()`: **OK**. Le quattro tabelle `planner_style*`
nascono dal bootstrap, la semina di `autore-226` / `visitatore-226` in `"user"`
riesce, e le letture vere rispondono (misurato: `plannerEntitlementsForUser`
sul banco → `{accessPlan:"ultra", accessSource:"beta", …}`). Il fallback
`preparaSchema` di `e2e/banco-community-125.ts:122` non serve: le tabelle ci
sono.

### 1.2 Le scritture della Community pretendono un Postgres «wire»

Tutte le scritture del percorso della lettera passano da `getDbTx()`
(`src/db/drizzle-tx.ts`): `drizzle-orm/neon-serverless` su un **Pool** con
WebSocket. Contate nel codice:

- `planner-styles.ts`: **4 × `getDbTx()`** — `insertPrivate` (crea stile),
  `PATCH /:id`, `POST /:id/publish`, `POST /gallery/:id/copy`;
- `planner-community-db.ts`: `write: getDbTx` (riga 163) — preferiti,
  segnalazioni e moderazione girano in `connessione.transaction(...)`
  (righe 215 / 261 / 314).

Il driver HTTP invece **non ha transazioni per costruzione**
(`drizzle-orm/neon-http/session.js:152`):
`"No transactions support in neon-http driver"` — misurato lanciando
`db.transaction(...)` con `DB_LOCALE_FINTO` attiva.

E il Pool punta l'host della `DATABASE_URL` (`127.0.0.1:5432`): il finto
ascolta sulla SUA porta HTTP e parla solo `POST /sql`. Misurato:
`TRANSAZIONE THROW: [object ErrorEvent]` — la connessione WebSocket resta
senza ascoltatore.

### 1.3 Il finto non è «meno transazionale di Neon» per un dettaglio

L'endpoint del finto accetta anche lotti `{queries:[…]}`, ma li esegue
istruzione per istruzione su PGlite: ogni `db.exec` è una transazione implicita
a sé. Misurato su PGlite: `pg_advisory_xact_lock` FUORI da un BEGIN «OK» — cioè
il lock si prende e si lascia nell'istruzione stessa. Il `hashtext`-lock con
cui `publish` e `copy` serializzano le corse **non terrebbe** attraverso il
lotto: servirebbe lo stesso un BEGIN vero attorno al lotto.

### 1.4 Nessun Postgres «wire» sul box

`podman` assente, `docker` assente, nessun `pg-gateway`/ponte wire in
`node_modules`, e `package.json` è congelato dalla lettera. Le rotte vere con
sessioni vere girano **solo** davanti a un Postgres raggiungibile via wire —
che è esattamente ciò che la MISURA-172 chiamava «ramo Neon».

## 2 · Cosa resta vero della lettera (e cosa consegno)

- La bozza di prova è scritta e allegata: `e2e/test-community-due-account-226.ts`
  (posizione prevista dalla lettera per i file che non stanno in `test:unit`).
  Copre i sette passi a–g con HTTP + SELECT diretta e i due controlli
  positivi. **Non gira oggi**: al passo a riceve 503, perché `insertPrivate`
  passa da `getDbTx` (§1.2). Resta il sasso di partenza per la tranche 2.
- Il passo 0 della lettera è rispettato: nessun ramo in attesa, nessun
  `due-account` su origin, `delete(subscriptions)`-parlare non pertinente qui.
- Fuorimandato e non toccato: `package.json`, registri, `e2e/*` esistenti.

## 3 · Cosa sblocca la tranche 2 (tre strade, ognuna una decisione)

1. **Il finto parla anche v2**: estendere `db-locale-finto.mjs` con il
   protocollo WebSocket v2 di Neon (stesso PGlite, pipe wire) — lavoro vero,
   nessuna dipendenza nuova, e ne beneficiano TUTTE le prove che oggi fermano
   le scritture davanti al banco.
2. **Il ramo Neon di collaudo** (la richiesta già registrata dalla MISURA-172,
   decisione di Marco): `DATABASE_URL` vera di collaudo + le stesse sessioni
   firmate; la bozza qui allegata diventa eseguibile togliendo il banco.
3. **Un `planner-styles` che scriva senza transazioni**: non lo propongo — le
   transazioni lì proteggono lock e contatori (publish, copy), toglierle è un
   cambiamento di design, non di prova.

---
*Misura consegnata da Gemello 2 (incarico 226). Nessun file di produzione
toccato; `package.json`, registri e gli e2e esistenti restano intatti.*
