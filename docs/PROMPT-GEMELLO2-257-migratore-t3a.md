# LETTERA D'INCARICO 257 — il migratore, Tranche 3a: lo snapshot drizzle assorbe le tabelle già dichiarate (incarico 194, tranche 3a; esecutore: Gemello 2)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: `drizzle-kit generate` oggi vorrebbe eseguire **82 istruzioni** (23 CREATE TABLE) su
  tabelle che in produzione **esistono già**: l'ultimo snapshot (0011) conosce 31 tabelle,
  `schema.ts` ne dichiara 56. Le migrazioni 0008-0011 hanno snapshot copiati dal 0007.
- **Cosa si fa**: la migrazione **0012** di assorbimento (idempotente, effetto zero in produzione)
  con lo snapshot **vero**, e le due guardie della 201: G1 «effetto zero» e G2 «generate tace».
- **Chi**: Gemello 2, ramo `gemello2/194-migratore-t3a`, 3 commit.
- **Fatto quando**: `futureStatements` 0 nella mappa; G1 senza differenze; conti del migratore
  aggiornati e dichiarati; il rito in `--secco` vede la sola 0012 pendente.
- **Non si tocca**: i 12 SQL già in `drizzle/`, il manifesto, `admin-migrations.ts`, il rito,
  registri, `package.json`. Zero contatti con la produzione.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. La T2 è fusa
> (079354e8a, 11/9): bootstrap congelato a v69, le 9 `ensure*` osservatori (`schema-governato.ts`),
> `semine.md`, `migra-db-aggiorna-manifesto.mjs`. Dall'11/9 esistono `drizzle/0008-0011`, applicate
> sul vivo col migratore PRIMA del deploy (ROADMAP:1485-1491). La 201 (§3.1-3.2) descrive la T3a;
> D1-D3 sono confermate («Conferme del Cantiere», 201:102-120). Il numero 0012 è riservato a questa
> tranche (CODA-344-371:7, LETTERA-343:24). Ricevuta = commit spinto. Mai su main.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- Rami: `astra/194-migratore-t0`, `astra/194-migratore-t1`, `gemello2/194-migratore-t2` (fusi).
  Nessun `*t3a*` su origin al 12/9. `ls-remote --heads origin | grep 194`: se compare, fermati.
- `ls drizzle/`: l'ultima è `0011_rimozione_raccolta.sql`. Se esiste una 0012, fermati e scrivilo.
- Rimisura: `node scripts/schema-mappa.mjs --out ~/mis-257/mappa-prima.json` (env -u DATABASE_URL).
  Se `futureStatements` è già 0, la voce è chiusa: arresto con la misura.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| snapshot ultimo | `drizzle/meta/0011_snapshot.json` | **31 tabelle**; `prevId` = id del 0007 (`1e0e99c0…`) |
| catena rotta | `meta/0008-0011` | tutti 31 tabelle; 0009 e 0011 puntano al 0007, 0010 al 0008: copie, non generati |
| dichiarate | `src/db/schema.ts` (1.250 righe) | **56** `pgTable(`; `quota_persona` a :1202 (la sola delle quattro nuove) |
| non dichiarate fra le 0008-0011 | `schema.ts` | `consumo_ai_giorno`, `moderation_action`, `immagine_generata`: grep 0 |
| cosa farebbe generate | `docs/migratore-194/mappa.json:16` | `futureStatements: 82` (mappa a 2ba3deb2f, campo commit 5e688389f) |
| il file leggibile | `docs/migratore-194/generate-futuro.sql` | **81** istruzioni: 23 CREATE TABLE, 8 ADD COLUMN, 19 ADD CONSTRAINT, 22 CREATE INDEX, 9 UNIQUE INDEX; **zero** `quota_persona`: è indietro di una migrazione, nessuno script lo scrive |
| le 23 tabelle | `generate-futuro.sql` | brand_kit, feed_scorsa, oauth ×3, piano_assegnato, planner ×12, project_ops, project_presence, richiesta_contatto, ticket_event, ticket_feedback |
| le 8 colonne | idem | project_share_link.lastUsedAt, project.note, review_comment.w/h/parentCommentId, ticket_message.bozza/bozzaDi, ticket.roadmapTitolo |
| misure assenti | `mappa.json` `measures` | niente `invisibleColumns`, niente `dmlStatements` (la 201 §3.2 le chiede) |
| mappa | `mappa.json:4-16` | tables 100, columns 780, ddlStatements 399, outsideStatements 307 |
| conti congelati | `tests/migra-db-194.test.ts:111,121-123` | 12 pendenti / 92 istruzioni / 12 ricevute / 272 colonne |
| cancello mappa | `tests/schema-mappa-194.test.ts:29-33` | rilegge `mappa.json` e `<!-- padri-multipli:N -->` in `MIGRATORE-CANONICO-MAPPA.md` |
| generate | `package.json:112`, `drizzle.config.ts:6-8` | `npx drizzle-kit generate`; migrate/push rifiutati |
| stesso diff senza CLI | `scripts/schema-generazione.mjs:15-16` | `generateMigration(ultimo snapshot, schema.ts)` |
| doc promessa dalla T2 | `docs/migratore-194/` | `COME-NASCE-UNA-COLONNA.md` **non esiste** (201:186-191) |
| D1-D3 | 201:83-120 | una migrazione per le dichiarate; default planner `gen_random_uuid()::text` sui 5 id; nomi espliciti (`public_design_projectId_key`, `_fkey`) |

## 2. La cura (in ordine, con i nomi dei file)
1. **`schema.ts` prende la forma della produzione** (D2, D3; `baseline-2026-09-08.json` è la
   fotografia). Per ognuna delle 82 istruzioni una riga di ricevuta: «istruzione → oggetto in
   produzione → identico / diverso in X → cosa ho cambiato». Ordine del DECISO: OAuth, feed_scorsa,
   richiesta_contatto, ticket_*, project_*, piano_assegnato, brand_kit, i 12 planner.
   **D4 (da confermare da ZCode)**: dichiari anche `consumo_ai_giorno`, `moderation_action`
   (+`propostoDa`) e `immagine_generata` (+`rimossaIl`, `pesoByte`) copiando 0008/0009/0011 e le
   v35/v39: sono nel registro drizzle ma fuori dallo snapshot, e la T3b le troverebbe a metà.
2. **`npm run db:generate`** → `drizzle/0012_assorbimento_dichiarate.sql` + `meta/0012_snapshot.json`
   **vero** (`prevId` = id del 0011), journal idx 12 con `when` crescente. Se la CLI pretende
   `DATABASE_URL`, una URL locale finta: generate non si connette. Poi rendi il SQL idempotente
   (201 §3.1.2: `IF NOT EXISTS` su TABLE/COLUMN/INDEX; `ADD CONSTRAINT` dentro `DO $$ … IF NOT
   EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '…') $$` per **nome**). Lo snapshot non
   si tocca dopo il generate. Rigenera `generate-futuro.sql` dal `sql` di `generazione()` (0 righe).
3. **Le guardie**: `scripts/schema-mappa.mjs` aggiunge `invisibleColumns` (colonne della
   fotografia senza dichiarazione in `schema.ts`) alle `measures`; `tests/schema-mappa-194` la
   rilegge. Mappa rigenerata `--out docs/migratore-194/mappa.json` e marcatore padri-multipli.
4. **`tests/migra-db-194.test.ts:111,121-123`**: 13 pendenti, 92+N istruzioni, 13 ricevute,
   272+M colonne — i numeri li misuri sul banco e li dichiari nella ricevuta.
5. **`docs/migratore-194/COME-NASCE-UNA-COLONNA.md`** (30 righe, 201:186-191): `schema.ts` →
   `db:generate` → SQL idempotente → mai `vNN`, mai DDL a mano → PR → ZCode applica dal rito.

Fuori territorio: la T3b (le 41 mai dichiarate: user, project, board, storage_*…), la T3c,
`rate_limit_bucket` (lettera 258), la 0013 (lettera 343), il manifesto (`legacyDdlHash` non
cambia: B, C e altro restano identici), il rito, i registri, `package.json`.

## 3. Le prove (prima rosse, poi verdi)
1. **G1** `tests/assorbimento-effetto-zero-194.test.ts` (PGlite): banco della baseline come
   `migra-db-baseline-flow.mjs` (A2+B+C+altro, poi 0007-0011), `fotografia()` prima, la 0012,
   `fotografia()` dopo → `differenzeCatalogo(prima, dopo)` **vuoto**. Controllo positivo: una
   copia della 0012 con un indice rinominato → una differenza; un `IF NOT EXISTS` tolto → errore.
2. **G2**: `futureStatements === 0` nella mappa rigenerata e `invisibleColumns` misurato (numero
   nella ricevuta, non 0: è la fine della T3, non di questa tranche).
3. **Migratore** `migra-db-194`: secco → 13 pendenti; applica → 13 ricevute; seconda corsa → 0
   scritture; `bootstrap-congelato-194` resta 4/4 (la firma non cambia); `schema-mappa-194` verde.
4. Su banco vuoto la 0012 gira DOPO 0008-0011: le tabelle nascono da loro, lei le trova (i CREATE
   della 0012 sono no-op); su banco «produzione» tutto no-op. Entrambi i casi nella prova 1.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit            # nessun not ok; i cinque file della 194 + i tuoi
npm run test:budgets         # tetti fermi
env -u DATABASE_URL node scripts/schema-mappa.mjs --out docs/migratore-194/mappa.json
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`. Zero rete nelle
prove (il contatore della 194).

## 5. La ricevuta
Tre commit (schema.ts + ricevuta per istruzione; 0012 + snapshot + journal + conti; guardie +
mappa + doc) con: mappa prima/dopo (tables, columns, futureStatements, invisibleColumns), la
tabella «istruzione → produzione → decisione», G1/G2 col numero e i controlli positivi, i
cancelli con l'uscita, e le righe proposte per il rito: `--secco` → 3 con la sola 0012 pendente,
`--applica` → 0, seconda corsa → 0. Condizioni di arresto: generate emette un DROP, un RENAME
o un ALTER TYPE; la fotografia diverge da `schema.ts` oltre nomi e default (elencalo, non
scegliere); una 0012 già su origin. L'arresto con la misura è una consegna.
