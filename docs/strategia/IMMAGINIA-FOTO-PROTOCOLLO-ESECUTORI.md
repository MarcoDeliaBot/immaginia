# P25 — come dirigo e controllo gli esecutori

20 settembre 2026. Protocollo adottato dal Cervello per gli incarichi Immaginia Foto. **Le protezioni automatiche descritte sono da installare nel nuovo progetto, non già presenti.**

## Ruoli

- **Cervello:** sceglie architettura e priorità, prepara il contratto, stabilisce prove e limiti, controlla la consegna, accetta o respinge con motivi riproducibili.
- **GLM in ZCode:** implementatore principale indicato da Marco. Un incarico e un territorio per volta.
- **Fable 5.1:** supporto su un modulo separato o un problema concreto, quando utile. Non due agenti che riscrivono contemporaneamente gli stessi file.

I nomi indicati da Marco non dimostrano una connessione tecnica attiva. Non dichiarare «incarico inviato» senza averlo realmente trasferito e verificato. Il controllo riguarda il risultato, senza attribuire capacità certe al nome del modello.

## Un contratto prima del codice

Ogni lettera contiene: ID, obiettivo visibile, base SHA, checkout/ramo, file ammessi e vietati, risultato iniziale osservato, criteri, comandi, artefatti, arresti. Cercare prima il codice esistente e i suoi chiamanti, anche con sinonimi: nel cantiere si sono già proposte funzioni presenti e cure basate su API vecchie.

Un contratto non può contenere «fai tutto l'editor». Dividere per percorsi verificabili. Se cambia la premessa, il Cervello riscrive il contratto; l'esecutore non allarga il territorio per propria iniziativa.

## Accettazione indipendente

1. Controllo rapido di base/head SHA, diff e perimetro. Cambi fuori territorio tornano indietro prima delle prove costose.
2. Runner, fixture, soglie e baseline autorevoli fissati prima, in una revisione scelta dal Cervello. L'esecutore può proporre nuovi test, non sostituire quelli di accettazione o indebolirli. Controllare anche skip, only, selezione dei casi, script e dipendenze.
3. Il Cervello rilegge diff e chiamanti coinvolti, riesegue le prove pertinenti in ambiente isolato e verifica almeno un caso limite indipendente. Per un bug: riproduzione sulla base e correzione sul candidato. Per una funzione nuova: percorso reale e risultato, non test che rispecchia soltanto il codice.
4. UI: vista diretta e screenshot/video leggibile. Dati: salvataggio e riapertura, non soltanto anteprima. Performance: stesso hardware e strumento, dati grezzi e limiti dichiarati. Nessun segreto produttivo o servizio a pagamento nel banco.
5. Ogni ricevuta nomina l'esatto SHA verificato. Un rebase o merge produce un nuovo candidato da controllare. Log del verificatore fuori dal territorio dell'esecutore; hash degli artefatti. Un verde precedente non certifica il codice successivo.

Primo errore: una correzione mirata. Stesso errore dopo la correzione, oppure due revisioni respinte: fermare i tentativi e fare diagnosi del Cervello. Stop immediato per ricevute inventate, controlli aggirati o file vietati. «Problema della macchina» richiede una prova, non è una categoria per cancellare un rosso.

## Risparmio dei token

L'esecutore riceve contratto, checkpoint corrente e soli file pertinenti. Fable riceve il dubbio, il diff e la prova fallita, non tutta la conversazione. Rapporto finale entro 200 parole: SHA, file, comandi/esiti, artefatti, limiti. Log lunghi in file, lettura mirata. Ripetere prove già verdi solo quando nuove modifiche o rischi lo giustificano; restano i controlli obbligatori della consegna.

Misurare quando disponibile consumo token per incarico e numero di revisioni, senza trasformare il risparmio in permesso di saltare verifiche. Preferire una diagnosi buona a cinque tentativi al buio. Nessuna promessa di budget assoluto prima di avere dati.

## Continuità tra strumenti

Usare la skill [AI Continuity](https://github.com/MarcoDeliaBot/ai-continuity) installata, mantenendo un identificativo distinto per conversazione. Prima di modificare o avviare comandi lunghi e dopo ogni blocco coerente, al massimo tre operazioni mutanti, salvare obiettivo, decisioni, file, prove, errori e prossimo passo in `.ai/handoff/`. Salvare anche prima della risposta finale. Separare pianificato, eseguito e verificato.

Al cambio di modello, leggere il checkpoint pertinente e confrontarlo con Git e i file reali. Per altro checkout/macchina, usare il pacchetto di trasferimento e `check-transfer`; il pacchetto non contiene automaticamente tutti i sorgenti e non sostituisce Git. Il nuovo esecutore non deve ripartire dalla cronologia completa.

Verifica P25: skill locale e repository privato letti, checkpoint manuali funzionanti; installazione AI Continuity2.2.0 rilevata. Il monitor visto segue C:/contesto, **non abbiamo registrato implicitamente Immaginia**. Una chat non collegata non è raccolta automaticamente. Nessuna modifica alla skill era necessaria per questo lavoro.

Prompt breve di ripresa:

> Leggi le istruzioni del progetto, il checkpoint pertinente e la lettera assegnata. Confronta base SHA, stato Git e file con il checkpoint. Riporta eventuali differenze senza sovrascriverle. Esegui soltanto il prossimo passo della lettera. Mantieni i checkpoint e consegna prove sul commit effettivo; non modificare criteri o baseline.

## Ricevuta e pubblicazione

L'esecutore consegna commit, log e artefatti; il Cervello accetta dopo controllo proprio. Per un'app installabile servono anche binario identificabile, checksum e prova del percorso utente. Gli installer pubblici richiedono in seguito firma e verifica sui sistemi previsti.

Per Immaginia web resta il rito esistente, health con revisione nuova e controllo del normale sito www. Per questo **dossier documentale** la ricevuta è il commit spinto e ispezionato online: non equivale a un'app implementata o pubblicata. Nessun merge o deploy deriva dal solo giudizio dell'esecutore.

Riferimenti di cantiere già presenti: [regola dei tetti](../REGOLA-DEI-TETTI.md), [lettera 421](../LETTERA-421-crediti-tranche-1.md), [prova 417](../MISURA-417-prova-senza-browser.md), [montaggio 427](../LETTERA-427-photobook-si-monta.md). In P25 prevalgono i ruoli assegnati oggi da Marco sulle assegnazioni dei vecchi prompt.
