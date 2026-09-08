# Pubblicazione dell'8 settembre 2026 — diagnosi e prossimo intervento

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

> **Aggiornamento P10, 8 settembre:** Marco ha ordinato di risolvere il blocco tecnico e andare online su www. L'autorizzazione esplicita successiva supera il piano di approvazione separata riportato nello storico qui sotto. Comando, manifesto esatto, ritorno e prove sono ora concreti in [BASELINE-8-SETTEMBRE.md](BASELINE-8-SETTEMBRE.md). Backup completo e ripristino isolato sono verdi. Si procede alla sola adozione dei metadati prevista da quel comando e alla pubblicazione; nessuna tranche T2/T3 o vecchia ricevuta inventata. Al momento di questa nota l'adozione reale deve ancora essere eseguita.



**8 settembre, P8 — CORREZIONE DI MARCO, prevale sulle istruzioni precedenti.**
DATABASE_URL sta soltanto in /home/immaginia/.db-segreto, permessi 600.
NON ripristinarla in .env.local o in altri file di Next. Il solo passo [db]
usa Node sul Linux con --env-file=/home/immaginia/.db-segreto; il contenitore
di build e test non monta quel file. La prova a secco dal file raggiunge
produzione ma resta codice 4, zero scritture, per il registro assente.
Il problema di caricamento della chiave e risolto; P6 non e pubblicata.

## Stato verificato

La corsa `20260908T200906+0200-a8487806-emergency` ha superato **31 gruppi su 31 dello staging e il backup**, poi si è fermata al cancello DB con codice 2 per la configurazione non letta dal contenitore. La configurazione è stata recuperata e il pubblicatore corretto: **18/18 prove** senza rete. Il secco reale eseguito separatamente raggiunge ora la produzione e restituisce codice 4: lo schema esiste, ma manca il registro Drizzle. La diagnosi ha eseguito soltanto letture del catalogo e prove su PGlite: **zero scritture in produzione, nessuna lettura dei dati delle persone**.

È stato corretto anche l'unico test browser che aveva richiesto un secondo tentativo: Annulla/Ripeti ora attende la disponibilità reale dei comandi. Prova **22/22**; rendendo Annulla inerte la controprova fallisce, come deve. Queste due ultime cure non hanno ancora completato una nuova corsa di pubblicazione: il blocco DB è già riproducibile con il secco.

Alle **19:08:56 UTC** il sito dichiara ancora la revisione `fe5d54704ad8`. Nello screenshot online si vede la barra senza tastiera e con l'icona delle pagine. Questa vista conferma la grafica servita dal sito; **non è la ricevuta del nuovo commit di questa sessione**.

## Perché il database si ferma

Fotografia iniziata alle 18:55:02 UTC, sorgenti osservati nel commit `a8487806a5782df229317dd16d06d9a21b3b827c`: **96 tabelle, 753 colonne, 747 vincoli e 217 indici**. Non è stato trovato un registro Drizzle, nemmeno cercandolo con nomi diversi e per forma delle colonne.

Senza ricevute il migratore parte da zero: confronta la produzione con un banco vuoto e conta 1.813 elementi sconosciuti. **Non sono 1.813 guasti dimostrati.** I modelli A2+B+C e A3+B+C coincidono invece con tutte le tabelle e colonne osservate. Restano quattro segnalazioni: il vincolo e il relativo indice UNIQUE su `public_design.projectId` hanno nomi diversi (`_key` nella produzione, `_unique` nel modello), ma le definizioni controllate coincidono.

Due sequenze diverse producono lo stesso catalogo. La fotografia quindi non dimostra quali migrazioni siano state eseguite: **non si possono inserire sette vecchie ricevute come se quella storia fosse certa**. La corrispondenza dell'endpoint pooled/direct col sito è stata verificata usando la configurazione già disponibile; non servono nuove chiavi.

## La regola applicabile

`docs/PROMPT-PASSAGGIO-PUBBLICAZIONE-7-SETTEMBRE-2026.md:81`:

> La richiesta di pubblicare queste funzioni non autorizza a sanare arbitrariamente lo schema preesistente, adottare un database popolato senza registro, creare un falso punto iniziale o eseguire le tranches 2 e 3 del migratore.

La riga 97 chiede un intervento distinto e vieta di togliere il controllo. `docs/MIGRATORE-CANONICO-MAPPA.md:221–225` rimanda eventuali nuove basi di partenza a una decisione con ZCode dopo la fotografia. `tests/migra-db-194.test.ts:93–101` protegge il rifiuto: database popolato senza ricevute, anche con nome confermato, significa codice 4 e zero scritture.

## Piano proposto — non applicato

**La decisione richiesta adesso è ampliare l'incarico:** prendere in carico separatamente la 194, costruire il comando di adozione e provarlo su un ramo isolato. Non è una richiesta generica di permesso per leggere o fare prove: la diagnosi in sola lettura è già stata svolta. È un lavoro nuovo che la regola 81 esclude dal semplice pubblicare. La consegna sarà il comando provato e un piano SQL preciso; **questa presa in carico non autorizza scritture in produzione**.

1. Conservare una base di partenza immutabile: fotografia, impronta, commit e provenienza. La ricevuta dirà «stato osservato e adottato», senza inventare migrazioni passate. Il banco può ricostruire A2+B+C, col nome reale del vincolo, dichiarando che è una ricetta ripetibile e non la storia accertata del database.
2. Usare una ricevuta di adozione distinta dalle sette migrazioni storiche. Il piano finale deve elencare esattamente le nuove tabelle di metadati e ogni istruzione SQL. Nessuna modifica a dati, tabelle applicative o nomi del vincolo in produzione.
3. Definire e provare la gestione delle migrazioni future **prima** della prima adozione: nuova sequenza legata alla base, hash dei file e ricevute solo per SQL realmente eseguito. Conservare intatti i sette file precedenti. Il publisher e tutti gli altri comandi devono conoscere la distinzione, senza rieseguire la vecchia sequenza sul database adottato. I casi non supportati devono essere rifiutati.
4. Rendere l'adozione un'azione separata dal normale `--applica`. Richiedere identità verificata, impronta e conferma dell'esatto piano; ricontrollare il catalogo nella transazione prima di scrivere. Ripetere la stessa adozione deve produrre zero scritture. Per risposta di rete incerta si rilegge la ricevuta.

**Prove obbligatorie:** confronto esatto col catalogo; vecchio rifiuto 194 ancora attivo; secco senza scritture; rifiuto per ogni differenza aggiunta; dati sintetici e schema applicativo invariati dopo adozione; idempotenza; errore e concorrenza con rollback; almeno una migrazione futura realmente applicata una sola volta sul banco; rifiuto di file o ricevute alterati; controllo positivo che diventa rosso indebolendo il rilevatore.

**L'eventuale scrittura viene dopo.** Solo quando comando e prove saranno pronti, sottoporre a Marco commit, impronta e SQL esatti. Non si chiede oggi di approvare SQL ancora da progettare. La presa in carico della 194 non vale come autorizzazione alla produzione. Prima della scrittura servono una fotografia aggiornata, un backup del **database** con ripristino provato e una breve finestra protetta dalle modifiche concorrenti di Admin/ensure: il loro codice può ignorare il lock del migratore. Il backup dei file del publisher non sostituisce quello del database.

Il ritorno allo stato precedente deve rimuovere soltanto i metadati appena creati e solo in assenza di migrazioni successive. Se esistono ricevute successive, si prepara un ripristino distinto. Nessuna nuova risorsa a pagamento senza autorizzazione.

La corrispondenza osservata riguarda tabelle e colonne dei profili misurati. La fotografia non comprende dati, ruoli, funzioni, trigger o politiche RLS: non è un backup globale né una prova completa su quegli oggetti. Se una futura migrazione ne dipende, occorre includerli nell'inventario e nelle prove. Restano fuori da questo piano backfill, UUID del Planner, riassorbimento OAuth e rimozione definitiva dei bootstrap T2/T3.

Dopo l'eventuale adozione: rilettura della ricevuta e del catalogo, secco canonico verde, ripartenza del rito completo e verifica online dell'esatto commit pubblicato. **Oggi l'adozione non è stata eseguita né autorizzata.**
