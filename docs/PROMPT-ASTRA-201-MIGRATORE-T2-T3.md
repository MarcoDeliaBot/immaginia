# LETTERA D'INCARICO 201 — IL MIGRATORE CANONICO, tranche 2 e 3 (incarico 194; esecutore: Gemello 2 — Astra è impegnato, 10/9)

## IN BREVE (dieci righe, per Marco)

- **Problema**: oggi le tabelle del database le creano tre pezzi di codice diversi, da soli, a ogni avvio. Il migratore nuovo (194) governa solo una parte.
- **Obiettivo**: le tabelle nascono **solo** dal migratore. I vecchi creatori si spengono.
- **Tranche 2** (un ramo, 4 commit): i vecchi creatori smettono di scrivere quando il database è governato; un test vieta di aggiungerci DDL nuovo; un comando aggiorna il manifesto senza mani sul DB.
- **Tranche 3** (più rami): il registro drizzle viene allineato alla produzione, una famiglia di tabelle per volta, con due guardie: la migrazione non cambia nulla in produzione, e `generate` dice zero. Alla fine i vecchi creatori si cancellano.
- **Chi fa cosa**: Gemello 2 scrive codice e prove su PGlite, mai contro la produzione. ZCode fonde e lancia il rito, che scrive in produzione.
- **Tre decisioni** (D1, D2, D3, sezione 1) che ZCode conferma alla fusione della Tranche 2.
- **Fine**: nella mappa `outsideStatements`, `futureStatements` e `invisibleColumns` sono tutti **0**.

Il resto della lettera è il dettaglio per l'esecutore.

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a 4debf265f
> (produzione online a 50e8d41b7, ricevuta del rito 633c411f3). Continua la
> 194 (T0 mappa, T1 `migra-db.mjs`: e90d95d7, d94a7583, fusi il 5/9). Da
> allora sono successe tre cose che cambiano il terreno: l'8/9 la produzione
> è stata **adottata** come baseline (`docs/migratore-194/BASELINE-8-SETTEMBRE.md`,
> 93cb392e2); il 10/9 la **prima migrazione futura** è entrata nel registro
> (`0007_registro_generazioni`, 50e8d41b7); e il 9/9 il rito si è **fermato**
> con «bootstrap storico modificato» perché una PR aveva allungato
> `admin-migrations.ts` (v68, v69). ZCode ha deciso il 5/9 l'ordine delle
> tranche e la regola «vince la produzione» (`docs/migratore-194/DECISO-ZCODE.md`).
> Questa lettera le esegue. Ricevuta = commit spinto. Mai su main. Registri e
> `package.json` non si toccano. **Zero contatti con la produzione**: la
> chiave vive in `/home/immaginia/.db-segreto` e la legge solo il passo [db]
> del rito (`scripts/local-linux/immaginia-publish:331-354`), che lancia ZCode.

## 0. Le regole (le stesse della 194, più tre)

1. **Ricevuta = commit spinto e leggibile**: cosa hai misurato, cosa hai
   cambiato, le prove con i numeri, i cancelli con l'uscita, ciò che NON hai
   fatto. Rami: `gemello2/194-migratore-t2`, poi `gemello2/194-migratore-t3a`,
   `gemello2/194-migratore-t3b-<famiglia>` (uno per famiglia), `gemello2/194-migratore-t3c`.
   (Se torna Astra, stesso schema con prefisso `astra/`.)
   Ognuno nasce sopra il precedente **fuso** (ZCode fonde fra una tranche e
   l'altra: la T3 non parte finché la T2 non è su main).
2. **Non tocchi**: `ROADMAP.md`, `docs/STATO.html`, `docs/DOVE-SIAMO.md`,
   `scripts/check-roadmap-consistency.mjs`, `scripts/genera-lista.mjs`,
   `package.json` (una riga npm nuova la scrivi nella ricevuta, la incolla ZCode).
3. **Zero produzione**: nessun `DATABASE_URL` vero, mai `drizzle-kit push/migrate`
   (già rifiutati in `drizzle.config.ts:6-8`). Le prove girano su PGlite col
   banco della 194 (`scripts/schema-mappa.mjs` → `banco`, `migra-db-baseline-flow.mjs`
   → baseline ricostruita). Ogni scrittura in produzione la fa **il rito**,
   con `--secco` → 3 → `--applica`, e la firma ZCode.
4. **I tetti non si alzano**; `as any` in `src` oggi 133 (tetto 238): non cresce.
5. **Tre misure sui file prima di costruire**. I numeri qui sotto sono del 10/9:
   rimisurali, scrivi i tuoi accanto, dove non tornano vince la tua misura.
6. **L'arresto con la misura è una consegna.**
7. **Non si inventa storia**: i sette SQL storici, `0007_registro_generazioni`,
   il manifesto `baseline-2026-09-08.json` e la ricevuta nel DB non si toccano
   a mano. L'unico campo del manifesto che può cambiare è `legacyDdlHash`, e
   solo con il comando che la T2 costruisce (§2.5).
8. **Vince la produzione** (DECISO-ZCODE §2): dove `schema.ts` e la fotografia
   divergono, `schema.ts` prende la forma della fotografia — tipi, default,
   NOT NULL **e nomi** di vincoli e indici. Nessun RENAME, nessun DROP in
   produzione.
9. **Zero effetti**: ogni migrazione di riassorbimento, applicata a un banco
   che è già la produzione, non deve cambiare **nulla** nel catalogo (§3.2, G1).

## 1. Il terreno, misurato il 10/9

| misura | valore | dove |
|---|---|---|
| baseline adottata | 8/9, `drizzle.__immaginia_baseline` (una riga, singleton) + `drizzle.__immaginia_migrations` (registro futuro); i 7 SQL storici **assorbiti, non eseguiti** | `BASELINE-8-SETTEMBRE.md`, ricevuta `ricevuta-p10-adozione-2026-09-08.json` |
| fotografia di produzione | 96 tabelle, 753 colonne, 747 vincoli, 217 indici (8/9); dal 10/9 + `generazione_ai` con indice, + `lastUsedAt` | `baseline-2026-09-08.json` (chiavi `tables/columns/constraints/indexes`), `RICEVUTA-CANONICA-10-SETTEMBRE.md` |
| registro futuro | 1 riga: position 1, `0007_registro_generazioni`, 3 istruzioni | idem |
| manifesto | `legacyDdlHash` b1a896d4… = firma dell'inventario B+C+altro (`schema-sorgenti.mjs`, `firma()` di `migra-db-baseline-firma.mjs`); il rito rifiuta se cambia (`migra-db-baseline-flow.mjs:33`) | il 9/9 ha fermato il rito; il 10/9 aggiornato **a mano**, con `UPDATE` sul DB fuori dal migratore |
| `schema.ts` | 1.230 righe, **55** tabelle dichiarate | produzione 96 → **41 tabelle mai dichiarate** (274 colonne): abuse_review, app_setting, board, board_allegato, board_card, board_check, board_column, board_comment, board_member, brief, consenso_ordine, consumo_ai, creator_profile, critique, font_pairing_db, immagine_generata, link_visita, mcp_idempotenza, moderation_action, page_content, posto_promo, preferenza_utente, premio_codice, premio_evento, premio_sconto, premio_speso, premio_uso, project_member, proposta, publish_run, quest_notice, recesso_richiesta, roadmap_vote, short_link, storage_budget, storage_raccolta, storage_reservation, storage_utente, stripe_evento, text_style, user_file |
| colonne di produzione su tabelle dichiarate che `schema.ts` non nomina (conta per stringa, da rimisurare) | **19 su 4 tabelle**: feedback 5 (accettato, condizioneMancante, decisoIl, esito, readAt), project 3 (in_distruzione_dal, qualityJson, stage), public_design 1 (canvasSignals), user 10 (betaStorico, bio, birthdate, country, gender, handle, links, publicEmail, usage, website) | fotografia vs `schema.ts` |
| cosa farebbe `generate` oggi | **81 istruzioni**: 23 CREATE TABLE (le tabelle dichiarate ma fuori snapshot: oauth ×3, planner ×12, brand_kit, feed_scorsa, piano_assegnato, richiesta_contatto, project_presence, project_ops, ticket_event, ticket_feedback), 8 ADD COLUMN, 50 vincoli/indici; nessun DROP | `mappa.json` → `futureStatements`, `generate-futuro.sql` |
| creatori ancora vivi a runtime | **B** `runAdminMigrations` (2.799 righe, `GET /api/admin/migrate`, `admin.ts:126-135`; anche `nasci-db.mjs`); **C** nove `ensure*Tables` in `src/db/ensure-product-tables.ts`, memoizzate per processo, chiamate in **30 punti** delle rotte (admin, admin-ticket-ciclo, contatti, feedback, mcp, oauth, product-analytics, short-links, social-messages): a ogni avvio freddo emettono il loro DDL su Neon; **altro**: `rate-limit-store-pg.ts:56` (CREATE alla prima chiamata; `rate_limit_bucket` **non esiste in produzione**), `admin-feedback.ts:28-42` (5 ALTER) | `git grep` |
| v68/v69 | restano in `admin-migrations.ts` come no-op; un test strutturale della lettera 331 ne pretende la presenza | `RICEVUTA-CANONICA-10-SETTEMBRE.md` |
| dove `schema.ts` e produzione divergono | (a) i cinque `id` dei planner: produzione `default (gen_random_uuid())::text` (planner_style, planner_style_publication, planner_document, planner_live_page, planner_live_revision), `schema.ts` nessun default SQL (`:860, :887, :973, :1010, :1036`); (b) `public_design.projectId`: produzione vincolo UNIQUE **`public_design_projectId_key`** (+ indice omonimo), `schema.ts:400` `.unique()` che drizzle chiamerebbe `_unique`; (c) i nomi delle FK: produzione usa i nomi di Postgres (`planner_style_userId_fkey`), drizzle genererebbe `..._fk`; (d) brand_kit: PK NOT NULL senza default su entrambi i lati, differenza chiusa | fotografia, `colonne.md:363-409`, CONTINUA 8/9 («quattro differenze limitate ai nomi di un vincolo UNIQUE e del suo indice») |
| OAuth | i nomi di C e di `schema.ts` coincidono (`oauth_code_hash_unique`, `oauth_token_hash_unique`, `*_idx`): famiglia pulita | `ensure-product-tables.ts:373-422`, `schema.ts:699-791` |
| prove del migratore | 76/76 su cinque file (`migra-db-194`, `schema-mappa-194`, `ingressi-db-194`, `migra-db-baseline-flow-194`, `migra-db-baseline-storage-194`); `test:unit` raccoglie ogni `tests/*.test.ts` | `prove-unita.mjs:56-70` |

**Le tre decisioni di disegno**, prese dal cervello di cantiere sulla base del
DECISO del 5/9, che ZCode conferma alla fusione della T2 (se ne cambia una, si
ferma la T3 finché non è riscritta):

- **D1 — una migrazione per gruppo, non per famiglia, dove drizzle non sa
  dividere.** Astra il 5/9 proponeva «OAuth → additive → profili e Planner»
  una famiglia per volta. Ma `drizzle-kit generate` confronta l'**intero**
  `schema.ts` con l'ultimo snapshot: le 23 tabelle già dichiarate escono
  **insieme**, planner compreso. Perciò la T3a le assorbe in una sola
  migrazione `0008`; l'ordine del DECISO resta l'ordine di **revisione** (una
  tabella di ricevuta per famiglia) e l'ordine delle **41 non dichiarate**
  nella T3b, che entrano in `schema.ts` una famiglia per volta e quindi
  producono una migrazione ciascuna. La sicurezza non viene dalla divisione:
  viene dalle due guardie della §3.2.
- **D2 — i default dei planner**: `schema.ts` prende `default(sql\`gen_random_uuid()::text\`)`
  sui cinque `id`; il `$defaultFn` applicativo, se c'è, resta (non è un
  default del database e non lo sostituisce). Nessun DROP DEFAULT.
- **D3 — i nomi**: `schema.ts` dichiara **esplicitamente** il nome di ogni
  vincolo e indice come sta in produzione (`unique("public_design_projectId_key")`,
  `foreignKey({ name: "planner_style_userId_fkey", … })`, `primaryKey({ name })`
  dove serve, `check("…_positive", …)`), perché lo snapshot deve poter
  diventare uguale alla produzione **senza rinominare niente là**.

### Conferme del Cantiere (ZCode, 10/9) — misurate sulla produzione

- **D1 CONFERMATA.** Il meccanismo è quello descritto: `generate` confronta
  l'intero `schema.ts` con l'ultimo snapshot (`schema-generazione.mjs` chiama
  `generateMigration(previous, current)` senza filtri), quindi le 23 già
  dichiarate escono insieme in una sola `0008` e l'ordine del DECISO (5/9)
  resta l'ordine di revisione e delle famiglie T3b.
- **D2 CONFERMATA, con la misura che la delimita**: sui nove id `planner_*`
  la produzione NON è uniforme. I cinque della lettera — `planner_document`,
  `planner_live_page`, `planner_live_revision`, `planner_style`,
  `planner_style_publication` — hanno `(gen_random_uuid())::text`; i quattro
  `planner_calendar_*` (`connection`, `snapshot`, `source`, `sync`) hanno
  **default NULL** e in `schema.ts` sono già dichiarati senza default
  (`id: text("id").primaryKey()`): così restano, nessun default da aggiungere
  o togliere loro. Nessun DROP DEFAULT, come scritto.
- **D3 CONFERMATA, con la misura**: produzione ha
  `public_design_projectId_key` come vincolo UNIQUE e come indice — il nome
  dell'esempio è quello vero; `schema.ts` si allinea a lui, là non si
  rinomina niente.


## 2. Tranche 2 — il bootstrap smette di crescere e di scrivere (ramo `gemello2/194-migratore-t2`, quattro commit)

**Commit 1 — il cancello del congelamento.** `tests/bootstrap-congelato-194.test.ts`:
(a) ricalcola la firma dell'inventario B+C+altro **con la stessa funzione**
che il flusso usa a `migra-db-baseline-flow.mjs:33` (esportala se è locale) e
la confronta con `caricaManifest(root).legacyDdlHash`: diversa → rosso, con
il messaggio «il bootstrap è congelato dall'8/9: il DDL nuovo nasce in
`drizzle/` (leggi `docs/migratore-194/COME-NASCE-UNA-COLONNA.md`)»; (b)
l'ultima `const vNN` di `admin-migrations.ts` è **v69 e resta v69**
(`tests/migrazioni-registro.test.ts` già enumera dichiarate e chiamate:
aggiungi il tetto, non un secondo parser). **Controllo positivo**: una copia
dell'inventario con un `ADD COLUMN` in più arrossisce (a); una copia con
`const v70` arrossisce (b).

**Commit 2 — i creatori diventano osservatori quando il database è governato.**
Un helper solo, `src/db/schema-governato.ts`: `schemaGovernato(): Promise<boolean>`,
memoizzato per processo, **una** `SELECT 1 FROM drizzle.__immaginia_baseline`
alla prima chiamata; `42P01`/`3F000` (tabella o schema assenti: banco di
sviluppo, PGlite, nascita) → `false`; qualunque altro esito → `true`
(nel dubbio, niente DDL). Poi:
- le nove `ensure*Tables`: se governato, ritornano **senza emettere DDL**
  (le trenta chiamate nelle rotte non cambiano firma); una tabella che manca
  diventa l'errore vero della query, non una creazione silenziosa;
- `runAdminMigrations`: se governato, nessun DDL; `GET /api/admin/migrate`
  risponde `{ ok: true, governato: true, tables }` e `admin-migrate-panel.tsx`
  scrive «Schema governato dal migratore canonico (baseline dell'8/9): questa
  pagina non esegue più DDL» (l'Admin è in italiano senza dizionario: nessuna
  chiave i18n);
- `admin-feedback.ts:28-42`: stessa guardia;
- `rate-limit-store-pg.ts` **non cambia** in T2: `rate_limit_bucket` non
  esiste in produzione e lo store è indipendente (mappa: «rate_limit_bucket
  è indipendente»); lo assorbe la T3b (§3.3, famiglia 3).
`nasci-db.mjs` non cambia: rifiuta già la nascita quando i marker di
adozione esistono (`tests/ingressi-db-194.test.ts:21`).
**Prove** (PGlite, zero rete) `tests/schema-governato-194.test.ts`: (1) banco
senza baseline → `ensureSupportTables` crea le tabelle come oggi; (2) banco
con le due tabelle dei metadati create dallo storage della 194
(`migra-db-baseline-storage.mjs`) e le tabelle applicative già presenti →
le nove `ensure*` e `runAdminMigrations` emettono **zero** istruzioni DDL
(contale dalla traccia del banco, non da un flag); (3) governato e tabella
mancante → l'errore arriva al chiamante, nessuna CREATE; (4) l'helper fa
**una** query anche con cento chiamate concorrenti. **Controllo positivo**:
togli la guardia da una `ensure*` e la prova (2) conta DDL > 0.

**Commit 3 — semine e backfill separati dal DDL, per ora sulla carta.**
`docs/migratore-194/semine.md`: ogni istruzione **DML** di B (INSERT, UPDATE,
semine, backfill) con file:riga, tabella, cosa fa, e se dipende dai dati
(le 231 istruzioni di B sono DDL eseguibile: il DML sta accanto e la mappa
oggi non lo conta). Aggiungi alla mappa la misura `dmlStatements` per padre
(`schema-mappa.mjs --out`), e la prova la rilegge dal JSON. Nessun codice di B
cambia in T2.

**Commit 4 — il manifesto si aggiorna col comando, non con le mani.**
`scripts/migra-db.mjs --aggiorna-manifesto --produzione --conferma <db>`:
legge il manifesto su disco e la ricevuta nel DB; ammette **una sola**
differenza, `legacyDdlHash`; pretende che l'hash vecchio sia quello nel DB e
il nuovo quello dell'inventario corrente; esegue l'`UPDATE` con guardia
sull'hash vecchio nello stesso batch atomico e lock consultivo della 194;
seconda esecuzione → zero scritture; qualsiasi altra differenza → codice 4,
niente scritture. Prova su PGlite con controllo positivo (un manifesto che
cambia anche `snapshotHash` viene rifiutato). Nella ricevuta: la riga per il
passo [db] del rito (dopo `--secco`, quando esce 4 con «bootstrap storico
modificato»), **proposta**, che ZCode incolla.
E `docs/migratore-194/COME-NASCE-UNA-COLONNA.md` (trenta righe): `schema.ts`
→ `npm run db:generate` → leggi il SQL → rendilo idempotente se la tabella
può già esistere → mai una `vNN` nuova, mai DDL a mano in produzione → PR →
ZCode applica dal rito. Finché la T3a non è fusa, `generate` stampa anche le
81 istruzioni del debito: lo dici, e il file custom alla maniera dello 0007
resta la via.

Cancelli T2: `npm run typecheck && npm run lint`, `npm run test:unit` (nessun
`not ok`; i cinque file della 194 restano 76/76 più i tuoi), `npm run test:budgets`
(tetti fermi). Ricevuta: la firma dell'inventario prima/dopo (uguale: B non
cambia), i conteggi DDL per padre, i numeri delle prove, i controlli positivi,
ciò che non hai fatto.

## 3. Tranche 3 — lo snapshot drizzle diventa la produzione (rami `t3a`, `t3b-*`, `t3c`)

### 3.1 T3a — le 23 già dichiarate (una migrazione, `0008_assorbimento_dichiarate`)

1. Allinea `schema.ts` alla fotografia per le 23 tabelle e le 8 colonne
   (D2, D3): per **ogni** istruzione di `generate-futuro.sql` una riga di
   ricevuta «istruzione → oggetto in produzione → identico / diverso in X →
   cosa ho cambiato in `schema.ts`». Le famiglie nell'ordine del DECISO:
   OAuth (3), poi feed_scorsa, richiesta_contatto, ticket_event/ticket_feedback,
   project_presence/project_ops, piano_assegnato, brand_kit, poi i 12 planner.
2. `npm run db:generate` → `drizzle/0008_assorbimento_dichiarate.sql` +
   `meta/0008_snapshot.json` **vero** (non una copia). Poi rendi il SQL
   **idempotente e a effetto zero** su un banco che è già la produzione:
   `CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`, `CREATE [UNIQUE]
   INDEX IF NOT EXISTS`; per `ADD CONSTRAINT` (che non ha IF NOT EXISTS) un
   blocco `DO $$ … IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '…'
   AND conrelid = '…'::regclass) $$` per **nome**, così un nome sbagliato non
   crea un doppione ma viene visto dalla guardia G1. Lo snapshot non si tocca
   dopo il generate.
3. Le due guardie della §3.2 verdi. `futureStatements` in `mappa.json` passa
   da 81 a **0**.

### 3.2 Le due guardie (valgono per 0008 e per ogni migrazione della T3b)

- **G1 — effetto zero.** `tests/assorbimento-effetto-zero-194.test.ts`:
  ricostruisce il banco della baseline come fa `migra-db-baseline-flow.mjs`
  (A2+B+C+altro, poi le future già registrate), scatta `fotografia()`
  (`schema-catalogo.mjs`), applica la migrazione in prova, scatta di nuovo:
  `differenzeCatalogo(prima, dopo)` (`migra-db-piano.mjs`) deve essere
  **vuoto** — nessuna tabella, colonna, vincolo o indice in più o diverso.
  **Controllo positivo**: un indice rinominato in una copia della migrazione
  → una differenza `unknown`; un `IF NOT EXISTS` tolto → errore.
  Il migratore da solo **non** vede questo caso: confronta il banco dopo con la
  produzione dopo, e un doppione creato su entrambi combacia.
- **G2 — generate tace.** Dopo la fusione della migrazione,
  `node scripts/schema-mappa.mjs --out` → `futureStatements === 0` per le
  tabelle dichiarate, e la prova `schema-mappa-194` lo rilegge dal JSON.
  Nuova misura nella mappa: `invisibleColumns` (colonne in produzione senza
  dichiarazione in `schema.ts`; oggi ≈ 293) — la T3 finisce quando è **0**.

Poi il passaggio alla produzione lo fa **il rito**: `--secco` deve uscire 3
con la sola migrazione nuova fra le pendenti e la prova PGlite verde;
`--applica` → 0; seconda corsa → 0 con zero scritture; la ricevuta di ZCode
riporta la riga nuova di `drizzle.__immaginia_migrations`.

### 3.3 T3b — le 41 mai dichiarate, una famiglia per ramo e per migrazione

Ogni famiglia: le tabelle entrano in `schema.ts` **copiando la fotografia**
(tipo, nullabilità, default, vincoli e indici col loro nome: D3), poi
`generate` → migrazione idempotente → G1 → G2 → ZCode applica. Ordine (dal
DECISO: additive prima, dati storici e profili per ultimi), un ramo ciascuna:

| # | famiglia | tabelle | nota |
|---|---|---|---|
| 1 | supporto e feedback | feedback (+5 colonne), ticket/ticket_message (colonne extra di B/C, se ce ne sono), critique, proposta, brief, roadmap_vote, quest_notice | additiva |
| 2 | contatti, social, moderazione | abuse_review, moderation_action, project_member, creator_profile | vincoli unici da preservare |
| 3 | servizio e collegamenti | short_link, link_visita, mcp_idempotenza, publish_run, app_setting, page_content, text_style, font_pairing_db, posto_promo, **rate_limit_bucket** (qui la T3 lo crea per davvero, un CREATE dichiarato in ricevuta: è l'unica eccezione a G1, e la prova la nomina) | coordinata con 293 dove tocca la condivisione |
| 4 | consumi, storage, pagamenti | consumo_ai, immagine_generata, stripe_evento, consenso_ordine, recesso_richiesta, storage_budget, storage_raccolta, storage_reservation, storage_utente, premio_codice, premio_evento, premio_sconto, premio_speso, premio_uso, preferenza_utente, user_file | `storage_*` e `recesso_richiesta.id` hanno default UUID in B: si copiano (D2) |
| 5 | board | board, board_column, board_card, board_check, board_comment, board_member, board_allegato | FK a cascata: nomi da fotografia |
| 6 | profili | user (+10 colonne), project (+3), public_design.canvasSignals | ultima: backfill e dati storici; solo dichiarazioni e ADD COLUMN IF NOT EXISTS, nessun backfill nella migrazione |

Se in una famiglia trovi un trigger, una funzione o una politica RLS (la
fotografia **non** li censisce: `BASELINE-8-SETTEMBRE.md`, «Guardie e
limiti»), fermati su quella famiglia e scrivilo: decide ZCode come censirli.

### 3.4 T3c — il bootstrap va in pensione (solo quando `invisibleColumns === 0`)

Un ramo, due commit. (1) `runAdminMigrations` e le nove `ensure*` perdono il
DDL: restano funzioni vuote col commento «dal <data> lo schema lo fa il
migratore canonico»; `admin-feedback.ts` e `rate-limit-store-pg.ts` idem;
`nasci-db.mjs` chiama solo `migra-db.mjs --applica` (le fasi (b) e (c) della
nascita cadono); i test strutturali che pretendevano `vNN` (331,
`migrazioni-registro`, `contatti-migrazione`) si **ritirano nello stesso
commit**, con una riga di ricevuta ciascuno. (2) L'inventario B+C+altro
cambia, quindi cambia `legacyDdlHash`: il manifesto si aggiorna **solo** col
comando della T2 (§2.4), e il rito lo porta in produzione. La mappa dopo:
`outsideStatements` 0, `outsideColumns` 0, `futureStatements` 0,
`invisibleColumns` 0. Quella è la fine dell'incarico 194.

## 4. Cancelli prima di ogni consegna

```
npm run typecheck && npm run lint
npm run test:unit            # nessun «not ok»; i cinque file della 194 + i tuoi
npm run test:budgets         # tetti fermi (as any resta ≤ 133)
node scripts/schema-mappa.mjs --out /tmp/mappa-<tranche>.json   # i numeri della ricevuta si rileggono da qui
```

Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.
Prove e banco con `env -u DATABASE_URL`: se una prova apre una connessione di
rete, è rossa per definizione (la 194 conta i tentativi di rete: usa lo stesso
contatore).

## 5. Fuori territorio

Le rotte e la loro logica (cambia solo la guardia all'ingresso degli `ensure*`),
i dati (nessun backfill, nessuna semina in produzione), i sette SQL storici e
lo 0007, il rito (proponi righe, non le applichi), i registri, `package.json`,
la voce 293 (la corona Pro), le voci 128/129/117 che aspettavano il database:
si sbloccano da sole quando la T3b passa da quelle tabelle, e lo scrivi nella
ricevuta senza toccarle.

## 6. La ricevuta

Per ogni ramo un commit spinto con: i numeri della mappa prima/dopo (tabelle,
colonne, `futureStatements`, `invisibleColumns`, `outsideStatements`,
`dmlStatements`), le firme dell'inventario prima/dopo, le tabelle
«istruzione → produzione → decisione», l'esito di G1 e G2 col numero e il
controllo positivo, i cancelli con l'uscita, le righe proposte per rito e
`package.json`, e ciò che non hai fatto. Poi la scrivi al cervello di cantiere:
ramo, sha, file toccati. ZCode fonde, lancia il rito, riporta la riga del
registro di produzione nella ricevuta canonica del giorno.
