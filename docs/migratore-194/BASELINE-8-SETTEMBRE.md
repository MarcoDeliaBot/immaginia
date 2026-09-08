# Baseline dichiarata — 8 settembre 2026, P10 / incarico 194

**ADOZIONE P10 VERIFICATA — 8 settembre, 20:30 UTC.** Dal commit canonico
`93cb392e2d02d7d13f8d76e20be43d19107439c6` eseguito il comando distinto:
codice 0, commit confermato, tre DDL dei metadati e una sola ricevuta.
Rilettura: una baseline, zero migrazioni future, vecchio registro assente;
catalogo applicativo identico (96 tabelle, 753 colonne, 747 vincoli, 217
indici). Secco ordinario 0 e ripetizione 0 con zero scritture. Nessun vecchio
SQL applicato, nessuna tabella o riga applicativa modificata dal comando.
Il blocco DB e risolto; resta il rito completo e la verifica del nuovo commit
su www. La ricevuta tecnica e in
[ricevuta-p10-adozione-2026-09-08.json](ricevuta-p10-adozione-2026-09-08.json).

**Le note successive descrivono anche le fasi precedenti all'atto.**

Questo documento descrive il percorso implementato e provato per
riconoscere il database esistente senza inventare la sua storia. **Alla
stesura, l'adozione reale e il rilascio delle nuove cure sono ancora da
eseguire e verificare.**

P10 in [RICHIESTE-DI-MARCO](../RICHIESTE-DI-MARCO.md) autorizza
esplicitamente a risolvere il blocco194 e andare online. Supera la
precedente attesa di un incarico separato; conserva i controlli, i limiti
sui dati e la regola [«vince la produzione»](DECISO-ZCODE.md).

## Cosa registra

Il manifesto [baseline-2026-09-08.json](baseline-2026-09-08.json) contiene
fotografia, impronta del catalogo, commit sorgente, riferimento P10,
identita del database, sette hash storici e ricetta riproducibile.
`firma()` usa SHA-256 del JSON con chiavi degli oggetti ordinate; conserva
l'ordine degli array. `snapshotHash` include l'intera fotografia, compreso
il nome del database. L'impronta del manifesto comprende tutti i campi e
non viene inserita nel manifesto stesso.

Impronta finale verificata per questo atto:
`ea93e8f34fb84a12dd4b8ce7ca53d2c58472b7255a8cf3d58ee0f0ffa38521a6`.
Una modifica del manifesto cambia il piano e richiede nuove verifiche.

I sette file Drizzle sono **assorbiti dallo stato osservato, non dichiarati
eseguiti**. La fotografia non dimostra quale sequenza sia passata in
produzione: A2+B+C e A3+B+C producono lo stesso catalogo. La ricetta scelta
A2+B+C e tecnica, non una ricostruzione storica. L'adeguamento del nome
`public_design_projectId_unique` a `public_design_projectId_key` avviene
solo sul banco PGlite. Il vincolo reale non viene rinominato.

Il primo atto prevede tre istruzioni DDL e una INSERT di metadati:

| Oggetto | Contenuto |
| --- | --- |
| Schema `drizzle` | Deve essere inizialmente assente; la precondizione viene ricontrollata nella transazione. |
| `drizzle.__immaginia_baseline` | Una sola riga: manifesto e impronta, commit dell'adozione e data effettiva. Un vincolo impedisce una seconda riga. |
| `drizzle.__immaginia_migrations` | Registro inizialmente vuoto. Conterra posizione, baseline, nome, hash, timestamp e numero di istruzioni delle sole migrazioni future eseguite. |

Nessuna INSERT nel vecchio `drizzle.__drizzle_migrations`. Anche un vecchio
registro presente ma vuoto impedisce questa adozione. Non vengono
modificati dati, tabelle, vincoli o indici applicativi.

## Ingresso e uso

L'ingresso resta `scripts/migra-db.mjs`. Il publisher ordinario non adotta
automaticamente un database: senza la ricevuta continua a rifiutare il
database popolato. Le modalita di adozione sono distinte e incompatibili
con `--applica`.

I comandi seguenti si eseguono come utente `immaginia`, dal workspace
canonico, dopo aver integrato e verificato il commit definitivo. La chiave
rimane in `/home/immaginia/.db-segreto`, file normale del proprietario
atteso, permessi600. Non usare `source`, copie nei file Next o variabili
esportate nel publisher.

Calcolo dell'impronta non segreta del manifesto versionato:

```sh
manifest_hash=$(node --input-type=module -e 'import { caricaManifest } from "./scripts/migra-db-baseline.mjs"; console.log(caricaManifest(process.cwd()).manifestHash)')
```

Preparazione verificata, senza scritture:

```sh
env -u DATABASE_URL node --env-file=/home/immaginia/.db-segreto \
  scripts/migra-db.mjs --secco-baseline --produzione \
  --conferma neondb --manifesto "$manifest_hash"
```

Atto distinto, dopo il piano verde sullo stesso manifesto e il backup
verificato, nel perimetro autorizzato da P10:

```sh
env -u DATABASE_URL node --env-file=/home/immaginia/.db-segreto \
  scripts/migra-db.mjs --adotta-baseline --produzione \
  --conferma neondb --manifesto "$manifest_hash"
```

Si rileggono quindi catalogo e ricevuta. Il secco ordinario deve riconoscere
la baseline con zero pendenti della sequenza successiva. Ripetere la stessa
adozione, con ricevuta e catalogo identici, produce zero scritture. Hash,
identita, conferma o schema diversi devono fermare l'operazione.

Le migrazioni future sono i file successivi ai sette hash congelati. Prima
di eseguirle il banco ricostruisce la baseline e prova l'intera sequenza
successiva; il registro dedicato riceve solo istruzioni realmente eseguite.
Una variazione dei file storici o del bootstrap B/C viene rifiutata, non
trasformata in una nuova storia implicita.

## Guardie e limiti

Gli helper sono `scripts/migra-db-baseline.mjs`,
`scripts/migra-db-baseline-storage.mjs` e
`scripts/migra-db-baseline-firma.mjs`. Il flusso e il replay isolato vivono
in `scripts/migra-db-baseline-flow.mjs` e
`scripts/migra-db-baseline-replay.mjs`.

La transazione usa lo stesso lock consultivo194 del migratore, tempi
massimi e lock esclusivi sulle tabelle fotografate. Ricontrolla catalogo,
assenza iniziale dello schema metadati e ricevute. I due oggetti metadati
sono esclusi dal catalogo applicativo soltanto per nome esatto, dopo una
verifica completa della loro struttura: nessuna esclusione generale di
`drizzle` o dei nomi sconosciuti.

I lock sulle tabelle esistenti **non bloccano ogni possibile CREATE TABLE
concorrente** di un processo che ignora il lock consultivo. Per questo il
catalogo e le ricevute vengono riletti anche dopo il commit. Se quella
verifica trova deriva, la pubblicazione si ferma e il rapporto conserva
`commitState=confirmed`: non racconta un rollback mai avvenuto. Una risposta
di rete incerta richiede rilettura delle ricevute; non si reinserisce alla
cieca.

La fotografia confrontata comprende tabelle, colonne, vincoli e indici.
Non e un inventario completo di ruoli, funzioni, trigger e politiche RLS.
Il backup del database conserva un perimetro diverso e non e sostituito
dalla fotografia o dal backup Git del publisher. Le prove non promettono
compatibilita di future migrazioni con oggetti non censiti o con backfill
non ancora verificati.

## Ritorno manuale e limitato

`pacchettoRitorno({ manifestHash, snapshot, state })` e un helper interno,
non un comando CLI libero. Lo si prepara solo leggendo lo stato reale e
controllando la ricevuta del manifesto esatto. Richiede:

- una sola ricevuta integra e `metadataSchemaInitiallyAbsent=true`;
- zero migrazioni future registrate;
- catalogo applicativo esattamente uguale alla fotografia adottata;
- gli stessi controlli atomici e lock usati dal percorso normale.

Il pacchetto elimina, nell'ordine, `__immaginia_migrations`,
`__immaginia_baseline` e lo schema `drizzle`, sempre con **RESTRICT** e
mai con CASCADE. Ricontrolla il catalogo originale prima del commit. Un
oggetto estraneo rimasto nello schema fa fallire e annullare l'intera
transazione: non viene cancellato. Se esiste una migrazione successiva,
il ritorno viene rifiutato e occorre un piano specifico per quello stato.

La funzione non va copiata in uno script senza guardie e non sostituisce
la prova di ripristino. Il piano esatto, il commit e l'esito effettivo
devono restare nel registro dell'intervento.

## Prove e ricevute disponibili

`tests/migra-db-baseline-storage-194.test.ts`: **11/11 verdi**, circa 16s,
Node 22/PGlite in memoria, nessuna connessione a produzione. Comando della
prova mirata:

```sh
env -u DATABASE_URL node --import tsx --test tests/migra-db-baseline-storage-194.test.ts
```

Copre identita/conferme/hash, sette file immutabili, assenza di ricevute
inventate, dati intatti, doppia scrittura, schema metadati preesistente,
piano diventato obsoleto, SQL futuro con una ricevuta, errore a meta e
rollback, deriva dei metadati e del manifesto, ritorno esatto, oggetti
estranei protetti da RESTRICT e rifiuto del ritorno dopo una migrazione.
Log: `/tmp/codex-baseline-storage-unit.log`.

Il backup precedente all'atto e stato ripristinato in un clone Postgres18
senza rete, porte esposte o credenziale di produzione. Catalogo uguale:
96 tabelle, 753 colonne, 747 vincoli, 217 indici. Tutti i 96 conteggi
coincidono, per 17.004 righe. Fotografia, conteggi e dump provengono dallo
stesso snapshot esportato; la produzione e stata soltanto letta.

Ricevuta non segreta:
`/home/immaginia/.local/state/immaginia/migra-db/backups/pre-adozione-194-2026-09-08T202205-041Z.ripristino.json`.
Dump custom: 4.931.502 byte, SHA-256
`40c931ca8d487ceeca50ac36ead38dba43ca3f60fb118d7c1064fb0e7342206e`.
File 600, cartella 700; clone e volumi temporanei rimossi dopo la verifica.
Il dump non va allegato ai registri pubblici.

Anche i controlli di integrazione sono verdi: core 36/36, vecchio migratore
18/18, ingressi 5/5, mappa 7/7 e coerenza dei registri 1015/1015.
Questi risultati non dichiarano eseguita l'adozione. La ricevuta finale
P10 richiede ancora atto controllato, rito
completo, commit online verificato da `/api/health` e screenshot nel
normale uso di **www.immaginia.com**, senza usare `/demo` come consegna.
