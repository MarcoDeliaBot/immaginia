# Semine e backfill nel bootstrap storico (voce 194 T2 Commit 3)

Il bootstrap storico (B: `admin-migrations.ts`) contiene istruzioni DDL (CREATE,
ALTER, DROP) e istruzioni **DML** (INSERT, UPDATE, DELETE). La mappa del migratore
(`schema-mappa.mjs`) conta i DDL (`ddlStatements`) ma non i DML. Questo documento
li elenca per padre B, con file:riga.

## Istruzioni DML nel bootstrap storico (10 istruzioni)

| riga | tipo | tabella | cosa fa |
|------|------|---------|---------|
| 174 | UPDATE | user | Promuove a superuser (claim-superuser, v3) |
| 202 | UPDATE | user | Marca betaStorico (v3) |
| 779 | UPDATE | brand_kit | Riassegna id = userId (voce 26, migrazione brand kit) |
| 789 | UPDATE | brand_kit | Attiva il primo kit per utente (voce 26) |
| 1612 | INSERT | premio_evento | Registra l'uso di un premio (voce premio, uso) |
| 1619 | INSERT | premio_evento | Registra l'uso di un premio (voce premio, secondo tipo) |
| 1726 | INSERT | storage_budget | Semina il budget storage globale ('globale') |
| 1981 | UPDATE | feedback | Segna il feedback come accolta (voce feedback) |

## Dipendenze dai dati

- `UPDATE user SET role = 'superuser'`: dipende dall'esistenza di un utente
  con email corrispondente. Su banco vuoto non fa nulla.
- `INSERT INTO premio_evento`: dipende dall'esistenza della riga padre in
  `premio_uso` (foreign key). Senza padri, non inserisce nulla.
- `UPDATE brand_kit`: dipende dall'esistenza di righe `brand_kit` con id NULL.
  Su banco vuoto, non fa nulla.
- `INSERT INTO storage_budget`: sempre eseguito (id fisso 'globale').

## Perché la T2 non li tocca

Le istruzioni DML sono **dati**, non struttura. Il migratore canonico governa
la **struttura** (tabelle, colonne, vincoli, indici). Il DML resta nel bootstrap
storico perché:
1. Non interferisce con la baseline (il manifest conta solo DDL)
2. Sono operazioni idempotenti o condizionate (IF NOT EXISTS, ON CONFLICT)
3. La loro rimrazione nel migratore canonico è materia della T3b, una famiglia
   alla volta, come da ordine del DECISO del 5/9

La misura `dmlStatements` per padre è proposta per `schema-mappa.mjs --out`:
il conteggio oggi è **10** (tutti in padre B).
