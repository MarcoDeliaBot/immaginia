# LETTERA D'INCARICO 258 — voce 10, tranche 3: la tabella del freno condiviso nasce dal migratore e lo store smette di fare CREATE (esecutore: Gemello 2)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: accendere `RATE_LIMIT_STORE=postgres` oggi farebbe partire un `CREATE TABLE` a
  runtime (`rate-limit-store-pg.ts:53-63`) su un database governato dall'8/9. La tabella
  `rate_limit_bucket` non esiste in produzione e `schema.ts` non la conosce.
- **Cosa si fa**: la tabella nasce come migrazione drizzle custom; lo store, se il database è
  governato, non emette DDL; prova a due processi su PGlite; la riga d'ambiente proposta a te.
- **Chi**: Gemello 2, ramo `gemello2/258-rate-limit-store-pg`, 2 commit.
- **Fatto quando**: con banco governato lo store emette 0 DDL e decide dalle righe; due store
  sullo stesso banco → 5 ammesse su 20; con la variabile assente non cambia niente.
- **Non si tocca**: la variabile su Vercel (gesto tuo, dopo il rito), `check-resilience.mjs`,
  `schema-governato.ts`, `package.json`, registri.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. Catena della
> voce 10: 127 → 152 → 157/166 → 160 → 228 (fusa 77efdf717: ultimi due freni sincroni al freno
> condiviso, il pannello dice la modalità). La 228 ha lasciato fuori, dichiarandolo (228:67-69):
> «accendere lo store (Marco); togliere il CREATE a runtime (201 T3 f3)». Decisione di Marco
> (ROADMAP:961): «accenderlo vuol dire scegliere dove tenere il conteggio → lì serve Marco».
> Questa lettera prepara l'accensione: non accende. Ricevuta = commit spinto. Mai su main.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `ls-remote --heads origin | grep -i -E "rate|258"`: al 12/9 solo 127, 152, 228 (fusi).
- **Il numero della migrazione**: 0012 è della T3a (lettera 257), 0013 della 343 (LETTERA-343:23-24;
  la CODA-344-371:7 la dice libera: vince chi spinge prima). La tua è **0014 al ribase** — e la
  lettera 268 (`generazione_ai.opzioni`) chiede lo stesso numero: chi fonde secondo rinumera
  SQL, journal e snapshot, e rimisura `migra-db-194.test.ts:111`.
- Se `gemello2/194-migratore-t3a` è già fusa, lo snapshot non è una copia: vedi D2.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| il CREATE a runtime | `src/lib/rate-limit-store-pg.ts:53-63` | `preparaTabella` una volta per store; chiamata da `consume` (:70) e `reset` (:110) |
| il DDL | `:56-60` | `"chiave" text PRIMARY KEY, "conteggio" int NOT NULL, "finestra_inizio" timestamptz NOT NULL` |
| l'intestazione falsa domani | `:8-13` | «NON È UNA MIGRAZIONE DEI DUE MIGRATORI … la tabella nasce alla prima chiamata» |
| il selettore | `src/lib/rate-limit-condiviso.ts:29,39-43,46-54` | `RATE_LIMIT_STORE` letto a ogni chiamata; assente → memoria; db muto → memoria per quella chiamata + `console.error` |
| commento da aggiornare | `rate-limit-condiviso.ts:12-13` | «tabella creata all'uso, NON una migrazione» |
| il pannello | `src/lib/rate-limit-store.ts:100-111` | `modalita`, `condiviso`; nota :111 rimanda a «201 T3 f3» |
| la variabile | `src/lib/ambiente.ts:519-529` | `senza:` dice ancora «tranche 1 dopo le fusioni» (:526) |
| la guardia di casa | `src/db/schema-governato.ts:29-45` | `SELECT 1 FROM drizzle.__immaginia_baseline`; 42P01/3F000 → false; altro → true (fail-closed) |
| l'idioma nelle ensure | `src/db/ensure-product-tables.ts:30,143,164,…` (9 punti) | `if (await schemaGovernato()) { pronto = true; return; }` |
| in produzione | 201:73,152-154; `docs/migratore-194/colonne.md:581-583` | «rate_limit_bucket non esiste in produzione»; padre «altro», «invisibile: nessuna istruzione» |
| in `schema.ts` | `git grep rate_limit_bucket -- src/db` | **0** |
| l'inventario firmato | `scripts/schema-sorgenti.mjs:9` | `['altro', 'src/lib/rate-limit-store-pg.ts']`: il testo del DDL entra in `legacyDdlHash` (`tests/bootstrap-congelato-194.test.ts:27-40`) |
| le prove di oggi | `tests/rate-limit-pg-160.test.ts:47-53,93-110` | DDL copiato a mano nel banco; 20 consumi tetto 5 → 5, **un solo store** |
| | `tests/rate-limit-describe-228.test.ts:84-112` | PGlite nudo dietro `getDb`: **conta sul CREATE a runtime** |
| conti del migratore | `tests/migra-db-194.test.ts:111,121-123` | 12 pendenti / 92 istruzioni / 12 ricevute / 272 colonne |
| il cancello di resilienza | `scripts/check-resilience.mjs:203-208` | pretende `distributed: false` e `describeRateLimitStore`: non toglierli |
| la 201 sulla famiglia 3 | 201:255 | «rate_limit_bucket: qui la T3 lo crea per davvero … l'unica eccezione a G1» |

## 2. La cura (in ordine, con i nomi dei file)
1. **Commit 1 — la tabella nel migratore.** `drizzle/0014_rate_limit_bucket.sql` (numero al
   ribase): il `CREATE TABLE IF NOT EXISTS` **verbatim** da `rate-limit-store-pg.ts:56-60`, con
   il commento di testa nello stile della 0011. Journal: voce nuova con `when` maggiore
   dell'ultima. Snapshot: copia del precedente con id nuovo (convenzione custom). `schema.ts`:
   `rateLimitBucket = pgTable("rate_limit_bucket", …)` con i tre campi e `finestra_inizio`
   `timestamp … withTimezone`; la PK inline prende il nome `rate_limit_bucket_pkey`, lo stesso
   che Postgres darà in produzione (D3 della 201). `tests/migra-db-194.test.ts`: +1 pendente,
   +1 istruzione, +1 ricevuta, +3 colonne. **D2 (da confermare da ZCode)**: se la T3a è fusa
   prima di te, lo snapshot lo produce `npm run db:generate` (vero, non copia) e il SQL lo rendi
   idempotente tu: altrimenti la G2 della 257 tornerebbe a 1.
2. **Commit 2 — lo store non crea più.** `createPostgresRateLimitStore(esegui, opzioni = {})`
   con `opzioni.governato?: () => Promise<boolean>`. **D1 (da confermare)**: il default chiede
   al database **attraverso lo stesso `esegui`** (`SELECT 1 FROM "drizzle"."__immaginia_baseline"
   LIMIT 1`, stessa regola di `schema-governato.ts:36-42`: riga → true; 42P01/3F000 → false;
   altro errore → true), memoizzato per store. Motivo: lo store non ha un `db` suo e le prove
   iniettano PGlite; importare `@/db/drizzle` qui porterebbe Neon in `rate-limit-condiviso`.
   Governato → `tabellaPronta = true` senza DDL (idioma ensure). **Il testo del DDL resta
   identico**: è nella firma dell'inventario (bootstrap-congelato-194). Riscrivi :8-13 con il
   meccanismo vero; aggiorna `rate-limit-condiviso.ts:12-13`, la nota di
   `rate-limit-store.ts:111`, `ambiente.ts:526`. Mappa rigenerata (`rate_limit_bucket` ora ha
   padri A + altro: `schema-mappa-194` la rilegge).
3. **La riga per Marco** (solo nella ricevuta, non nel codice): su Vercel `RATE_LIMIT_STORE=postgres`
   **dopo** che il rito ha applicato la 0014. Prima, lo store troverebbe 42P01 e ricadrebbe in
   memoria a ogni chiamata con una riga di log (`rate-limit-condiviso.ts:48-54`): niente si rompe,
   ma il conteggio non è condiviso e il log si riempie.

Fuori territorio: accendere la variabile; i limiti delle policy (voce 36, 272); `check-resilience`;
`ensure-product-tables`; `schema-governato.ts`; le 41 tabelle della T3b.

## 3. Le prove (prima rosse, poi verdi)
1. **`tests/rate-limit-store-governato-258.test.ts`** (PGlite, `esegui` spiato: conta le
   istruzioni che iniziano con `CREATE`): (a) banco nudo → 1 CREATE, come oggi; (b) banco con
   la 0014 applicata **leggendo il file** `drizzle/0014_*.sql` e `drizzle.__immaginia_baseline`
   con una riga (idioma `migra-db-baseline-storage.mjs`) → **0** DDL, 6 consumi tetto 5 →
   la sesta negata, il 6 sta nella riga; (c) governato ma tabella assente → l'errore arriva al
   chiamante e `consumeRateLimitCondiviso` ricade in memoria con `console.error` (spia).
   **Controllo positivo**: togli la guardia → (b) conta 1 CREATE.
2. **Due processi**: due store con due `esegui` sullo stesso PGlite (due istanze serverless),
   20 consumi alternati sulla stessa chiave, tetto 5 → **5** ammesse in tutto. Controllo positivo:
   due `createMemoryRateLimitStore` → **10** ammesse: il difetto per istanza, misurato.
3. Non regressione: `rate-limit-pg-160` (banco nudo: resta verde), `rate-limit-describe-228`,
   `rate-limit-t1-152` (cricchetto 21 file), `abuse-and-rate-limit`, `bootstrap-congelato-194`
   (firma invariata), `schema-mappa-194`, `migra-db-194` coi conti nuovi, `npm run test:resilience`.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:resilience
npm run test:budgets
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`. Mai `DATABASE_URL`
vero, mai `drizzle-kit push`.

## 5. La ricevuta
Due commit con: le righe cambiate per file, i conteggi DDL delle prove (1/0/0), i due numeri
della prova a due processi (5 e 10), i cancelli con l'uscita, i conti del migratore nuovi, la
riga proposta per il rito (`--secco` → 3 con la 0014 pendente) e la riga per Marco su Vercel.
Condizioni di arresto: l'errore di PGlite non porta `code` (misuralo e usa il messaggio, dicendolo);
il numero 0014 è preso (ribasa e rinumera); la 257 fusa nel frattempo (D2). L'arresto con la
misura è una consegna.

## Nota del cervello di cantiere sul numero della migrazione (12/9)

Il numero `00NN` scritto in questa lettera è un **segnaposto**. La regola è una sola: la
migrazione prende il **primo numero libero al ribase**, subito prima del push. Oggi la 0012 è
riservata alla T3a (lettera 257): se la 257 non è ancora fusa, salta la 0012. Se un'altra lettera
ha preso il tuo numero nel frattempo, rinumera file, journal e snapshot e scrivilo in ricevuta.
GLM cervello le fonde una alla volta e dichiara i conti del migratore a ogni fusione.
