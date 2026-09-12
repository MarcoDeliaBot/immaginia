# Lettera 194 — migratore canonico, tranche 0 e 1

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

<!-- padri-multipli:436 --> <!-- 12/9 fusione 267: +5 colonne page_content; ripulito il marker orfano della 227 -->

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

## Tranche 3a — lo snapshot assorbe le dichiarate (12/9/2026, lettera 257)

La sezione «Cosa farebbe generate» sopra descrive lo stato **prima** della
T3a e resta qui per storia. Dal 12/9/2026:

- `schema.ts` ha preso la forma della produzione (fotografia 8/9): i cinque
  default `gen_random_uuid()::text` sui planner (D2), i nomi `*_fkey` delle
  19 FK, `project_ops_id_key`, le 4 chiavi composte `*_pkey`, i 20 CHECK e
  gli indici `brand_kit_user_idx`, `piano_assegnato_user_idx`,
  `quota_persona_user_idx` che B creava e `schema.ts` non dichiarava (D3).
  Entrano anche le tre D4 (`consumo_ai_giorno` 0008, `moderation_action`
  0009, `immagine_generata` 0011): erano nel registro drizzle, fuori dallo
  snapshot — la T3b le avrebbe trovate a metà.
- La migrazione **0012_assorbimento_dichiarate** (91 istruzioni, tutto
  `IF NOT EXISTS` o guardato per nome in `pg_constraint`) assorbe il debito:
  a effetto zero in produzione (G1: `differenzeCatalogo` vuoto sul banco della
  baseline), completa lo schema sul banco drizzle puro.
- `generate` ora **tace** (G2): `futureStatements` 82 → **0**;
  `generate-futuro.sql` è vuoto. Nuova misura `invisibleColumns`: **294** —
  è la fine della T3, non di questa tranche.
- Il conflitto residuo `brand_kit.id` nella mappa è l'artefatto atteso: B
  contiene la forma storica pre-v26 e B è congelato (`legacyDdlHash`);
  fotografia, snapshot e `schema.ts` concordano sulla PK.
- `drizzle-kit generate` (CLI) rifiuta la catena: gli snapshot 0008-0011 sono
  copie con lo stesso `prevId`. Lo stesso diff, senza cammino sulla catena,
  si ottiene con l'API (`generateMigration`, come fa
  `scripts/schema-generazione.mjs`): è la via finché la T3b non decide dei
  snapshot storici.

## Fotografia e uso

```sh
node scripts/schema-mappa.mjs --out mappa.json
# Solo Marco, con DATABASE_URL impostata da lui:
node scripts/schema-fotografia.mjs --out fotografia.json
node scripts/schema-mappa.mjs --confronta fotografia.json
node --test tests/schema-mappa-194.test.ts
```

La fotografia usa una sola SELECT di catalogo in una transazione HTTP
**readOnly** con isolamento RepeatableRead. Legge gli schemi applicativi
(public nel banco; dalla tranche 1 anche eventuali altri schemi non di sistema): tabelle,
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

## Tranche 1 — il migratore

`scripts/migra-db.mjs` applica **solo le migrazioni SQL del journal Drizzle**.
Non esegue Admin o ensure sul database bersaglio: ne stampa le 299 istruzioni
DDL candidate, con presenza di tabelle/colonne e le colonne legacy assenti.
Eseguire B comporterebbe anche backfill e semine; attivarli di nascosto
anticiperebbe la tranche 2. Il banco interno, invece, ne esegue le funzioni
reali per ricostruire i riferimenti.

### Stati accettati e significato dello zero

Il rilevatore confronta il bersaglio con stati **eseguiti**: prefisso A
coerente col registro; A+B; A+B+C; A+B+C+altri, quando rigiocabili. Non
deduce arbitrariamente che tutte le colonne mancanti siano facoltative.
Il banco vuoto corrisponde al prefisso A di zero migrazioni: le sette
migrazioni sono pendenti, non sette errori di deriva. Dopo averle applicate,
lo stato A completo è valido e la seconda corsa non invia scritture.
**Exit 0 significa che Drizzle è allineato a uno stato noto; non che tutte
le funzionalità legacy siano inizializzate.** Le 519 colonne B/C assenti da
un banco solo A restano esplicitamente segnalate nel rapporto.

Una combinazione parziale di bootstrap non riconosciuta, un registro assente
su un database già popolato, una colonna/indice mancante o extra, un tipo,
default, NOT NULL o vincolo diverso fanno rifiutare l'applicazione. Non esiste
`--force` né una funzione che inventi le ricevute storiche. La fotografia
reale serve a decidere eventuali baseline aggiuntive con ZCode.

La tranche 1 estende il catalogo ai nomi di schema non di sistema e allo
stato valid/ready degli indici. Esclude soltanto il registro Drizzle, che
ha un controllo dedicato; il confronto non è un backup di ruoli, dati,
funzioni, trigger o politiche RLS. PGlite prova il DDL e l'atomicità SQL;
non simula la contesa reale di Neon né verifica i backfill sui dati storici.

### Registro Drizzle, conferma e atomicità

L'implementazione installata è in
`node_modules/drizzle-orm/neon-http/migrator.js`: tabella
`drizzle.__drizzle_migrations`, campi `id serial`, `hash text NOT NULL`,
`created_at bigint`. Hash SHA-256 dei **byte reali** di ciascun file,
timestamp `when` dal journal. Il migratore verifica l'intero prefisso,
compresi hash modificati, buchi, duplicati e righe sconosciute: non guarda
solo il timestamp massimo. Una conversione CRLF/LF cambia l'hash, come in
Drizzle; usare lo stesso checkout e gli stessi byte della pubblicazione.

Il dry-run usa solo letture. L'applicazione richiede `--applica` e
`MIGRA_CONFERMA` oppure `--conferma`, esattamente uguale al nome del database
nella URL. Un host che contiene `prod` richiede anche `--produzione` (anche
per la lettura iniziale) e il nome. Il rifiuto avviene prima della
connessione. Nessun caricamento di `.env.local` e nessuna URL di ripiego.

La premessa «HTTP senza transazioni» richiede precisione: Neon HTTP non
offre transazioni **interattive**, ma il driver installato espone
`transaction([...])` per batch non interattivi. Qui tutte le migrazioni
pendenti e le relative ricevute sono nello **stesso batch atomico**, con
isolamento Serializable, lock transazionale consultivo `(194,1)`, attesa
lock massima 5 secondi e timeout istruzione di 60 secondi. Nessuna coppia
BEGIN/COMMIT distribuita su richieste indipendenti.

Prima del DDL viene ricontrollato, dentro quel batch, il catalogo esatto e
il registro osservati nella pianificazione. Se sono cambiati, il batch
si annulla. Un altro migratore che usa lo stesso lock non può sovrapporsi;
processi legacy che ignorano il lock restano un limite da eliminare nella
tranche 2. Dopo il commit si verifica nuovamente schema e registro. Una
risposta di rete incerta viene registrata come esito del commit sconosciuto:
si rilegge il registro prima di riprovare, senza dichiarare falsamente
«zero scritture».

Ogni corsa produce una riga iniziale e una finale in
`$XDG_STATE_HOME/immaginia/migra-db/runs.jsonl`, oppure
`~/.local/state/immaginia/migra-db/runs.jsonl`; `MIGRA_DB_REGISTRO` può
indicare un'altra **cartella**. Contengono istante, commit, modo, nomi delle
pendenti, esito, codice e conteggio delle istruzioni, senza credenziali. Se
il registro non è scrivibile, non parte nessuna applicazione. Una riga
iniziale senza finale rende riconoscibile anche un processo interrotto.

| Codice | Significato |
|---:|---|
| 0 | Nessuna pendente, oppure applicazione verificata; consultare comunque il rapporto legacy |
| 1 | Errore operativo, banco o registro non disponibile, esito da verificare |
| 2 | URL/argomenti/conferma non validi; nessuna connessione |
| 3 | Pendenti presenti, prova su PGlite riuscita, dry-run senza scritture |
| 4 | Deriva, registro incoerente, DDL incompatibile sul banco o piano diventato obsoleto |

Riga npm **proposta**, non applicata:

```json
"db:migra": "node scripts/migra-db.mjs"
```

### Come entra nel rito

Diff **proposto**, non applicato, immediatamente prima di `segnala_passo push`
(oggi riga 311), quindi dopo `npm run check` (248), staging, backup e
conferma PUBBLICA MAIN. Il launcher `$RUN` dovrà ricevere `DATABASE_URL`
dall'ambiente già configurato da chi pubblica. La patch non recupera né
stampa segreti. La conferma aggiuntiva nomina esplicitamente la produzione.
La [patch applicabile](migratore-194/rito-proposto.patch) supera
`git apply --check`; la copia temporanea risultante supera `bash -n`.
Nessuna delle due verifiche esegue o modifica il rito installato.

```diff
--- a/scripts/local-linux/immaginia-publish
+++ b/scripts/local-linux/immaginia-publish
@@ -311,3 +311,24 @@
+printf '\n[db] Verifica schema prima della pubblicazione\n'
+IFS= read -r -p 'PRODUZIONE: scrivi il nome esatto del database: ' conferma_db194
+[[ -n "$conferma_db194" ]] || exit 2
+stato_db194=0
+"$RUN" node scripts/migra-db.mjs --secco --produzione \
+  --conferma "$conferma_db194" || stato_db194=$?
+case "$stato_db194" in
+  0) ;;
+  3)
+    stato_db194=0
+    "$RUN" node scripts/migra-db.mjs --applica --produzione \
+      --conferma "$conferma_db194" || stato_db194=$?
+    [[ "$stato_db194" -eq 0 ]] || exit "$stato_db194"
+    ;;
+  *) exit "$stato_db194" ;;
+esac
+[[ "$(git rev-parse HEAD)" == "$commit_sigillato" ]] \
+  || die 'il commit è cambiato durante la migrazione: nessun push'
+[[ -z "$(git status --porcelain)" ]] \
+  || die 'il checkout è cambiato durante la migrazione: nessun push'
+
 segnala_passo push
 printf 'PROGRESSO inizio push %s\n' "$(adesso)"
 git push origin "$commit_sigillato:main"
```

Il diff mantiene il codice di uscita originale: 4 e anche 1/2 fermano il
rito; 3 autorizza solo il passaggio alla modalità esplicita di applicazione.
L'applicazione ricalcola il piano e ripete la prova a secco interna, quindi
non si fida del rapporto precedente. La produzione non è stata raggiunta
per provare questo diff. Se il push successivo fallisce, il database può
essere avanti rispetto al codice: approvare soltanto migrazioni compatibili
con il codice ancora online. Non è un rollback automatico dei dati.

## Ricevuta tranche 1

La tranche 0 è su `astra/194-migratore-t0`, commit `e90d95d7`; la tranche 1
nasce sopra quel commit su `astra/194-migratore-t1`. Numeri del censimento
invariati.

| Controllo finale T1 | Esito |
|---|---|
| node --test tests/migra-db-194.test.ts tests/schema-mappa-194.test.ts | 25/25, exit 0 (18 migratore + 7 mappa) |
| npm run typecheck | exit 0 |
| npm run lint | exit 0, zero warning |
| npm run test:unit | 5807 conteggiate, 5792 pass, 0 fail, 6 skip, 9 todo; exit 0 |
| patch proposta, git apply --check e bash -n sulla copia | entrambi exit 0 |
| cancello budget della T0 | resta exit 1: sorgenti e controllo invariati; non rilanciato su input identici |
| confronto dei percorsi vietati con origin/main | exit 0, nessuna modifica |

Le prove misurano anche: rifiuto CLI con exit 2 senza connessione, registro
locale malformato, schema popolato senza ricevute, hash cambiato, colonna
sconosciuta/mancante/di tipo diverso, tabella vuota e in altro schema,
indice mancante, errore a fine batch con rollback integrale, piano
invalidato da una scrittura fra lettura e commit, ALTER incompatibile
fermato sul banco. Il controllo positivo lancia la stessa asserzione sul
rilevatore originale (exit 0) e su una copia indebolita (exit 1).

Il banco applica 78 istruzioni delle sette migrazioni, poi misura 0
istruzioni e 0 nuovi batch nella seconda corsa. Non usa un pg fittizio né
risposte SQL inventate: cataloghi e transazioni sono eseguiti da PGlite.

Nessun file di prodotto, journal SQL, package.json, rito o registro del
progetto è stato modificato. Tranche 2 e 3 solo proposte; nessuna fusione e
nessuna pubblicazione.
