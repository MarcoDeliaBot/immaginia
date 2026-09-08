# Sei percorsi per lavorare con Immaginia

**Aggiornamento del 7 settembre 2026:** codice e guida sono salvati su GitHub;
il lavoro è disponibile su Vercel come anteprima. Lo stato aggiornato e i
collegamenti verificati sono nell'[indice unico](INDICE-MARCO.md).
La disponibilità sull'anteprima non attesta il rilascio su www.immaginia.com.

Marco ha chiesto tutte e sei le novità, partendo da aggiornamento delle campagne e approvazione del cliente. Questo documento descrive ciò che è stato costruito e i limiti della prima consegna. Non dichiara attivi collegamenti a negozi o piattaforme pubblicitarie che non sono stati realizzati.

**Dove sono i comandi:** nell'editor il pulsante **Percorsi guidati** ha il nome
scritto per esteso, nella barra in alto subito prima di **File**. Apre foto,
annunci e presentazioni. Le campagne si aprono invece da **In blocco** nella
barra laterale.

**Se «In blocco» non compare:** apri **Impostazioni**, trova **Voci della barra
laterale** e attiva **In blocco**. Poi premi il pulsante **In blocco** comparso
nella barra. Le etichette sono state controllate sull'anteprima online il
7 settembre: questa voce può essere nascosta dalle preferenze della barra.

## 1. Aggiornare una campagna senza ricominciare

Esempio: hai preparato le offerte di un negozio. Cambiano due prezzi. Carichi il nuovo foglio e controlli le differenze prima di aggiornare le pagine collegate.

Nel pannello di creazione in serie carica un CSV. Sotto gli strumenti già presenti compare **Campagne che puoi aggiornare**. Nel disegno usa segnaposto come `{{nome}}` e `{{prezzo}}`. Scegli una colonna con un identificativo stabile, per esempio `id`, quindi **Crea pagine collegate**. Il modello originale rimane disponibile.

CSV iniziale:

Puoi anche scaricare il [file iniziale](esempi-sei-percorsi/campagna-iniziale.csv)
e il [file aggiornato](esempi-sei-percorsi/campagna-aggiornata.csv) dal repository.

```csv
id,nome,prezzo
A,Pizza,8
B,Pasta,10
```

CSV aggiornato, anche con righe e colonne in ordine diverso:

```csv
prezzo,id,nome
12,B,Pasta
9,A,Pizza
```

Scegli la campagna, confronta i cambiamenti, guarda ogni pagina interessata e applica. Se hai sostituito manualmente un testo, quel testo viene conservato. Una riga scomparsa dal CSV non cancella la pagina; un prodotto nuovo viene segnalato e richiede una nuova pagina. Sono preservati anche gli oggetti protetti e gli oggetti cancellati manualmente.

Per collegare una foto, scrivi `{{foto}}` nel suo testo alternativo e aggiungi la colonna `foto` con indirizzi HTTPS di immagini. Le foto sostituite riempiono lo stesso riquadro con un ritaglio centrale, conservando posizione, rotazione e maschera. L'indirizzo deve permettere il caricamento delle immagini nell'editor. Una foto irraggiungibile ferma la preparazione.

Puoi annullare l'ultima operazione nella stessa sessione finché il contenuto non cambia, anche dopo aver visitato una pagina appena creata. Prima dell'aggiornamento puoi scaricare il progetto precedente per recuperarlo in un'altra sessione. Se il progetto cambia mentre stai guardando le anteprime, bisogna rifare il confronto.

**Limiti:** massimo complessivo già previsto di 30 pagine; aggiornamento da CSV richiesto dall'utente; nessuna sincronizzazione automatica Shopify/WooCommerce; i file già scaricati non cambiano da soli. Le modifiche manuali al contenuto sono riconosciute confrontandole con l'ultimo valore applicato dalla tabella.

## 2. Sapere quale versione ha approvato il cliente

Esempio: il cliente approva una locandina da 10 €. Poi il prezzo diventa 20 €. L'approvazione precedente rimane nello storico, ma la versione nuova deve essere controllata di nuovo.

Si usa il collegamento di revisione già presente in Immaginia, con ruolo di approvatore. Il cliente vede l'anteprima e il riferimento della versione. Può approvare o chiedere modifiche. La decisione conserva nome dichiarato, data, versione e copia del progetto. Puoi confrontare una decisione precedente e scaricare le ricevute.

Se il progetto cambia prima che arrivi l'approvazione, il sistema rifiuta quella decisione, carica il nuovo riferimento e chiede al cliente di guardarlo. Un invio ripetuto della stessa decisione non crea una seconda ricevuta. Collegamenti scaduti, revocati o privi del ruolo corretto non possono approvare.

**Limiti da conoscere:** la schermata esistente mostra l'anteprima della prima pagina. La decisione riguarda quell'anteprima, come scritto nella schermata; non certifica che il cliente abbia letto tutte le pagine. Il nome è dichiarato dal cliente e non costituisce una firma elettronica verificata. Si mostrano le ultime 20 decisioni; le copie già registrate restano nelle versioni del progetto. Le miniature interne salvate con indirizzi basati sul contenuto restano stabili; una vecchia miniatura ospitata a un indirizzo esterno modificabile non garantisce la conservazione dei suoi pixel.

## 3. Preparare una foto prodotto senza alterare il prodotto

Seleziona una foto e apri **Percorsi guidati → Foto prodotto**. Puoi usare la rimozione dello sfondo già disponibile, poi scegliere un fondale bianco, caldo o freddo. Guarda prima e dopo, controlla bordi, colori ed etichetta e crea una nuova pagina.

L'immagine del prodotto mantiene sorgente, proporzioni, ritaglio e maschera. Cambiano il fondale e l'ombra, che rimane modificabile. La pagina originale rimane disponibile.

**Limiti:** questa consegna prepara fondali da studio semplici e un'ombra grafica. Non genera nuove ambientazioni fotorealistiche, non ricostruisce un prodotto in 3D e non corregge automaticamente la fedeltà dei colori. Se lo sfondo è dentro la foto originale, prima va rimosso con lo strumento dedicato. Foto bloccate, protette o selezionate dentro un gruppo richiedono una selezione appropriata.

## 4. Confrontare annunci con dati veri

Seleziona un titolo, apri **Percorsi guidati → Esperimenti pubblicitari**, scrivi da due a cinque alternative e indica l'idea da provare per ciascuna. Per esempio: «parlare del vantaggio pratico» oppure «fare una domanda». Controlla tutte le anteprime e crea le copie.

L'esportazione produce uno ZIP con immagini, elenco delle varianti e un CSV da compilare con risultati reali. Ogni immagine ha un riferimento legato ai suoi pixel: se la modifichi e la esporti di nuovo, riceve un riferimento diverso. Così i risultati della vecchia immagine non vengono attribuiti automaticamente a quella nuova.

Puoi importare l'elenco e i risultati anche in una sessione successiva. Immaginia calcola percentuale di clic e costo per conversione. Se mancano visualizzazioni o conversioni, non inventa il risultato. Evidenzia quando date, monete o esperimenti diversi impediscono un confronto diretto.

**Limiti:** le alternative vengono scritte dall'utente; non viene comprata pubblicità e non ci sono collegamenti automatici a Meta o Google. I risultati importati sono dichiarati dall'utente. Le conversioni del CSV sono quelle attribuite ai clic. Il confronto è descrittivo: non proclama un vincitore né dimostra una relazione causale. I risultati restano nella schermata mentre è aperta; CSV ed elenco delle varianti servono per conservarli e ricaricarli.

## 5. Preparare una presentazione per il tempo disponibile

Apri **Percorsi guidati → Presentazioni**, leggi le pagine del progetto, scegli quelle indispensabili e indica 3, 5 o 10 minuti. Immaginia conserva le pagine indispensabili e quelle con fonti, poi aggiunge le altre finché rientrano nella stima.

Puoi scaricare il testo leggibile, scaricare una copia modificabile e fare una prova a schermo intero con un cronometro. Il progetto di partenza rimane disponibile.

**Limiti:** la durata è una stima a 130 parole al minuto, con almeno 15 secondi per pagina, da verificare provando a parlare. Il testo non viene riassunto o riscritto automaticamente. Se le pagine indispensabili superano il tempo scelto, restano tutte e compare un avviso. Le fonti sono i collegamenti e gli indirizzi già presenti; non ne vengono inventati. Il testo nascosto, anche dentro un gruppo, viene escluso dalla copia leggibile.

## 6. Provare davvero senza account e conservare il lavoro

Nella prova gratuita puoi creare e scaricare un risultato. Per conservare il progetto online scegli la registrazione: prima di uscire Immaginia conserva le pagine in questo browser.

Dopo l'accesso compare il riquadro con **Salva il progetto di prova nel mio account**. Un salvataggio riuscito apre il progetto nell'editor. Un errore lascia la copia disponibile, con possibilità di riprovare o scaricarla. Ripetere la richiesta non duplica il progetto e non sovrascrive eventuali modifiche già fatte alla copia nell'account.

**Limiti:** il recupero richiede lo stesso browser e lo stesso sito. Cancellare i dati del browser elimina le copie locali. Se il browser non riesce a conservare la copia, la navigazione viene fermata e viene suggerito il download. Il recupero è esplicito prima della registrazione, non un salvataggio continuo delle prove anonime. Progetti troppo grandi per la richiesta al server conservano la copia locale e richiedono download/riduzione prima di riprovare. Condivisione, pubblicazione e salvataggio online richiedono ancora un account.

## Verifiche e consegna

Le prove automatiche usano progetti sintetici. Quelle delle rotte usano PostgreSQL locale tramite PGlite; nel browser le API sono sostituite con risposte di prova. Nessuna query o migrazione è stata eseguita su Neon e nessun progetto reale è stato modificato durante il collaudo.

Il dettaglio dei controlli, del ramo e delle eventuali limitazioni residue è nella
[ricevuta](RICEVUTA-SEI-PERCORSI.md). La compilazione locale non equivale alla
disponibilità su immaginia.com.

I testi nuovi sono tradotti in inglese, italiano, spagnolo, francese, tedesco, portoghese e olandese. Gli altri dizionari usano un ripiego inglese esplicito, come consentito da CLAUDE.md. Le eccezioni sono elencate per chiave e lingua, senza disattivare i controlli sulle traduzioni.
