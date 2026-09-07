# Verifica prima della pubblicazione — 7 settembre 2026

**Il lavoro è conservato online; le sei novità non sono ancora pubblicate su
www.immaginia.com.** La compilazione riesce, ma il collaudo generale ha trovato
anche problemi aperti. Nel percorso Linux esaminato manca inoltre il
collegamento per il controllo database previsto dalla sorgente del rilascio.

**Precisazione successiva, 7 settembre:** la variabile esiste su Vercel.
L'assenza nel percorso Linux esaminato non dimostra che il sito non abbia un
database o che il sistema che pubblica abitualmente non possa pubblicare.
Marco non deve cercare chiavi: il [prompt di passaggio](PROMPT-PASSAGGIO-PUBBLICAZIONE-7-SETTEMBRE-2026.md)
incarica chi pubblica il sito di ricostruire configurazione e procedimento
effettivamente usati, conservando anche i dieci commit locali successivi.

**Anteprima del codice corretto:** [apri l'editor](https://immaginia-14khmar29-marcodeliabots-projects.vercel.app/demo),
poi **Percorsi guidati**, prima di **File**. Verificato in Chrome il 7 settembre:
la finestra si apre e mostra Foto prodotto, Esperimenti pubblicitari e
Presentazioni. Gli altri percorsi partono dai punti indicati nella
[guida completa](SEI-PERCORSI-GUIDATI.md). Vercel può richiedere l'accesso con
l'account del proprietario; l'anteprima mantiene la protezione esistente.

Marco ha chiesto di controllare gli errori e pubblicare le sei novità su
www.immaginia.com. L'autorizzazione a pubblicare è già presente. Questo rapporto
documenta il nuovo controllo; la precedente consegna online resta conservata
nel tag `consegna-marco-2026-09-07-sei-percorsi`.

## Correzioni e riscontri

| Problema | Intervento | Verifica |
| --- | --- | --- |
| La prova delle schede App cercava le traduzioni nel vecchio dizionario generale. | Legge il dizionario effettivamente caricato dal pannello, controllando tutte le chiavi del registro. | Prova corretta verde; suite unitaria completa verde. |
| La prova del limite di richieste pretendeva sei operazioni entro 50 ms e falliva sotto carico. | La fixture rende esplicitamente scaduta la finestra in PGlite. L'upsert vero deve prima negare il sesto consumo, poi ripartire dal primo. | Prova corretta verde; nessuna modifica al limite di produzione. |
| Le anteprime riservate di Analisi e Generazione in serie lanciavano `notFound()` durante l'importazione, anche nella build di collaudo. | Il controllo viene eseguito nel rendering e riconosce la modalità di collaudo già usata dalle altre anteprime. | Build normale: entrambe le richieste HTTP restituiscono 404, senza `unhandledRejection` all'avvio. Verifica browser in corso. |
| Il controllo dei dizionari ricostruiva per ogni frammento gli stessi testi e lo stesso grafo di import. | Calcola il grafo una sola volta; registratori, copertura e controprove restano specifici per ciascun dizionario. | Le 129 righe del rapporto sono identiche, comprese tutte le misure. Nuova esecuzione: 24,919 s; la precedente era ancora attiva dopo 3 min 44 s. |
| Nel frattempo main aveva ricevuto nuovi comandi per Note, Cronologia e barra pagine. | Integrato `0c99d8c8` nel ramo della consegna, con merge `931fbb78`. | Nessun conflitto. Il collaudo comprende la nuova disposizione. |
| Alcune prove di revisione usavano un'immagine assente, una versione assente oppure cercavano messaggi italiani in un browser inglese. | Fixture completa con miniatura e revisione; lingua esplicita dove la prova cerca il testo italiano. | `test-support-collaboration` e `test-review-268` verdi; la prima verifica anche la revisione inviata dal pulsante Approva. |
| La prova del link copiato non autorizzava gli appunti e ricliccava sotto una notifica temporanea. | Permessi del browser di prova, verifica del testo copiato, attesa della scomparsa della notifica col mouse fuori. | `test-navbar-publish` verde. Nessuna modifica alla posizione delle notifiche. |
| La prova di Analisi apriva un link finto senza simulare la destinazione; il service worker poteva aggirare le risposte simulate. | Risposte simulate al livello del contesto browser, service worker disattivato nel solo banco, verifica della richiesta CSV e di tutte le righe scaricate. | `test-analisi-link-270` verde. |
| La prova Foto/Musica cercava etichette italiane senza impostare la lingua. | Lingua del banco esplicita. | `test-media-tabs-73` verde. |
| La misura dei font leggeva il vecchio foglio CSS e dichiarava mancanti le famiglie aggiunte al caricamento su richiesta. | Legge i CSS e i file realmente consegnati in `public/fonts`, conservando misure in pixel e controprove. | `cataloghi-pixel` 29/29: 294 famiglie scaricabili e 18 di sistema; tutte le 294 si distinguono dal font di ripiego. |
| La prova GIF pretendeva ancora che la demo vietasse il download. | Verifica il file `.gif` scaricato dalla prova gratuita, secondo il comportamento delle sei novità. | `smoke-export` verde. I vincoli sulle operazioni del server restano nelle prove dedicate. |
| La prova upload colpiva un input generico e simulava ancora UploadThing. | Campo `image-upload-input`, progetto con server simulato, rotta attuale `/api/upload`: zero richieste oltre il limite, una richiesta per l'errore 500. | `smoke-upload-guard` verde. |
| La prova dei modelli Pro cercava una corona sostituita dalla gemma della voce 161. | Verifica il segno accessibile sulle due schede Pro e la sua assenza sulla scheda gratuita. | `smoke-modelli-pro` verde. |
| Due prove del salvataggio leggevano o cliccavano l'input nascosto per importare JSON invece del nome del progetto. | Selettore limitato al campo del titolo, escludendo gli input file. | `smoke-salvataggio-146` e `smoke-uscita-editor` verdi, senza retry; verificati anche rinomine lente, errori, copia locale e uscita dalla demo. |
| La prova pubblica trattava come nuovo errore il 401 di `/api/text-styles`, già previsto dalla voce 245. | Registra il comportamento documentato e verifica che nella demo gli stili statici restino visibili; l'eccezione deve continuare a ricevere il rifiuto autentico. | `smoke-demo-senza-account` 12/12, senza risposte simulate. |
| La prova di recupero dopo iscrizione firmava il cookie con la chiave fissa del banco dell'autore. | Usa `AUTH_SECRET` del server di staging quando fornita; conserva il valore fittizio per il banco isolato. | `smoke-six-workflows` verde anche con la diversa chiave dello staging, incluso errore 503 e successivo recupero di tutte le pagine. Nessuna chiave reale usata. |

## Problemi ancora aperti e interventi concreti

Queste righe descrivono riscontri del collaudo, non funzioni dichiarate finite.
Gli incarichi già assegnati nel cantiere mantengono il loro responsabile.

| Priorità | Riscontro | Causa o limite accertato | Cosa serve per chiuderlo |
| --- | --- | --- | --- |
| Prima del rilascio | Premendo `?` compaiono due finestre delle scorciatoie; una intercetta il clic sulla X dell'altra. | [Il vecchio pannello](../src/features/editor/help/shortcuts-help.tsx) ascolta direttamente `keydown`; [le scorciatoie dell'editor](../src/features/editor/hooks/use-hotkeys.ts) emettono anche l'evento che apre [il dialogo del footer](../src/features/editor/components/footer.tsx). Il timeout identifica proprio il secondo dialogo, non l'onboarding. | Unificare apertura da tastiera, menu e footer in una sola finestra. Provare apertura, Esc, X, riapertura e digitazione di `?` dentro un testo. Non basta forzare il clic nella prova. |
| Prima del rilascio | Alcune famiglie generano una richiesta CSS inesistente e un errore nel browser. | [Il caricatore](../src/features/editor/utils/carica-font.ts) chiede sempre i pesi 400 e 700. Esempio riprodotto due volte: Luckiest Guy ha il 400 ma manca `/fonts/luckiest-guy/700.css`. Il font normale funziona; è il peso richiesto a non esistere. | Caricare soltanto i pesi effettivamente consegnati, verificando la famiglia anche a cache vuota e senza aumentare i tetti del pacchetto editor. |
| Prima del rilascio; voce 144-C | Il cursore alla riapertura viene misurato a 2,25 pixel dal grafema; il limite è 1 pixel. | Fallisce la condizione F di `test-caret-grafema` in entrambi i tentativi. È coerente con il residuo già documentato e non fuso della voce 144-C. Il banco ricarica direttamente JSON Fabric: non dimostra da solo che ogni riapertura reale presenti lo stesso scarto. | Completare la sincronizzazione tra caricamento del font e misure del testo; riprodurre anche il percorso reale di apertura. Conservare la soglia e le cinque corse consecutive richieste dal cantiere. |
| Contenuti incompleti; voce 258 | Quattro dei cinque template della prova non contengono la fotografia attesa. | Nei JSON soltanto `storia-saldi-40` contiene l'immagine `obj_foto258-*`; gli altri quattro sono ancora incompleti, come già scritto nella roadmap. Il primo template supera il round-trip. | Riprendere l'incarico 258 rispettando il contatore e il limite autorizzato delle generazioni. Non marcare complete le quattro immagini mancanti. |
| Prima del rilascio | Due pulsanti Admin su telefono sono alti 39 pixel, sotto il minimo di 44. | «Aggiungi stile» e «Aggiungi composizione» in [admin-text-styles-section](../src/app/admin/admin-text-styles-section.tsx). La prova li ritrova su tre aperture. | Portare le aree cliccabili al minimo già stabilito e riprovare a 375 pixel, mantenendo assenza di scorrimento orizzontale e leggibilità dei campi. |
| Consolidamento visivo | La sonda di contrasto misura 321 casi sotto il minimo, di cui 82 sotto 1,5. | Sono **misure ripetute su schermate e temi**, non 321 bug distinti: 5.104 elementi su 200 aperture, incluse anteprime con dati finti. La sonda è risultata affidabile e per progetto segnala il debito senza bloccare il rilascio. | Raggruppare i casi per componente e correggere prima le schermate usate dai clienti, fra cui `/video`; conservare controlli positivi, temi e misure prima/dopo. |

Altri errori del banco rimasti da trattare, con la distinzione necessaria:

- `cornici-lettere`: non arriva al browser. `tsx` prova a compilare il file
  TypeScript come CommonJS e rifiuta i 15 `await` al livello superiore.
  Serve un ingresso asincrono compatibile, poi vanno eseguite davvero le misure
  delle lettere nei due temi. **Questa corsa non le ha misurate.**
- `file-esportato`: 28/29; il censimento scambia `generateSaveOptions` per un
  formato scaricabile. Le misure dei file eseguite sono passate. La prova
  segnala inoltre limiti già dichiarati: font non incorporato nell'SVG,
  trama del testo persa nel PPTX e bordo scuro nel JPG. Non vanno confusi con
  il solo errore del censimento.
- `smoke-template-192`: i conteggi sono rimasti a 25 modelli integrati; il
  banco ne trova 28, oppure 29 con la riga simulata del database. Le prove
  di rinomina, assenza di duplicati e ripiego sono passate. Il conteggio va
  legato al catalogo effettivo, senza sostituire un numero arbitrario con un altro.
- `smoke-subcategorie-144b`: manca `frames-section` entrando nella categoria
  Cornici. Serve verificare il percorso corrente del pannello e il relativo
  aggancio della prova; la causa non è ancora isolata.
- `card-actions`: 21/22; fallisce «solo il progetto pubblico offre Anteprima».
  Modifica, ridimensionamento, duplicazione, accesso da tastiera e leggibilità
  sono passati. Verificare il collegamento della scheda pubblica e la selezione
  usata dal banco prima di attribuire il difetto al prodotto.

## Stato del codice servito

L'anteprima `dpl_HS8ANV5rXvYstUnP7sbBV2nfMuj9`, commit `ca54410f`,
risulta **Ready** ed è stata aperta nel browser. Le successive correzioni
delle prove non cambiano il codice dell'applicazione.

Durante la verifica un'altra sessione ha pubblicato `9583ac0f73d7` su www:
lettura di `/api/health` alle 14:50 UTC, stato `ok`, ambiente `produzione`.
Il database è dichiarato `non-verificato`. **Non è la pubblicazione delle sei
novità.** Questa verifica è basata sull'integrazione di `0c99d8c8`; prima del
rilascio finale bisogna includere e collaudare anche gli aggiornamenti successivi
di main, fra cui il nuovo menu Aiuto. Nessun lavoro dell'altra sessione è stato
sovrascritto.

## Verifiche concluse

- `npm run check` completo su Linux, Node 22, terminato con codice 0.
- 5.933 prove unitarie: 5.924 passate, 9 TODO, nessuna fallita; anche il
  passaggio con raccolta della copertura è verde.
- TypeScript, lint, sicurezza delle dipendenze, coerenza della roadmap,
  traduzioni, controlli del rilascio e build: verdi.
- Il solo aggiornamento della cache del grafo è successivo all'avvio del
  controllo completo: verificato separatamente sulla stessa build, con rapporto
  identico. Non vengono cambiati i tetti o le eccezioni.
- Peso totale editor nella build normale: 1.689.865 byte non compressi su
  1.690.000; 518.403 byte compressi su 520.000. Il margine non compresso è di
  soli 135 byte: la prossima funzione dovrà guadagnare spazio prima di aggiungerne.
- Guardie delle due pagine di sviluppo: richieste HTTP reali, 404 per entrambe.
- Tredici file di prova aggiornati hanno superato la nuova esecuzione mirata.
  Il tentativo sul vecchio `test-shortcuts` ha invece confermato il bug delle
  due finestre; la modifica sperimentale a quella prova è stata rimossa.
- Le regressioni su movimenti che tornavano indietro e testo non selezionabile
  sono verdi anche nello staging generale; verdi anche aggiornamento delle
  campagne e ricevute di approvazione. La prova dei sei percorsi è verde nella
  nuova esecuzione con la chiave fittizia corretta.
- `npm run staging` completo terminato con codice 1: **31 gruppi eseguiti,
  22 verdi e 9 rossi**. Gruppi rossi: social, core, composizioni-277,
  cornici-lettere, editor-color, cataloghi-pixel, file-esportato, smoke e
  card-actions. Alcuni errori sono stati poi risolti dalle esecuzioni mirate;
  resta necessario un nuovo staging completo sul candidato finale.

Le prove usano dati locali o risposte simulate. Non attestano la contesa fra
connessioni reali del database, né sostituiscono la verifica dopo il deploy.
Il warning noto di `@huggingface/transformers` rimane dichiarato. La build
normale del banco senza credenziali emette anche `MissingSecret`; il progetto
Vercel ha `AUTH_SECRET` configurata. Il collaudo usa una chiave locale fittizia.

## Configurazione che manca per il rilascio

Il file `.env.local` del checkout Linux non contiene `DATABASE_URL`.
Il comando `immaginia-run` non la passa al migratore. Su Vercel la variabile
esiste in Production come **Sensitive**: il valore non è recuperabile tramite
la normale lettura del pannello o della CLI. Non va cancellata né ricreata per
estrarla. [Documentazione ufficiale Vercel](https://vercel.com/docs/environment-variables/sensitive-environment-variables).

Era stato chiesto a Marco il percorso di una copia locale già disponibile:
**richiesta ritirata**, perché ha chiarito di non conoscere quella configurazione.
Chi pubblica già deve prima ricostruire la configurazione e il percorso effettivi,
confrontando sorgente e copia installata del publisher. Il controllo dello schema
resta nel perimetro autorizzato: il codice 3 del secco può avviare automaticamente
l'applicazione nel publisher e non va trattato come semplice avviso.
Il confronto delle modifiche rispetto a main non
mostra nuovi file in `drizzle/`, cambiamenti a `src/db` o al migratore eseguibile.

Questa verifica non ha interrogato né modificato Neon. Eventuali derive o
migrazioni pregresse non vanno adottate automaticamente per far passare il
rilascio. Il rito conserva controlli, staging, backup e verifica dell'esatto
commit servito da www. Lo stato di produzione si aggiornerà qui soltanto con
la ricevuta effettiva.

## Prove conservate

I log completi restano nella cartella di lavoro `immaginia-sei-novita`:
`release-review-check.log` (primo giro, due errori),
`release-review-repairs.log`, `release-review-check-fixed.log`,
`release-review-budgets-cached.log`, `release-review-dev-guards.log`,
`release-review-staging.log`, `release-review-fixtures.log`,
`release-review-fixtures-extra.log`, `release-review-save-fixtures.log` e
`release-review-public-fixture.log`, `release-review-trial-auth.log`.
I primi fallimenti restano conservati. Il
[riepilogo verificabile](verifiche-pubblicazione-2026-09-07.json) riporta anche
le impronte SHA-256 dei log.

Alcune prove sono state corrette durante il giro generale, dopo averne letto
il primo fallimento. Se il riepilogo le chiama «flaky» dopo il retry, per queste
righe significa **sorgente della prova corretta fra i tentativi**, non
instabilità dimostrata dello stesso codice. Le esecuzioni mirate separate
conservano l'esito della versione corretta. Non si dichiara uno staging finale
verde sull'intero albero consegnato.

Ingresso ai lavori e alle guide: [indice per Marco](INDICE-MARCO.md).
