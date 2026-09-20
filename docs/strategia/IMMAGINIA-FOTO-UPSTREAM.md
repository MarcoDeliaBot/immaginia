# Compositor: seguire le novità senza perdere il nostro lavoro

20 settembre 2026 · richiesta P26 · responsabile: Cervello.

**Scelta:** sorveglianza giornaliera di release e codice, registro persistente delle novità, integrazioni selettive con prove. Il controllo ricorrente resta in questa task. Prima di ogni nuovo incarico o rilascio di Immaginia Foto si esegue anche un controllo corrente.

**Monitor attivato il 20 settembre 2026:** «Immaginia Foto — novità Compositor», ID `immaginia-foto-novit-compositor`, ogni giorno alle 09:00 nel fuso locale configurato, Europe/Berlin in questa sessione. Attivazione verificata nell'app; la prima corsa futura non è ancora avvenuta. Questo primo controllo è stato eseguito manualmente dal Cervello.

Il programma scelto usa Flutter e C++/Skia; Compositor usa soprattutto Swift e tecnologie Apple. Non sarà un fork che riceve tutto con un merge. Il sistema deve conservare la conoscenza degli aggiornamenti, compresi quelli non ancora portati nel nostro programma.

## Il primo controllo ha già trovato novità

Il 20 settembre alle 20:33 UTC, confronto Git e API GitHub tra la revisione P21 `a19db9011282399785dc18efcfded904627bdcc2` e `37dbe59b3cf71184b016e4f2f4aa74eada533aec`: **otto nuovi commit, quattro release da v1.1 a v1.1.3**, 49 file cambiati. Nessun cambiamento nei file C/header o nella licenza principale. Le pagine web possono essere in cache: usare SHA e date live per il cursore, non il solo titolo del README.

| Novità letta nel codice | Destinazione prevista | Stato reale |
|---|---|---|
| Testo modificabile, metadati nel file, controlli e miglioramenti di reattività/caricamento dei font | Confrontare contratto testo e salvataggio di FOTO-002; recuperare casi di prova | Valutata, da adattare; non implementata |
| Effetti dei livelli, contorni/ombre e rendering/anteprime dedicati | Futuri strumenti ed effetti, rispettando budget e precisione nostri | Registrata, rinviata dopo il nucleo |
| Selezioni sfumate, espandi/contrai e prove sui bordi | Futuro incarico selezioni; conservare i casi sul bordo morbido | Registrata, da adattare |
| Fusione Soft Light e correzione dello sfarfallio nel selettore | Incarico fusioni e controllo grafico della UI nostra | Registrata; non ancora provata |
| Quattro commit di feed/numero versione | Tracciamento delle release | Esaminati; niente da importare nel prodotto |

Le novità sono state lette in diff e sorgenti: **non è stato collaudato Compositor 1.1.3 su Mac**. I risultati del vecchio banco C restano riferiti alla revisione originaria. Il nuovo testo non trasforma Compositor in una suite Illustrator/Affinity completa.

Fonti: [confronto degli otto commit](https://github.com/robbietilton/Compositor/compare/a19db9011282399785dc18efcfded904627bdcc2...37dbe59b3cf71184b016e4f2f4aa74eada533aec), [release 1.1.3](https://github.com/robbietilton/Compositor/releases/tag/v1.1.3), [formato con testo ed effetti](https://github.com/robbietilton/Compositor/blob/37dbe59b3cf71184b016e4f2f4aa74eada533aec/docs/project-format.md).

## Tre contatori, mai confusi

- **Osservato:** ultimo SHA realmente visto sul server, anche se ancora da analizzare.
- **Valutato:** ultimo punto della storia di cui ogni commit ha una decisione registrata. Un titolo letto non è una revisione completa; indicare profondità della verifica per ogni voce.
- **Integrato:** elenco per modulo/funzione di origine upstream, SHA nostro, adattamenti, licenze e prove. Non un unico numero che nasconda le funzioni saltate.

Il punto iniziale verificato è in [compositor-upstream.json](compositor-upstream.json). La memoria operativa del monitor vive nella copia principale di progetto, `.ai/upstream/compositor/`: `state.json`, elenco degli aggiornamenti e ultimo esito. Se manca, inizializzarla dalla baseline versionata; non sovrascrivere uno stato più recente. I checkpoint AI Continuity puntano a questi file senza copiare tutta la storia.

Stati ammessi per una novità: da valutare, da adattare, pronta per incarico, integrata, rinviata, esclusa con motivo. Una voce integrata richiede SHA nostro e ricevuta. Il cambio di stato è atomico e avviene dopo aver salvato la relativa evidenza. Un controllo fallito non fa avanzare il cursore riuscito.

## Controllo quotidiano economico

1. Leggere stato locale e metadati remoti: ramo predefinito e SHA, release/tag e relative date di aggiornamento. Includere pre-release come proposte, mai come consegne stabili.
2. Se nulla cambia, registrare soltanto data/esito. Niente nuova analisi dell'intera repo, compilazione o messaggi ripetuti.
3. Se cambia qualcosa, recuperare **tutti** i commit dal punto valutato: paginare le API oppure usare il clone Git di riferimento e verificare gli antenati. Non fermarsi ai primi 30/100 risultati. Se la storia diverge o un tag cambia destinazione, mantenere entrambi i riferimenti e aprire un'anomalia, senza reset forzati.
4. Primo filtro su messaggi e file; poi diff di funzioni, chiamanti, prove, salvataggio e licenze pertinenti. Non sorvegliare soltanto gli otto C: una cura importante può stare nel chiamante Swift.
5. Per ogni novità utile registrare collegamento, problema risolto, destinazione nostra, priorità e prossimo passo. Corruzione/perdita dati, sicurezza, crash e licenze hanno priorità; poi prestazioni e funzioni pertinenti; per ultimo dettagli esclusivamente Apple.
6. Risposta a Marco solo per novità importanti o problemi nuovi, breve e con decisione concreta. Gli aggiornamenti rimandati restano nel registro anche dopo l'avviso; evitare duplicati identificando commit/release già comunicati.

Il controllo giornaliero non è una notifica istantanea. Se la macchina o l'automazione non sono attive, il successivo controllo deve recuperare l'intero intervallo dal cursore salvato. La memoria permette di recuperare il ritardo; non garantisce che il servizio giri mentre è spento. Aggiornamenti a note/tag già esistenti richiedono confrontarne anche impronte e date, non soltanto il nuovo HEAD.

## Come entra il codice, quando inizierà lo sviluppo

**C riusato:** conservare copia originale bloccata a SHA, hash dei file e avvisi di licenza; adattatori e patch nostri separati. Una nuova versione si confronta con quella importata, si compila e si prova su ramo dedicato. Includere limiti di precisione, memoria e input errati. Un submodule da solo non esegue questa integrazione.

**Swift/Apple:** portare comportamento, algoritmo e prove utili nel nostro motore. Registrare il legame con il commit originale, senza spacciare la riscrittura per importazione diretta. Gli effetti GPU richiedono confronti di risultato sui nostri backend.

**Grafica:** la [direzione visiva](IMMAGINIA-FOTO-DIREZIONE-GRAFICA.md) decide cosa adottare. L'aspetto resta Immaginia; gli esecutori ricevono una specifica, non il permesso di cambiare tutti i pannelli al prossimo aggiornamento upstream.

Nessun merge automatico, nessuna esecuzione di script arrivati da upstream durante il monitoraggio, nessuna build o distribuzione da una semplice notifica. Ogni integrazione segue il [protocollo di verifica](IMMAGINIA-FOTO-PROTOCOLLO-ESECUTORI.md). Prima di importare controllare licenza, dipendenze e diritti degli asset effettivi; un cambio della licenza corrente non riscrive automaticamente le condizioni delle copie precedenti.

Il clone di studio può ricevere fetch di metadati e sorgenti, senza cambiare il suo checkout storico. Il futuro repository Foto avrà una cartella di terze parti e un registro delle patch: oggi non sono ancora stati creati.
