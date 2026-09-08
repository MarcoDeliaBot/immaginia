# Immaginia: riscontro del cantiere e rettifica della proposta

5 settembre 2026 · Codice esaminato: **53fb78aa6caa96374e3acf7e67ba7b3b6a497724**.

## Rettifica della mia analisi

Avevo consultato parti del sorgente e visitato il prodotto. Non avevo però eseguito un inventario completo che associasse ogni mia proposta a codice, punto di accesso, stato nel cantiere e lavoro già assegnato. La lista delle 34 idee era una visione del prodotto e conteneva molte estensioni di capacità già presenti. Presentarla come base per assegnare lavori senza questo raccordo avrebbe prodotto duplicazioni. Questo è il limite da correggere.

Ho letto il cantiere allegato e confrontato alcune delle sue affermazioni con una nuova copia isolata di main. Il documento contiene aggiornamenti e passaggi storici che descrivono stati diversi della stessa voce: una riga isolata non è una fonte sufficiente sullo stato attuale. Anche una mia proposta precedente non prova che una funzione manchi.

Questa verifica riguarda i casi elencati sotto; non è ancora un censimento completo del prodotto. Non sono state modificate funzioni del sito, registri canonici, impostazioni o database. I documenti allegati sono stati trattati come contesto del cantiere, senza eseguire automaticamente gli incarichi che contengono.

## Funzioni già presenti e lavori da raccordare

| Tema delle mie proposte | Riscontro | Conseguenza operativa |
|---|---|---|
| Campagne in più formati | Esiste il motore di esportazione campagna. | Verificare le differenze richieste: varianti conservate e aggiornamento dei contenuti comuni. Non riassegnare la semplice esportazione multiformato. |
| Kit del marchio, serie da tabella e revisione | Esistono moduli e superfici nel prodotto. | Definire un residuo specifico prima di aprire qualsiasi nuovo lavoro. |
| Magic Start, voce 148 | Il nucleo è presente; nel codice esaminato non risultano chiamanti delle funzioni di composizione da una superficie utente. | Collegare il nucleo secondo la coda già predisposta. L’intervento richiesto è l’integrazione, non un nuovo generatore. |
| Style/Remix, voce 149 | Il modulo è presente; non risultano importatori in src. | Collegare estrazione, applicazione e provenienza dello stile nell’incarico già previsto. |
| AI Canvas, voce 153 | Esiste suggerisciPer; non risultano importatori del modulo da componenti, pagine o hook. | Integrare suggerimenti visibili, applicazione e annullamento nel lavoro già pianificato. |
| Ridimensionamento del video, voce 185 | Il codice attuale usa già il minimo dei fattori di scala; il criterio 185 risulta verde. | Il difetto delle due scale consecutive è corretto. Questo non certifica ogni altra possibile causa di problemi video. |
| Build Next e riduzione di use-editor, lettere 196/197 | Il nuovo main include il controllo degli export e il decimo split. | Non assegnare nuovamente queste cure. |
| Premi riscattabili ripetutamente | La cassa contiene già prenotazione del premio, saldo disponibile e conferma/rilascio nel webhook. | La vecchia descrizione «non vengono mai segnati come spesi» non rappresenta il codice attuale. Il collaudo completo del pagamento resta distinto dalla presenza di questi meccanismi. |

Il cantiere dice che le lettere 300–327 sono già state consegnate. Nel remoto consultato è visibile, fra i rami cercati, la 300 sul riconoscimento dei font OCR. Questo non consente di dire che gli altri incarichi siano liberi: possono essere in corso in copie non pubblicate. Perciò non ho assegnato nuovi numeri o aperto rami di implementazione.

Basi: [campagne](https://github.com/MarcoDeliaBot/immaginia/blob/53fb78aa6caa96374e3acf7e67ba7b3b6a497724/src/features/editor/utils/campaign-export.ts), [Magic Start](https://github.com/MarcoDeliaBot/immaginia/blob/53fb78aa6caa96374e3acf7e67ba7b3b6a497724/src/features/editor/utils/magic-start.ts), [Style/Remix](https://github.com/MarcoDeliaBot/immaginia/blob/53fb78aa6caa96374e3acf7e67ba7b3b6a497724/src/features/editor/utils/stile-remix.ts), [AI Canvas](https://github.com/MarcoDeliaBot/immaginia/blob/53fb78aa6caa96374e3acf7e67ba7b3b6a497724/src/features/editor/utils/ai-canvas.ts), [prenotazione premi](https://github.com/MarcoDeliaBot/immaginia/blob/53fb78aa6caa96374e3acf7e67ba7b3b6a497724/src/app/api/%5B%5B...route%5D%5D/subscriptions.ts#L266).

## Tre riscontri concreti emersi dal confronto

### A. Il rilevatore degli importatori produce falsi negativi su Windows

**Riscontro riprodotto.** In criteri/lib-importatori.mjs, path.join produce percorsi con separatori Windows; i controlli successivi cercano stringhe con slash, come /components/ e src/app/. Il percorso reale non viene riconosciuto come superficie del prodotto.

Controllo positivo: il modulo font-pairings è importato da text-sidebar.tsx e da una rotta API. Il rilevatore attuale restituisce un elenco vuoto. Eseguendo in memoria una variante che normalizza i separatori, trova entrambi gli importatori. Il repository è rimasto invariato.

**Intervento delimitato:** correggere la normalizzazione dei percorsi e aggiungere una prova su un importatore noto e una su un modulo orfano. La semplice ricerca testuale resta inoltre una misura parziale: un import non dimostra che una funzione sia raggiungibile e funzioni per l’utente.

**Completato quando:** il controllo riconosce le superfici note sia con percorsi Windows sia con quelli Linux e mantiene il rosso su un modulo senza collegamenti.

**Nota sui tre nuclei sopra:** anche dopo la normalizzazione, Magic Start, AI Canvas e Style/Remix restano privi di importatori di superficie nel campione; la ricerca diretta dei nomi e delle funzioni conferma il risultato. Non ho basato quel verdetto soltanto sul criterio difettoso.

Fonte: [rilevatore](https://github.com/MarcoDeliaBot/immaginia/blob/53fb78aa6caa96374e3acf7e67ba7b3b6a497724/criteri/lib-importatori.mjs#L7), [importatore reale](https://github.com/MarcoDeliaBot/immaginia/blob/53fb78aa6caa96374e3acf7e67ba7b3b6a497724/src/features/editor/components/text-sidebar.tsx#L12).

### B. Il criterio del rate limit non riconosce lo store PostgreSQL già implementato

**Riscontro riprodotto.** Il criterio 10 controlla il vecchio file rate-limit-store.ts e dipendenze Redis/Upstash. Lo store condiviso effettivo vive invece in rate-limit-store-pg.ts e viene chiamato tramite rate-limit-condiviso.ts. Perciò il messaggio «l’adapter condiviso non esiste» è smentito dal codice.

**Intervento delimitato:** misurare separatamente esistenza dello store, collegamento delle rotte, scelta della configurazione e comportamento concorrente. La configurazione assente usa la memoria; questa analisi non ha verificato quale modalità sia attiva in produzione. Non serve introdurre Redis soltanto per soddisfare una ricerca incompleta.

**Completato quando:** il controllo riconosce PostgreSQL, fallisce se viene scollegato e una prova con istanze indipendenti verifica che consumino lo stesso limite. L’eventuale ritorno alla memoria in caso di errore deve essere osservabile.

Fonti: [criterio 10](https://github.com/MarcoDeliaBot/immaginia/blob/53fb78aa6caa96374e3acf7e67ba7b3b6a497724/criteri/voce-10.mjs), [store PostgreSQL](https://github.com/MarcoDeliaBot/immaginia/blob/53fb78aa6caa96374e3acf7e67ba7b3b6a497724/src/lib/rate-limit-store-pg.ts), [selezione della modalità](https://github.com/MarcoDeliaBot/immaginia/blob/53fb78aa6caa96374e3acf7e67ba7b3b6a497724/src/lib/rate-limit-condiviso.ts).

### C. L’inserimento delle foto conserva la doppia scala corretta nei video

**Riscontro di codice e calcolo riprodotto.** In addImage ci sono ancora scaleToWidth e scaleToHeight consecutive. La seconda determina la scala finale. Il percorso del video usa già Math.min e conserva entrambe le dimensioni entro il foglio.

Con Fabric 5.3.0, una figura 1600×900 inserita con quelle due operazioni su un foglio 1080×1080 diventa **1920×1080**. Con la scala minima diventa **1080×607,5**. addToCanvas centra l’oggetto e lo aggiunge senza un secondo adattamento. Il pannello immagini richiama questo percorso.

Questa prova conferma il problema geometrico; non ho svolto qui una prova completa di caricamento ed export dal sito.

**Intervento delimitato:** rendere esplicita la differenza tra «inserisci la foto intera» e «riempi lo sfondo». Per l’inserimento normale, usare un adattamento che contenga l’immagine; conservare il riempimento nel percorso di sfondo già distinto. Verificare immagini orizzontali, verticali e quadrate, poi salvataggio, riapertura ed export.

**Completato quando:** il primo inserimento mantiene visibile l’intera foto nei casi di prova e il comando di sfondo continua a riempire il foglio come previsto.

Fonte: [addImage](https://github.com/MarcoDeliaBot/immaginia/blob/53fb78aa6caa96374e3acf7e67ba7b3b6a497724/src/features/editor/hooks/use-editor.ts#L1260), [addToCanvas](https://github.com/MarcoDeliaBot/immaginia/blob/53fb78aa6caa96374e3acf7e67ba7b3b6a497724/src/features/editor/hooks/use-editor.ts#L349), [adattamento video](https://github.com/MarcoDeliaBot/immaginia/blob/53fb78aa6caa96374e3acf7e67ba7b3b6a497724/src/features/editor/hooks/use-editor.ts#L1301).

## Un problema già individuato che resta confermato

Il controllo del payload della lista progetti continua a includere una rotta successiva nel testo analizzato. Sul nuovo snapshot la sezione allargata contiene una select completa, mentre la sola lista dashboard usa una selezione esplicita. Anche questo è un problema del controllo, non la prova di una regressione del payload. La ricevuta del commit che dichiara budget verdi non sostituisce questa verifica specifica.

Fonte: [check-quality-budgets](https://github.com/MarcoDeliaBot/immaginia/blob/53fb78aa6caa96374e3acf7e67ba7b3b6a497724/scripts/check-quality-budgets.mjs#L1005).

## Come rendere operative le idee di prodotto senza duplicare il cantiere

1. **Usare le integrazioni già assegnate per costruire un percorso osservabile.** Un esempio concreto: prima proposta → scelta dello stile → adattamento del formato → suggerimento sulla tela → salvataggio ed export. Magic Start, Style/Remix e AI Canvas hanno già il nucleo e sono citati nel giro futuro: vanno raccordati agli incarichi esistenti.
2. **Dare a quei lavori gli stessi casi di prova.** Tre documenti: promozione di un’attività, presentazione di uno studente e materiale di un freelance. Cambiare un testo lungo, un prezzo, una foto e il formato; poi riaprire il progetto e controllare l’export. Questo misura l’esperienza comune, oltre al singolo modulo.
3. **Portare i problemi dei controlli in una correzione circoscritta.** Importatori Windows, riconoscimento PostgreSQL e confine della lista progetti sono tre cause precise; un tabellone con verdetti errati può generare altro lavoro duplicato.
4. **Trattare la foto che esce dal foglio come un problema di uso quotidiano.** È un candidato concreto per un piccolo intervento sull’editor, dopo il raccordo con chi sta già lavorando su quei file.
5. **Usare le decisioni già preparate.** Per centimetri/DPI esiste una proposta che distingue il contesto stampa; per l’ingresso AI esiste la proposta di gestione comune di errori, quote e attese. Questi documenti permettono decisioni mirate, evitando una nuova lista generica di funzioni.

La prossima analisi delle lacune deve registrare per ogni voce: comportamento richiesto, codice esistente, accesso dall’interfaccia, eventuale interruttore, incarico già assegnato e prova sul prodotto. Fino ad allora, né le 34 idee né il numero delle righe aperte rappresentano una misura della quantità di prodotto mancante.

