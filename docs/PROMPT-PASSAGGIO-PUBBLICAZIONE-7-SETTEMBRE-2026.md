# Incarico al sistema che pubblica già Immaginia

**Per Marco:** puoi copiare questo documento intero nella sessione che lavora già sul sito e lo pubblica. Contiene il contesto, il lavoro conservato, gli errori osservati e le prove richieste. Non devi cercare né incollare password. Il documento è un passaggio di consegne: non attesta una nuova pubblicazione.

---

## 1. Richiesta e risultato atteso

Ti passo il lavoro di Astra su Immaginia, repository privato `MarcoDeliaBot/immaginia`, sito di produzione `https://www.immaginia.com`.

Marco ha già chiesto di correggere gli errori, completare tutte e sei le novità partendo da campagne e approvazioni, conservarle online e pubblicarle. Non ripartire da una proposta di idee e non chiedergli di nuovo se vuole pubblicare. Esegui le verifiche e le correzioni necessarie, integra il lavoro compatibile con quello che stai già facendo, quindi usa il procedimento di pubblicazione previsto dal progetto. Conserva le autorizzazioni e i vincoli tecnici legati al commit effettivamente verificato.

Marco non conosce il nome del database e non sa dove cercare `DATABASE_URL`. Ha chiesto esplicitamente che il problema tecnico venga risolto da chi ha accesso oppure trasferito al sistema che pubblica già. **Non rimandargli la richiesta di trovare una chiave, un percorso o un nome.** Identifica tu il collegamento già utilizzato e il metodo che ha consentito le pubblicazioni riuscite. Non chiedere credenziali in chat.

La consegna è completa quando le sei funzioni sono integrate, i controlli richiesti passano sul candidato finale, il sito principale serve quel candidato e Marco riceve collegamenti e istruzioni realmente verificati. Se rimane un impedimento effettivo, conserva tutto e indica il punto preciso che impedisce di proseguire. Una build riuscita, una PR o un'anteprima non equivalgono a essere online su www.

## 2. Fotografia verificata del lavoro: rileggila prima di agire

Questi riferimenti sono stati ricontrollati **il 7 settembre 2026, alle 16:48 UTC**. Possono avanzare: verifica lo stato attuale senza ripristinare automaticamente questa fotografia.

| Oggetto | Stato osservato |
| --- | --- |
| Repository | `MarcoDeliaBot/immaginia`, privato |
| Ramo con le sei novità e le riparazioni di Astra | `codex/six-workflows-release` |
| Commit della consegna verificata | `ae397cb9e467dee60a348721539a22db9829ea63` |
| PR di integrazione | [PR #44](https://github.com/MarcoDeliaBot/immaginia/pull/44), aperta e in bozza |
| Copia immutabile dell'ultima verifica | Tag `verifica-marco-2026-09-07-prepubblicazione`, riferito ad `ae397cb9` |
| Copia immutabile della prima consegna | Tag `consegna-marco-2026-09-07-sei-percorsi`, commit `d57cd8612d0875164b259fa700cf7e2bec7479e3` |
| Main su GitHub | `9583ac0f73d7049630d3e7fdf938f993945bab0e` |
| Sito principale | `/api/health`: `status=ok`, `ambiente=produzione`, `revision=9583ac0f73d7` |
| Checkout Linux canonico | `/home/immaginia/workspace/immaginia`, utente `immaginia`, ramo `main`, pulito ma **avanti di 10 commit** rispetto a `origin/main` |
| Ultimo commit locale canonico osservato | `b58cac9d9`, correzione del banco del ritiro: SELECT degli ID seguita dalla DELETE |
| Worktree Linux isolato di Astra | `/home/immaginia/workspace/codex-six-release`, ramo `codex/six-release-linux`, pulito ad `ae397cb9` |

Il ramo della consegna include main fino a `0c99d8c8`, tramite merge `931fbb78`. Non comprende automaticamente gli aggiornamenti successivi. I dieci commit locali del canonico appartengono al lavoro in corso: **non fare reset verso GitHub, checkout sopra modifiche altrui o sostituzione del canonico con il nostro worktree**.

Fra gli ultimi interventi locali osservati ci sono `010465461` (riparazione delle righe del registro), `76d8a4703` (collocazione delle suite cornici-lettere e composizioni nel gruppo editor), `ed0af15c0` (conteggio delle suite) e `b58cac9d9` (contratto del ritiro). Alcuni possono sovrapporsi alle riparazioni di Astra: integra il comportamento corretto una volta sola, non duplicare la cura.

Questo prompt e gli aggiornamenti di documentazione che lo accompagnano possono trovarsi in un commit successivo ad `ae397cb9`. Distingui quel commit documentale dal codice sottoposto alla verifica riportata qui. Non spostare i tag datati per farli puntare alla nuova versione.

## 3. Documenti da leggere e conservare

Leggi prima le istruzioni correnti del repository, `CLAUDE.md`, [CONTINUA.md](../CONTINUA.md), [ROADMAP.md](../ROADMAP.md) e le assegnazioni già aperte. Poi:

1. [Procedimento ufficiale Linux](SVILUPPO-LOCALE-LINUX.md): fonte operativa del rilascio.
2. [Rapporto di verifica](VERIFICA-PUBBLICAZIONE-7-SETTEMBRE-2026.md): cause, limiti e prove, comprese quelle fallite.
3. [Ricevuta verificabile in JSON](verifiche-pubblicazione-2026-09-07.json): esiti e impronte dei log conservati.
4. [Guida alle sei funzioni](SEI-PERCORSI-GUIDATI.md) e [ricevuta della loro realizzazione](RICEVUTA-SEI-PERCORSI.md).
5. [Indice per Marco](INDICE-MARCO.md), [piano di consolidamento e crescita](strategia/PIANO-CONSOLIDAMENTO-CRESCITA.md) e [archivio della strategia](strategia/LEGGIMI.md).
6. I documenti del migratore già presenti nel cantiere, in particolare `docs/migratore-194/DECISO-ZCODE.md`, prima di toccare il procedimento database.

La roadmap e il piano sono già conservati nel repository. Non ricostruirli da ricordi, non cancellare incarichi altrui e non presentare le 40 idee del piano come 40 funzioni completate. Dopo ogni modifica a `ROADMAP.md` esegui subito `npm run lista`, prima di altri controlli, come prescrive il progetto.

## 4. Prima diagnosi: perché si pubblica già, ma qui manca DATABASE_URL?

**Rettifica necessaria:** Astra ha osservato una configurazione mancante nel proprio percorso di controllo Linux. Non ha dimostrato che Immaginia non abbia un database o che il sistema che pubblica abitualmente non possa più pubblicare.

Fatti osservati:

- Il codice usa PostgreSQL su Neon, tramite Drizzle; il nome concreto del database di produzione non è stato accertato. Non indovinarlo.
- Nel `.env.local` del checkout canonico Linux esaminato non era presente `DATABASE_URL`; il comando installato `immaginia-run` esaminato non la inoltrava al migratore. Queste sono osservazioni su quel percorso, non un inventario di ogni configurazione della macchina.
- La CLI Vercel, eseguita come utente Linux `immaginia`, vede nel progetto `immaginia` la variabile `DATABASE_URL`, ambiente **Production**, segnata **Sensitive**. Il progetto ha anche `AUTH_SECRET` configurata.
- Una variabile Sensitive non si recupera con la normale lettura del pannello o con un normale scaricamento delle variabili: [documentazione Vercel](https://vercel.com/docs/environment-variables/sensitive-environment-variables). Non cancellarla o ricrearla per aggirare questa proprietà.
- La copia installata del publisher e la sorgente esaminata non erano allineate. Prima di attribuire il problema alle credenziali, ricostruisci quale versione ha realmente pubblicato e quali controlli ha eseguito.
- Le sei novità, nel confronto esaminato, non introducono nuove migrazioni in `drizzle/`, modifiche a `src/db` o al migratore eseguibile. Questo non prova l'assenza di deriva nello schema già esistente.
- La verifica precedente non ha interrogato né modificato Neon. `/api/health` senza parametri ha risposto `database.status=non-verificato`: questo valore non significa database guasto. Non è stata chiamata la variante `?db=1`.

Procedi in quest'ordine:

1. Leggi il procedimento attuale, confronta `scripts/local-linux/` con `/home/immaginia/bin/`, verifica i wrapper daily/emergency e i log delle pubblicazioni effettivamente riuscite. Individua il commit pubblicato e il comando usato. Non presumere che un push precedente abbia attraversato tutti i controlli della sorgente attuale.
2. Individua la configurazione già utilizzata dal publisher, dal servizio o dal container, nel solo perimetro Immaginia. Verifica proprietario, permessi, utente di esecuzione e inoltro delle variabili. Una variabile presente nella shell di un utente può mancare nell'altro utente o nel container.
3. Nei risultati riporta soltanto presenza/assenza, origine della configurazione, ambiente previsto ed eventuali impronte non segrete. Non stampare `.env`, URL completi, password, token, intere configurazioni d'ambiente o indirizzi di deploy hook. Non mettere segreti negli argomenti registrati, nei log o nel repository. Non cercare in archivi di password estranei al progetto.
4. Se esiste una configurazione autorizzata, usa quella attraverso il percorso protetto già previsto. Se manca un inoltro al processo dedicato, correggi e verifica l'inoltro; evita di distribuire la credenziale di produzione anche ai test browser, alla build, alle anteprime o alle risposte simulate.
5. Determina il nome del database dalla configurazione o dai metadati autorizzati; non chiedere a Marco di ricordarlo. Verifica che l'ambiente sia quello giusto. Le impronte osservate erano `f00e0e51` per produzione e `35d2b384` per l'anteprima: **sono indizi di confronto, non nomi del database né una prova sufficiente di identità o salute**.
6. Se non esiste una fonte accessibile, spiega esattamente quale permesso o accesso manca. Solo se indispensabile chiedi un gesto al proprietario, con link verificato, etichetta reale e risultato atteso. Non chiedere di incollare la credenziale e non inventare i nomi dei pulsanti. Non ruotare credenziali, cambiare provider o creare risorse a pagamento per far sparire il problema.

Non distribuire una funzione su Vercel per stampare o esportare la variabile Sensitive. Non utilizzare una vecchia versione meno protetta del publisher come scorciatoia per evitare il controllo nuovo. Se il procedimento installato è difettoso o divergente, prepara la correzione, provala e allinea l'installazione secondo la documentazione, conservando una possibilità di ripristino.

## 5. Confine fra pubblicare il codice e migrare la produzione

La richiesta di pubblicare queste funzioni non autorizza a sanare arbitrariamente lo schema preesistente, adottare un database popolato senza registro, creare un falso punto iniziale o eseguire le tranches 2 e 3 del migratore. I limiti dell'incarico 194 restano validi.

Punto concreto da controllare **prima di avviare un publisher che possa scrivere**: nella sorgente esaminata `scripts/local-linux/immaginia-publish` chiama `scripts/migra-db.mjs --secco --produzione --conferma <nome>` e, se riceve il codice **3**, passa automaticamente a `--applica`. Non considerare il 3 un semplice avviso e non lasciare che questa transizione applichi migrazioni non valutate per questa consegna.

I codici del migratore esaminato sono:

| Codice | Significato operativo |
| --- | --- |
| 0 | Verifica riuscita, oppure applicazione conclusa nel modo che era stato richiesto; nel secco senza arretrati non ci sono migrazioni pendenti. |
| 3 | Piano valido con migrazioni pendenti: leggere istruzioni e ambito prima di qualsiasi applicazione. |
| 4 | Deriva o incoerenza: fermare la scrittura e produrre la diagnosi. |
| 2 | Configurazione o conferma non valida. |
| 1 | Errore operativo. |

Controlla i codici sul sorgente corrente. La fotografia dello schema e la prova a secco, quando previste e autorizzate nel procedimento corrente, devono restare di sola lettura, con errori depurati dai segreti. Usa gli strumenti già presenti, fra cui `scripts/schema-fotografia.mjs` e `scripts/migra-db.mjs`, dopo averne letto le opzioni effettive. Non inventare comandi SQL o opzioni.

Se emerge una deriva o una migrazione pregressa non inclusa nel rilascio autorizzato, conserva il rapporto e prepara un intervento distinto, concreto e verificabile. Non rimuovere il controllo per pubblicare e non ampliare automaticamente l'incarico. Una connessione riuscita da sola non dimostra che lo schema sia compatibile.

## 6. Integrazione del lavoro e ambiente di prova

Lavora secondo le prese correnti del cantiere. Parti da letture Git, confronto dei rami e riconoscimento delle modifiche già presenti. La verifica del 7 settembre è una base di indagine, non un ordine di applicare alla cieca le stesse correzioni sul nuovo main.

- Integra le sei novità con gli aggiornamenti successivi e con i commit locali non pubblicati. Usa un worktree separato per le riparazioni; integra nel canonico secondo le regole del progetto quando lo stato lo consente. Non eseguire reset distruttivi o push forzati.
- Per i conflitti nei registri, nei gruppi di prove, nelle traduzioni e nei menu, conserva entrambe le funzioni corrette e rigenera i derivati. Il nuovo menu Aiuto di main è rilevante per il doppio dialogo descritto sotto.
- Non fondere la PR da GitHub né spingere direttamente su main per aggirare il publisher. La PR è un punto di confronto e conservazione.
- Il banco usato da Astra era Linux con Node 22, dipendenze e risposte simulate isolate. I `node_modules` dei checkout Windows di questa consegna sono collegati a una cartella condivisa: non installare o cancellare pacchetti lì alla cieca. L'aggiornamento `fast-uri` a 3.1.7 è nel lockfile; prepara le dipendenze nel banco Linux appropriato.
- Non far girare test browser su progetti reali degli utenti. Per il controllo finale sul sito usa una copia o un progetto di collaudo identificabile, senza inviti o messaggi a terzi.

## 7. Errori rimasti: cosa verificare e come dimostrare la correzione

Questa lista fotografa **dieci file di prova ancora da trattare**. Alcuni segnalano difetti reali, altri un banco obsoleto; due cause non erano ancora isolate. Prima controlla se il lavoro successivo li ha già risolti.

| Prova / area | Riscontro e punto di partenza | Chiusura richiesta |
| --- | --- | --- |
| `e2e/test-shortcuts.mjs` | Con `?` si aprono due finestre. `src/features/editor/help/shortcuts-help.tsx` ascolta la tastiera e `src/features/editor/hooks/use-hotkeys.ts` emette l'evento che apre il dialogo del footer. Il secondo dialogo intercetta la X del primo. | Un solo dialogo da tastiera, menu e footer; X, Esc e riapertura funzionano. Digitare `?` in un input o nel testo Fabric non deve aprire la guida. Non usare clic forzati o togliere la prova. Allinea le prove del vecchio contenitore al comportamento unico effettivo. |
| `e2e/smoke-split2.mjs` | `src/features/editor/utils/carica-font.ts` richiede 400 e 700 anche quando il peso non esiste. Luckiest Guy ha 400, ma la richiesta `/fonts/luckiest-guy/700.css` produce 404 ed errore MIME. | Caricare pesi disponibili realmente, provare a cache fredda, verificare resa e comportamento del grassetto senza richieste inesistenti. Non eliminare la famiglia per nascondere il problema. |
| `e2e/test-caret-grafema.mjs`, residuo 144-C | Condizione F: Cormorant Garamond, scarto 2,25 px contro limite 1. Il banco carica direttamente JSON Fabric; non prova da solo ogni apertura dell'app. `caret-font-sync.ts` esisteva senza chiamanti. Il vecchio commit `e86deab0` era già stato rifiutato per risultati instabili. | Rispettare l'assegnazione corrente, sincronizzare caricamento e misure sul percorso reale, conservare la soglia, ottenere le cinque corse consecutive richieste dal cantiere. Non fondere automaticamente il vecchio tentativo. |
| `e2e/test-foto-template-258.mjs`, voce 258 | Solo `storia-saldi-40` contiene la foto `obj_foto258-*` e supera il round-trip. Mancano quelle di `volantino-grande-apertura`, `slide-pitch-16-9`, `copertina-podcast`, `menu-del-giorno-a4`. | Riprendere il lavoro assegnato e il contatore reale delle generazioni, con il limite autorizzato. Verificare presenza e round-trip di tutte e cinque. Non inventare immagini completate, non azzerare contatori e non comprare capacità senza autorizzazione. |
| `e2e/smoke-admin-mobile.mjs` | «Aggiungi stile» e «Aggiungi composizione» in `src/app/admin/admin-text-styles-section.tsx` hanno area cliccabile alta 39 px invece di 44. | Almeno 44 px, prova a 375 px di larghezza, nessuno scorrimento orizzontale e campi leggibili. Conservare il limite. |
| `e2e/smoke-cornici-lettere-195.ts` | Il banco non arriva al browser: compilazione CommonJS con 15 `await` al livello superiore. Le misure non sono state eseguite. La collocazione nei gruppi è intanto cambiata nel canonico. | Ingresso asincrono compatibile con il runner corrente, poi vera esecuzione delle misure A/I/W/8 nei due temi. Un avvio senza misurazioni non chiude il problema. |
| `e2e/smoke-file-esportato.ts` | 28/29. Il censimento scambia `generateSaveOptions` per un formato scaricabile; le misure sui file eseguite sono passate. | Distinguere formati e helper con un criterio verificabile; mantenere copertura dei download e controprove. Conservare i limiti già dichiarati di SVG, PPTX e JPG, senza confonderli con il censimento. |
| `e2e/smoke-template-192.mjs` | Conta ancora 25 modelli integrati; ne trova 28, o 29 con la riga simulata. Rinomina, assenza di duplicati e ripiego con database indisponibile passano. | Legare la prova al catalogo effettivo e alla provenienza delle voci. Non sostituire soltanto 25 con un nuovo numero destinato a invecchiare. |
| `e2e/smoke-subcategorie-144b.mjs` | Non trova `frames-section` entrando in Cornici. Causa non isolata. | Guardare il percorso corrente nell'interfaccia e il selettore; correggere la causa accertata e provare la navigazione. Non dichiarare automaticamente un guasto del prodotto. |
| `e2e/test-card-actions.mjs` | 21/22: fallisce «solo il progetto pubblico offre Anteprima». Le altre azioni provate passano. Causa non isolata. | Confrontare scheda pubblica e privata, collegamento reale, permessi e selezione del banco. Conservare la distinzione fra pubblico e privato. |

Separatamente, la sonda di contrasto ha rilevato 321 misure sotto il minimo, 82 sotto 1,5: 5.104 elementi su 200 aperture, con ripetizioni fra schermate e temi. **Non sono 321 difetti distinti.** La sonda, per la policy osservata, segnala debito senza bloccare. Raggruppa per componente, dai precedenza alle superfici reali dei clienti, fra cui `/video`, e conserva il debito nella roadmap. Non trasformarlo senza motivo in un nuovo requisito di rifacimento totale per consegnare queste sei funzioni.

## 8. Prove già fatte: conservarle, senza usarle come lasciapassare finale

- `npm run check` completo è terminato con codice 0 nel banco Linux: **5.933 prove unitarie totali, 5.924 passate, 9 TODO, zero fallite**. Copertura, TypeScript, lint, sicurezza dipendenze, traduzioni, roadmap, controlli del rilascio e build verdi nella configurazione descritta dal rapporto.
- Il controllo del grafo dei dizionari è stato ottimizzato dopo l'avvio di quel giro completo e verificato separatamente: 129 righe del rapporto identiche, nuova esecuzione in 24,919 secondi. Nessun tetto modificato.
- `npm run staging` completo è terminato con **codice 1**, 31 gruppi: **22 verdi, 9 rossi**. Gruppi inizialmente rossi: social, core, composizioni-277, cornici-lettere, editor-color, cataloghi-pixel, file-esportato, smoke, card-actions.
- Tredici file sono stati poi corretti e riprovati con successo: `test-support-collaboration`, `test-navbar-publish`, `test-analisi-link-270`, `test-media-tabs-73`, `test-review-268`, `smoke-cataloghi-pixel`, `smoke-export`, `smoke-upload-guard`, `smoke-modelli-pro`, `smoke-salvataggio-146`, `smoke-uscita-editor`, `smoke-demo-senza-account`, `smoke-six-workflows`.
- Si trattava di fixture e aspettative obsolete: revisione e miniatura mancanti, lingua, appunti, font pubblici, GIF gratuita, caricamento attuale, gemma Pro, input del titolo e autenticazione fittizia. I controlli positivi sono documentati: non riportare le vecchie aspettative solo per risolvere un conflitto.
- La prova dei sei percorsi deve firmare il cookie con la stessa **chiave fittizia** usata dal server di staging. Il vecchio valore fisso differiva dalla chiave del runner generale. Il nuovo giro ha provato anche il 503 e il successivo recupero di tutte le pagine. Questo non è un invito a usare `AUTH_SECRET` di produzione nel banco.
- Le prove di movimenti che tornano indietro, testo non selezionabile, campagne e ricevute sono passate nel giro generale. Devono continuare a passare dopo l'integrazione.
- Alcune correzioni ai test sono state fatte fra primo tentativo e retry del giro generale. Per quelle righe la parola «flaky» nel riepilogo non dimostra instabilità dello stesso sorgente. Le esecuzioni mirate separate sono la prova della correzione. **Non esiste ancora una ricevuta finale con tutti i gruppi verdi sull'intero albero consegnato.**

Budget misurati prima degli aggiornamenti successivi di main: editor 1.689.865 / 1.690.000 byte non compressi, 518.403 / 520.000 compressi. **Margine non compresso: 135 byte.** Ricontrolla sul candidato finale e guadagna spazio se serve; non aumentare i limiti né aggiungere esenzioni per farlo passare. Non descrivere come assenza di CSS uno zero dovuto al modo in cui il controllo legge il manifest.

Dopo le riparazioni esegui le prove pertinenti, poi il controllo completo e **tutti i gruppi correnti** dello staging su una versione ferma e riproducibile. Registra commit, comandi, codici d'uscita e log. Non togliere gruppi, non aumentare soglie o timeout alla cieca, non sostituire operazioni vere con un mock solo per nascondere un errore. Se il numero dei gruppi cambia per un'integrazione legittima, documentalo e verifica comunque che nessuna prova rimanga orfana.

## 9. Che cosa consegnare e che cosa far provare a Marco

L'anteprima già verificata del codice applicativo è [questa demo](https://immaginia-14khmar29-marcodeliabots-projects.vercel.app/demo), deployment `dpl_HS8ANV5rXvYstUnP7sbBV2nfMuj9`, commit `ca54410f`. Era Ready e aperta nel browser; fra quel commit e `ae397cb9` non sono cambiate le sorgenti applicative. Può richiedere l'accesso Vercel del proprietario. **Non è il rilascio di produzione e non va presentata come tale.**

| Funzione | Comportamento da conservare | Collaudo concreto |
| --- | --- | --- |
| Campagne aggiornabili | CSV con ID stabile, pagine collegate, confronto prima di applicare, contenuti personalizzati conservati. | Crea un modello con `{{nome}}` e `{{prezzo}}`, usa [CSV iniziale](esempi-sei-percorsi/campagna-iniziale.csv), crea pagine collegate, poi [CSV aggiornato](esempi-sei-percorsi/campagna-aggiornata.csv) con ordine diverso. Verifica Pizza 8→9 e Pasta 10→12, modifica manuale preservata, pagina non cancellata per riga assente, confronto da rifare se cambia il progetto e annullamento coerente. |
| Approvazione del cliente | Decisione legata alla versione vista, storico e ricevuta; versione superata rifiutata. | Su progetto di prova apri il link con ruolo approvatore in una seconda sessione, attendi l'anteprima, approva, cambia il progetto e prova ad approvare dalla vecchia vista. Deve essere chiesta una nuova revisione; nessuna doppia ricevuta per invio ripetuto. Non inviare inviti a persone vere. |
| Foto prodotto | Nuova pagina con sorgente, ritaglio e proporzioni della foto preservati; fondale e ombra modificabili. | Seleziona una foto adatta, apri «Percorsi guidati → Foto prodotto», confronta prima/dopo e crea la copia. Etichetta e prodotto non devono deformarsi; originale disponibile. Non promettere ambientazione generativa o ricostruzione 3D. |
| Esperimenti pubblicitari | Da due a cinque titoli, copie, ZIP, riferimenti delle immagini e risultati importati. | Crea varianti, apri i file esportati, importa dati reali di prova. Cambia un'immagine e verifica che i risultati del vecchio file non vengano assegnati al nuovo. Nessuna metrica inventata quando mancano dati. Non promettere collegamenti automatici a Meta o Google. |
| Presentazioni per durata | Selezione pagine, indispensabili e fonti conservate, stima 3/5/10 minuti, copia modificabile e prova con cronometro. | Scegli pagine indispensabili, scarica e riapri la copia, verifica ordine e contenuto, prova il cronometro. Se le indispensabili superano la durata, restano con avviso. Non promettere riassunto automatico del testo. |
| Prova gratuita con recupero | Export reale anonimo, copia locale prima della registrazione, salvataggio esplicito dopo accesso con possibilità di riprovare. | Nello stesso browser e sito crea più pagine, esporta, passa al flusso di registrazione di collaudo e salva la prova nell'account. Nel banco simula un errore del server: il recupero deve restare disponibile senza duplicare o sovrascrivere il progetto già salvato. Non simulare guasti nell'account reale di Marco. |

Nell'interfaccia verificata **Percorsi guidati** è scritto per esteso nella barra superiore prima di **File** e apre Foto prodotto, Esperimenti pubblicitari e Presentazioni. Le campagne partono da **In blocco** nella barra laterale. Se nascosto: **Impostazioni → Voci della barra laterale → In blocco**. Non dire «apri Percorso guida»: è l'etichetta sbagliata che ha già impedito a Marco di provare il lavoro.

Per le approvazioni, verifica tu l'etichetta attuale del comando di condivisione/revisione e riportala esatta: non inventarla. Mantieni visibile il limite attuale: l'approvazione riguarda l'anteprima della prima pagina; il nome dichiarato non equivale a una firma verificata.

Controlla inoltre, su una copia di collaudo, i due problemi già segnalati da Marco: spostare o ridimensionare un'immagine una sola volta deve bastare; una cancellazione non deve riapparire; un testo selezionabile dai livelli deve poter essere selezionato anche col mouse, salvo blocco esplicito. Verifica anche riapertura e salvataggio, senza modificare il suo progetto originale.

## 10. Pubblicazione e prova che il lavoro è davvero online

Segui la versione corrente di `docs/SVILUPPO-LOCALE-LINUX.md`. Prima completa il lavoro concreto e i controlli; non fermarti chiedendo una generica autorizzazione già data da Marco. Se il meccanismo operativo richiede un via libera legato al nuovo commit, rispetta quel vincolo senza costruire un falso consenso o alterare i registri.

La procedura deve conservare: utente e checkout canonici, coordinamento con altri lavori, albero pulito, verifica del remoto, commit identificato e immutato durante i controlli, semaforo della pubblicazione, check, staging, backup sul secondo volume e controlli database nel perimetro sopra. Il percorso d'urgenza consente più pubblicazioni nello stesso giorno mantenendo i controlli; non è un bypass.

La modalità documentata `--verify-only` serve a verificare il ciclo senza push; leggi la sua implementazione attuale per sapere quali passi comprende. Non dichiarare verificato il database se quella modalità si ferma prima del suo controllo. Prima di installare un nuovo publisher, controlla esplicitamente il passaggio automatico secco→applica descritto nella sezione 5.

Non riattivare automaticamente il workflow GitHub Quality: era manuale per decisione del progetto. I controlli su GitHub non impediscono da soli a Vercel di pubblicare un push. Non lanciare deployment diretti al dominio principale al posto del rito previsto.

Dopo il push, controlla il deployment **Production** su Vercel, il suo commit e lo stato Ready. Verifica quindi il dominio reale: [pagina principale](https://www.immaginia.com), [demo](https://www.immaginia.com/demo), [stato della versione](https://www.immaginia.com/api/health). Il campo `revision` ha 12 caratteri: confrontalo con i primi 12 del commit completo rilasciato. Controlla che main non sia avanzato per un'altra pubblicazione mentre stai verificando.

Il publisher documentato attende il sito e, se necessario, usa una sola volta il deploy hook già configurato, mantenendolo segreto. Un push riuscito con sito ancora vecchio è un rilascio non completato. Conserva il codice di errore e la diagnosi; non scrivere «online» in base al solo push. Il marker `PUBBLICATO_ONLINE=<commit>` ha senso soltanto con corrispondenza effettiva del sito.

Apri davvero il prodotto nel browser dopo il deploy e verifica i comandi e almeno i percorsi principali. Distingui la prova browser con risposte simulate dalla prova reale successiva alla pubblicazione. Non esporre `127.0.0.1:3317/collaudo`: era un banco locale con dati simulati, non una funzione da pubblicare.

## 11. Ricevuta finale, breve per Marco e completa nel repository

Aggiorna indice, guida, diario, roadmap e ricevuta in modo che un'altra sessione possa riprendere. Conserva le vecchie prove come storiche e aggiungi quelle nuove con data e commit; non trasformare retroattivamente un esito rosso in verde. Committa e conserva il lavoro prima di concludere, anche in caso di impedimento.

La ricevuta tecnica deve contenere:

- Commit integrati e commit finale; esito dell'integrazione dei dieci commit locali o dei loro successori.
- Problemi corretti, problemi già risolti dall'altra sessione e residui effettivi, distinguendo prodotto, contenuti e banco di prova.
- Origine della configurazione del controllo database e comportamento verificato, **senza segreti**; eventuali operazioni sul database realmente eseguite, oppure dichiarazione esplicita che non sono state eseguite.
- Comandi di check e staging, codici d'uscita, numero reale dei gruppi, log, budget e backup del candidato finale.
- URL del deployment, ambiente Production, commit, risposta del dominio con ora e revisione; prove browser reali e loro limiti.
- Link pubblico utilizzabile e percorso esatto per provare ciascuna delle sei funzioni. Istruzioni brevi: «apri questo link, premi questo pulsante, fai questo, devi vedere questo».

La risposta a Marco si apre con **FATTO — le sei funzioni sono online** soltanto se verificato. Altrimenti **NON ANCORA ONLINE**, seguito da cosa è già al sicuro, impedimento preciso e prossimo intervento. Non consegnargli solo numeri di commit o il nome di una variabile. Non chiamare «finito» ciò che richiede ancora correzioni, integrazione o verifica sul sito.

Non serve chiedergli da dove cominciare: comincia dallo stato corrente e dal percorso di pubblicazione già funzionante, conserva il lavoro esistente e porta avanti ciò che puoi completare autonomamente.
