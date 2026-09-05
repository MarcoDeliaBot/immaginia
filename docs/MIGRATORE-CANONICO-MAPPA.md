# Lettera 194 — migratore canonico, tranche 0

Misura del 5 settembre 2026 sul commit `1f3daf37`, successivo al riferimento
`a86506fe` della lettera. Banco: Node 24.12.0, PGlite installato nel progetto.
Nessuna connessione a Neon; nessuna fotografia di produzione acquisita.

## La misura verificata

| Misura | Lettera | Rimisurata |
|---|---:|---:|
| schema.ts, righe / tabelle dichiarate | 1230 / 55 | 1230 / 55 |
| SQL Drizzle, migrazioni / tabelle / colonne | 7 / — / — | 7 / 32 / 234 |
| Admin, righe / CREATE TABLE / ALTER TABLE / ADD COLUMN testuali | 2768 / 82 / 50 / 46 | 2768 / 82 / 50 / 46 |
| Famiglie ensure / righe | 9 / — | 9 / 485 |
| Rito, righe / occorrenze di «migrat» | 341 / 0 | 341 / 0 |
| Tabelle / colonne dopo A, B, C e altri | — | 97 / 756 |
| Colonne con più padri nel DDL eseguibile | 222 | 234 |
| Colonne con più padri includendo schema.ts, sempre un solo padre A | — | 407 |
| DDL fuori dalle migrazioni, per istruzione | 84% | 305 / 383 = 79,63% |
| Colonne non create dalle migrazioni SQL | — | 522 / 756 = 69,05% |

<!-- padri-multipli:407 -->

Il 222 e l'84% non si riproducono con questi denominatori. Non sono stati
copiati. Le occorrenze testuali includono anche commenti: il censimento AST
conta solo istruzioni eseguibili, espande le sette iterazioni di `sql.raw`
per i campi di `user`, conta un blocco DO come una istruzione, e distingue
indici, funzioni e trigger dai CREATE/ALTER TABLE. Conteggi DDL: A 78, B 231,
C 68, altri 6. Percentuale per colonna: unione delle colonne prive del padre
**SQL A**, non somma delle dichiarazioni ripetute. `schema.ts` è una
dichiarazione ulteriore, non una migrazione applicata.

L'[elenco completo delle colonne](migratore-194/colonne.md) riporta ogni padre,
tipo, nullabilità, default e file:riga, e l'effetto di generate per ogni
colonna. Il [JSON della misura](migratore-194/mappa.json) conserva anche il
catalogo eseguito, vincoli, indici, dipendenze e le 383 istruzioni osservate.
La mappa viene sempre ricostruita dal sorgente, mai da questo JSON salvato.

## Due strade indipendenti e ordine

La strada statica usa l'AST TypeScript per estrarre SQL senza eseguire B/C;
un analizzatore SQL mantiene identificatori quotati, default e vincoli.
La strada eseguita importa **runAdminMigrations e le nove funzioni reali**:
il modulo assoluto `src/db/drizzle.ts` è sostituito da un adattatore PGlite.
Su Node 24/Windows, `mock.module` da solo non intercettava il percorso
CommonJS prodotto da tsx: il primo esperimento ha contato un tentativo
fetch **bloccato**, senza traffico esterno. È stata aggiunta l'intercettazione
della cache CommonJS sul medesimo percorso assoluto. Il banco definitivo
conta zero tentativi di rete e tutte le istruzioni hanno una sorgente.

| Dopo | Tabelle | Colonne |
|---|---:|---:|
| A | 32 | 234 |
| A → B | 92 | 712 |
| A → B → C | 96 | 753 |
| A → B → C → altri | 97 | 756 |

Le due mappe concordano sulle 756 colonne, tipi, default e NOT NULL. I sette
scarti iniziali erano rappresentazioni del catalogo: sei default UUID con
parentesi introdotte da Postgres, un cast jsonb sul default `{}`. La
normalizzazione copre questi casi; non corregge tipi o nullabilità.
La concordanza statica riguarda le colonne, non pretende di ricostruire
staticamente la semantica arbitraria di PL/pgSQL: vincoli/indici completi
vengono dal catalogo eseguito. Le semine DML reali di B girano sul banco vuoto;
non provano backfill su dati storici di produzione.

Grafo essenziale delle dipendenze:

```text
A.user, A.project → ALTER di B (profilo utente, stage/quality/note)
A.user → FK di B.planner_*; B.planner_* → altre FK della stessa famiglia
B/C → colonne extra su ticket, ticket_message, review_comment
A.feedback (o B.feedback) → helper admin-feedback
A/B/C → catalogo completo; rate_limit_bucket è indipendente
```

La lista `dependencies` nel JSON registra il creatore incontrato per primo:
non significa che sia sempre l'unico creatore possibile. Per esempio C può
creare ticket da solo; B non può creare user da solo. Controprove eseguite:
**B → A → C** si ferma su `relation "user" does not exist`;
**C → A → B** si ferma su `relation "api_token" already exists` in A.
L'ordine è quindi parte del contratto, non una preferenza estetica.

Tre riscontri prima degli strumenti: `git grep` con «migrazion» e
«bootstrap», poi «CREATE TABLE» e «ALTER TABLE»; chiamanti verificati
`src/app/api/[[...route]]/admin.ts:134`, `scripts/nasci-db.mjs:104` e
`:110-118`, `scripts/prova-concorrenza.ts:179`/`:336`. Gli ensure sono
richiamati da supporto, collaborazione, social, contatti, MCP e OAuth.
Gli altri creatori sono `rate-limit-store-pg.ts` (store del limitatore) e
`admin-feedback.ts` (gestione feedback). Una nuova sorgente DDL non
censita fa fallire lo strumento invece di essere ignorata.

## Dove i padri non concordano

Tra i DDL A/B/C/altri non emergono differenze di tipo/default/NOT NULL nelle
dichiarazioni multiple. Includendo schema.ts emergono sei casi:

| Colonna | Admin | schema.ts | Valutazione |
|---|---|---|---|
| brand_kit.id | ADD nullable, poi SET NOT NULL e nuova PK | PK NOT NULL | Differenza transitoria, risolta dall'ordine di B |
| planner_style.id | default gen_random_uuid()::text | nessun default SQL | Differenza persistente |
| planner_style_publication.id | stesso default UUID | nessun default SQL | Differenza persistente |
| planner_document.id | stesso default UUID | nessun default SQL | Differenza persistente |
| planner_live_page.id | stesso default UUID | nessun default SQL | Differenza persistente |
| planner_live_revision.id | stesso default UUID | nessun default SQL | Differenza persistente |

I default applicativi `$defaultFn` non sono default del database. Non è
corretto trasformare automaticamente questi cinque casi in DROP DEFAULT:
serve prima verificare chi inserisce righe via SQL senza passare dall'ORM.
Gli identificatori case sensitive restano distinti nell'analizzatore; la
fixture verifica anche `"camelCase"` e un identificatore non quotato.

## Cosa farebbe generate

La premessa «ricrea o cancella ciò che è fuori snapshot» va precisata:
`generate` confronta ultimo snapshot e schema dichiarato, **non legge il
database**. Il suo motore locale `generateMigration` restituisce qui
**81 istruzioni**: 23 CREATE TABLE (215 colonne), 8 ADD COLUMN su tabelle
già registrate, più 50 vincoli/indici. Nessun DROP. Tutte le 223 colonne
nuove per generate esistono già nel rigioco completo.

Il [SQL futuro integrale](migratore-194/generate-futuro.sql) è una misura,
**non una migrazione da applicare**: inizierebbe tentando di ricreare
`brand_kit`. Le 299 colonne assenti sia da snapshot sia da schema.ts sono
invisibili e non generano istruzioni. Il dettaglio colonna per colonna è
nell'appendice. Non è stato caricato drizzle.config.ts, che legge .env.local;
non è stato eseguito push né interrogato un database remoto.

## Fotografia e uso

```sh
node scripts/schema-mappa.mjs --out mappa.json
# Solo Marco, con DATABASE_URL impostata da lui:
node scripts/schema-fotografia.mjs --out fotografia.json
node scripts/schema-mappa.mjs --confronta fotografia.json
node --test tests/schema-mappa-194.test.ts
```

La fotografia usa una sola SELECT di catalogo in una transazione HTTP
**readOnly** con isolamento RepeatableRead. Legge schema public: tabelle,
colonne, tipi, default, identity/generated/collation, vincoli e indici
(questi ultimi da pg_catalog). Nessun dato delle persone. Output ordinato;
rifiuta di sovrascrivere un file. Il confronto segnala assenze, aggiunte e
differenze di tipo/nullabilità/default; exit 4 se le trova. Il JSON completo
permette anche l'esame dei vincoli. Credenziali e URL non finiscono nei log.

## Proposta tranche 2 e 3 — non eseguita

1. **Congelare e rendere osservabile B**, dopo fotografia reale e conferma
   del livello di inizializzazione. Nessuna rimozione automatica del bootstrap:
   A da solo lascia fuori 522 colonne. Separare semine e backfill dal DDL,
   a partire dalle 231 istruzioni di B e dalla migrazione della PK brand_kit.
2. **Prima famiglia da riassorbire: OAuth**, tre tabelle create da C,
   senza dipendenza da B, già dichiarate nello schema corrente. Baseline
   esplicita e verificata delle tabelle esistenti prima di aggiungere
   snapshot/migrazioni; non lanciare i CREATE futuri alla cieca. Rischio:
   interrompere token e codici ancora validi se si sbagliano vincoli/indici.
3. Poi famiglie additive piccole (feed, contatti, supporto), preservando
   vincoli unici e sequenze dei ticket. Quindi collaborazione e condivisione,
   coordinate con 293. Il confronto conta **8 ADD COLUMN** già presenti da
   assorbire, tra cui project.note e project_share_link.lastUsedAt.
4. Per ultimi profili utente e Planner: account/login e consenso beta hanno
   backfill e dati storici; Planner porta i cinque default UUID divergenti,
   FK a cascata e trigger. Brand kit richiede una decisione autonoma sulla
   PK già trasformata. Ogni famiglia esige fotografia, prova su dati
   sintetici rappresentativi, migrazione additiva e rimozione del solo
   bootstrap diventato superfluo.

Decide ZCode. Questa tranche non cambia src, schema, migrazioni, package.json,
rito di pubblicazione, registri di progetto o le voci 128/129/293.

## Ricevuta tranche 0

| Controllo | Esito |
|---|---|
| node --test tests/schema-mappa-194.test.ts | 7/7, exit 0 |
| stessa prova sotto tsx (come il runner del progetto) | 7/7, exit 0 |
| npm run typecheck | exit 0 |
| npm run lint | exit 0, zero warning |
| npm run test:unit | 5789 conteggiate, 5774 pass, 0 fail, 6 skip, 9 todo; exit 0 |
| npm run test:budgets | exit 1, impedimenti descritti sotto |
| node scripts/db-egress-audit.mjs --gate | exit 0, eseguito separatamente perché && lo aveva escluso |

**Arresto del cancello budget, non nascosto:** use-editor.ts 2169 righe su
2154; payload lista progetti con select completa; manifest prestazioni e
peso editor assenti. `git diff --quiet origin/main -- src
scripts/check-quality-budgets.mjs` esce 0: sorgenti e controllo sono identici
alla base. Nessun tetto alzato, nessun refactoring fuori territorio, nessuna
build (vietata dalla lettera). Il cancello completo non viene dichiarato
verde. In fase di sviluppo sono stati corretti un accesso TypeScript
potenzialmente undefined e il top-level await della CLI fotografica, che
tsx compilava come CommonJS; le esecuzioni finali sopra includono le cure.

Arresti di ambito: nessuna fotografia reale, nessuna verifica dei dati
storici o della contesa Neon, nessuna fusione/pubblicazione, nessuna tranche
2/3. Il comando npm della tranche 1 sarà proposto nel documento;
package.json resta invariato.
