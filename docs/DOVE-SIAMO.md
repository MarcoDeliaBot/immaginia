# Roadmap unica — tutto Immaginia, senza liste parallele

> **Questo è il documento da leggere.** È generato da `ROADMAP.md` con
> `npm run lista` e non si modifica a mano. Il controllo automatico lo
> rigenera in memoria: se cambia una voce, questo file deve cambiare con lei.
>
> **Ordine unico:** attività mie, decisioni di Marco e interventi esterni sono
> nella stessa graduatoria. Il criterio resta il costo di lasciarle aperte un
> mese. Le completate stanno sotto e non rientrano in coda.
>
> Aggiornato: 2026-08-16

## Legenda fissa

| Simbolo | Significato |
|---|---|
| 🔴 **NON INIZIATA** | Nessun criterio della voce è stato ancora consegnato |
| 🟡 **PARZIALE** | Una parte verificabile c'è, ma il risultato non è completo |
| 🔵 **IN LAVORAZIONE** | Qualcuno ci sta lavorando adesso |
| ⛔ **BLOCCATA** | Il prossimo passo aspetta una decisione, un dato o un servizio esterno |
| ✅ **COMPLETATA** | Tutti i criteri sono verificati; non è più nella coda |
| 🤖 **Io** | Posso portarla avanti autonomamente |
| 🤝 **Io + Marco** | Posso fare il lavoro, ma una decisione o un accesso finale è di Marco |
| 🌍 **Esterno** | Serve anche un legale, una piattaforma o un altro soggetto |

## Il quadro in 20 secondi

| Totale attivo | Non iniziate | Parziali | In lavorazione | Bloccate | Posso farle io | Condivise/esterne |
|---:|---:|---:|---:|---:|---:|---:|
| **137** | **29** | **91** | **1** | **16** | **100** | **37** |

## Lista operativa completa, in ordine di priorità

| # | Stato | Chi | ID | Cosa | Prossimo passo |
|---:|---|---|---:|---|---|
| **1** | 🟡 **PARZIALE** | 🤖 Io | **105** | **Demo senza salvataggio, condivisione o esportazione — *chiesta da Marco l'11/8, difetto verificato; implementata e verificata in locale il 14/8*** | Il codice esiste ed e' verificato in locale (build di produzione verde, prova anonima 60/60 in una sola esecuzione). Integrata localmente su main il 14/8 con i commit 215ae927 (prerequisito TypeScript) e 84937fb0 (la voce). Restano il push coordinato, il rilascio e la verifica in produzione: fino ad allora nulla e' pubblicato. |
| **2** | 🟡 **PARZIALE** | 🤖 Io | **106** | **Proporzioni native dalla generazione all'editor — *riaperta il 13/8 dopo il collaudo vivo di Marco*** | Fissare o sostituire il percorso di generazione che oggi restituisce 1024×1024; provare 1:1, 16:9, 9:16, 3:4 e 4:3 con file reali e chiudere solo quando tutti nascono nel rapporto richiesto. |
| **3** | 🟡 **PARZIALE** | 🤖 Io | **106** | **Proporzioni native dalla generazione all'editor — *riaperta il 13/8 dopo il collaudo vivo di Marco*** | Fissare o sostituire il percorso di generazione che oggi restituisce 1024×1024; provare 1:1, 16:9, 9:16, 3:4 e 4:3 con file reali e chiudere solo quando tutti nascono nel rapporto richiesto. |
| **4** | 🟡 **PARZIALE** | 🤖 Io | **132** | **Modalità giorno/notte unica in tutto il sito — *chiesta da Marco il 13/8 dopo il collaudo di /roadmap*** | Creare un provider globale Giorno/Notte/Sistema, migrare le superfici a token comuni, persistere la scelta e provare tutte le pagine chiave in entrambi i temi senza lampi o contrasti insufficienti. |
| **5** | 🟡 **PARZIALE** | 🤖 Io | **132** | **Modalità giorno/notte unica in tutto il sito — *chiesta da Marco il 13/8 dopo il collaudo di /roadmap*** | Creare un provider globale Giorno/Notte/Sistema, migrare le superfici a token comuni, persistere la scelta e provare tutte le pagine chiave in entrambi i temi senza lampi o contrasti insufficienti. |
| **6** | 🟡 **PARZIALE** | 🤖 Io | **133** | **Limiti Free, Pro e Ultra governati dall'Admin — *chiesta da Marco il 13/8*** | Inventariare ogni limite per piano e spostarlo in una configurazione Admin server-side versionata; collegare API, account e prezzi alla stessa fonte con validazione, audit e ripristino. |
| **7** | 🟡 **PARZIALE** | 🤖 Io | **133** | **Limiti Free, Pro e Ultra governati dall'Admin — *chiesta da Marco il 13/8*** | Inventariare ogni limite per piano e spostarlo in una configurazione Admin server-side versionata; collegare API, account e prezzi alla stessa fonte con validazione, audit e ripristino. |
| **8** | 🔴 **NON INIZIATA** | 🌍 Io + esterno | **135** | **Rimuovi dalla mia raccolta, conserva nell'archivio legale — *chiesta da Marco il 13/8*** | Costruire rimozione dalla raccolta e archivio separato con ricetta completa, cifratura, accessi motivati e scadenze; prima dell'attivazione far validare Privacy, basi giuridiche, durate e procedura autorità. |
| **9** | 🟡 **PARZIALE** | 🤖 Io | **134** | **Collaborazione simultanea come Google Docs e Canva — *richiesta precedente di Marco, riconfermata il 13/8*** | Prototipare due sessioni sullo stesso progetto con presenza e CRDT, confrontare trasporto gestito e VPS su costi/affidabilità, poi provare convergenza, permessi e riconnessione senza perdite. |
| **10** | 🔴 **NON INIZIATA** | 🤖 Io | **131** | **Conservazione delle immagini generate: errore visibile, telemetria e riprova idempotente — *aperta il 13/8, uscita dalla chiusura della 106*** | Il confine: distinguere «non previsto» (piano gratis, nessuna conservazione prevista) e «non autorizzato» da un errore vero; avvisare con parole chiare senza far perdere l'immagine appena consegnata; registrare l'errore… |
| **11** | 🔴 **NON INIZIATA** | 🤖 Io | **157** | **Solo il superuser entra nel pannello /Admin — *chiesta da Marco il 16/8*** | Parole di Marco: «Solo il super user deve avere accesso al pannello di controllo /Admin». |
| **12** | 🟡 **PARZIALE** | 🤖 Io | **107** | **Prompt italiani ottimizzati prima della generazione — *chiesta da Marco l'11/8, assenza verificata*** | Aggiungere sul server una traduzione/ottimizzazione visiva italiano→inglese che conserva nomi, numeri, colori e negazioni; mostrare il prompt interpretato e usare l'originale se il passaggio fallisce. |
| **13** | 🔴 **NON INIZIATA** | 🌍 Io + esterno | **109** | **Salvataggio visibile su Google Drive — *chiesto da Marco l'11/8, non esiste ancora*** | Progettare consenso Drive separato, cartella scelta e permesso minimo; salvare progetto modificabile e anteprima aggiornando lo stesso file. Verificare prima limiti e revisione OAuth di Google. |
| **14** | ⛔ **BLOCCATA** | 🌍 Marco + legale italiano | **X02** | **Dati societari e revisione legale prima del primo incasso** | Completare nei Termini Registro Imprese, capitale sociale e dati obbligatori; far rivedere Termini, Privacy, recesso/rimborsi e funzioni sociali/premi da un professionista. Il codice e la ricerca li preparo io; identità… |
| **15** | 🟡 **PARZIALE** | 🤖 Io | **110** | **Qualità verificabile del preset Render 3D — *verifica chiesta da Marco l'11/8*** | Costruire una raccolta fissa di scene e un confronto su geometria, materiali, luce, fedeltà e proporzioni, così ogni cambio di modello rende visibile un peggioramento. |
| **16** | ⛔ **BLOCCATA** | 🤝 Marco + io | **X03** | **Autorizzare e collaudare le vendite Pro, senza aprire Ultra** | Dopo X02 Marco autorizza un collaudo controllato. Oggi /prezzi dichiara correttamente «non si può comprare nulla» e mostra «Entra nella beta»: la migrazione non doveva cambiare quella pagina. Per il collaudo io abilito… |
| **17** | 🟡 **PARZIALE** | 🤖 Io | **136** | **Immaginia PhotoBook: da fotografie a un libro già bello — *chiesta direttamente da Marco il 13/8; prima fase dell'audit completata*** | Completare il prototipo del core PhotoBook e della prima proposta intelligente: import robusto, curation, famiglie estetiche, geometria unica editor/PDF e prova di stampa. Non introdurre un secondo canvas o renderer senza una misura che lo giustifichi. |
| **18** | 🟡 **PARZIALE** | 🤖 Io | **137** | **Versione online e data dell'ultimo aggiornamento nel pannello Admin e nel footer — *chiesta da Marco il 14/8 durante l'audit della pubblicazione*** | Definire una ricevuta canonica dell'ultimo deploy riuscito e far leggere la stessa sorgente ad Admin e footer; distinguere sempre versione online e checkout in preparazione, con prove su successo, fallimento e commit locale avanti. |
| **19** | 🔵 **IN LAVORAZIONE** | 🤖 Io | **138** | **Libreria creativa unificata e piacevole — *chiesta da Marco il 14/8 dopo il confronto diretto con HyCanvas e Presenton*** | Completare foglio vuoto guidato, ricerca trasversale, preferiti/recenti comuni, upload font sicuro e catalogo template/layout. Sono già verdi localmente 8 mosaici, quantità vere, 9 grafici, icone animate e 12 coppie tipografiche. |
| **20** | 🟡 **PARZIALE** | 🤖 Io | **139** | **Dati visuali completi e modificabili — *chiesta da Marco il 14/8; prima tranche verificata localmente*** | Aprire un grafico già inserito e modificarne dati, assi, legenda, etichette, palette/Brand Kit e riepilogo accessibile; poi provare riapertura, undo ed export. I 9 tipi e l'import testo/CSV/TSV/JSON sono già verdi localmente. |
| **21** | 🟡 **PARZIALE** | 🤝 Marco + io | **X05** | **Ripulire GitHub usando lo stato vivo, non i numeri del 4 agosto** | Io preparo il verdetto finale; Marco decide i gesti pubblici. Stato misurato il 12/8: 6 rami di lavoro oltre main/staging, PR bozze #18 e #7, issue aperte #4, #5, #6, #9; la #3 è già chiusa. |
| **22** | 🟡 **PARZIALE** | 🤖 Io | **140** | **Icone e adesivi animati con provenienza — *chiesta da Marco il 14/8; prima tranche verificata localmente*** | Ampliare i preset già verdi con adesivi animati a provenienza verificata, preferiti, velocità, riduci movimento, fallback statico e una matrice chiara degli export. Le 12.294 icone MIT sono già animabili come SVG senza duplicare il catalogo. |
| **23** | 🔴 **NON INIZIATA** | 🤖 Io | **141** | **Template Studio e presentazioni ricche, senza pagine bianche — *chiesta da Marco il 14/8; Presenton usato come benchmark funzionale*** | Costruire il Template Studio e portare il catalogo per tappe ad almeno 60 layout e 200 template modificabili, con categorie, densità, limiti di contenuto, Brand Kit e prove sui casi estremi. |
| **24** | 🟡 **PARZIALE** | 🤝 Io + Marco | **33** | **🟡 «E ne nascono ogni giorno»: la frase resta, e diventa vera con n8n — *trovata il 4/8 · decisa da Marco lo stesso giorno · avanzata l'8/8*** | Attivare davvero la Template Factory sul nostro n8n, programmarla e misurare che pubblichi nuovi modelli con continuità; la promessa «ogni giorno» si chiude solo con corse reali. |
| **25** | 🟡 **PARZIALE** | 🌍 Io + esterno | **53** | **Dossier sul marchio «Immaginia» — *chiesta da Marco il 5/8*** | Completare ricerca di anteriorità, classi e rischi del marchio; preparare costi e raccomandazione. Deposito e parere finale restano a Marco e a un professionista. |
| **26** | ⛔ **BLOCCATA** | 🤝 Io + Marco | **54** | **Dominio breve alternativo — *chiesta da Marco il 5/8* · ⚠️ misurato: la richiesta letterale è impossibile** | Marco sceglie se vuole davvero il dominio .ai dopo disponibilità e costo; io configuro il collegamento soltanto dopo acquisto. |
| **27** | 🟡 **PARZIALE** | 🤖 Io | **78** | **Collocamento sul mercato: come ci facciamo conoscere — *chiesta da Marco il 6/8, misurata il 7/8*** | Chiudere il posizionamento scegliendo pubblico prioritario, problema ricorrente, messaggio, canali e prova di domanda; poi misurare una campagna piccola prima di spendere davvero. |
| **28** | 🟡 **PARZIALE** | 🤖 Io | **32** | **🟡 Spezzare src/lib/i18n/en.ts — *aperta il 3/8, avanzata molto il 7/8, non chiusa*** | Non è più il tappo, ma non è chiusa. Il 7/8 sono usciti sei gruppi — accesso, account, social, dashboard, collaborazione, bacheche: 295 chiavi. en.ts da 99.608 a 79.342 byte, e lo scarica *ogni* pagina, non solo… |
| **29** | 🟡 **PARZIALE** | 🤖 Io | **82** | **🟡 La dashboard pesa il doppio dell'editor — *trovata il 7/8 inseguendo una pista falsa, primo colpo dato la sera stessa*** | Primo colpo dato, e vale per tutto il sito. Misurato: en.ts — il dizionario che l'editor non scarica e le altre pagine sì — conteneva 860 chiavi che solo l'editor cita (barcode, maschere, timbro, diagrammi, filigrana,… |
| **30** | 🔴 **NON INIZIATA** | 🤖 Io | **63** | **Core Web Vitals veri del sito vivo — *chiesta da Marco il 25/7 insieme all'audit SEO, ritrovata il 6/8 rileggendo due mesi di conversazioni*** | Misurare PageSpeed Insights e dati CrUX del sito vivo su telefono e desktop, salvare la base e trasformare i peggiori scarti in interventi verificabili. |
| **31** | ⛔ **BLOCCATA** | 🤝 Io + Marco | **79** | **Il cestino si svuota da solo dopo 60 giorni 🔶 — *chiesta da Marco il 7/8 · codice completo il 7/8. Mai visto cancellare una riga vera.*** | Perche' resta aperta, e adesso e' UNA COSA SOLA: questo codice non ha mai cancellato una riga vera. |
| **32** | ⛔ **BLOCCATA** | 🤝 Marco + io | **X11** | **Consegnare il PNG originale del mockup per il confronto pixel** | Marco allega o copia nel workspace il file originale; io eseguo il confronto visivo e sistemo gli scarti. Un'immagine vista soltanto in una vecchia conversazione non è un file riproducibile. |
| **33** | 🔴 **NON INIZIATA** | 🤖 Io | **39** | **Upscale V2 — *entrata in coda il 4/8*** | Il confine è il peso: gira nel browser solo se il modello sta in pochi decine di MB, come BiRefNet. |
| **34** | 🔴 **NON INIZIATA** | 🤖 Io | **63** | **Core Web Vitals veri del sito vivo — *chiesta da Marco il 25/7 insieme all'audit SEO, ritrovata il 6/8 rileggendo due mesi di conversazioni*** | Misurare PageSpeed Insights e dati CrUX del sito vivo su telefono e desktop, salvare la base e trasformare i peggiori scarti in interventi verificabili. |
| **35** | ⛔ **BLOCCATA** | 🤝 Marco + io | **X12** | **Decidere cosa fa il pulsante “+” nell'editor da telefono** | Marco sceglie il comportamento di prodotto; io lo implemento e verifico che non copra il canvas. Va definita una sola azione primaria, non un menu casuale diverso dal desktop. |
| **36** | 🔴 **NON INIZIATA** | 🤖 Io | **39** | **Upscale V2 — *entrata in coda il 4/8*** | Il confine è il peso: gira nel browser solo se il modello sta in pochi decine di MB, come BiRefNet. |
| **37** | 🟡 **PARZIALE** | 🤖 Io | **67** | **Le dieci schermate autenticate si verificano da telefono — *ritrovata il 6/8 rileggendo due mesi di conversazioni*** | Il confine: dieci schermate montate col contenuto vero e guardate a 320, 375 e 414 px. |
| **38** | ⛔ **BLOCCATA** | 🤝 Marco + io | **X13** | **Approvare o rifiutare il colore distruttivo più leggibile** | Proposta pronta: scendere dal 45% al 40%, contrasto misurato da 4,32 a 5,22. È un colore di marchio: dopo il sì lo applico e verifico i due temi. |
| **39** | 🟡 **PARZIALE** | 🤖 Io | **67** | **Le dieci schermate autenticate si verificano da telefono — *ritrovata il 6/8 rileggendo due mesi di conversazioni*** | Il confine: dieci schermate montate col contenuto vero e guardate a 320, 375 e 414 px. |
| **40** | 🟡 **PARZIALE** | 🤖 Io | **68** | **Il gemello si verifica senza aprire il browser — *ritrovata il 6/8 rileggendo due mesi di conversazioni*** | Il confine: la prova d'isolamento del database gira da sola, senza che Marco apra niente. |
| **41** | 🟡 **PARZIALE** | 🤖 Io | **64** | **L'OCR riconosce anche il font originale — *ritrovata il 6/8 rileggendo due mesi di conversazioni*** | Il 29/7: «*Nei livelli magici quando l'OCR riconosce i testi, deve trovare anche il font corretto. |
| **42** | 🟡 **PARZIALE** | 🤖 Io | **68** | **Il gemello si verifica senza aprire il browser — *ritrovata il 6/8 rileggendo due mesi di conversazioni*** | Il confine: la prova d'isolamento del database gira da sola, senza che Marco apra niente. |
| **43** | 🟡 **PARZIALE** | 🤖 Io | **64** | **L'OCR riconosce anche il font originale — *ritrovata il 6/8 rileggendo due mesi di conversazioni*** | Il 29/7: «*Nei livelli magici quando l'OCR riconosce i testi, deve trovare anche il font corretto. |
| **44** | 🟡 **PARZIALE** | 🤖 Io | **69** | **Il bilancio previsionale copre i primi dodici mesi — *ritrovata il 6/8 rileggendo due mesi di conversazioni*** | Il 30/7: «*mi serve un piano economico-finanziario, un bilancio previsionale… il primo mese sono 1.000 €, il secondo 3.000, dal quarto inizierei a incassare, massima esposizione al sesto mese con 6.000. |
| **45** | 🟡 **PARZIALE** | 🤖 Io | **69** | **Il bilancio previsionale copre i primi dodici mesi — *ritrovata il 6/8 rileggendo due mesi di conversazioni*** | Il 30/7: «*mi serve un piano economico-finanziario, un bilancio previsionale… il primo mese sono 1.000 €, il secondo 3.000, dal quarto inizierei a incassare, massima esposizione al sesto mese con 6.000. |
| **46** | 🟡 **PARZIALE** | 🌍 Io + esterno | **71** | **Il video si pubblica direttamente sulle reti — *ritrovata il 6/8 rileggendo due mesi di conversazioni*** | Il 28/7: «*manca la possibilita' di pubblicare su Instagram, Facebook, Youtube*». |
| **47** | 🔴 **NON INIZIATA** | 🤖 Io | **56** | **Carta e griglie stampabili — *segnalata da Marco il 5/8 con [incompetech.com/graphpaper](https://incompetech.com/graphpaper/)*** | Non va confusa con grid-guides.ts, che disegna su contextTop ed è esclusa da export e salvataggio per costruzione: quella è un aiuto al disegno, questa è il contenuto. |
| **48** | 🟡 **PARZIALE** | 🌍 Io + esterno | **71** | **Il video si pubblica direttamente sulle reti — *ritrovata il 6/8 rileggendo due mesi di conversazioni*** | Il 28/7: «*manca la possibilita' di pubblicare su Instagram, Facebook, Youtube*». |
| **49** | 🔴 **NON INIZIATA** | 🤖 Io | **56** | **Carta e griglie stampabili — *segnalata da Marco il 5/8 con [incompetech.com/graphpaper](https://incompetech.com/graphpaper/)*** | Non va confusa con grid-guides.ts, che disegna su contextTop ed è esclusa da export e salvataggio per costruzione: quella è un aiuto al disegno, questa è il contenuto. |
| **50** | 🔴 **NON INIZIATA** | 🤖 Io | **60** | **Vettoriale AI, e da immagine a vettoriale — *aperta il 6/8 dal confronto con Kittl*** | (b) La generazione vettoriale da una frase pretende un modello che produca tracciati, non pixel: va scelto, e va misurato quanto costa per immagine. |
| **51** | 🔴 **NON INIZIATA** | 🤖 Io | **60** | **Vettoriale AI, e da immagine a vettoriale — *aperta il 6/8 dal confronto con Kittl*** | (b) La generazione vettoriale da una frase pretende un modello che produca tracciati, non pixel: va scelto, e va misurato quanto costa per immagine. |
| **52** | 🟡 **PARZIALE** | 🤖 Io | **61** | **Un ingresso solo per l'AI, dentro l'editor — *aperta il 6/8 dal confronto con Kittl*** | Abbiamo otto rotte AI (remove-bg, generate-image, write-text, translate, magic-design, deck-outline, diagramma, magic-eraser): piu' di quanto la gente creda, ma otto pulsanti che l'utente deve trovare e comporre. |
| **53** | 🟡 **PARZIALE** | 🤖 Io | **61** | **Un ingresso solo per l'AI, dentro l'editor — *aperta il 6/8 dal confronto con Kittl*** | Abbiamo otto rotte AI (remove-bg, generate-image, write-text, translate, magic-design, deck-outline, diagramma, magic-eraser): piu' di quanto la gente creda, ma otto pulsanti che l'utente deve trovare e comporre. |
| **54** | 🟡 **PARZIALE** | 🤖 Io | **9** | **SDK plugin interno (permessi e sandbox) e workflow n8n esportabili** | Il confine, detto: e' una giuntura, non una fabbrica di grafica bella — fondo colorato e due scritte. |
| **55** | 🟡 **PARZIALE** | 🤖 Io | **15** | **Hero: modelli professionali** | Resta: il giudizio estetico di Marco sulle tre miniature, far crescere il catalogo verso il confronto con la 12, e il rilascio |
| **56** | 🟡 **PARZIALE** | 🤖 Io | **9** | **SDK plugin interno (permessi e sandbox) e workflow n8n esportabili** | Il confine, detto: e' una giuntura, non una fabbrica di grafica bella — fondo colorato e due scritte. |
| **57** | ⛔ **BLOCCATA** | 🌍 Marco + hosting | **X08** | **Decidere il cutover dell'app da Vercel Hobby al VPS ServerPlan** | Scegliere se avviare il passaggio. Il database resta Neon; sul VPS vanno verificati accesso SSH, container, backup, osservabilità e Cloudflare Tunnel. Questa decisione sblocca collaborazione in tempo reale e lavagna. |
| **58** | 🟡 **PARZIALE** | 🤖 Io | **15** | **Hero: modelli professionali** | Resta: il giudizio estetico di Marco sulle tre miniature, far crescere il catalogo verso il confronto con la 12, e il rilascio |
| **59** | 🟡 **PARZIALE** | 🤖 Io | **4** | **Reel automatici — *aggiunta il 30/7 e mai entrata in nessuna coda*** | Il difficile non è montare (ffmpeg.wasm, montaggio e cottura ci sono): è decidere il ritmo — quanto dura una scena, dove cade il testo |
| **60** | 🔴 **NON INIZIATA** | 🤖 Io | **12** | **Hero: generazione AI con i livelli separati** | Il divieto è più importante della funzione: titolo, sottotitolo, pulsante e logo non si cuociono nell'immagine. Se escono rasterizzati la funzione è da buttare, non da correggere |
| **61** | 🟡 **PARZIALE** | 🤖 Io | **4** | **Reel automatici — *aggiunta il 30/7 e mai entrata in nessuna coda*** | Il difficile non è montare (ffmpeg.wasm, montaggio e cottura ci sono): è decidere il ritmo — quanto dura una scena, dove cade il testo |
| **62** | 🔴 **NON INIZIATA** | 🤖 Io | **12** | **Hero: generazione AI con i livelli separati** | Il divieto è più importante della funzione: titolo, sottotitolo, pulsante e logo non si cuociono nell'immagine. Se escono rasterizzati la funzione è da buttare, non da correggere |
| **63** | 🟡 **PARZIALE** | 🤖 Io | **57** | **«Scollega» un provider, col divieto di togliere l'ultimo — *aperta il 5/8 dal lavoro sul collegamento*** | Il motivo del rinvio, che resta valido: scollegare può chiudere fuori di casa. |
| **64** | 🟡 **PARZIALE** | 🤖 Io | **35** | **Ricompense che si sentono — *entrata in coda il 4/8*** | XP, livelli e attestati verificabili ci sono dal 24/7; manca il premio concreto — pacchetti di modelli sbloccati, elementi nuovi, un contrassegno pubblico. |
| **65** | 🟡 **PARZIALE** | 🤖 Io | **57** | **«Scollega» un provider, col divieto di togliere l'ultimo — *aperta il 5/8 dal lavoro sul collegamento*** | Il motivo del rinvio, che resta valido: scollegare può chiudere fuori di casa. |
| **66** | 🟡 **PARZIALE** | 🤖 Io | **35** | **Ricompense che si sentono — *entrata in coda il 4/8*** | XP, livelli e attestati verificabili ci sono dal 24/7; manca il premio concreto — pacchetti di modelli sbloccati, elementi nuovi, un contrassegno pubblico. |
| **67** | 🟡 **PARZIALE** | 🤖 Io | **36** | **Contatti fra chi crea e chi cerca — *entrata in coda il 4/8*** | Portfolio, reputazione su fatti verificati e critica strutturata sono attivi; manca il pezzo del contatto — cioè il motivo per cui uno costruisce un portfolio. |
| **68** | 🟡 **PARZIALE** | 🤖 Io | **36** | **Contatti fra chi crea e chi cerca — *entrata in coda il 4/8*** | Portfolio, reputazione su fatti verificati e critica strutturata sono attivi; manca il pezzo del contatto — cioè il motivo per cui uno costruisce un portfolio. |
| **69** | 🟡 **PARZIALE** | 🤖 Io | **41** | **Confronto visuale fra versioni — *entrata in coda il 4/8*** | La cronologia V1 c'è dal 24/7: snapshot, autore, orario, ripristino. Mancano il confronto visuale fra due versioni e gli snapshot con un nome dato a mano — che è ciò che rende una cronologia usabile invece che solo… |
| **70** | 🟡 **PARZIALE** | 🤖 Io | **41** | **Confronto visuale fra versioni — *entrata in coda il 4/8*** | La cronologia V1 c'è dal 24/7: snapshot, autore, orario, ripristino. Mancano il confronto visuale fra due versioni e gli snapshot con un nome dato a mano — che è ciò che rende una cronologia usabile invece che solo… |
| **71** | 🟡 **PARZIALE** | 🤖 Io | **43** | **Diagrammi: il testo dentro la forma — *entrata in coda il 4/8, lavoro finito il 16/8*** | Il lavoro è finito, la chiusura formale no (vedi la riga 42 della tabella delle priorità: sposta una riga nel controllo di coerenza e tocca tre superfici fuori dal perimetro di questo ramo). Il testo si adatta dentro la… |
| **72** | 🟡 **PARZIALE** | 🤖 Io | **43** | **Diagrammi: il testo dentro la forma — *entrata in coda il 4/8, lavoro finito il 16/8*** | Il lavoro è finito, la chiusura formale no (vedi la riga 42 della tabella delle priorità: sposta una riga nel controllo di coerenza e tocca tre superfici fuori dal perimetro di questo ramo). Il testo si adatta dentro la… |
| **73** | 🟡 **PARZIALE** | 🤖 Io | **6** | **Studio Video: transizioni, ritaglio e keyframe — *la pausa è stata tolta da Marco il 2/8*** | Senza transizioni resta il concat senza ricodifica di sempre; se l'unione con le transizioni fallisce lo dice invece di consegnare tagli netti in silenzio. |
| **74** | 🟡 **PARZIALE** | 🤖 Io | **29b** | **PSD: i testi restano testo, e DXF invece di DWG — *verifica chiesta da Marco il 2/8*** | E la stringa che l'utente legge oggi («ogni livello diventa un oggetto separato e modificabile») è ottimistica: vale come oggetto, non come testo — quella frase va corretta subito, indipendentemente dal resto. |
| **75** | 🟡 **PARZIALE** | 🤝 Io + Marco | **25b** | **Home davvero per lingua — *Marco: «lo facciamo già?»* · riscritta il 3/8** | Che cosa resta aperto, verificato il 3/8: page_content non ha una dimensione lingua (zero occorrenze di locale in lib/server/page-content-store.ts), quindi i testi modificabili dal pannello sono condivisi fra tutte e… |
| **76** | ⛔ **BLOCCATA** | 🤖 Io | **11** | **Hero: la coppia desktop+mobile collegata** | Bloccata da un fatto del modello dati, non dal tempo: PageState non ha misure per pagina e projects ha UNA sola coppia width/height. Due tavole di misure diverse nello stesso progetto vogliono prima quella modifica — e… |
| **77** | 🟡 **PARZIALE** | 🤖 Io | **38** | **Feed con qualità e diversità — *entrata in coda il 4/8*** | Manca la dimensione qualità e un vincolo di diversità. |
| **78** | 🟡 **PARZIALE** | 🤝 Io + Marco | **10** | **Adapter distribuito del rate-limit** | L'adapter lo scrivo io; accenderlo vuol dire scegliere dove tenere il conteggio → lì serve Marco |
| **79** | 🟡 **PARZIALE** | 🤖 Io | **37** | **Font gratuiti in crescita — *entrata in coda il 4/8, misurata il 6/8 dal confronto con Kittl*** | Serve iniezione @font-face a richiesta + elenco virtualizzato + anteprime: ~10-15 giornate, di cui la voce dominante e' la curatela — 2.000 font non curati sono peggio di 155 curati. |
| **80** | ⛔ **BLOCCATA** | 🌍 Marco + Apple/Google | **X07** | **Aprire gli account sviluppatore per pubblicare le app** | Marco decide la spesa e crea gli account con la propria identità; io preparo build, schede, icone e controlli. Capacitor è già la base tecnica, ma senza account nessuno store accetta la pubblicazione. |
| **81** | 🟡 **PARZIALE** | 🤖 Io | **44** | **Le sezioni storiche della homepage — *entrata in coda il 4/8*** | Il confine è quello di sempre — niente markup libero dal database. |
| **82** | 🔴 **NON INIZIATA** | 🤖 Io | **46** | **Valutare WebCodecs — *entrata in coda il 4/8*** | *Dal blocco B dell'analisi concorrenza, approvata da Marco il 26/7: «da decidere INSIEME alle animazioni, non dopo».* L'export video passa da ffmpeg.wasm; WebCodecs usa l'accelerazione hardware. ⚠️ È una valutazione, non… |
| **83** | 🟡 **PARZIALE** | 🤖 Io | **42** | **Sesto split — *entrata in coda il 4/8*** | Circa 260 as any e alcuni moduli ancora grandi. È igiene, non funzione: sta in coda perché ogni as any è un punto dove il tipo non protegge, e si scopre in produzione. Fuori dalla pagina pubblica per scelta: a chi usa… |
| **84** | 🟡 **PARZIALE** | 🤖 Io | **40** | **Le lingue che la home promette e l'applicazione non parla — *entrata in coda il 4/8, riscritta il 7/8 perche' non nominava le lingue chieste da Marco*** | Il confine: aprire l'applicazione con la lingua del browser impostata su arabo e non vedere una parola d'inglese. |
| **85** | ⛔ **BLOCCATA** | 🤝 Io + Marco | **26** | **Prezzi per mercato — *Marco: «in America 9,99 invece di 7,99»*** | Prima va chiuso un difetto che esiste già oggi, in una valuta sola. |
| **86** | ⛔ **BLOCCATA** | 🤝 Marco + io | **X06** | **Rivedere consumo e carta Neon il 30 agosto** | Il 30/8 confrontare consumo con la base dell'8/8 (37,89 CU-ore, 0,07 GB spazio, 0,05 GB trasferimento). Se rientra nel gratuito, Marco può togliere la carta; altrimenti non cambia nulla e io analizzo la voce che sfora. |
| **87** | ⛔ **BLOCCATA** | 🤝 Io + Marco | **22** | **Anima una foto: da immagine ferma a video — *segnalata da Marco il 2/8 con la repo [LongCat-Video](https://github.com/meituan-longcat/LongCat-Video)*** | Scegliere il modello e aprire la spesa: qui ogni clic costa soldi veri |
| **88** | 🔴 **NON INIZIATA** | 🤖 Io | **72** | **La fustella 3D si progetta e si stampa — *ritrovata il 6/8 rileggendo due mesi di conversazioni*** | Il confine: un PDF che una tipografia accetta, con linee di taglio e di piega distinte. |
| **89** | ⛔ **BLOCCATA** | 🤝 Io + Marco | **73** | **Le pagine modello prendono il prefisso di lingua — *ritrovata il 6/8 rileggendo due mesi di conversazioni*** | Non serve per forza il prefisso — serve una decisione scritta, e se la risposta e' no, il perche'. |
| **90** | 🟡 **PARZIALE** | 🤝 Io + Marco | **100** | **I prezzi salgono dal secondo anno, e il primo vale una volta sola — *dettata da Marco l'8/8, mai registrata*** | Eseguire un acquisto controllato e verificare che il prezzo del primo anno non torni dopo interruzione o riattivazione; il codice è pronto, manca la prova Stripe viva. |
| **91** | 🟡 **PARZIALE** | 🤝 Io + Marco | **101** | **I primi 500 valgono anche in annuale, e il posto non si libera — *dettata l'8/8, mai registrata*** | Eseguire un acquisto annuale controllato e verificare assegnazione atomica e permanente di uno dei primi 500 posti; il codice è pronto, manca la prova Stripe viva. |
| **92** | ⛔ **BLOCCATA** | 🌍 Utenti reali + io | **X09** | **Calibrare MUSA V2 solo dopo dati reali sufficienti** | Non alzare o abbassare soglie a intuito. Raccolgo le misure quando la beta ha volume sufficiente e propongo la taratura; fino ad allora la configurazione verificata resta ferma. |
| **93** | 🟡 **PARZIALE** | 🤝 Io + Marco | **102** | **Nessuno può essere aumentato senza preavviso — *dettata l'8/8, mai registrata*** | Completare email e procedura di preavviso, poi verificarle su un aumento simulato senza cambiare il prezzo di nessun cliente reale. |
| **94** | 🟡 **PARZIALE** | 🤝 Io + Marco | **89** | **Misurare la pubblicità prima di spenderci — *chiesta il 30/7, mai registrata*** | Marco: «*dobbiamo fare della pubblicità, tanta, sui social, su TikTok… dobbiamo trovare un sistema che ci aiuti*». ⚠️ Il punto non è la campagna, è che oggi non sapremmo dire da dove arriva chi arriva: mancano i link… |
| **95** | 🟡 **PARZIALE** | 🤖 Io | **90** | **L'editor delle pagine statiche funziona solo per la home — *chiesta il 24/7 e data per fatta il 25/7*** | Consegnata come «✅ Fatto», ma per un terzo. Misurato: src/lib/page-content.ts dichiara EDITABLE_PAGES = { home, modelli, gallery }, e cercando chi legge il contenuto pubblicato si trova una sola chiamata,… |
| **96** | 🟡 **PARZIALE** | 🤖 Io | **91** | **La timeline dello Studio Video a più tracce — *chiesta il 28/7, mai risalita in roadmap*** | Tracce separate per video, audio e testo, con trascinamento; e le clip devono sopravvivere alla chiusura della pagina (oggi si salvano i testi, non i filmati). |
| **97** | 🟡 **PARZIALE** | 🤝 Io + Marco | **92** | **Chi c'è durante la beta resta gratis dopo — *detta il 28/7, mai registrata*** | Serve una data di taglio o un piano «beta storico». |
| **98** | 🟡 **PARZIALE** | 🤝 Io + Marco | **93** | **I modelli AI commerciali dentro il Pro — *chiesta il 30/7, mai registrata*** | Serve il tetto di uso equo per utente, il conteggio, e il ripiego sul modello gratuito quando il tetto è raggiunto — altrimenti un solo utente può costare più di quanto paga. |
| **99** | 🟡 **PARZIALE** | 🌍 Io + esterno | **94** | **Un agente che pubblica sui social ogni giorno, per Immaginia — *chiesta il 27/7, mai registrata*** | Marco: «*dobbiamo creare un agente che ogni giorno crei post per Immaginia… dobbiamo pubblicare dei post regolarmente sui social*». ⚠️ Da non confondere con la voce 78 (come ci facciamo conoscere), che è la strategia:… |
| **100** | 🟡 **PARZIALE** | 🤖 Io | **95** | **Lo stato di elaborazione su TUTTE le operazioni lente — *criterio dettato da Marco il 5/8*** | Il confine originale resta più stretto di ciò che è stato consegnato: Marco aveva chiesto tre stati visibili — in corso, completata, errore — anche per i filtri complessi. |
| **101** | 🟡 **PARZIALE** | 🤖 Io | **96** | **I limiti scritti sulla pagina di confronto non sono quelli veri — *chiesta il 2/8*** | Due cose, tutte e due in casa: (a) un limite giornaliero non esiste nel codice, quindi o si costruisce o si smette di scriverlo; (b) il numero che sta sulla pagina non è quello che il codice applica — cioè una riga falsa… |
| **102** | 🟡 **PARZIALE** | 🤖 Io | **97** | **La collezione «poster che dicono qualcosa» — *idea di Marco del 29/7*** | Le sue idee creative (la foca con la pelliccia, il post del cieco) diventano modelli veri dentro Immaginia, in una collezione riconoscibile; e ogni articolo del blog finisce con il modello scaricabile di cui parla. ⚠️ Si… |
| **103** | ⛔ **BLOCCATA** | 🤝 Marco + io | **X10** | **Decidere se esiste davvero il programma Immaginia Creators** | Marco decide sì/no e budget. La pagina oggi non promette compensi. Il piano stimato storico è 14–18 mila euro, escluso sviluppo: non si riapre finché non esistono ricavi o un budget esplicito. |
| **104** | 🟡 **PARZIALE** | 🌍 Io + esterno | **117** | **Registro completo delle generazioni e console Admin — *chiesta da Marco il 12/8; ampliata dopo la sua precisazione «oltre al prompt voglio anche le opzioni che l'utente ha selezionato»*** | Creare schema/migrazione e pipeline con generationId, ricetta completa versionata, file ed esiti; poi una console Admin paginata, filtrabile e con registro di ogni apertura/esportazione. |
| **105** | 🔴 **NON INIZIATA** | 🌍 Io + esterno | **129** | **Gallery Immaginia dei prompt migliori, privata per impostazione predefinita — *chiesta da Marco il 12/8*** | Costruire gli stati Privata→Candidata→Pubblicata, consenso separato, coda editoriale Admin, ritiro e scheda pubblica con prompt/ricetta approvati e segnalazione. |
| **106** | 🟡 **PARZIALE** | 🌍 Io + esterno | **130** | **Patto legale, conservazione e poteri sulle generazioni AI — *chiesta da Marco il 12/8; ampliata il 13/8 con archivio separato dopo la rimozione cliente*** | Usare il rapporto aggiornato per redigere Privacy, Condizioni, AUP, Gallery, archivio separato, ricorsi e procedura autorità; attivare solo dopo revisione di un legale italiano e traduzioni. |
| **107** | 🟡 **PARZIALE** | 🤝 Io + Marco | **119** | **Collaudare account/Community dopo la migrazione Admin — *chiesta da Marco il 12/8; migrazione verificata il 13/8*** | Con la migrazione già applicata, provare in anteprima con due account ownership, salvataggio, nuova pubblicazione, ritiro, copia e revisioni; chiudere soltanto dopo il collaudo vivo. |
| **108** | 🟡 **PARZIALE** | 🤝 Io + Marco | **120** | **Collaudare Salva, riapri e correggi sul cloud — *chiesta da Marco il 12/8; migrazione verificata il 13/8*** | Con la migrazione già applicata, provare con due account salvataggio, riapertura, conflitto fra schede, quote 3/50/250, recupero e PDF identico dopo riapertura. |
| **109** | 🟡 **PARZIALE** | 🤖 Io | **121** | **Collaudare font Unicode e preflight KDP sul runtime finale — *chiesta da Marco il 12/8*** | Misurare su anteprima Vercel il pacchetto font da circa 52 MiB e il picco memoria Unicode/456; poi fare una prova di stampa. PDF/X e CMYK restano fuori dal confine attuale. |
| **110** | 🟡 **PARZIALE** | 🤖 Io | **122** | **Chiudere i test automatici lunghi e Community autenticata — *chiesta da Marco il 12/8*** | Dopo le migrazioni, eseguire E2E autenticato con due account e database; rendere permanente anche il confronto raster. Gli altri gate 91/456, Unicode, KDP, mobile, build e budget sono già verdi. |
| **111** | 🟡 **PARZIALE** | 🤖 Io | **123** | **Completare calendario internazionale e fonti Pro — *chiesta da Marco il 12/8; ampliata con Google, calendari lunari, sport e feste locali*** | Configurare e provare OAuth Google con due account, poi aggiungere selezione delle suddivisioni regionali e completare le etichette PDF; schema, paese, durata e festività sono già collegati. |
| **112** | 🟡 **PARZIALE** | 🤖 Io | **125** | **Community con ricerca, autori e moderazione — *chiesta da Marco il 12/8*** | Collegare al client ricerca e paginazione già disponibili; aggiungere autore, attribuzione, preferiti, segnalazioni, moderazione Admin, licenza e audit. |
| **113** | 🟡 **PARZIALE** | 🤖 Io | **126** | **Import/export temi e riconciliazione offline — *chiesta da Marco il 12/8*** | Esporre Importa/Esporta tema con anteprima, backup, migrazione di schema e scelta esplicita nei conflitti fra copia locale e cloud. |
| **114** | 🟡 **PARZIALE** | 🤖 Io | **127** | **Far crescere il catalogo Planner senza perdere provenienza — *chiesto da Marco il 12/8*** | Aggiungere gestione Admin/versionata, traduzioni, ricerca e nuove collezioni licenziate al catalogo built-in già funzionante. |
| **115** | 🟡 **PARZIALE** | 🤖 Io | **128** | **Chiudere livello commerciale e prodotto Planner futuro — *chiesta da Marco il 12/8*** | Definire con Marco e un legale licenza commerciale e seller kit; soltanto dopo progettare nome, SKU, prezzi, checkout, SSO, sconto Pro e accesso Ultra del prodotto separato. |
| **116** | 🟡 **PARZIALE** | 🌍 Io + esterno | **112** | **Ritocco del ritratto, e gli effetti «cartone» — *proposta mia, dall'analisi di PaddleGAN chiesta da Marco il 12/8 · da studiare*** | Prima di scegliere un motore, verificare uso commerciale di codice, singoli pesi e dati; se supera il controllo, progettare ritocco volto lato server e gli effetti come capacità interne. |
| **117** | 🟡 **PARZIALE** | 🤖 Io | **113** | **Il pennello dice cosa vuole, non solo dove — *proposta mia, dall'analisi di MagicQuill chiesta da Marco il 12/8*** | Trasformare la sola gomma in tre pennelli espliciti — aggiungi, togli, ricolora — con risultato modificabile, undo unico e nessun campo di testo obbligatorio. |
| **118** | 🔴 **NON INIZIATA** | 🤖 Io | **114** | **Il confronto prima e dopo, dentro l'operazione — *proposta mia, dall'analisi di filerobot-image-editor chiesta da Marco il 12/8*** | Aggiungere un confronto prima/dopo trascinabile dentro le operazioni AI, accessibile da tastiera e gesto, senza duplicare il file né alterare l'undo. |
| **119** | 🟡 **PARZIALE** | 🤖 Io | **115** | **Una diapositiva-immagine torna modificabile — *proposta mia, dall'analisi di image-to-editable-ppt-skill chiesta da Marco il 12/8*** | Prototipare un import deterministico: OCR→caselle di testo, geometria semplice→forme, resto→immagine dichiarata; misurare fedeltà e tempo prima di promettere PPTX completo. |
| **120** | 🟡 **PARZIALE** | 🤖 Io | **142** | **Template professionali, community e contributori — *recuperata e riconciliata il 16/8*** | Questa voce è il programma completo dei template, della community e dei contributori: il testo integrale con obiettivo, fasi, modello dati, revisioni, tag, moderazione, idoneità a Contributore e SEO vive nel blocco… |
| **121** | 🟡 **PARZIALE** | 🤖 Io | **143** | **Rilevamento affidabile del browser per l'automazione — *recuperata e riconciliata il 16/8*** | Cosa manca: l integrazione coordinata su main e la pubblicazione. |
| **122** | 🔴 **NON INIZIATA** | 🤖 Io | **144** | **Sei difetti di navigazione e scrittura nell'editor — *recuperata e riconciliata il 16/8*** | Stato: 🔴 NON INIZIATA; la diagnosi è registrata, nessuno dei sei criteri consegnato. Tipi: 🐛 correzione bug · 🎨 miglioramento grafico/UX. A Blocchi di contenuto: tenerli in Elementi è una scelta esplicita nel… |
| **123** | 🟡 **PARZIALE** | 🤖 Io | **145** | **Roadmap pubblica professionale, sintetica e riservata — *recuperata e riconciliata il 16/8*** | Stato: 🟡 PARZIALE, candidata locale non integrata né pubblicata. Tipi: 🐛 correzione bug · 🎨 miglioramento grafico/UX. Difetto reale: la pagina pubblica presenta ancora troppo diario tecnico e informazioni interne;… |
| **124** | 🟡 **PARZIALE** | 🤖 Io | **146** | **Salvataggio affidabile e comando manuale visibile «Salva ora» — *recuperata e riconciliata il 16/8*** | Cosa manca: non è visibile, su telefono non è utilizzabile e, quando la mutazione fallisce, la navbar mostra solo «Salvataggio non riuscito» senza pulsante Salva ora/Riprova; il messaggio ricorre e va trovata la causa,… |
| **125** | 🟡 **PARZIALE** | 🤖 Io | **147** | **«2 mesi gratis» solo sul pagamento annuale — *recuperata e riconciliata il 16/8*** | Stato: 🟡 PARZIALE — correzione integrata su main al commit 732a8c66, riportata pubblicata in produzione dalla riconciliazione del 16/8; resta la verifica finale sul sito vivo. |
| **126** | 🔴 **NON INIZIATA** | 🤖 Io | **148** | **Magic Start — dal foglio bianco a una prima proposta — *recuperata e riconciliata il 16/8*** | Cosa manca: un Magic Start che da poche scelte o da un prompt propone una prima composizione già bella e modificabile a livelli, non un placeholder rasterizzato. |
| **127** | 🔴 **NON INIZIATA** | 🤖 Io | **149** | **Style/Remix — stile riusabile e remix con provenienza — *recuperata e riconciliata il 16/8*** | Cosa manca: estrarre da un progetto una definizione di stile — colori, tipografia, spaziature, trattamento immagini — e applicarla o remixarla su altri progetti, con provenienza e attribuzione visibili. |
| **128** | 🔴 **NON INIZIATA** | 🤖 Io | **150** | **Memories — raccolte di ricordi private per impostazione — *recuperata e riconciliata il 16/8*** | Cosa manca: raccolte di Memories private per impostazione predefinita, con condivisione opt-in, e un analytics che misura senza dati personali. |
| **129** | 🔴 **NON INIZIATA** | 🤖 Io | **151** | **Collaborative Book — un libro a più mani in tempo reale — *recuperata e riconciliata il 16/8*** | Cosa manca: un Collaborative Book con presenza, ruoli e permessi, e convergenza CRDT senza perdite su pagine, testo e immagini. |
| **130** | 🔴 **NON INIZIATA** | 🤖 Io | **152** | **Riflusso intelligente del formato — *recuperata e riconciliata il 16/8*** | Cosa manca: un riflusso intelligente che, cambiando formato o dimensione, ricolloca testo e blocchi rispettando gerarchia, zone ammesse, densità e limiti di testo, senza sovrapposizioni né testo tagliato. |
| **131** | 🔴 **NON INIZIATA** | 🤖 Io | **153** | **AI canvas — una tela che collabora alla composizione — *recuperata e riconciliata il 16/8*** | Cosa manca: un AI canvas dove l assistente propone, sistema e completa la composizione mantenendo livelli veri — titolo, sottotitolo, pulsante e logo non si cuociono nell immagine. |
| **132** | 🔴 **NON INIZIATA** | 🤖 Io | **154** | **Tabelle professionali — *recuperata e riconciliata il 16/8*** | Cosa manca: tabelle professionali con righe, colonne, intestazioni, unione celle, stili, allineamenti, Brand Kit e import da CSV/TSV, che restano dati modificabili nel progetto e non immagini. |
| **133** | 🔴 **NON INIZIATA** | 🤖 Io | **155** | **Strumenti creativi strutturali — *recuperata e riconciliata il 16/8*** | Cosa manca: griglie e guide, allineamenti e distribuzione intelligenti, blocchi e componenti riusabili, così la composizione è precisa e la bellezza è raggiungibile senza fatica. |
| **134** | 🔴 **NON INIZIATA** | 🤖 Io | **156** | **Traduzione completa dell'immagine — *recuperata e riconciliata il 16/8*** | Cosa manca: rilevare tutto il testo in un immagine, tradurlo conservando posizione, stile, colore e leggibilità, mostrando il testo originale e permettendo revisione; conservare nomi, numeri e negazioni. |
| **135** | 🟡 **PARZIALE** | 🤖 Io | **158** | **Convertire un video in audio — *chiesta da Marco il 16/8*** | Cosa manca perché sia davvero «convertire»: (a) ⚠️ -acodec copy (page.tsx:1685) non converte niente: cambia solo il contenitore, quindi da mp4/mov/m4v esce .m4a (AAC) e da tutto il resto .ogg — niente MP3, niente WAV,… |
| **136** | 🟡 **PARZIALE** | 🤖 Io | **159** | **Inserire un video in un progetto grafico — *chiesta da Marco il 16/8*** | La lettura che assumo, e che va confermata: il vuoto vero è (b), perché (a) è già consegnato — ma Marco non ha detto in quale superficie, e la differenza è fra «già fatto» e un lavoro grosso. |
| **137** | 🟡 **PARZIALE** | 🤖 Io | **160** | **Importare un audio — *chiesta da Marco il 16/8, e lui l'ha scritta col punto interrogativo*** | Cosa serve chiedere a Marco, prima di scrivere una riga di codice: dove — dentro lo Studio Video o anche nell'editor grafico? |

<details>
<summary><strong>Apri i dettagli completi delle 137 attività</strong></summary>

### 1 · 105 · Demo senza salvataggio, condivisione o esportazione — *chiesta da Marco l'11/8, difetto verificato; implementata e verificata in locale il 14/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il codice esiste ed e' verificato in locale (build di produzione verde, prova anonima 60/60 in una sola esecuzione). Integrata localmente su main il 14/8 con i commit 215ae927 (prerequisito TypeScript) e 84937fb0 (la voce). Restano il push coordinato, il rilascio e la verifica in produzione: fino ad allora nulla e' pubblicato.

**Confine completo:** Il confine, invariato: tutti gli strumenti creativi restano utilizzabili nella sessione, ma salvataggio, condivisione, pubblicazione ed esportazione non producono effetti e aprono la registrazione; lo stato dice «Demo — non salvata»; nessuna richiesta parte verso /api/projects/demo. Che cosa esiste ora, in locale: il divieto vive sotto le funzioni e non sopra i pulsanti — downloadFile e il ponte degli export sono gli imbuti, e ogni altra via (Anima, Blocco, codice a barre, «I miei blocchi», appunti persistenti, Ctrl+S, copia di soccorso dell'uscita) ha la sua guardia. Il server rifiuta l'id riservato demo nelle posizioni di progetto delle mutazioni, e le vetrine pubbliche non servono uno snapshot legato alla demo. «Pubblica» e «Collabora» restano visibili e portano alla registrazione: nascondere non è vietare. Come è stato misurato: build di produzione verde e una prova anonima in browser (e2e/smoke-demo-limitata.mjs, una sola esecuzione, E2E_RETRIES=0) 60 controlli su 60, uscita 0. ⚠️ Integrata localmente su main il 14/8 (215ae927 prerequisito TypeScript, 84937fb0 la voce), ma non inviata e non rilasciata: nessun deploy, nessuna verifica in produzione. ⛔ E il verde è arrivato alla terza corsa browser: le due precedenti erano rosse per difetti della sonda — l'overlay della Presentazione che la prova non chiudeva, e i pannelli a caricamento differito interrogati senza attenderli. In nessuna delle tre corse browser è stato dimostrato un difetto di runtime. Prossimo passo: push coordinato, rilascio e verifica in produzione.

---

### 2 · 106 · Proporzioni native dalla generazione all'editor — *riaperta il 13/8 dopo il collaudo vivo di Marco*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Fissare o sostituire il percorso di generazione che oggi restituisce 1024×1024; provare 1:1, 16:9, 9:16, 3:4 e 4:3 con file reali e chiudere solo quando tutti nascono nel rapporto richiesto.

**Confine completo:** La parte consegnata resta valida: il server misura i byte, rifiuta con 422 una proporzione diversa, conserva le dimensioni reali e non ritaglia né stira. Il risultato di prodotto non è chiuso: in produzione 16:9, 9:16, 3:4 e 4:3 restituiscono tutti 1024 × 1024; soltanto 1:1 riesce. Occorre fissare il fornitore/modello o scegliere un percorso compatibile che accetti davvero le dimensioni, mantenere le misure richieste come contratto lato server e provare i cinque preset con file reali. Nessun ritaglio automatico può essere spacciato per generazione nativa.

---

### 3 · 106 · Proporzioni native dalla generazione all'editor — *riaperta il 13/8 dopo il collaudo vivo di Marco*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Fissare o sostituire il percorso di generazione che oggi restituisce 1024×1024; provare 1:1, 16:9, 9:16, 3:4 e 4:3 con file reali e chiudere solo quando tutti nascono nel rapporto richiesto.

**Confine completo:** La parte consegnata resta valida: il server misura i byte, rifiuta con 422 una proporzione diversa, conserva le dimensioni reali e non ritaglia né stira. Il risultato di prodotto non è chiuso: in produzione 16:9, 9:16, 3:4 e 4:3 restituiscono tutti 1024 × 1024; soltanto 1:1 riesce. Occorre fissare il fornitore/modello o scegliere un percorso compatibile che accetti davvero le dimensioni, mantenere le misure richieste come contratto lato server e provare i cinque preset con file reali. Nessun ritaglio automatico può essere spacciato per generazione nativa.

---

### 4 · 132 · Modalità giorno/notte unica in tutto il sito — *chiesta da Marco il 13/8 dopo il collaudo di /roadmap*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Creare un provider globale Giorno/Notte/Sistema, migrare le superfici a token comuni, persistere la scelta e provare tutte le pagine chiave in entrambi i temi senza lampi o contrasti insufficienti.

**Confine completo:** Oggi l'Admin ha token chiaro/scuro propri, mentre varie superfici pubbliche e strumenti hanno fondi fissi: la scelta non attraversa l'applicazione. Il confine è un tema globale con tre scelte — Giorno, Notte, Sistema — applicato prima del primo disegno della pagina e persistito per account e, prima dell'accesso, nel browser. Marketing, /roadmap, /sign-in, Dashboard, editor, strumenti e Admin devono usare gli stessi ruoli cromatici, con contrasto verificato in entrambi i temi e nessuna pagina che torni chiara o scura da sola.

---

### 5 · 132 · Modalità giorno/notte unica in tutto il sito — *chiesta da Marco il 13/8 dopo il collaudo di /roadmap*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Creare un provider globale Giorno/Notte/Sistema, migrare le superfici a token comuni, persistere la scelta e provare tutte le pagine chiave in entrambi i temi senza lampi o contrasti insufficienti.

**Confine completo:** Oggi l'Admin ha token chiaro/scuro propri, mentre varie superfici pubbliche e strumenti hanno fondi fissi: la scelta non attraversa l'applicazione. Il confine è un tema globale con tre scelte — Giorno, Notte, Sistema — applicato prima del primo disegno della pagina e persistito per account e, prima dell'accesso, nel browser. Marketing, /roadmap, /sign-in, Dashboard, editor, strumenti e Admin devono usare gli stessi ruoli cromatici, con contrasto verificato in entrambi i temi e nessuna pagina che torni chiara o scura da sola.

---

### 6 · 133 · Limiti Free, Pro e Ultra governati dall'Admin — *chiesta da Marco il 13/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Inventariare ogni limite per piano e spostarlo in una configurazione Admin server-side versionata; collegare API, account e prezzi alla stessa fonte con validazione, audit e ripristino.

**Confine completo:** Oggi è parziale: aiMese esiste nel listino canonico con 40/400/1.500 operazioni e l'Admin vede consumo, tetto globale e interruttore di emergenza; non può cambiare le quote dei tre piani. Serve una pagina Admin → Sistema → Limiti dei piani che inventari ogni quota e frequenza — generazioni e altre operazioni AI, storage, fonti, collaboratori, pubblicazioni e limiti futuri — mostrando unità, periodo, valore effettivo, dipendenze e costo stimato. Ogni modifica è server-side, validata, programmabile, atomica, firmata dall'Admin, registrata con prima/dopo e annullabile; pagina prezzi, account, API e blocchi di quota leggono la stessa versione. Va inoltre sanata la frase «8 al minuto»: il codice applica 8 ogni 15 minuti per indirizzo. Il 16/8 la prima tranche è nel codice: QUOTE inventariato (lo leggono spazio/ai/musica/legal/prezzi), sovrascritture versionate in limiti.piani.v1 con validazione tutto-o-niente, rotta /api/admin/limiti-piani, quota AI già governata. Restano: pannello visivo, vista client, spazio, Brand Kit e musica

---

### 7 · 133 · Limiti Free, Pro e Ultra governati dall'Admin — *chiesta da Marco il 13/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Inventariare ogni limite per piano e spostarlo in una configurazione Admin server-side versionata; collegare API, account e prezzi alla stessa fonte con validazione, audit e ripristino.

**Confine completo:** Oggi è parziale: aiMese esiste nel listino canonico con 40/400/1.500 operazioni e l'Admin vede consumo, tetto globale e interruttore di emergenza; non può cambiare le quote dei tre piani. Serve una pagina Admin → Sistema → Limiti dei piani che inventari ogni quota e frequenza — generazioni e altre operazioni AI, storage, fonti, collaboratori, pubblicazioni e limiti futuri — mostrando unità, periodo, valore effettivo, dipendenze e costo stimato. Ogni modifica è server-side, validata, programmabile, atomica, firmata dall'Admin, registrata con prima/dopo e annullabile; pagina prezzi, account, API e blocchi di quota leggono la stessa versione. Va inoltre sanata la frase «8 al minuto»: il codice applica 8 ogni 15 minuti per indirizzo. Il 16/8 la prima tranche è nel codice: QUOTE inventariato (lo leggono spazio/ai/musica/legal/prezzi), sovrascritture versionate in limiti.piani.v1 con validazione tutto-o-niente, rotta /api/admin/limiti-piani, quota AI già governata. Restano: pannello visivo, vista client, spazio, Brand Kit e musica

---

### 8 · 135 · Rimuovi dalla mia raccolta, conserva nell'archivio legale — *chiesta da Marco il 13/8*

**🔴 NON INIZIATA** · **🌍 Io + esterno**

**Prossimo passo:** Costruire rimozione dalla raccolta e archivio separato con ricetta completa, cifratura, accessi motivati e scadenze; prima dell'attivazione far validare Privacy, basi giuridiche, durate e procedura autorità.

**Confine completo:** Nel generatore ogni immagine deve avere Rimuovi dalla mia raccolta con conferma e ripristino breve. Per il cliente spariscono anteprima, cronologia, ricerca, collegamenti e quota; il contenuto non viene più usato per assistenza ordinaria, Gallery, marketing o addestramento. Immaginia conserva però in un archivio separato l'originale e la ricetta completa della voce 117 — prompt, lingua, stile, proporzione, misure, tutte le opzioni, modello, fornitore, esito, persona e date — con cifratura, hash, stato ritirata_cliente, accesso nominativo motivato e log immutabile. La Privacy e l'informativa breve davanti a Genera devono spiegare in modo chiaro questa seconda conservazione, finalità, basi giuridiche, durate e diritti: non si progetta una cancellazione apparente o segreta. Allo scadere il record viene eliminato salvo legal hold specifico; una richiesta delle autorità passa dalla procedura della voce 130 e produce soltanto il sottoinsieme necessario.

---

### 9 · 134 · Collaborazione simultanea come Google Docs e Canva — *richiesta precedente di Marco, riconfermata il 13/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Prototipare due sessioni sullo stesso progetto con presenza e CRDT, confrontare trasporto gestito e VPS su costi/affidabilità, poi provare convergenza, permessi e riconnessione senza perdite.

**Confine completo:** La base asincrona è completa: C1 condivisione/ruoli, C2 commenti e approvazione, C3 versioni e ripristino. C4 deve diventare una funzione visibile e provabile: due persone autorizzate aprono lo stesso progetto e vedono presenza, avatar, cursori, selezioni, oggetti mossi e testi modificati quasi in tempo reale; riconnessione e modifiche concorrenti convergono senza sovrascrivere il lavoro, e permessi/revoca valgono subito. Prima si confrontano CRDT e servizio/trasporto gestito con l'architettura attuale; un eventuale costo o cutover richiede Marco, ma non cancella il requisito.

---

### 10 · 131 · Conservazione delle immagini generate: errore visibile, telemetria e riprova idempotente — *aperta il 13/8, uscita dalla chiusura della 106*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Il confine: distinguere «non previsto» (piano gratis, nessuna conservazione prevista) e «non autorizzato» da un errore vero; avvisare con parole chiare senza far perdere l'immagine appena consegnata; registrare l'errore…

**Confine completo:** Il salvataggio di un'immagine generata non può far fallire la consegna, e non deve: chi ha appena generato riceve comunque il suo file. Ma oggi, se non riesce, nessuno glielo dice — la risposta esce senza tenuta e l'immagine non compare fra le conservate, mentre il Pro promette «le ritrovi qui anche domani». Il confine: distinguere «non previsto» (piano gratis, nessuna conservazione prevista) e «non autorizzato» da un errore vero; avvisare con parole chiare senza far perdere l'immagine appena consegnata; registrare l'errore dove l'Admin lo veda; offrire una riprova che ripete solo il salvataggio, mai una nuova generazione e mai un nuovo addebito; e non allargare la conservazione del prompt oltre quello che già si tiene.

---

### 11 · 157 · Solo il superuser entra nel pannello /Admin — *chiesta da Marco il 16/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Parole di Marco: «Solo il super user deve avere accesso al pannello di controllo /Admin».

**Confine completo:** Parole di Marco: «Solo il super user deve avere accesso al pannello di controllo /Admin». Stato: 🔴 APERTA — e ⚠️ CAMBIA il comportamento di oggi, non lo completa. Misurato il 16/8, leggendo il codice. I ruoli sono tre e il commento in cima a src/app/api/[[...route]]/admin.ts:1-15 lo dichiara: user, admin (vede il pannello), superuser (vede il pannello e cambia i ruoli). La guardia che apre è allowAdminRead (src/lib/server/admin-auth.ts:52-55): passa con admin, con superuser e con la chiave ADMIN_SETUP_KEY (admin-auth.ts:20-24). Contate: 37 punti d'accesso sotto quella guardia contro 44 già riservati al solo superuser (allowAdminSuper, admin-auth.ts:57-60). Che cosa vede oggi un admin, in concreto: l'elenco utenti con le email, fino a 500 righe (admin.ts:796-800) e il contenuto di qualunque progetto (admin.ts:414-420), oltre a statistiche (:361), abbonamenti (:372), attività (:401), analitica (:445), segnalazioni (:483), ticket (:517), pagine del sito (:973) e coda delle proposte (:949). La PAGINA non ha una guardia propria: src/app/admin/layout.tsx non chiama auth() e non fa nessun redirect, e src/middleware.ts:19-23 dichiara nel proprio commento di non farne — quindi /admin si carica per chiunque, e un anonimo trova il modulo della chiave (src/app/admin/page.tsx:335-380). Il cancello vero sta nei dati: la sessione si prova a src/app/admin/page.tsx:195-204, e chi è admin o superuser entra senza chiave. Che cosa cambierebbe, superficie per superficie: (a) le 37 guardie allow diventano superuser, e con esse spariscono per l'admin elenco utenti, anteprime dei progetti, statistiche, abbonamenti, segnalazioni, ticket, pagine e proposte; (b) la voce di menu «Pannello di controllo» non deve più comparire all'admin (src/features/auth/components/user-button.tsx:49-50, chiave dash.adminPanel, src/lib/i18n/it.ts:922); (c) /api/admin/me (admin.ts:202-206) è ciò che quel menu legge, quindi decide anche lui e va cambiato insieme; (d) POST /set-role (admin.ts:695-706) e l'approvazione delle proposte (admin.ts:954-961) sono già solo superuser e non cambiano; (e) GET /claim-superuser (admin.ts:250-251) è invece aperta al livello admin, e senza SUPERUSER_EMAIL configurata promuove l'admin richiedente finché nessun superuser esiste (admin.ts:271-278): è la porta che va chiusa per prima; (f) src/app/api/storage-status/route.ts:32 ripete la stessa coppia di ruoli fuori da admin-auth.ts e va allineata a mano, altrimenti resta aperta in silenzio; (g) la chiave ADMIN_SETUP_KEY resta la terza via d'ingresso, ed è quella che tiene in piedi il primo avvio a database vuoto (nessun superuser esiste ancora). ⚠️ Non è una falla viva, e va detto perché non si confonda l'urgenza: nessuno diventa admin da solo — set-role è superuser (admin.ts:704), approvare una proposta è superuser (admin.ts:960) e AZIONI_PER_TIPO esclude apposta superuser dalle azioni proponibili (src/lib/server/proposte.ts:89-95). L'esposizione riguarda gli account che Marco stesso ha promosso: è privilegio in più, non una scala aperta. Da chiedere a Marco — non lo decido io: il ruolo admin sparisce del tutto, o resta come ruolo senza pannello? E la chiave d'avvio resta una via d'ingresso al pannello, o solo alla migrazione? Criteri per dirla chiusa: un account admin che apre /admin non vede nessun dato e lo capisce dal messaggio; le 37 rotte rispondono 401 a un admin; la voce di menu non compare; claim-superuser non è più raggiungibile da un admin; una prova in browser che entra come admin, come superuser e da anonimo e verifica i tre esiti distinti (non un 401 solo, che uscirebbe uguale per motivi diversi); il primo avvio con la chiave a database vuoto continua a funzionare. Non verificato: niente di tutto questo è stato provato contro il database vero — da questo clone DATABASE_URL non punta a Neon, quindi il ruolo di un utente qui non si può leggere.

---

### 12 · 107 · Prompt italiani ottimizzati prima della generazione — *chiesta da Marco l'11/8, assenza verificata*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Aggiungere sul server una traduzione/ottimizzazione visiva italiano→inglese che conserva nomi, numeri, colori e negazioni; mostrare il prompt interpretato e usare l'originale se il passaggio fallisce.

**Confine completo:** buildImagePrompt pulisce gli spazi e aggiunge soltanto lo stile inglese; il testo italiano arriva invariato a FLUX. Serve un passaggio server che conserva l'originale e produce un inglese visivo conciso, preservando nomi, numeri, colori, termini culturali, testo fra virgolette e negazioni. Il prompt interpretato si vede e si modifica; l'ottimizzazione si disattiva; un timeout usa l'originale; la preparazione non consuma una seconda quota. Prima tranche online dal 16/8: su /genera-immagini il pulsante «Come lo legge l'AI (in inglese)» mostra la preparazione con l'originale intatto, i numeri verificati e il ripiego dichiarato; OpenRouter estratto in un modulo solo. Resta: l'anteprima nella barra AI dell'editor (rinviate finché il cantiere editor di #143 è aperto) e la verifica con la chiave vera

---

### 13 · 109 · Salvataggio visibile su Google Drive — *chiesto da Marco l'11/8, non esiste ancora*

**🔴 NON INIZIATA** · **🌍 Io + esterno**

**Prossimo passo:** Progettare consenso Drive separato, cartella scelta e permesso minimo; salvare progetto modificabile e anteprima aggiornando lo stesso file. Verificare prima limiti e revisione OAuth di Google.

**Confine completo:** L'accesso con Google è presente, il salvataggio nel Drive personale no. I documenti citano Drive soltanto come backup cifrato dell'infrastruttura. Prima versione: consenso separato dal login, permesso limitato ai file creati o scelti, cartella visibile scelta dall'utente, copia modificabile più anteprima, identificativo ricordato per aggiornare lo stesso file, token cifrato e revocabile. Immaginia resta la fonte principale e Drive una copia unidirezionale.

---

### 14 · X02 · Dati societari e revisione legale prima del primo incasso

**⛔ BLOCCATA** · **🌍 Marco + legale italiano**

**Prossimo passo:** Completare nei Termini Registro Imprese, capitale sociale e dati obbligatori; far rivedere Termini, Privacy, recesso/rimborsi e funzioni sociali/premi da un professionista. Il codice e la ricerca li preparo io; identità…

**Dove e tempo:** Documenti societari di Marco + avvocato italiano · 2–5 giorni lavorativi esterni

**Confine completo:** Completare nei Termini Registro Imprese, capitale sociale e dati obbligatori; far rivedere Termini, Privacy, recesso/rimborsi e funzioni sociali/premi da un professionista. Il codice e la ricerca li preparo io; identità e parere non posso inventarli.

---

### 15 · 110 · Qualità verificabile del preset Render 3D — *verifica chiesta da Marco l'11/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Costruire una raccolta fissa di scene e un confronto su geometria, materiali, luce, fedeltà e proporzioni, così ogni cambio di modello rende visibile un peggioramento.

**Confine completo:** Il guasto non è riprodotto: la prova viva ha dato un render coerente, con geometria leggibile, materiali, luce morbida e profondità, in 1216 × 688. Il suggerimento corrente è generico e il modello veloce può variare. Il confine: raccolta fissa di oggetti, personaggi, prodotti, interni ed esterni; stile più preciso ma subordinato al prompt; controllo di geometria, materiali, luce, fedeltà e proporzioni; nessun cambio di modello se peggiora la raccolta.

---

### 16 · X03 · Autorizzare e collaudare le vendite Pro, senza aprire Ultra

**⛔ BLOCCATA** · **🤝 Marco + io**

**Prossimo passo:** Dopo X02 Marco autorizza un collaudo controllato. Oggi /prezzi dichiara correttamente «non si può comprare nulla» e mostra «Entra nella beta»: la migrazione non doveva cambiare quella pagina. Per il collaudo io abilito…

**Dove e tempo:** Revisione legale X02 + decisione di Marco + [www.immaginia.com/prezzi](https://www.immaginia.com/prezzi) · 20 minuti insieme

**Confine completo:** Dopo X02 Marco autorizza un collaudo controllato. Oggi /prezzi dichiara correttamente «non si può comprare nulla» e mostra «Entra nella beta»: la migrazione non doveva cambiare quella pagina. Per il collaudo io abilito soltanto il percorso concordato; Marco autorizza un acquisto reale con carta e account di prova separato; io verifico Stripe, diritto Pro, fattura, rinnovo e recesso. Nessun acquisto è stato eseguito in questa verifica. L'apertura pubblica richiede un secondo sì esplicito.

---

### 17 · 136 · Immaginia PhotoBook: da fotografie a un libro già bello — *chiesta direttamente da Marco il 13/8; prima fase dell'audit completata*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Completare il prototipo del core PhotoBook e della prima proposta intelligente: import robusto, curation, famiglie estetiche, geometria unica editor/PDF e prova di stampa. Non introdurre un secondo canvas o renderer senza una misura che lo giustifichi.

**Confine completo:** Il confine non è “un editor di pagine”. Dopo l'upload, la prima esperienza deve essere una proposta già bella: selezione e controllo qualità, quasi-duplicati, sequenza narrativa, varietà, crop e ritmo; poi personalizzazione. Famiglie estetiche vere: Minimal, Editorial, Wedding, Travel, Family, Baby, Luxury, Portfolio, Scrapbook e Polaroid. Copertina, dorso, retro, spread, bleed, safe area, gutter, DPI e PDF devono condividere la stessa geometria fra schermo e stampa. Photo-Book-Binder è MIT ma, allo stato attuale, è un prototipo monolitico senza test e con auto-fill sequenziale, solo A6, memoria/data URL fragili ed export raster non sufficiente per promettere prestampa professionale: non si integra intero. Si studiano imposizione, crop, doppie pagine e cache, poi si riscrivono soltanto le logiche che superano invarianti e prove di stampa. GraphicMeat/PhotoBooks è “all rights reserved”: riferimento di comportamento, zero codice. React/Fabric e jsPDF sono il punto di partenza perché già presenti; Konva, pdf-lib o un renderer server entrano solo se un prototipo misurato dimostra un vantaggio. Audit e piano: docs/AUDIT-PHOTOBOOK.md. La funzione resta parziale finché una persona comune non ottiene senza istruzioni una prima proposta professionale e tutti i dodici controlli estetici/UX non sono verdi.

---

### 18 · 137 · Versione online e data dell'ultimo aggiornamento nel pannello Admin e nel footer — *chiesta da Marco il 14/8 durante l'audit della pubblicazione*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Definire una ricevuta canonica dell'ultimo deploy riuscito e far leggere la stessa sorgente ad Admin e footer; distinguere sempre versione online e checkout in preparazione, con prove su successo, fallimento e commit locale avanti.

**Confine completo:** Nel riquadro Pubblicazione da Linux compaiono tre fatti distinti: Versione online, con numero di versione e commit breve effettivamente distribuito; Ultimo aggiornamento, con data e ora dell'ultimo deploy riuscito; Versione in preparazione, soltanto quando il checkout Linux contiene commit o modifiche non ancora pubblicati. La sorgente canonica è una ricevuta scritta dal flusso ufficiale soltanto dopo il successo reale del deploy e contenente almeno versione vAAAA.MM.GG.N, commit completo, data/ora, identificativo e URL del deployment. Un tentativo fallito non aggiorna la ricevuta e non consuma il numero. Admin e footer leggono la stessa sorgente; il footer mostra una riga compatta come «Immaginia v2026.08.14.1 · aggiornata il 14/08/2026 alle 11:30». Il commit locale può essere mostrato esclusivamente come in preparazione, mai sotto l'etichetta online. Prove: checkout uguale al deploy (nessuna preparazione), checkout avanti (preparazione visibile), deploy fallito (online invariato), deploy riuscito (numero/data/commit aggiornati insieme), rendering Admin e footer sulla stessa ricevuta. Online dal 16/8: la build porta con sé commit e istante di costruzione, il footer serve «Immaginia v2026.08.16 · aggiornata il 16/08/2026 alle …» (verificato sul vivo con curl) e il pannello ha le tre card. Un build fallito non produce deployment, quindi non può avanzare la ricevuta. Resta: gli occhi di Marco sulla card Admin dopo l'accesso, e la nota che l'ora è quella della costruzione

---

### 19 · 138 · Libreria creativa unificata e piacevole — *chiesta da Marco il 14/8 dopo il confronto diretto con HyCanvas e Presenton*

**🔵 IN LAVORAZIONE** · **🤖 Io**

**Prossimo passo:** Completare foglio vuoto guidato, ricerca trasversale, preferiti/recenti comuni, upload font sicuro e catalogo template/layout. Sono già verdi localmente 8 mosaici, quantità vere, 9 grafici, icone animate e 12 coppie tipografiche.

**Confine completo:** Non parte da zero. Immaginia possiede 12.294 icone vettoriali ricercabili, 100 sticker, cornici fotografiche con riempimento e ritaglio, 8 mosaici, tabelle, nove grafici, QR e barcode, 10 stili di testo, 155 famiglie font curate, 14 template incorporati e presentazioni AI modificabili. Il difetto misurato è che queste capacità vivono in pannelli, categorie e preferenze diverse: una persona vede un foglio bianco e non capisce cosa possiede. Il confine è un ingresso editoriale unico e gradevole: partenze sul foglio vuoto; categorie visive con quantità e anteprime; ricerca trasversale; recenti e preferiti; accesso diretto a mosaici, dati/codici e icone; caricamento differito che non gonfia il primo pacchetto; tastiera, lettore di schermo e telefono. Prove di prodotto: una persona deve raggiungere in massimo due gesti template, mosaico, icona, grafico/tabella, QR e presentazione AI; chiude un pannello senza perdere il lavoro; nessuna categoria vuota o pulsante senza nome. Tranche verificate localmente: «Mosaici e griglie» apre gli 8 layout dal centro di Elementi; categorie e grafici dichiarano l'ampiezza reale; i 9 grafici e le icone animate restano vettoriali; Testo mostra 12 coppie curate costruite con i 155 font già ospitati. Ogni coppia crea due Textbox distinti, con font, posizione, identità, ruolo e provenienza serializzati: titolo e corpo si riscrivono e si spostano separatamente. La smoke ha inserito Editorial, verificato Playfair Display + Source Serif 4, due posizioni e nessuna rasterizzazione. Restano foglio vuoto guidato, ricerca trasversale, recenti/preferiti comuni, accessi diretti alle altre famiglie, upload font con licenza/salvataggio sicuri e il catalogo template/layout molto più ricco.

---

### 20 · 139 · Dati visuali completi e modificabili — *chiesta da Marco il 14/8; prima tranche verificata localmente*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Aprire un grafico già inserito e modificarne dati, assi, legenda, etichette, palette/Brand Kit e riepilogo accessibile; poi provare riapertura, undo ed export. I 9 tipi e l'import testo/CSV/TSV/JSON sono già verdi localmente.

**Confine completo:** ChartType copre ora nove famiglie: barre, raggruppate, impilate, linea, area, torta, ciambella, dispersione e radar. Testo semplice, serie separate da  | , CSV, TSV e JSON entrano nella stessa fonte; chartType e chartData viaggiano nel JSON del progetto. Il browser ha costruito tutti i nove grafici come gruppi da 9–18 livelli vettoriali, zero immagini, con due serie CSV conservate. Resta aperta: selezionare un grafico già inserito e modificarne dati, assi, legenda, etichette, colori/Brand Kit e testo accessibile; invalidi con riga/colonna; prove di riapertura, undo e tutti gli export. QR e barcode esistenti restano una capacità già consegnata.

---

### 21 · X05 · Ripulire GitHub usando lo stato vivo, non i numeri del 4 agosto

**🟡 PARZIALE** · **🤝 Marco + io**

**Prossimo passo:** Io preparo il verdetto finale; Marco decide i gesti pubblici. Stato misurato il 12/8: 6 rami di lavoro oltre main/staging, PR bozze #18 e #7, issue aperte #4, #5, #6, #9; la #3 è già chiusa.

**Dove e tempo:** [Rami](https://github.com/MarcoDeliaBot/immaginia/branches) · [PR](https://github.com/MarcoDeliaBot/immaginia/pulls) · [Issue](https://github.com/MarcoDeliaBot/immaginia/issues) · 15–30 minuti

**Confine completo:** Io preparo il verdetto finale; Marco decide i gesti pubblici. Stato misurato il 12/8: 6 rami di lavoro oltre main/staging, PR bozze #18 e #7, issue aperte #4, #5, #6, #9; la #3 è già chiusa.

---

### 22 · 140 · Icone e adesivi animati con provenienza — *chiesta da Marco il 14/8; prima tranche verificata localmente*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Ampliare i preset già verdi con adesivi animati a provenienza verificata, preferiti, velocità, riduci movimento, fallback statico e una matrice chiara degli export. Le 12.294 icone MIT sono già animabili come SVG senza duplicare il catalogo.

**Confine completo:** Primo blocco consegnato senza importare un catalogo concorrente: le 12.294 icone MIT già presenti possono nascere Ferme, Pulsa, Fluttua o Oscilla dalla stessa libreria. Restano gruppi SVG vettoriali e colorabili; prima di object:added ricevono un objectId e il modello temporale anim, quindi il primo autosalvataggio, undo e JSON del progetto conservano già ingresso, uscita e ciclo. La smoke ha selezionato Pulsa, inserito un risultato della ricerca differita, verificato gruppo/provenienza MIT, serializzazione e variazione reale della scala durante l'anteprima; tutti i controlli storici su colore, telefono e caricamento pigro restano verdi. Il motore esistente esporta animazioni in video/GIF, ma la voce resta parziale: servono collezioni di adesivi animati con licenza/provenienza leggibile, recenti/preferiti comuni, velocità, rispetto di «riduci movimento», fallback statico e una matrice esplicita che dica prima quali export mantengono il movimento. Formati esterni entrano solo dopo verifica commerciale; nessun pacchetto, asset o template HyCanvas viene copiato.

---

### 23 · 141 · Template Studio e presentazioni ricche, senza pagine bianche — *chiesta da Marco il 14/8; Presenton usato come benchmark funzionale*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Costruire il Template Studio e portare il catalogo per tappe ad almeno 60 layout e 200 template modificabili, con categorie, densità, limiti di contenuto, Brand Kit e prove sui casi estremi.

**Confine completo:** Base reale: 14 template incorporati, presentazioni AI con 3 stili e 7 tipi di slide, più Brand Kit, pagine multiple e PPTX. Divario reale: catalogo piccolo, pochi layout riutilizzabili, ricerca/categorie deboli e nessun percorso per trasformare un buon layout in una famiglia controllata. Prima soglia: almeno 60 layout professionali e 200 template realmente modificabili, distribuiti fra social, presentazioni, marketing, eventi, istruzione, stampa e personale; quantità da fonte canonica, non scritte a mano. Ogni layout dichiara zone, contenuti ammessi, densità bassa/media/alta, limiti di testo, immagini e accessibilità; le prove riempiono i casi estremi per impedire sovrapposizioni e testo tagliato. Upload/import PPTX→layout si coordina con la voce 115; generazione continua con la 33; qualità con la 15 e Community con la 125. Presenton è Apache-2.0 ma non si importano automaticamente i suoi template: si implementa una grammatica nostra, con provenienza e revisione editoriale.

---

### 24 · 33 · 🟡 «E ne nascono ogni giorno»: la frase resta, e diventa vera con n8n — *trovata il 4/8 · decisa da Marco lo stesso giorno · avanzata l'8/8*

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** Attivare davvero la Template Factory sul nostro n8n, programmarla e misurare che pubblichi nuovi modelli con continuità; la promessa «ogni giorno» si chiude solo con corse reali.

**Confine completo:** ✅ AVANZATA l'8/8, e la misura è cambiata: i modelli incorporati sono passati da 10 a 14, e l'ultimo non è più del 17 luglio — erano ventidue giorni che non ne nasceva nessuno. I quattro nuovi (Saldi, Festival, Citazione, Menu ristorante) sono stati costruiti dentro l'editor vero, come i dieci di prima e non scrivendo il JSON a mano: un JSON scritto a mano ha coordinate che nessuno ha mai visto rendere. Usano gli effetti della voce 62 — ombra a blocco, testo ad arco, texture dentro le lettere, estrusione 3D — quindi il catalogo mostra anche che cosa sa fare l'editor invece di limitarsi a riempirsi. ⚠️ Verificato che si aprano: tutti e quattro caricati col percorso vero (loadJson), effetti conservati, zero errori di pagina — un modello che non si apre è peggio di un modello che non c'è, perché la scheda promette e il clic rompe. ⚠️ E una trappola della miniatura, misurata guardando il primo PNG: il ritaglio va fatto con lo zoom azzerato, o toDataURL taglia altrove e la miniatura esce con mezzo foglio. ⚠️ La voce NON si chiude: quattro modelli in un giorno non sono «ogni giorno». Ciò che la chiude resta la fabbrica n8n (voce 9), che gira sulla macchina di Marco. | ⚠️ La frase NON si tocca, ed è una decisione di Marco: «quando attiveremo n8n saranno decine al giorno». Cambia quindi la natura della voce: non è più «correggi un testo», è «fai quello che il testo promette» — e diventa un pezzo della voce 9 (workflow n8n), non un lavoro suo. Fino ad allora resta un debito dichiarato: la misura del 4/8 è che i modelli incorporati sono 10 e l'ultimo è del 17 luglio. ⚠️ Chi riprende non riapra la discussione sul testo: è già stata fatta. Il lavoro è la fabbrica dei modelli, e la PR #8 ne ha uno pronto e mai unito. *(Il testo che segue è la descrizione originale del difetto, tenuta perché la misura serve.)*

---

### 25 · 53 · Dossier sul marchio «Immaginia» — *chiesta da Marco il 5/8*

**🟡 PARZIALE** · **🌍 Io + esterno**

**Prossimo passo:** Completare ricerca di anteriorità, classi e rischi del marchio; preparare costi e raccomandazione. Deposito e parere finale restano a Marco e a un professionista.

**Confine completo:** ⚠️ Questa voce è la RICERCA, non il deposito: depositare è una spesa e una firma, e sta nella lista «serve Marco». Che cosa consegno: (a) l'elenco dei marchi identici e simili — la sonda giusta è il nome e la radice «immagin-», perché la somiglianza si valuta anche foneticamente e in italiano «immagine» è una parola comune, il che è il rischio principale: un marchio troppo descrittivo del prodotto è debole o rifiutato proprio nelle classi che servono; (b) le classi di Nizza con il perché di ognuna — la 9 (software), la 42 (SaaS), la 35 (pubblicità e servizi commerciali) e la 41 se conta la parte formativa; (c) i territori — UE (EUIPO, un deposito per ventisette paesi) contro il solo IT, con costo indicativo e differenza pratica; (d) le date che contano, cioè il periodo di opposizione e i cinque anni entro cui il marchio va usato o decade. ⛔ Quello che NON faccio, e non è una formalità: una ricerca di anteriorità fatta da me non è un parere di libertà d'uso. Una banca dati dice se un marchio *esiste*, non se il nostro *confliggerebbe* — quel giudizio è di un consulente in proprietà industriale. Il dossier serve a farlo costare poco e a farlo bene, non a sostituirlo. Fuori dalla pagina pubblica: dire che si sta valutando equivale a dire che oggi non è registrato, e in UE vale il primo che deposita.

---

### 26 · 54 · Dominio breve alternativo — *chiesta da Marco il 5/8* · ⚠️ misurato: la richiesta letterale è impossibile

**⛔ BLOCCATA** · **🤝 Io + Marco**

**Prossimo passo:** Marco sceglie se vuole davvero il dominio .ai dopo disponibilità e costo; io configuro il collegamento soltanto dopo acquisto.

**Confine completo:** ⛔ Il dominio di primo livello chiesto da Marco NON ESISTE. Misurato e non dedotto: una richiesta NS per quel TLD ai server radice (via 8.8.8.8) torna NXDOMAIN, mentre la stessa richiesta per ai. restituisce i server di nic.ai. Non è un codice di paese ISO 3166-1 assegnato e non è delegato nella radice, quindi non esiste nessun registro a cui chiederlo: non c'è niente da verificare né da comprare. Chiederlo a un rivenditore darebbe «non disponibile», che è la risposta giusta per il motivo sbagliato. Che cosa resta da decidere, e questo è tuo: se prendere l'unica cosa vicina che esiste davvero, cioè lo stesso nome sotto .ai (Anguilla), il TLD che il settore usa come gioco di parole. ⚠️ Due cose prima di spendere: il .ai costa molto più di un .com (decine di euro l'anno, registrazione minima biennale) e non ha valore SEO — servirebbe come redirect verso www.immaginia.com e come difesa del nome, non come casa del prodotto. ⚠️ L'assenza di DNS non è la prova che un dominio sia libero: uno registrato e mai configurato si presenta identico. La verifica vera è un whois sul registro. Fuori dalla pagina pubblica, e il nome non si scrive in nessun file: sta nella richiesta di Marco del 5/8.

---

### 27 · 78 · Collocamento sul mercato: come ci facciamo conoscere — *chiesta da Marco il 6/8, misurata il 7/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Chiudere il posizionamento scegliendo pubblico prioritario, problema ricorrente, messaggio, canali e prova di domanda; poi misurare una campagna piccola prima di spendere davvero.

**Confine completo:** ⚠️ Misurato il 7/8: abbiamo 77 pagine pubbliche, Canva ne ha 103.797 (3.926 solo in italiano) e Kittl 683. Sul volume non si vince. Ma nessuno dei concorrenti e' partito dalla SEO — Canva parti' da blogger identificati, Kittl dai clienti di un negozio di font, Photopea da commenti scritti a mano per cinque anni. La domanda giusta non e' «quali pagine scriviamo», e' chi in Italia deve fare grafiche ogni settimana e oggi non ha uno strumento

---

### 28 · 32 · 🟡 Spezzare src/lib/i18n/en.ts — *aperta il 3/8, avanzata molto il 7/8, non chiusa*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Non è più il tappo, ma non è chiusa. Il 7/8 sono usciti sei gruppi — accesso, account, social, dashboard, collaborazione, bacheche: 295 chiavi. en.ts da 99.608 a 79.342 byte, e lo scarica *ogni* pagina, non solo…

**Confine completo:** Non è più il tappo, ma non è chiusa. Il 7/8 sono usciti sei gruppi — accesso, account, social, dashboard, collaborazione, bacheche: 295 chiavi. en.ts da 99.608 a 79.342 byte, e lo scarica *ogni* pagina, non solo l'editor: è il fallback sincrono, quindi il risparmio lo incassano anche home, prezzi e blog. Il pacchetto iniziale dell'editor da 418.996 a 408.163, e il tetto è sceso due volte senza essere mai alzato: da 423.500 a 410.500. Era il criterio scritto qui: «la prova non è compila, è che il numero scenda e che il tetto scenda con lui». Restano 37.891 byte in gruppi che l'editor non usa, ma è una coda lunga: il più grosso è quest (3.921 B, intrecciato con gli attestati pubblici), gli altri ~70 sono piccoli. Tutto il resto (bc, props, hero, navbar, ai, diagram) è roba dell'editor e non si sposta. ⚠️ Qui c'era una pista, ed era FALSA: ritirata il 7/8 sera (dettaglio nella riga lunga). L'editor non si porta dietro la dashboard. Inseguendola però è saltato fuori che il budget saltava il chunk della pagina editor e che la dashboard pesa 365 KB più dell'editor: voce 82

---

### 29 · 82 · 🟡 La dashboard pesa il doppio dell'editor — *trovata il 7/8 inseguendo una pista falsa, primo colpo dato la sera stessa*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Primo colpo dato, e vale per tutto il sito. Misurato: en.ts — il dizionario che l'editor non scarica e le altre pagine sì — conteneva 860 chiavi che solo l'editor cita (barcode, maschere, timbro, diagrammi, filigrana,…

**Confine completo:** Primo colpo dato, e vale per tutto il sito. Misurato: en.ts — il dizionario che l'editor non scarica e le altre pagine sì — conteneva 860 chiavi che solo l'editor cita (barcode, maschere, timbro, diagrammi, filigrana, penna, livelli…). Uscite in en-editor.ts, registrate dalla radice dell'editor che arriva già differita. Risultato dal browser: /dashboard da 837 a 798 kB, la home da 709 a 670, /gallery da 744 a 705 — ~39 kB in meno su ogni pagina; l'editor paga 3 kB. ✅ 8/8 sera — altri 40.025 byte, e un difetto vero trovato per strada. 747.545 → 707.520, tre mosse pesate una per una: (1) date-fns fuori (−16.135) — e portava con sé un difetto che nessuno aveva segnalato: caricava una lingua sola, quindi trentuno lingue su trentadue leggevano le date in inglese in mezzo a un'interfaccia tradotta. Adesso lo fa Intl.RelativeTimeFormat, che sta già nel browser e le conosce tutte; (2) Quest e Controllo qualità caricati dopo (−15.773) — sono l'ultima riga della pagina, dove Marco stesso li ha messi. ⚠️ La nota di ieri qui sotto era sbagliata: diceva +1.745 byte. Rimisurata con ssr:false: −15.773; (3) il menu dei formati social caricato al clic (−8.168) — la sua prima riga è if (!open) return null. Costo dichiarato: gli import differiti allargano il runtime di webpack di ~122 byte su ogni rotta, editor compreso, e il tetto dell'editor non è stato alzato. Il codice proprio della Dashboard (351.944) è ora più leggero del pavimento condiviso (355.576)

---

### 30 · 63 · Core Web Vitals veri del sito vivo — *chiesta da Marco il 25/7 insieme all'audit SEO, ritrovata il 6/8 rileggendo due mesi di conversazioni*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Misurare PageSpeed Insights e dati CrUX del sito vivo su telefono e desktop, salvare la base e trasformare i peggiori scarti in interventi verificabili.

**Confine completo:** ⚠️ E' una voce che non avrebbe dovuto servire. Il 25/7 Marco chiese «audit SEO completo del sito live — title e description unici, JSON-LD, OpenGraph, gerarchia dei titoli, Core Web Vitals reali». Le prime quattro sono state consegnate; questa non e' stata ne' fatta ne' messa in coda. In tutto il repo l'unica occorrenza e' "extends": "next/core-web-vitals" in .eslintrc.json, che e' un preset di lint e non misura niente: nessuna dipendenza web-vitals, nessun aggancio a CrUX o PageSpeed, e scripts/seo-audit.mjs non tocca le prestazioni. Perche' conta: LCP, INP e CLS sono l'unico fattore di posizionamento che Google dichiara apertamente, e sono ciò che nessun cancello nostro puo' vedere — test:budgets pesa il pacchetto, non l'esperienza di chi apre il sito con un telefono su rete lenta. Il confine da non fingere consegnato: tre numeri misurati sulle pagine vere in produzione, con una soglia che diventa rossa quando peggiorano — non un punteggio Lighthouse preso una volta e incollato in un documento.

---

### 31 · 79 · Il cestino si svuota da solo dopo 60 giorni 🔶 — *chiesta da Marco il 7/8 · codice completo il 7/8. Mai visto cancellare una riga vera.*

**⛔ BLOCCATA** · **🤝 Io + Marco**

**Prossimo passo:** Perche' resta aperta, e adesso e' UNA COSA SOLA: questo codice non ha mai cancellato una riga vera.

**Confine completo:** ✅ Fatto: la regola pura in lib/cestino.ts (9 unitarie, collaudate), il conto alla rovescia sulla scheda dentro il cestino, la riga nei termini, l'anteprima che conta senza toccare (cestino-analisi.ts + pannello in /admin), la cancellazione vera (cestino-pota.ts, rotta POST /api/admin/cestino-pota, pulsante «Elimina definitivamente») e l'automatismo: corsa notturna vercel.json → /api/cron/cestino, piu' una pulizia dei propri scaduti quando qualcuno butta qualcosa. 13 unitarie sulle invarianti + 7 controlli in browser, tutti collaudati rompendo il codice. ⚠️ La cosa meno ovvia, ed e' quella che conta: il conto NON parte da quando hai buttato il progetto, parte da quando l'avviso e' andato online — altrimenti il giorno dell'accensione sparirebbe di colpo tutto cio' che sta in cestino da oltre due mesi, cioe' la punizione piu' dura proprio per chi ha buttato le cose prima che la regola esistesse. Conseguenza dichiarata: nessun progetto puo' sparire prima del 6 ottobre 2026. ⛔ Perche' resta aperta, e adesso e' UNA COSA SOLA: questo codice non ha mai cancellato una riga vera. Non per pigrizia — per costruzione: la condizione di scadenza rende impossibile trovare un progetto scaduto prima del 6 ottobre, quindi la prova a fuoco non e' rimandabile a domani, e' rimandata *dalla regola stessa*. Le 13 unitarie guardano il testo del sorgente (ordine delle DELETE, liste di tabelle che coincidono, chiave della corsa notturna): prendono il riordino distratto, non un errore di SQL. ⚠️ Il confine che resta: far sparire un progetto scaduto per intero su dati veri, e guardarlo succedere. 8/8 — il blocco NON era quello che questa riga diceva da giorni. Diceva «serve il ramo di prova su Neon, aiuto esterno: Marco»: aprendo la console si scopre che un ramo staging c'era gia', fatto da lui il 6/8. Ne ho creato uno dedicato e usa-e-getta, prova-cestino (copia di production, si autodistrugge il 15/8), per non disturbare staging. Quello che manca davvero e' una riga in .env.local: quel file contiene solo AUTH_SECRET, AUTH_TRUST_HOST e NEXTAUTH_URL, nessun DATABASE_URL — ecco perche' da questa macchina non gira nessuna verifica su dati veri. E' una password, quindi la mette Marco: istruzioni in [docs/COSE-DI-MARCO.md](docs/COSE-DI-MARCO.md). ⛔ E c'e' un pericolo trovato lo stesso giorno, che vale piu' del ramo: il database si ramifica, il magazzino dei file no. Il bucket e' uno solo, condiviso con la produzione, e la cancellazione toglie anche i file — quindi una prova col database finto e lo storage vero cancellerebbe file veri di persone vere, per sempre. ⛔ LA VECCHIA PROCEDURA E' STATA TOLTA DA QUI IL 10/8, E NON VA RIMESSA. Diceva: «la prova si fa senza nessuna variabile STORAGE_*, perche' senza, il codice usa un magazzino finto il cui delete() non fa niente». Era pericolosa, ed e' scritta qui solo perche' chi la ritrova in una conversazione vecchia sappia che e' stata ritirata. ⛔ NESSUNA PROVA DISTRUTTIVA SENZA UN BUCKET O UN PREFISSO R2 DAVVERO ISOLATO. ⛔ E IL MOTIVO E' UN DIFETTO CHE QUELLA PROCEDURA SFRUTTAVA. Quel delete() che «non fa niente» riusciva, e la potatura ne concludeva che il file era stato tolto: cancellava le righe di user_file, faceva scendere i contatori e portava via la riga del progetto — mentre gli oggetti erano ancora su R2, adesso pagati e senza piu' nessuna traccia. Cioe' la prova avrebbe toccato user_file sul serio, al contrario di quanto questa riga dichiarava. E non serviva una prova per innescarlo: basta che una delle cinque variabili STORAGE_* si svuoti su Vercel (rotazione delle chiavi, un refuso), ed e' gia' successo il 28/7 con STORAGE_PUBLIC_URL. Dal 10/8 un magazzino non configurato ferma le operazioni distruttive invece di lasciarle passare in silenzio: il progetto resta scaduto e la corsa dopo riprova. Quindi la prova a fuoco va ripensata, ed e' un lavoro nuovo, non questo: serve un bucket di prova vero (o un prefisso separato), non l'assenza di configurazione. ✅ E il gesto che questa riga dava per mancante — CRON_SECRET su Vercel — e' stato fatto l'8/8. La corsa notturna sceglie di fallire chiusa (la rotta e' raggiungibile da Internet e distrugge dati), quindi la si misura dal codice di rifiuto e non dal pannello: l'8/8 alle 23:48 /api/cron/cestino risponde 401, cioe' «chiave presente, e la chiamata senza chiave rifiutata», dove il 7/8 rispondeva 503, cioe' «nessuna chiave configurata». ⚠️ Fino al 6 ottobre 2026 quella corsa trovera' zero progetti scaduti per costruzione, e lo registrera' comunque ogni notte: un registro vuoto qui non e' un guasto.

---

### 32 · X11 · Consegnare il PNG originale del mockup per il confronto pixel

**⛔ BLOCCATA** · **🤝 Marco + io**

**Prossimo passo:** Marco allega o copia nel workspace il file originale; io eseguo il confronto visivo e sistemo gli scarti. Un'immagine vista soltanto in una vecchia conversazione non è un file riproducibile.

**Dove e tempo:** Allegato nella task o file nel workspace · 1 minuto di Marco

**Confine completo:** Marco allega o copia nel workspace il file originale; io eseguo il confronto visivo e sistemo gli scarti. Un'immagine vista soltanto in una vecchia conversazione non è un file riproducibile.

---

### 33 · 39 · Upscale V2 — *entrata in coda il 4/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Il confine è il peso: gira nel browser solo se il modello sta in pochi decine di MB, come BiRefNet.

**Confine completo:** *Richiesta di Marco del 18/7, mai entrata in coda.* L'ingrandimento V1 esiste (src/lib/upscale.ts). Il V2 è Real-ESRGAN, che ricostruisce il dettaglio invece di interpolarlo. Il confine è il peso: gira nel browser solo se il modello sta in pochi decine di MB, come BiRefNet.

---

### 34 · 63 · Core Web Vitals veri del sito vivo — *chiesta da Marco il 25/7 insieme all'audit SEO, ritrovata il 6/8 rileggendo due mesi di conversazioni*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Misurare PageSpeed Insights e dati CrUX del sito vivo su telefono e desktop, salvare la base e trasformare i peggiori scarti in interventi verificabili.

**Confine completo:** ⚠️ E' una voce che non avrebbe dovuto servire. Il 25/7 Marco chiese «audit SEO completo del sito live — title e description unici, JSON-LD, OpenGraph, gerarchia dei titoli, Core Web Vitals reali». Le prime quattro sono state consegnate; questa non e' stata ne' fatta ne' messa in coda. In tutto il repo l'unica occorrenza e' "extends": "next/core-web-vitals" in .eslintrc.json, che e' un preset di lint e non misura niente: nessuna dipendenza web-vitals, nessun aggancio a CrUX o PageSpeed, e scripts/seo-audit.mjs non tocca le prestazioni. Perche' conta: LCP, INP e CLS sono l'unico fattore di posizionamento che Google dichiara apertamente, e sono ciò che nessun cancello nostro puo' vedere — test:budgets pesa il pacchetto, non l'esperienza di chi apre il sito con un telefono su rete lenta. Il confine da non fingere consegnato: tre numeri misurati sulle pagine vere in produzione, con una soglia che diventa rossa quando peggiorano — non un punteggio Lighthouse preso una volta e incollato in un documento.

---

### 35 · X12 · Decidere cosa fa il pulsante “+” nell'editor da telefono

**⛔ BLOCCATA** · **🤝 Marco + io**

**Prossimo passo:** Marco sceglie il comportamento di prodotto; io lo implemento e verifico che non copra il canvas. Va definita una sola azione primaria, non un menu casuale diverso dal desktop.

**Dove e tempo:** Decisione in chat · 1 minuto

**Confine completo:** Marco sceglie il comportamento di prodotto; io lo implemento e verifico che non copra il canvas. Va definita una sola azione primaria, non un menu casuale diverso dal desktop.

---

### 36 · 39 · Upscale V2 — *entrata in coda il 4/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Il confine è il peso: gira nel browser solo se il modello sta in pochi decine di MB, come BiRefNet.

**Confine completo:** *Richiesta di Marco del 18/7, mai entrata in coda.* L'ingrandimento V1 esiste (src/lib/upscale.ts). Il V2 è Real-ESRGAN, che ricostruisce il dettaglio invece di interpolarlo. Il confine è il peso: gira nel browser solo se il modello sta in pochi decine di MB, come BiRefNet.

---

### 37 · 67 · Le dieci schermate autenticate si verificano da telefono — *ritrovata il 6/8 rileggendo due mesi di conversazioni*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il confine: dieci schermate montate col contenuto vero e guardate a 320, 375 e 414 px.

**Confine completo:** Il 4/8, cinque volte: «*non dichiarare completato il lavoro finche' la Dashboard reale da autenticati non e' stata verificata visivamente e funzionalmente su piu' larghezze mobile*», con l'elenco: Home, Progetti, Template, AI Studio, Brand Kit, Pubblica, Comunita', Account, Bacheca, Analytics, Attivita'. Oggi dev/dashboard-vera/[schermata]/page.tsx monta il contenuto reale di una sola schermata (home), e lo dice in un commento: nessuna voce di roadmap, nessuna riga in STATO.html. ⚠️ Il lavoro risulta chiuso e il residuo e' invisibile. Il confine: dieci schermate montate col contenuto vero e guardate a 320, 375 e 414 px.

---

### 38 · X13 · Approvare o rifiutare il colore distruttivo più leggibile

**⛔ BLOCCATA** · **🤝 Marco + io**

**Prossimo passo:** Proposta pronta: scendere dal 45% al 40%, contrasto misurato da 4,32 a 5,22. È un colore di marchio: dopo il sì lo applico e verifico i due temi.

**Dove e tempo:** Decisione in chat · 30 secondi

**Confine completo:** Proposta pronta: scendere dal 45% al 40%, contrasto misurato da 4,32 a 5,22. È un colore di marchio: dopo il sì lo applico e verifico i due temi.

---

### 39 · 67 · Le dieci schermate autenticate si verificano da telefono — *ritrovata il 6/8 rileggendo due mesi di conversazioni*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il confine: dieci schermate montate col contenuto vero e guardate a 320, 375 e 414 px.

**Confine completo:** Il 4/8, cinque volte: «*non dichiarare completato il lavoro finche' la Dashboard reale da autenticati non e' stata verificata visivamente e funzionalmente su piu' larghezze mobile*», con l'elenco: Home, Progetti, Template, AI Studio, Brand Kit, Pubblica, Comunita', Account, Bacheca, Analytics, Attivita'. Oggi dev/dashboard-vera/[schermata]/page.tsx monta il contenuto reale di una sola schermata (home), e lo dice in un commento: nessuna voce di roadmap, nessuna riga in STATO.html. ⚠️ Il lavoro risulta chiuso e il residuo e' invisibile. Il confine: dieci schermate montate col contenuto vero e guardate a 320, 375 e 414 px.

---

### 40 · 68 · Il gemello si verifica senza aprire il browser — *ritrovata il 6/8 rileggendo due mesi di conversazioni*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il confine: la prova d'isolamento del database gira da sola, senza che Marco apra niente.

**Confine completo:** Il 2/8 Marco ha chiesto e ottenuto conferma del meccanismo che fa passare curl e le suite automatiche attraverso la protezione del sito di prova: VERCEL_AUTOMATION_BYPASS_SECRET con l'intestazione x-vercel-protection-bypass, gratuito sul piano Hobby. Di quello scambio non e' rimasto niente: zero occorrenze in tutto il repository. Persi con lui anche il branch Neon Schema-only (invece di una copia dei dati veri), l'indirizzo stabile legato al ramo, e la tabella delle credenziali da tenere assenti su Preview. ⚠️ Il danno non e' teorico: la voce del gemello afferma il falso su cosa si puo' automatizzare. Il confine: la prova d'isolamento del database gira da sola, senza che Marco apra niente.

---

### 41 · 64 · L'OCR riconosce anche il font originale — *ritrovata il 6/8 rileggendo due mesi di conversazioni*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il 29/7: «*Nei livelli magici quando l'OCR riconosce i testi, deve trovare anche il font corretto.

**Confine completo:** Il 29/7: «*Nei livelli magici quando l'OCR riconosce i testi, deve trovare anche il font corretto. dimmi se hai capito, puoi farlo?*». Oggi magic-layers-sidebar.tsx porta la scritta a testo modificabile e si ferma li': nessuna logica di riconoscimento del carattere, nessun ripiego ragionato. L'OCR compare dodici volte in ROADMAP.md, mai accostato al font. ⚠️ E' il pezzo che rende utile «scritte → testo modificabile»: senza, l'utente deve indovinare il carattere e riscriverlo. Il confine: il testo riestratto nasce col font piu' vicino fra quelli che abbiamo, e se non c'e' una corrispondenza credibile lo dice invece di scegliere a caso. ⛔ PaddleOCR-VL e' stato misurato e non entra nel browser: circa 1,9 GB di pesi utilizzabili contro circa 15,6 MB dell'OCR attuale e contro il tetto pratico di 98 MB di BiRefNet, che a 1024 px arriva gia' all'esaurimento della memoria WASM. Non e' quindi l'evoluzione gratuita di PP-OCRv4 e non va promesso come soluzione della voce. Resta soltanto un possibile pilot Pro server asincrono, da studiare: coda e tempi per pagina, costo per documento e tetto per piano, consenso prima dell'invio, regione del fornitore, cifratura, tempi di conservazione e cancellazione devono essere definiti prima di qualunque prova. Anche sul server il riconoscimento del font va misurato su un campione reale: il nome della tecnologia non dimostra il risultato.

---

### 42 · 68 · Il gemello si verifica senza aprire il browser — *ritrovata il 6/8 rileggendo due mesi di conversazioni*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il confine: la prova d'isolamento del database gira da sola, senza che Marco apra niente.

**Confine completo:** Il 2/8 Marco ha chiesto e ottenuto conferma del meccanismo che fa passare curl e le suite automatiche attraverso la protezione del sito di prova: VERCEL_AUTOMATION_BYPASS_SECRET con l'intestazione x-vercel-protection-bypass, gratuito sul piano Hobby. Di quello scambio non e' rimasto niente: zero occorrenze in tutto il repository. Persi con lui anche il branch Neon Schema-only (invece di una copia dei dati veri), l'indirizzo stabile legato al ramo, e la tabella delle credenziali da tenere assenti su Preview. ⚠️ Il danno non e' teorico: la voce del gemello afferma il falso su cosa si puo' automatizzare. Il confine: la prova d'isolamento del database gira da sola, senza che Marco apra niente.

---

### 43 · 64 · L'OCR riconosce anche il font originale — *ritrovata il 6/8 rileggendo due mesi di conversazioni*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il 29/7: «*Nei livelli magici quando l'OCR riconosce i testi, deve trovare anche il font corretto.

**Confine completo:** Il 29/7: «*Nei livelli magici quando l'OCR riconosce i testi, deve trovare anche il font corretto. dimmi se hai capito, puoi farlo?*». Oggi magic-layers-sidebar.tsx porta la scritta a testo modificabile e si ferma li': nessuna logica di riconoscimento del carattere, nessun ripiego ragionato. L'OCR compare dodici volte in ROADMAP.md, mai accostato al font. ⚠️ E' il pezzo che rende utile «scritte → testo modificabile»: senza, l'utente deve indovinare il carattere e riscriverlo. Il confine: il testo riestratto nasce col font piu' vicino fra quelli che abbiamo, e se non c'e' una corrispondenza credibile lo dice invece di scegliere a caso. ⛔ PaddleOCR-VL e' stato misurato e non entra nel browser: circa 1,9 GB di pesi utilizzabili contro circa 15,6 MB dell'OCR attuale e contro il tetto pratico di 98 MB di BiRefNet, che a 1024 px arriva gia' all'esaurimento della memoria WASM. Non e' quindi l'evoluzione gratuita di PP-OCRv4 e non va promesso come soluzione della voce. Resta soltanto un possibile pilot Pro server asincrono, da studiare: coda e tempi per pagina, costo per documento e tetto per piano, consenso prima dell'invio, regione del fornitore, cifratura, tempi di conservazione e cancellazione devono essere definiti prima di qualunque prova. Anche sul server il riconoscimento del font va misurato su un campione reale: il nome della tecnologia non dimostra il risultato.

---

### 44 · 69 · Il bilancio previsionale copre i primi dodici mesi — *ritrovata il 6/8 rileggendo due mesi di conversazioni*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il 30/7: «*mi serve un piano economico-finanziario, un bilancio previsionale… il primo mese sono 1.000 €, il secondo 3.000, dal quarto inizierei a incassare, massima esposizione al sesto mese con 6.000.

**Confine completo:** Il 30/7: «*mi serve un piano economico-finanziario, un bilancio previsionale… il primo mese sono 1.000 €, il secondo 3.000, dal quarto inizierei a incassare, massima esposizione al sesto mese con 6.000. Capito? Io ho bisogno di questo*», piu' «*in quanto tempo riusciremo ad avere questi 25.000 utenti? (Dammi una stima realistica.)*». La roadmap ha registrato benissimo il pareggio, le tasse, l'Irlanda e il tetto pubblicitario — ma nessuna riga mese per mese, e cita due volte una pagina di conti che non e' nel repository. Il confine: una tabella dei dodici mesi con uscite, entrate e cassa, dentro docs/, non in una chat. Il documento esiste dal 16/8: Documenti\Immaginia\previsione-12-mesi-2026-08-16.md sul computer di Marco — dodici mesi, tre scenari, le formule e le tre incognite che spostano il risultato. Resta: riempirlo coi numeri veri appena #117 misura il costo per operazione AI e /admin conta gli utenti attuali

---

### 45 · 69 · Il bilancio previsionale copre i primi dodici mesi — *ritrovata il 6/8 rileggendo due mesi di conversazioni*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il 30/7: «*mi serve un piano economico-finanziario, un bilancio previsionale… il primo mese sono 1.000 €, il secondo 3.000, dal quarto inizierei a incassare, massima esposizione al sesto mese con 6.000.

**Confine completo:** Il 30/7: «*mi serve un piano economico-finanziario, un bilancio previsionale… il primo mese sono 1.000 €, il secondo 3.000, dal quarto inizierei a incassare, massima esposizione al sesto mese con 6.000. Capito? Io ho bisogno di questo*», piu' «*in quanto tempo riusciremo ad avere questi 25.000 utenti? (Dammi una stima realistica.)*». La roadmap ha registrato benissimo il pareggio, le tasse, l'Irlanda e il tetto pubblicitario — ma nessuna riga mese per mese, e cita due volte una pagina di conti che non e' nel repository. Il confine: una tabella dei dodici mesi con uscite, entrate e cassa, dentro docs/, non in una chat. Il documento esiste dal 16/8: Documenti\Immaginia\previsione-12-mesi-2026-08-16.md sul computer di Marco — dodici mesi, tre scenari, le formule e le tre incognite che spostano il risultato. Resta: riempirlo coi numeri veri appena #117 misura il costo per operazione AI e /admin conta gli utenti attuali

---

### 46 · 71 · Il video si pubblica direttamente sulle reti — *ritrovata il 6/8 rileggendo due mesi di conversazioni*

**🟡 PARZIALE** · **🌍 Io + esterno**

**Prossimo passo:** Il 28/7: «*manca la possibilita' di pubblicare su Instagram, Facebook, Youtube*».

**Confine completo:** Il 28/7: «*manca la possibilita' di pubblicare su Instagram, Facebook, Youtube*». Il rinvio e' motivato bene — OAuth, revisione Meta e Google, verifica dell'azienda — ma quella motivazione vive solo in features/video/share.ts, che nessuno apre leggendo la roadmap. L'elenco dei mancanti dello Studio Video dice «restano sottotitoli automatici, transizioni, velocita', titoli animati» e non la nomina. Oggi c'e' navigator.share, che il commento stesso dichiara «*non sostituisce i connettori veri*» e che funziona solo da telefono. Il confine: o i connettori veri, o la riga scritta in chiaro fra i mancanti — non un commento.

---

### 47 · 56 · Carta e griglie stampabili — *segnalata da Marco il 5/8 con [incompetech.com/graphpaper](https://incompetech.com/graphpaper/)*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Non va confusa con grid-guides.ts, che disegna su contextTop ed è esclusa da export e salvataggio per costruzione: quella è un aiuto al disegno, questa è il contenuto.

**Confine completo:** Che cos'è: 77 generatori di carta stampabile in sette famiglie — quadretti, puntinata, isometrica, esagonale, triangolare, polare, logaritmica, pentagrammi musicali, Cornell, storyboard, prospettiva a uno e due punti, goban, mappe esagonali numerate, ternaria, punto croce, spirali, calligrafia. ⚡ La ragione per cui è poco lavoro non è ottimismo: è la forma del sorgente, misurata il 5/8 leggendo la pagina in browser. I generatori non scrivono un PDF: ognuno è un oggetto {id, name, blurb, spacing, weight, extras[], draw(p)} e draw restituisce una display list di sole sette primitive — L linea, P polilinea (con flag «chiusa»), D disco pieno, C cerchio, T testo, R rettangolo, S stile. Il PDF nasce dopo, in dlToPdfOps(p, dl), 3.180 caratteri, l'unico punto dell'intero file che conosce il formato d'uscita. Quindi il lavoro non è «portare 77 generatori»: è scrivere la funzione gemella — dlToFabric(dl) o dlToSvg(dl) — e i 77 arrivano insieme. Gli extras sono a loro volta dichiarativi (undici tipi: chk, num, sel, col, txt, pct, wt, gridleft/right/top/bottom), quindi anche il pannello dei parametri si genera, invece di scriverne 77. Licenza: CC0 1.0, pubblico dominio — letterale sulla pagina: «This file and the PDFs it produces are released under CC0 1.0 (public domain). Based on the original Perl graph paper generators by Kevin MacLeod.» È sopra la soglia della regola 7 (MIT/Apache/BSD): CC0 non chiede nemmeno l'attribuzione. ⚠️ La citeremo lo stesso, in THIRD-PARTY-NOTICES.md e nella pagina: non è un obbligo, è il motivo per cui esistono cose come questa. Le due superfici, e sono lavori diversi. (a) *Strumento nell'editor*: la carta diventa un livello vero del progetto, quindi ci disegni sopra, ci metti il logo e la esporti in PNG/PDF come qualsiasi altra cosa. ⛔ Non va confusa con grid-guides.ts, che disegna su contextTop ed è esclusa da export e salvataggio per costruzione: quella è un aiuto al disegno, questa è il contenuto. (b) *Pagina pubblica* costruita con features/marketing/tool-landing.tsx (che pretende limits), sul modello di /collage e /rimuovi-sfondo, col pulsante verso /demo?strumento=… e la riga in src/app/sitemap.ts nello stesso commit — un gate vede solo dove lo si punta, e l'audit SEO legge la sitemap. «Carta quadrettata da stampare» è una ricerca costante, e la concorrenza è fatta di siti pieni di pubblicità. I confini da non fingere completati. (1) ⛔ Il peso non entra nell'editor: ~238 KB di JavaScript contro 140 byte liberi nel pacchetto iniziale. Si carica con import() alla prima apertura dello strumento — la strada già presa per la penna Bézier (editor-pen-bridge.ts), e qui più giusta ancora: nessuno apre l'editor *per caso* volendo carta millimetrata. (2) Il PDF si esporta dal nostro motore, non dal loro: editor-exporters.ts fa già PDF e PDF da stampa, e due generatori di PDF vuol dire due comportamenti sullo stesso pulsante Scarica. Del loro si prende la geometria, non l'uscita. (3) Le misure in millimetri devono restare vere sulla carta: un quadretto da 5 mm che esce da 4,7 rende lo strumento inutile proprio a chi lo cerca — la prova è misurare il PDF esportato, non guardare l'anteprima. (4) I 77 non entrano in un pannello solo: servono le sette famiglie come gruppi, con anteprima vera di ognuna — «il contenuto È l'interfaccia, mai icone generiche», e qui l'anteprima si genera dalla display list a costo quasi zero. (5) ⚠️ Non è su GitHub, e non serve che lo sia: cercato il 5/8, l'unico repository col nome giusto (epswartz/graphpaper) è un altro progetto. L'applicazione è il sorgente — un file HTML solo, 447 KB, zero risorse esterne (misurate: nessuna richiesta di rete oltre al documento) — e il sito la offre sotto il titolo «Copy, Remix, Reuse».

---

### 48 · 71 · Il video si pubblica direttamente sulle reti — *ritrovata il 6/8 rileggendo due mesi di conversazioni*

**🟡 PARZIALE** · **🌍 Io + esterno**

**Prossimo passo:** Il 28/7: «*manca la possibilita' di pubblicare su Instagram, Facebook, Youtube*».

**Confine completo:** Il 28/7: «*manca la possibilita' di pubblicare su Instagram, Facebook, Youtube*». Il rinvio e' motivato bene — OAuth, revisione Meta e Google, verifica dell'azienda — ma quella motivazione vive solo in features/video/share.ts, che nessuno apre leggendo la roadmap. L'elenco dei mancanti dello Studio Video dice «restano sottotitoli automatici, transizioni, velocita', titoli animati» e non la nomina. Oggi c'e' navigator.share, che il commento stesso dichiara «*non sostituisce i connettori veri*» e che funziona solo da telefono. Il confine: o i connettori veri, o la riga scritta in chiaro fra i mancanti — non un commento.

---

### 49 · 56 · Carta e griglie stampabili — *segnalata da Marco il 5/8 con [incompetech.com/graphpaper](https://incompetech.com/graphpaper/)*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Non va confusa con grid-guides.ts, che disegna su contextTop ed è esclusa da export e salvataggio per costruzione: quella è un aiuto al disegno, questa è il contenuto.

**Confine completo:** Che cos'è: 77 generatori di carta stampabile in sette famiglie — quadretti, puntinata, isometrica, esagonale, triangolare, polare, logaritmica, pentagrammi musicali, Cornell, storyboard, prospettiva a uno e due punti, goban, mappe esagonali numerate, ternaria, punto croce, spirali, calligrafia. ⚡ La ragione per cui è poco lavoro non è ottimismo: è la forma del sorgente, misurata il 5/8 leggendo la pagina in browser. I generatori non scrivono un PDF: ognuno è un oggetto {id, name, blurb, spacing, weight, extras[], draw(p)} e draw restituisce una display list di sole sette primitive — L linea, P polilinea (con flag «chiusa»), D disco pieno, C cerchio, T testo, R rettangolo, S stile. Il PDF nasce dopo, in dlToPdfOps(p, dl), 3.180 caratteri, l'unico punto dell'intero file che conosce il formato d'uscita. Quindi il lavoro non è «portare 77 generatori»: è scrivere la funzione gemella — dlToFabric(dl) o dlToSvg(dl) — e i 77 arrivano insieme. Gli extras sono a loro volta dichiarativi (undici tipi: chk, num, sel, col, txt, pct, wt, gridleft/right/top/bottom), quindi anche il pannello dei parametri si genera, invece di scriverne 77. Licenza: CC0 1.0, pubblico dominio — letterale sulla pagina: «This file and the PDFs it produces are released under CC0 1.0 (public domain). Based on the original Perl graph paper generators by Kevin MacLeod.» È sopra la soglia della regola 7 (MIT/Apache/BSD): CC0 non chiede nemmeno l'attribuzione. ⚠️ La citeremo lo stesso, in THIRD-PARTY-NOTICES.md e nella pagina: non è un obbligo, è il motivo per cui esistono cose come questa. Le due superfici, e sono lavori diversi. (a) *Strumento nell'editor*: la carta diventa un livello vero del progetto, quindi ci disegni sopra, ci metti il logo e la esporti in PNG/PDF come qualsiasi altra cosa. ⛔ Non va confusa con grid-guides.ts, che disegna su contextTop ed è esclusa da export e salvataggio per costruzione: quella è un aiuto al disegno, questa è il contenuto. (b) *Pagina pubblica* costruita con features/marketing/tool-landing.tsx (che pretende limits), sul modello di /collage e /rimuovi-sfondo, col pulsante verso /demo?strumento=… e la riga in src/app/sitemap.ts nello stesso commit — un gate vede solo dove lo si punta, e l'audit SEO legge la sitemap. «Carta quadrettata da stampare» è una ricerca costante, e la concorrenza è fatta di siti pieni di pubblicità. I confini da non fingere completati. (1) ⛔ Il peso non entra nell'editor: ~238 KB di JavaScript contro 140 byte liberi nel pacchetto iniziale. Si carica con import() alla prima apertura dello strumento — la strada già presa per la penna Bézier (editor-pen-bridge.ts), e qui più giusta ancora: nessuno apre l'editor *per caso* volendo carta millimetrata. (2) Il PDF si esporta dal nostro motore, non dal loro: editor-exporters.ts fa già PDF e PDF da stampa, e due generatori di PDF vuol dire due comportamenti sullo stesso pulsante Scarica. Del loro si prende la geometria, non l'uscita. (3) Le misure in millimetri devono restare vere sulla carta: un quadretto da 5 mm che esce da 4,7 rende lo strumento inutile proprio a chi lo cerca — la prova è misurare il PDF esportato, non guardare l'anteprima. (4) I 77 non entrano in un pannello solo: servono le sette famiglie come gruppi, con anteprima vera di ognuna — «il contenuto È l'interfaccia, mai icone generiche», e qui l'anteprima si genera dalla display list a costo quasi zero. (5) ⚠️ Non è su GitHub, e non serve che lo sia: cercato il 5/8, l'unico repository col nome giusto (epswartz/graphpaper) è un altro progetto. L'applicazione è il sorgente — un file HTML solo, 447 KB, zero risorse esterne (misurate: nessuna richiesta di rete oltre al documento) — e il sito la offre sotto il titolo «Copy, Remix, Reuse».

---

### 50 · 60 · Vettoriale AI, e da immagine a vettoriale — *aperta il 6/8 dal confronto con Kittl*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** (b) La generazione vettoriale da una frase pretende un modello che produca tracciati, non pixel: va scelto, e va misurato quanto costa per immagine.

**Confine completo:** Sono DUE lavori, e conviene tenerli separati. (a) Il vectorizer raster→SVG si fa in casa e non dipende da nessuno: nel repo non c'e' nulla del genere (nessun potrace/imagetracer), mentre l'export SVG vero esiste gia' (editor-exporters.ts). E' la meta' che possiamo consegnare da soli. (b) La generazione vettoriale da una frase pretende un modello che produca tracciati, non pixel: va scelto, e va misurato quanto costa per immagine. ⚠️ Perche' e' la piu' visibile: chi arriva da Illustrator prova subito «trasformo questo PNG in vettoriale», non trova il pulsante, e archivia Immaginia come «filtro per immagini». Il confine da non fingere consegnato: un SVG che si riapre nell'editor con i tracciati modificabili, non un PNG dentro un <image>.

---

### 51 · 60 · Vettoriale AI, e da immagine a vettoriale — *aperta il 6/8 dal confronto con Kittl*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** (b) La generazione vettoriale da una frase pretende un modello che produca tracciati, non pixel: va scelto, e va misurato quanto costa per immagine.

**Confine completo:** Sono DUE lavori, e conviene tenerli separati. (a) Il vectorizer raster→SVG si fa in casa e non dipende da nessuno: nel repo non c'e' nulla del genere (nessun potrace/imagetracer), mentre l'export SVG vero esiste gia' (editor-exporters.ts). E' la meta' che possiamo consegnare da soli. (b) La generazione vettoriale da una frase pretende un modello che produca tracciati, non pixel: va scelto, e va misurato quanto costa per immagine. ⚠️ Perche' e' la piu' visibile: chi arriva da Illustrator prova subito «trasformo questo PNG in vettoriale», non trova il pulsante, e archivia Immaginia come «filtro per immagini». Il confine da non fingere consegnato: un SVG che si riapre nell'editor con i tracciati modificabili, non un PNG dentro un <image>.

---

### 52 · 61 · Un ingresso solo per l'AI, dentro l'editor — *aperta il 6/8 dal confronto con Kittl*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Abbiamo otto rotte AI (remove-bg, generate-image, write-text, translate, magic-design, deck-outline, diagramma, magic-eraser): piu' di quanto la gente creda, ma otto pulsanti che l'utente deve trovare e comporre.

**Confine completo:** Abbiamo otto rotte AI (remove-bg, generate-image, write-text, translate, magic-design, deck-outline, diagramma, magic-eraser): piu' di quanto la gente creda, ma otto pulsanti che l'utente deve trovare e comporre. ⚠️ La parte difficile e' gia' scritta e non ce ne stiamo accorgendo: api/mcp.ts ha lo schema dei comandi, i token con ambito, la coda e — cosa che Kittl non ha — proposte che una persona conferma prima che tocchino il progetto. Oggi quel motore parla solo agli assistenti ESTERNI. Il lavoro e' la superficie: un campo di testo nell'editor che parli allo stesso motore, col freno umano che gia' esiste. Il confine: una frase digitata cambia davvero il foglio, dopo una conferma.

---

### 53 · 61 · Un ingresso solo per l'AI, dentro l'editor — *aperta il 6/8 dal confronto con Kittl*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Abbiamo otto rotte AI (remove-bg, generate-image, write-text, translate, magic-design, deck-outline, diagramma, magic-eraser): piu' di quanto la gente creda, ma otto pulsanti che l'utente deve trovare e comporre.

**Confine completo:** Abbiamo otto rotte AI (remove-bg, generate-image, write-text, translate, magic-design, deck-outline, diagramma, magic-eraser): piu' di quanto la gente creda, ma otto pulsanti che l'utente deve trovare e comporre. ⚠️ La parte difficile e' gia' scritta e non ce ne stiamo accorgendo: api/mcp.ts ha lo schema dei comandi, i token con ambito, la coda e — cosa che Kittl non ha — proposte che una persona conferma prima che tocchino il progetto. Oggi quel motore parla solo agli assistenti ESTERNI. Il lavoro e' la superficie: un campo di testo nell'editor che parli allo stesso motore, col freno umano che gia' esiste. Il confine: una frase digitata cambia davvero il foglio, dopo una conferma.

---

### 54 · 9 · SDK plugin interno (permessi e sandbox) e workflow n8n esportabili

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il confine, detto: e' una giuntura, non una fabbrica di grafica bella — fondo colorato e due scritte.

**Confine completo:** 🔶 META' CHIUSA il 4/8: il workflow n8n c'e'. n8n/template-factory.json si importa in n8n e sforna modelli passando da POST /api/templates/ingest — la porta esisteva dal 22 luglio e in dodici giorni non ci era passato niente. ⚠️ Il nodo che costruisce il corpo e' GENERATO da scripts/build-n8n-workflow.mjs a partire da features/templates/n8n-payload.ts, che ha 14 prove: scriverlo a mano dentro il JSON sarebbe stato codice che nessuno puo' provare, e una copia del modulo — il difetto dei due cataloghi di icone. Un gate (test:n8n-workflow, dentro npm run check) si fa rosso se i due divergono, collaudato. E fra le prove ce n'e' una che esegue il codice del workflow come lo esegue n8n: se la trasformazione producesse JavaScript rotto, tutti gli altri unitari resterebbero verdi e la fabbrica non sfornerebbe niente in silenzio. Guida in docs/N8N.md. ⚠️ Il confine, detto: e' una giuntura, non una fabbrica di grafica bella — fondo colorato e due scritte. La qualita' dei modelli e' la voce 15. Resta aperta la meta' SDK plugin: permessi e sandbox non sono stati toccati

---

### 55 · 15 · Hero: modelli professionali

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Resta: il giudizio estetico di Marco sulle tre miniature, far crescere il catalogo verso il confronto con la 12, e il rilascio

**Confine completo:** «Completamente modificabile» vuol dire livelli veri: un modello che è un'immagine sola è un placeholder col vestito buono. Primi tre hero consegnati il 16/8 (commit 02dd653a, nel lotto da pubblicare): lancio prodotto, conferenza e studio minimal, 1920×1080, 11-15 oggetti vivi, miniature ritagliate dal render vero. Resta: il giudizio estetico di Marco sulle tre miniature, far crescere il catalogo verso il confronto con la 12, e il rilascio

---

### 56 · 9 · SDK plugin interno (permessi e sandbox) e workflow n8n esportabili

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il confine, detto: e' una giuntura, non una fabbrica di grafica bella — fondo colorato e due scritte.

**Confine completo:** 🔶 META' CHIUSA il 4/8: il workflow n8n c'e'. n8n/template-factory.json si importa in n8n e sforna modelli passando da POST /api/templates/ingest — la porta esisteva dal 22 luglio e in dodici giorni non ci era passato niente. ⚠️ Il nodo che costruisce il corpo e' GENERATO da scripts/build-n8n-workflow.mjs a partire da features/templates/n8n-payload.ts, che ha 14 prove: scriverlo a mano dentro il JSON sarebbe stato codice che nessuno puo' provare, e una copia del modulo — il difetto dei due cataloghi di icone. Un gate (test:n8n-workflow, dentro npm run check) si fa rosso se i due divergono, collaudato. E fra le prove ce n'e' una che esegue il codice del workflow come lo esegue n8n: se la trasformazione producesse JavaScript rotto, tutti gli altri unitari resterebbero verdi e la fabbrica non sfornerebbe niente in silenzio. Guida in docs/N8N.md. ⚠️ Il confine, detto: e' una giuntura, non una fabbrica di grafica bella — fondo colorato e due scritte. La qualita' dei modelli e' la voce 15. Resta aperta la meta' SDK plugin: permessi e sandbox non sono stati toccati

---

### 57 · X08 · Decidere il cutover dell'app da Vercel Hobby al VPS ServerPlan

**⛔ BLOCCATA** · **🌍 Marco + hosting**

**Prossimo passo:** Scegliere se avviare il passaggio. Il database resta Neon; sul VPS vanno verificati accesso SSH, container, backup, osservabilità e Cloudflare Tunnel. Questa decisione sblocca collaborazione in tempo reale e lavagna.

**Dove e tempo:** Accesso VPS/Cloudflare di Marco · decisione 10 minuti; lavoro tecnico successivo mio

**Confine completo:** Scegliere se avviare il passaggio. Il database resta Neon; sul VPS vanno verificati accesso SSH, container, backup, osservabilità e Cloudflare Tunnel. Questa decisione sblocca collaborazione in tempo reale e lavagna.

---

### 58 · 15 · Hero: modelli professionali

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Resta: il giudizio estetico di Marco sulle tre miniature, far crescere il catalogo verso il confronto con la 12, e il rilascio

**Confine completo:** «Completamente modificabile» vuol dire livelli veri: un modello che è un'immagine sola è un placeholder col vestito buono. Primi tre hero consegnati il 16/8 (commit 02dd653a, nel lotto da pubblicare): lancio prodotto, conferenza e studio minimal, 1920×1080, 11-15 oggetti vivi, miniature ritagliate dal render vero. Resta: il giudizio estetico di Marco sulle tre miniature, far crescere il catalogo verso il confronto con la 12, e il rilascio

---

### 59 · 4 · Reel automatici — *aggiunta il 30/7 e mai entrata in nessuna coda*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il difficile non è montare (ffmpeg.wasm, montaggio e cottura ci sono): è decidere il ritmo — quanto dura una scena, dove cade il testo

**Confine completo:** Il difficile non è montare (ffmpeg.wasm, montaggio e cottura ci sono): è decidere il ritmo — quanto dura una scena, dove cade il testo

---

### 60 · 12 · Hero: generazione AI con i livelli separati

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Il divieto è più importante della funzione: titolo, sottotitolo, pulsante e logo non si cuociono nell'immagine. Se escono rasterizzati la funzione è da buttare, non da correggere

**Confine completo:** Il divieto è più importante della funzione: titolo, sottotitolo, pulsante e logo non si cuociono nell'immagine. Se escono rasterizzati la funzione è da buttare, non da correggere

---

### 61 · 4 · Reel automatici — *aggiunta il 30/7 e mai entrata in nessuna coda*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il difficile non è montare (ffmpeg.wasm, montaggio e cottura ci sono): è decidere il ritmo — quanto dura una scena, dove cade il testo

**Confine completo:** Il difficile non è montare (ffmpeg.wasm, montaggio e cottura ci sono): è decidere il ritmo — quanto dura una scena, dove cade il testo

---

### 62 · 12 · Hero: generazione AI con i livelli separati

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Il divieto è più importante della funzione: titolo, sottotitolo, pulsante e logo non si cuociono nell'immagine. Se escono rasterizzati la funzione è da buttare, non da correggere

**Confine completo:** Il divieto è più importante della funzione: titolo, sottotitolo, pulsante e logo non si cuociono nell'immagine. Se escono rasterizzati la funzione è da buttare, non da correggere

---

### 63 · 57 · «Scollega» un provider, col divieto di togliere l'ultimo — *aperta il 5/8 dal lavoro sul collegamento*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il motivo del rinvio, che resta valido: scollegare può chiudere fuori di casa.

**Confine completo:** ⚠️ Non è una voce che ho trovato: è quella che ho lasciato aperta di proposito, e Marco l'ha decisa sapendolo. Dal 5/8 si può collegare Google e GitHub da /account; scollegare no, e questo rende il collegamento una porta a senso unico: chi collega l'account Google sbagliato non ha modo di tornare indietro dall'interfaccia, e quel providerAccountId non è riusabile altrove perché è chiave primaria. Il motivo del rinvio, che resta valido: scollegare può chiudere fuori di casa. Chi collega Google e poi toglie la password — o chi arriva da un invito e non ne ha mai avuta una — il giorno in cui Google gli nega l'accesso non ha più nessuna porta. Quindi il lavoro non è il pulsante: è il divieto di togliere l'ultimo metodo rimasto, che va calcolato sul server (password presente + provider collegati) e non nell'interfaccia, dove chiunque può aggirarlo. unlinkAccount esiste già nell'adapter Drizzle: la parte facile è quella. Il confine da non fingere completato: una prova che tenta di togliere l'ultimo metodo e riceve un rifiuto, non una prova che il pulsante compare.

---

### 64 · 35 · Ricompense che si sentono — *entrata in coda il 4/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** XP, livelli e attestati verificabili ci sono dal 24/7; manca il premio concreto — pacchetti di modelli sbloccati, elementi nuovi, un contrassegno pubblico.

**Confine completo:** Promessa pubblica viva, e non era in nessuna coda. XP, livelli e attestati verificabili ci sono dal 24/7; manca il premio concreto — pacchetti di modelli sbloccati, elementi nuovi, un contrassegno pubblico. Il confine: senza una ricompensa che si senta, gli XP restano decorativi, e la pagina lo dice già.

---

### 65 · 57 · «Scollega» un provider, col divieto di togliere l'ultimo — *aperta il 5/8 dal lavoro sul collegamento*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il motivo del rinvio, che resta valido: scollegare può chiudere fuori di casa.

**Confine completo:** ⚠️ Non è una voce che ho trovato: è quella che ho lasciato aperta di proposito, e Marco l'ha decisa sapendolo. Dal 5/8 si può collegare Google e GitHub da /account; scollegare no, e questo rende il collegamento una porta a senso unico: chi collega l'account Google sbagliato non ha modo di tornare indietro dall'interfaccia, e quel providerAccountId non è riusabile altrove perché è chiave primaria. Il motivo del rinvio, che resta valido: scollegare può chiudere fuori di casa. Chi collega Google e poi toglie la password — o chi arriva da un invito e non ne ha mai avuta una — il giorno in cui Google gli nega l'accesso non ha più nessuna porta. Quindi il lavoro non è il pulsante: è il divieto di togliere l'ultimo metodo rimasto, che va calcolato sul server (password presente + provider collegati) e non nell'interfaccia, dove chiunque può aggirarlo. unlinkAccount esiste già nell'adapter Drizzle: la parte facile è quella. Il confine da non fingere completato: una prova che tenta di togliere l'ultimo metodo e riceve un rifiuto, non una prova che il pulsante compare.

---

### 66 · 35 · Ricompense che si sentono — *entrata in coda il 4/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** XP, livelli e attestati verificabili ci sono dal 24/7; manca il premio concreto — pacchetti di modelli sbloccati, elementi nuovi, un contrassegno pubblico.

**Confine completo:** Promessa pubblica viva, e non era in nessuna coda. XP, livelli e attestati verificabili ci sono dal 24/7; manca il premio concreto — pacchetti di modelli sbloccati, elementi nuovi, un contrassegno pubblico. Il confine: senza una ricompensa che si senta, gli XP restano decorativi, e la pagina lo dice già.

---

### 67 · 36 · Contatti fra chi crea e chi cerca — *entrata in coda il 4/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Portfolio, reputazione su fatti verificati e critica strutturata sono attivi; manca il pezzo del contatto — cioè il motivo per cui uno costruisce un portfolio.

**Confine completo:** Promessa pubblica viva. Portfolio, reputazione su fatti verificati e critica strutturata sono attivi; manca il pezzo del contatto — cioè il motivo per cui uno costruisce un portfolio. Il confine è il rumore: un modo di farsi contattare che non diventi una casella di spam.

---

### 68 · 36 · Contatti fra chi crea e chi cerca — *entrata in coda il 4/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Portfolio, reputazione su fatti verificati e critica strutturata sono attivi; manca il pezzo del contatto — cioè il motivo per cui uno costruisce un portfolio.

**Confine completo:** Promessa pubblica viva. Portfolio, reputazione su fatti verificati e critica strutturata sono attivi; manca il pezzo del contatto — cioè il motivo per cui uno costruisce un portfolio. Il confine è il rumore: un modo di farsi contattare che non diventi una casella di spam.

---

### 69 · 41 · Confronto visuale fra versioni — *entrata in coda il 4/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** La cronologia V1 c'è dal 24/7: snapshot, autore, orario, ripristino. Mancano il confronto visuale fra due versioni e gli snapshot con un nome dato a mano — che è ciò che rende una cronologia usabile invece che solo…

**Confine completo:** La cronologia V1 c'è dal 24/7: snapshot, autore, orario, ripristino. Mancano il confronto visuale fra due versioni e gli snapshot con un nome dato a mano — che è ciò che rende una cronologia usabile invece che solo presente.

---

### 70 · 41 · Confronto visuale fra versioni — *entrata in coda il 4/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** La cronologia V1 c'è dal 24/7: snapshot, autore, orario, ripristino. Mancano il confronto visuale fra due versioni e gli snapshot con un nome dato a mano — che è ciò che rende una cronologia usabile invece che solo…

**Confine completo:** La cronologia V1 c'è dal 24/7: snapshot, autore, orario, ripristino. Mancano il confronto visuale fra due versioni e gli snapshot con un nome dato a mano — che è ciò che rende una cronologia usabile invece che solo presente.

---

### 71 · 43 · Diagrammi: il testo dentro la forma — *entrata in coda il 4/8, lavoro finito il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il lavoro è finito, la chiusura formale no (vedi la riga 42 della tabella delle priorità: sposta una riga nel controllo di coerenza e tocca tre superfici fuori dal perimetro di questo ramo). Il testo si adatta dentro la…

**Confine completo:** Il lavoro è finito, la chiusura formale no (vedi la riga 42 della tabella delle priorità: sposta una riga nel controllo di coerenza e tocca tre superfici fuori dal perimetro di questo ramo). Il testo si adatta dentro la casella, le etichette sui connettori si scrivono col doppio clic o con F2 da tastiera, e una freccia si cancella per intero invece che a pezzi (la prima metà era già su main, e29f623c). Chiuso il 16/8 il pezzo che mancava: il corpo scelto a mano dal pannello. Dentro una forma la scritta si rimisura a ogni gesto ripartendo da un tetto, e il pannello spostava solo il numero che si vede: si sceglieva 44, si spostava la casella, e il 44 tornava indietro da solo, senza nessun errore a dirlo. E la casella consegnava spazzatura — scrivere «44» erano due Annulla (4, poi 44), svuotarla mandava giù NaN, che nel progetto salvato diventa null, cioè una scritta senza corpo che si scopre solo riaprendo. Ora c'è una bozza che vive solo nel pannello: il numero esce con Invio o uscendo dal campo, e solo se è un numero buono. ⚠️ Due cose stavano per sparire in silenzio nella riscrittura che ha spezzato shape-text.ts in involucro + motore differito: la chiave fitFontSize (senza, alla riapertura la prima modifica riscrive la scelta dell'utente) e la guardia if (!t.group) — una regressione arrivata su main: dentro una selezione multipla i centri stanno in due sistemi di riferimento diversi, e la scritta partiva per la tangente (559px dal centro della sua forma). ⚠️ Il controllo di mutazione ha detto una cosa che non sapevo: le due righe che difendono il tetto si coprono a vicenda, e la prova morde solo togliendole entrambe (94/98). Garantito due volte, e ora è scritto. Provato: tsc e lint puliti, unitari 3875/3876, in browser 98/98 e il gruppo intero editor-color a 32 suite verdi.

---

### 72 · 43 · Diagrammi: il testo dentro la forma — *entrata in coda il 4/8, lavoro finito il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il lavoro è finito, la chiusura formale no (vedi la riga 42 della tabella delle priorità: sposta una riga nel controllo di coerenza e tocca tre superfici fuori dal perimetro di questo ramo). Il testo si adatta dentro la…

**Confine completo:** Il lavoro è finito, la chiusura formale no (vedi la riga 42 della tabella delle priorità: sposta una riga nel controllo di coerenza e tocca tre superfici fuori dal perimetro di questo ramo). Il testo si adatta dentro la casella, le etichette sui connettori si scrivono col doppio clic o con F2 da tastiera, e una freccia si cancella per intero invece che a pezzi (la prima metà era già su main, e29f623c). Chiuso il 16/8 il pezzo che mancava: il corpo scelto a mano dal pannello. Dentro una forma la scritta si rimisura a ogni gesto ripartendo da un tetto, e il pannello spostava solo il numero che si vede: si sceglieva 44, si spostava la casella, e il 44 tornava indietro da solo, senza nessun errore a dirlo. E la casella consegnava spazzatura — scrivere «44» erano due Annulla (4, poi 44), svuotarla mandava giù NaN, che nel progetto salvato diventa null, cioè una scritta senza corpo che si scopre solo riaprendo. Ora c'è una bozza che vive solo nel pannello: il numero esce con Invio o uscendo dal campo, e solo se è un numero buono. ⚠️ Due cose stavano per sparire in silenzio nella riscrittura che ha spezzato shape-text.ts in involucro + motore differito: la chiave fitFontSize (senza, alla riapertura la prima modifica riscrive la scelta dell'utente) e la guardia if (!t.group) — una regressione arrivata su main: dentro una selezione multipla i centri stanno in due sistemi di riferimento diversi, e la scritta partiva per la tangente (559px dal centro della sua forma). ⚠️ Il controllo di mutazione ha detto una cosa che non sapevo: le due righe che difendono il tetto si coprono a vicenda, e la prova morde solo togliendole entrambe (94/98). Garantito due volte, e ora è scritto. Provato: tsc e lint puliti, unitari 3875/3876, in browser 98/98 e il gruppo intero editor-color a 32 suite verdi.

---

### 73 · 6 · Studio Video: transizioni, ritaglio e keyframe — *la pausa è stata tolta da Marco il 2/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Senza transizioni resta il concat senza ricodifica di sempre; se l'unione con le transizioni fallisce lo dice invece di consegnare tagli netti in silenzio.

**Confine completo:** ⚠️ Erano quattro, adesso sono tre. Chiusa il 2/8: l'animazione dei testi esce nel file. Fino a ieri l'esportazione cuoceva un PNG per testo a metà della sua vita, cioè a regime, e il limite era scritto in page.tsx — onesto, ma restava il difetto peggiore possibile: *l'anteprima prometteva una cosa e il file ne consegnava un'altra*. Adesso il tempo si taglia in segmenti (overlay-segments.ts): dentro le rampe si campiona, fuori si cuoce una volta sola, e ogni fotogramma porta tutti i testi visibili insieme — così il numero di immagini dipende da quanta animazione c'è, non da quanti testi ci sono. Chiusa anche la seconda il 3/8: le transizioni sono COLLEGATE. Il 2/8 il modello del tempo era fatto e provato ma non agganciato a niente — le unitarie verdi e nessun pulsante. Adesso: quattro tipi (dissolvenza, dal nero, dal bianco, scorrimento), la durata col cursore e il numero VERO accanto (fra clip corte si stringe da sola), l'anteprima che compone due clip sovrapposte, la timeline che accavalla le barre, il montaggio che si accorcia e l'export con xfade/acrossfade. Cinque punti collegati, un solo calcolo: nessuno rifà il conto, così anteprima, timeline e file non possono divergere. Senza transizioni resta il concat senza ricodifica di sempre; se l'unione con le transizioni fallisce lo dice invece di consegnare tagli netti in silenzio. 47 unitarie, 13 in browser (a metà dissolvenza il pixel è r=127 b=128, a metà «dal nero» è (0,0,0)), cinque suite video esistenti senza regressioni. ~~⚠️ Nessuna prova automatica esegue davvero ffmpeg.wasm: è il motivo dell'avviso.~~ Chiuso il 16/8: adesso una prova ESPORTA per davvero e rilegge il file. E chiuse anche le ultime due il 16/8 — ritaglio dell'inquadratura e keyframe. ⚠️ Non le aveva chieste Marco: le ha aggiunte una nostra revisione del codice il 31/7 (ddca996), quindi erano una proposta nostra, non un debito. Cosa c'è: si ritaglia sul fotogramma, dove si guarda, con quattro maniglie da 44px che si prendono col dito e si muovono anche con le frecce (Shift per il passo grosso); il rombo dei keyframe accende l'animazione solo se qualcuno la chiede, e la traccia del tempo vive nella timeline, dov'è il tempo. Quattro curve, non cinquanta. Un rettangolo solo, letto da due: inquadratura.ts lo calcola una volta e lo leggono sia drawImage sia il crop= di ffmpeg — la ragione per cui anteprima e file non possono divergere. ⚠️ Il limite è dichiarato invece di essere aggirato: ffmpeg valuta x/y a ogni fotogramma ma w/h una volta sola, quindi lo zoom animato dentro crop non esiste; i keyframe animano DOVE si guarda, non QUANTO, il pannello blocca la misura, e se un progetto scritto a mano ci arrivasse comunque l'export ripiega sul ritaglio fermo e lo dice con una frase sua (prima usciva quella delle transizioni: falsa, e mandava a cercare il guasto dall'altra parte). Tre difetti veri trovati costruendola, tutti chiusi: il documento nasceva con clips: [] scritto a mano, quindi «Salva» non salvava le clip e nessuna proprietà di clip era annullabile — né filtro, né rotazione, né velocità, né taglio, né transizione, da sempre; la geometria del fotogramma stava in un useRef scritto solo per la clip disegnata, e le maniglie si posavano sulle bande nere di un'altra clip; e premendo «Fatto» l'anteprima non si ridisegnava — restava il fotogramma intero mentre il file usciva ritagliato, misurato: tre secondi dopo, zero pixel cambiati. 84 unitarie sulla sola voce, 16 in browser che esportano un MP4 vero e lo rileggono con un <video>, cioè col decodificatore di chi lo scarica: dopo il ritaglio, zero pixel rossi nell'anteprima e zero nel file. ⚠️ Resta aperto: nello Studio Video Control+Z non esiste — in tutta la pagina non c'è un gestore di keydown, e Annulla/Ripeti si fanno solo coi pulsanti. Non l'ho aggiunto perché nessuno l'ha chiesto, ma chi ci mette mano lo sappia

---

### 74 · 29b · PSD: i testi restano testo, e DXF invece di DWG — *verifica chiesta da Marco il 2/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** E la stringa che l'utente legge oggi («ogni livello diventa un oggetto separato e modificabile») è ottimistica: vale come oggetto, non come testo — quella frase va corretta subito, indipendentemente dal resto.

**Confine completo:** Il PSD funziona già, e bene: livelli separati, nome col percorso del gruppo, ordine, visibilità, opacità cumulata gruppo×livello, fusioni mappate, tutto nel browser senza upload, con un solo Undo per l'intero import e una prova e2e che scrive un PSD vero con ag-psd e lo rilegge. Quindi la voce non è «importare i PSD»: è cosa si perde. ⚠️ Le scritte diventano immagini: psd-import.ts non legge mai il testo del livello e non crea nessun Textbox — zero occorrenze, verificato. Si spostano e si scalano, non si riscrivono. E la stringa che l'utente legge oggi («ogni livello diventa un oggetto separato e modificabile») è ottimistica: vale come oggetto, non come testo — quella frase va corretta subito, indipendentemente dal resto. Si perdono anche maschere, effetti e smart object, questi ultimi scartati di proposito. DWG e DXF non esistono: zero righe nel codice, zero dipendenze — la parola «CAD» che si trova in giro è soltanto il verso di trascinamento del rettangolo di selezione (rel. 74), niente a che vedere. Il confine: il DWG è fuori portata per licenza, non per tempo. È un binario proprietario e l'unico lettore libero maturo è GPL-3, che la regola 7 vieta anche in WASM; le alternative sono un SDK commerciale o una conversione in cloud, che contraddice il «il file resta nel browser» scritto nell'editor. La strada onesta è il DXF, che ha parser MIT e può passare da SVG riusando importSvgAsLayers, dicendo all'utente di esportare in DXF da AutoCAD. Un import DXF «leggibile» è medio; uno fedele (blocchi, quote, tratteggi, spline, unità) è un progetto a sé, e prometterlo intero sarebbe una bugia.

---

### 75 · 25b · Home davvero per lingua — *Marco: «lo facciamo già?»* · riscritta il 3/8

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** Che cosa resta aperto, verificato il 3/8: page_content non ha una dimensione lingua (zero occorrenze di locale in lib/server/page-content-store.ts), quindi i testi modificabili dal pannello sono condivisi fra tutte e…

**Confine completo:** ⚠️ Questa voce descriveva un mondo che non esiste più, ed è il difetto che ha motivato la 0a. Diceva «Ci sono quattro URL» e «le sezioni gratis e how restano in italiano»: dalla release 100 le home sono nove (arabo con RTL al primo caricamento, cinese semplificato e tradizionale, giapponese, coreano) e quel difetto è corretto — benefici, strumenti e footer hanno contenuti editoriali propri. Il gate non poteva accorgersene: sorveglia che la voce esista nelle tre code, non che il suo testo sia ancora vero. Che cosa resta aperto, verificato il 3/8: page_content non ha una dimensione lingua (zero occorrenze di locale in lib/server/page-content-store.ts), quindi i testi modificabili dal pannello sono condivisi fra tutte e nove le home — cambiarli in italiano li cambia anche in arabo. La voce è cresciuta con loro: prima erano quattro superfici a divergere, adesso nove. Il confine non è tecnico, è editoriale e resta di Marco: una lingua senza redazione propria eredita l'italiano o non mostra niente? La mia proposta: ereditare i blocchi (una promozione deve raggiungere tutti) e non gli override di sezione — riscrivere l'h1 in italiano dentro una pagina dichiarata lang="ar" con hreflang è una bugia ai motori e ai lettori di schermo.

---

### 76 · 11 · Hero: la coppia desktop+mobile collegata

**⛔ BLOCCATA** · **🤖 Io**

**Prossimo passo:** Bloccata da un fatto del modello dati, non dal tempo: PageState non ha misure per pagina e projects ha UNA sola coppia width/height. Due tavole di misure diverse nello stesso progetto vogliono prima quella modifica — e…

**Confine completo:** ⛔ Bloccata da un fatto del modello dati, non dal tempo: PageState non ha misure per pagina e projects ha UNA sola coppia width/height. Due tavole di misure diverse nello stesso progetto vogliono prima quella modifica — e tocca l'editor, le miniature, l'export e i progetti già esistenti

---

### 77 · 38 · Feed con qualità e diversità — *entrata in coda il 4/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Manca la dimensione qualità e un vincolo di diversità.

**Confine completo:** Il feed ordina per popolarità, e la popolarità si autoalimenta: chi è già visto viene visto ancora. Manca la dimensione qualità e un vincolo di diversità. ⚠️ Confina con MUSA: le regole vanno versionate e confrontabili, o non si sa se hanno migliorato qualcosa.

---

### 78 · 10 · Adapter distribuito del rate-limit

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** L'adapter lo scrivo io; accenderlo vuol dire scegliere dove tenere il conteggio → lì serve Marco

**Confine completo:** La giuntura setRateLimitStore è pronta dal 24/7 e il controllo di resilienza verifica che il sistema dichiari se è condiviso o per istanza. L'adapter lo scrivo io; accenderlo vuol dire scegliere dove tenere il conteggio → lì serve Marco

---

### 79 · 37 · Font gratuiti in crescita — *entrata in coda il 4/8, misurata il 6/8 dal confronto con Kittl*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Serve iniezione @font-face a richiesta + elenco virtualizzato + anteprime: ~10-15 giornate, di cui la voce dominante e' la curatela — 2.000 font non curati sono peggio di 155 curati.

**Confine completo:** Promessa pubblica viva. ⚠️ I numeri veri, misurati sul clone, ribaltano la premessa in nostro favore: Kittl non ha «migliaia di font» — dichiara 1.400 STILI, che a 4-6 pesi per famiglia fanno 200-350 famiglie, contro le nostre 155. Il divario e' 2×, non 20×. E non li mette dietro il piano a pagamento: i 130+ Monotype sono in tutti i piani, quello che fanno pagare e' l'uso commerciale dell'export. Il tetto raggiungibile e' 2.096 famiglie, cioe' l'intero catalogo @fontsource che gia' usiamo: zero euro di licenze, storage ~0,10 €/mese, banda irrilevante (il browser scarica solo i font usati). ⛔ Il costo vero e' altrove: oggi fonts-design.css ha 231 @import statici (389 KB grezzi / 16 KB gzip) caricati all'apertura dell'editor; a 2.096 famiglie diventerebbero ~450 KB gzip che bloccano il primo disegno. Serve iniezione @font-face a richiesta + elenco virtualizzato + anteprime: ~10-15 giornate, di cui la voce dominante e' la curatela — 2.000 font non curati sono peggio di 155 curati. 🔴 E c'e' una non conformita' da chiudere subito, mezza giornata: la licenza OFL pretende che copyright e testo di licenza accompagnino la distribuzione, e non abbiamo una pagina di attribuzioni dei font. Si genera dai file LICENSE dentro ogni pacchetto @fontsource. ⛔ Un catalogo con font a pagamento va SCARTATO, non prezzato: Adobe Fonts vieta per nome il nostro caso («where your customers select and apply fonts to their own text»), e la Server license di MyFonts esclude il «SaaS where the service is the product».

---

### 80 · X07 · Aprire gli account sviluppatore per pubblicare le app

**⛔ BLOCCATA** · **🌍 Marco + Apple/Google**

**Prossimo passo:** Marco decide la spesa e crea gli account con la propria identità; io preparo build, schede, icone e controlli. Capacitor è già la base tecnica, ma senza account nessuno store accetta la pubblicazione.

**Dove e tempo:** [Apple Developer](https://developer.apple.com/programs/) e [Google Play Console](https://play.google.com/console/about/) · 30–60 minuti + verifica esterna

**Confine completo:** Marco decide la spesa e crea gli account con la propria identità; io preparo build, schede, icone e controlli. Capacitor è già la base tecnica, ma senza account nessuno store accetta la pubblicazione.

---

### 81 · 44 · Le sezioni storiche della homepage — *entrata in coda il 4/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il confine è quello di sempre — niente markup libero dal database.

**Confine completo:** Dal pannello si aggiungono blocchi nuovi alla home, ma le sezioni storiche non si modificano: sono nel codice. Il confine è quello di sempre — niente markup libero dal database. Fuori dalla pagina pubblica per scelta: è una funzione del pannello, non del prodotto.

---

### 82 · 46 · Valutare WebCodecs — *entrata in coda il 4/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** *Dal blocco B dell'analisi concorrenza, approvata da Marco il 26/7: «da decidere INSIEME alle animazioni, non dopo».* L'export video passa da ffmpeg.wasm; WebCodecs usa l'accelerazione hardware. ⚠️ È una valutazione, non…

**Confine completo:** *Dal blocco B dell'analisi concorrenza, approvata da Marco il 26/7: «da decidere INSIEME alle animazioni, non dopo».* L'export video passa da ffmpeg.wasm; WebCodecs usa l'accelerazione hardware. ⚠️ È una valutazione, non un lavoro: il risultato può benissimo essere «restiamo dove siamo». Fuori dalla pagina pubblica: è una scelta di motore.

---

### 83 · 42 · Sesto split — *entrata in coda il 4/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Circa 260 as any e alcuni moduli ancora grandi. È igiene, non funzione: sta in coda perché ogni as any è un punto dove il tipo non protegge, e si scopre in produzione. Fuori dalla pagina pubblica per scelta: a chi usa…

**Confine completo:** Circa 260 as any e alcuni moduli ancora grandi. È igiene, non funzione: sta in coda perché ogni as any è un punto dove il tipo non protegge, e si scopre in produzione. Fuori dalla pagina pubblica per scelta: a chi usa Immaginia non dice niente.

---

### 84 · 40 · Le lingue che la home promette e l'applicazione non parla — *entrata in coda il 4/8, riscritta il 7/8 perche' non nominava le lingue chieste da Marco*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il confine: aprire l'applicazione con la lingua del browser impostata su arabo e non vedere una parola d'inglese.

**Confine completo:** ⚠️ Il difetto non e' «mancano delle lingue»: e' che le PROMETTIAMO GIA'. Le nove home di marketing (lib/landing-locales.ts) esistono in ar_sa arabo, zh_cn e zh_tw cinese, ja_jp giapponese, ko_kr coreano, piu' inglese, italiano, portoghese e russo: chi arriva da una ricerca in arabo trova una pagina in arabo, entra — e l'applicazione gli parla in inglese. I 32 dizionari in src/lib/i18n/ sono tutti europei, misurato: nessun file ar, ja, ko, zh. Marco le ha chieste per nome il 6/8 («*non vedo la traduzione in coreano, cinese, giapponese, arabo*»), e prima ancora il 29/7. ⛔ Dipende dalla voce 32: ogni lingua nuova e' un file da 110 KB, e finche' il dizionario pesa sul pacchetto iniziale aggiungerne e' piu' caro di quanto sembri — l'arabo aggiunge anche il verso destra-sinistra, che tocca l'impaginazione, non solo le parole. Mancano anche serbo, bosniaco, macedone e montenegrino, ma quelle nessuno le sta promettendo. Il confine: aprire l'applicazione con la lingua del browser impostata su arabo e non vedere una parola d'inglese. ⚠️ META' CHIUSA IL 12/8, e una riga qui sopra era FALSA. Questa voce diceva che «ogni lingua nuova e' un file da 110 KB e finche' il dizionario pesa sul pacchetto iniziale aggiungerne e' piu' caro di quanto sembri», e ci legava la dipendenza dalla voce 32: misurato, non e' vero. I dizionari si caricano con import() dinamico, un pezzo separato per lingua (i18n/index.ts riga 6), quindi una lingua nuova non pesa sul caricamento iniziale. Il tappo dichiarato non c'era. Fatto il 12/8: arabo, cinese, giapponese e coreano sono nel prodotto — CODICI_LINGUA da 32 a 36, i caricatori, il selettore, le due mappe legali, il locale Stripe (ja/ko/zh mappati, l'arabo dichiarato senza), e i testi legali della conferma d'ordine TRADOTTI (70 chiavi per lingua, segnaposto verificati uno per uno). Il verso destra-sinistra non e' stato scritto perche' c'era gia': htmlDirFromPath legge la lingua scelta. ⚠️ SONO QUATTRO, NON CINQUE: zh_cn e zh_tw sono due home ma una lingua sola d'interfaccia (i codici sono a due lettere), quindi chi arriva da /zh_tw trova l'interfaccia in semplificato — decisione aperta. ⛔ QUELLO CHE RESTA, ed e' la parte grossa: i 2176 messaggi dell'interfaccia sono ancora in inglese in tutte e quattro. Si riscrivono con scripts/i18n-traduci.mjs, che tocca solo cio' che e' identico all'inglese e quindi non puo' calpestare lavoro fatto; quanto manca lo dice scripts/i18n-controlla.mjs, che e' la misura. ⛔ E i testi legali vanno fatti rileggere a un legale prima di aprire le vendite in quei mercati: non e' urgente, PIANI_A_PAGAMENTO_ATTIVI e' falso.

---

### 85 · 26 · Prezzi per mercato — *Marco: «in America 9,99 invece di 7,99»*

**⛔ BLOCCATA** · **🤝 Io + Marco**

**Prossimo passo:** Prima va chiuso un difetto che esiste già oggi, in una valuta sola.

**Confine completo:** ⚠️ Prima va chiuso un difetto che esiste già oggi, in una valuta sola. C'è un solo STRIPE_PRICE_ID, e la pagina prezzi ne promette quattro: 7,90 al mese, 5,90 promo per i primi 500 («lo tieni per sempre»), 79 all'anno, e l'Ultra. Gli unici coupon che il checkout crea sono quelli di invito e premi — della promo di lancio non esiste nessun coupon. Aggiungere i mercati prima di chiudere questo vuol dire moltiplicare per N un problema che c'è già. Il confine vero: chi decide il paese, e quando. Le due risposte ovvie sono entrambe sbagliate da sole — se lo decide la pagina, il valore attraversa il client ed è manipolabile (chiunque chiede il mercato più economico); se lo decide il checkout, il prezzo è sicuro ma la pagina in cache può averne mostrato un altro, e stavolta la colpa è nostra. La sola forma che regge: il paese è una decisione del server, presa una volta, e la cache è segmentata su quella decisione. ⛔ Accenderla è di Marco: i price id per valuta si creano su Stripe. ✅ E il 10/8 Marco ha chiesto di misurare cosa fa Canva: fatto, e il suo sospetto era giusto. ⚠️ Misurato da me, dall'Italia: canva.com/it_it/prezzi/ dà Pro 110 €/anno e Business 170 €/anno. Poi ho aperto canva.com/en_us/pricing/ e ha risposto ancora 110 €, con lingua it-IT: Canva decide il paese dall'indirizzo di rete, non dall'indirizzo web, e non ha nessun selettore di paese. È la conferma sul campo del vincolo già scritto in questa voce — il paese è una decisione del server. Conseguenza pratica: dall'Italia posso misurare solo l'Italia. 📖 Letto e non misurato (fonte terza: geopriced.com, 46 paesi, aggiornata a luglio 2026): mensile Pro da 1,90 $ in Turchia a 18,68 $ in Norvegia, novanta per cento di scarto — India ₹499 (5,19 $), Brasile R$44,90 (8,83 $), Polonia 10,53 $, Italia 11,99 €, Stati Uniti 15,00 $, Regno Unito £13,00 (17,33 $). ⚠️ Quella fonte va presa con le pinze e lo dico invece di nasconderlo: campa di affiliazioni VPN, quindi ha interesse a gonfiare lo scarto, e mi ha geolocalizzato in Germania mentre Canva mi vedeva in Italia. Il controllo che regge: il suo prezzo italiano 11,99 €/mese × 12 = 143,88 € contro i 110 € annuali che ho misurato io fa uno sconto annuale del 24%, coerente con il «16% di risparmio minimo» dichiarato da Canva. 👉 La premessa di Marco è verificata: gli Stati Uniti pagano più dell'Italia (15,00 $ contro ~13,66 $), non meno

---

### 86 · X06 · Rivedere consumo e carta Neon il 30 agosto

**⛔ BLOCCATA** · **🤝 Marco + io**

**Prossimo passo:** Il 30/8 confrontare consumo con la base dell'8/8 (37,89 CU-ore, 0,07 GB spazio, 0,05 GB trasferimento). Se rientra nel gratuito, Marco può togliere la carta; altrimenti non cambia nulla e io analizzo la voce che sfora.

**Dove e tempo:** [Neon Billing](https://console.neon.tech/app/org-restless-queen-65289255/billing) · 5 minuti il 30/8/2026

**Confine completo:** Il 30/8 confrontare consumo con la base dell'8/8 (37,89 CU-ore, 0,07 GB spazio, 0,05 GB trasferimento). Se rientra nel gratuito, Marco può togliere la carta; altrimenti non cambia nulla e io analizzo la voce che sfora.

---

### 87 · 22 · Anima una foto: da immagine ferma a video — *segnalata da Marco il 2/8 con la repo [LongCat-Video](https://github.com/meituan-longcat/LongCat-Video)*

**⛔ BLOCCATA** · **🤝 Io + Marco**

**Prossimo passo:** Scegliere il modello e aprire la spesa: qui ogni clic costa soldi veri

**Confine completo:** Scegliere il modello e aprire la spesa: qui ogni clic costa soldi veri

---

### 88 · 72 · La fustella 3D si progetta e si stampa — *ritrovata il 6/8 rileggendo due mesi di conversazioni*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Il confine: un PDF che una tipografia accetta, con linee di taglio e di piega distinte.

**Confine completo:** Il 31/7: «*progetta e stampa Fustella 3d (lo abbiamo implementato?) (se non lo abbiamo fatto aggiungiamolo alle cose da fare)*». La parola «fustella» compare in tutto il repository solo nel dizionario ortografico italiano. La cosa piu' vicina, product-mockups.ts, e' un'anteprima fotografica: non un tracciato stampabile con pieghe, alette e crocini. Le categorie dei modelli sono quattro, nessuna di packaging. ⚠️ Si lega alla voce 56 (carta e griglie stampabili) e a una lacuna gia' nota: non abbiamo abbondanza ne' crocini di taglio. Il confine: un PDF che una tipografia accetta, con linee di taglio e di piega distinte.

---

### 89 · 73 · Le pagine modello prendono il prefisso di lingua — *ritrovata il 6/8 rileggendo due mesi di conversazioni*

**⛔ BLOCCATA** · **🤝 Io + Marco**

**Prossimo passo:** Non serve per forza il prefisso — serve una decisione scritta, e se la risposta e' no, il perche'.

**Confine completo:** Il 31/7: «*se questo e' IT lo slug dovrebbe essere /it/modelli/… dimmi tu se ho pensato male*». Non ha avuto risposta in nessun documento. Oggi (marketing)/[locale]/page.tsx esiste solo per le nove home editoriali, mentre modelli/[slug]/[template]/page.tsx non ha nessun segmento di lingua e non dichiara alternates.languages. Le pagine modello sono le foglie SEO, cioe' quelle che dovrebbero intercettare le ricerche: sono monolingua per indirizzo mentre il resto del sito e' in nove. ⚠️ Non serve per forza il prefisso — serve una decisione scritta, e se la risposta e' no, il perche'.

---

### 90 · 100 · I prezzi salgono dal secondo anno, e il primo vale una volta sola — *dettata da Marco l'8/8, mai registrata*

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** Eseguire un acquisto controllato e verificare che il prezzo del primo anno non torni dopo interruzione o riattivazione; il codice è pronto, manca la prova Stripe viva.

**Confine completo:** Pro mensile: 12 cicli a 7,90 €, dal tredicesimo 8,90 €. Annuale: primo periodo scontato, poi 89 €. ⚠️ E la regola che rende tutto difficile: il prezzo iniziale si applica una volta sola per persona — cancellazione, riattivazione, cambio email o cambio di periodicità non lo fanno ripartire. Serve quindi ricordare, per cliente Stripe, che il primo anno è già stato usato. Da Marco: i Price ID (voce 99). Mio: il modello dei prezzi, il calendario dell'aumento e le prove.

---

### 91 · 101 · I primi 500 valgono anche in annuale, e il posto non si libera — *dettata l'8/8, mai registrata*

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** Eseguire un acquisto annuale controllato e verificare assegnazione atomica e permanente di uno dei primi 500 posti; il codice è pronto, manca la prova Stripe viva.

**Confine completo:** 5,90 €/mese oppure 59 €/anno. Il posto si assegna alla prima attivazione pagata e in modo atomico (due checkout simultanei non possono prendere lo stesso numero); il contatore non scende quando qualcuno disdice; un cliente occupa un posto solo anche cambiando piano; la disponibilità la decide il server, mai il browser. Il prezzo resta bloccato ai rinnovi finché l'abbonamento non si interrompe. ⚠️ Oggi _landing.html promette ancora «Primi 500: 4,90 € a vita», che è un terzo prezzo ancora diverso (voce 76).

---

### 92 · X09 · Calibrare MUSA V2 solo dopo dati reali sufficienti

**⛔ BLOCCATA** · **🌍 Utenti reali + io**

**Prossimo passo:** Non alzare o abbassare soglie a intuito. Raccolgo le misure quando la beta ha volume sufficiente e propongo la taratura; fino ad allora la configurazione verificata resta ferma.

**Dove e tempo:** Nessuna azione di Marco ora · rivalutare dopo uso reale

**Confine completo:** Non alzare o abbassare soglie a intuito. Raccolgo le misure quando la beta ha volume sufficiente e propongo la taratura; fino ad allora la configurazione verificata resta ferma.

---

### 93 · 102 · Nessuno può essere aumentato senza preavviso — *dettata l'8/8, mai registrata*

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** Completare email e procedura di preavviso, poi verificarle su un aumento simulato senza cambiare il prezzo di nessun cliente reale.

**Confine completo:** Almeno 30 giorni prima del primo aumento e prima di ogni rinnovo annuale. E il prezzo va mostrato tre volte: al checkout (attuale, data e prezzo successivo), dentro /account, e nelle email. ⚠️ È la voce che protegge dalle contestazioni: un aumento silenzioso su un abbonamento ricorrente è il modo più rapido di prendersi una richiesta di rimborso. Mio per intero — sono email transazionali e testi — ma dipende dalla voce 85, che definisce quando l'aumento scatta.

---

### 94 · 89 · Misurare la pubblicità prima di spenderci — *chiesta il 30/7, mai registrata*

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** Marco: «*dobbiamo fare della pubblicità, tanta, sui social, su TikTok… dobbiamo trovare un sistema che ci aiuti*». ⚠️ Il punto non è la campagna, è che oggi non sapremmo dire da dove arriva chi arriva: mancano i link…

**Confine completo:** Marco: «*dobbiamo fare della pubblicità, tanta, sui social, su TikTok… dobbiamo trovare un sistema che ci aiuti*». ⚠️ Il punto non è la campagna, è che oggi non sapremmo dire da dove arriva chi arriva: mancano i link tracciati (i parametri di campagna letti e conservati sull'iscrizione), una pagina d'atterraggio per campagna, e un riquadro nel pannello che dica quanti arrivano, quanti creano un progetto e quanti tornano. Spendere prima di avere questo vuol dire non sapere mai quale euro ha funzionato. Si intreccia con la voce 78.

---

### 95 · 90 · L'editor delle pagine statiche funziona solo per la home — *chiesta il 24/7 e data per fatta il 25/7*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Consegnata come «✅ Fatto», ma per un terzo. Misurato: src/lib/page-content.ts dichiara EDITABLE_PAGES = { home, modelli, gallery }, e cercando chi legge il contenuto pubblicato si trova una sola chiamata,…

**Confine completo:** ⚠️ Consegnata come «✅ Fatto», ma per un terzo. Misurato: src/lib/page-content.ts dichiara EDITABLE_PAGES = { home, modelli, gallery }, e cercando chi legge il contenuto pubblicato si trova una sola chiamata, localized-landing.tsx:133 per home. Modelli e Galleria si modificano, si pubblicano, e nessuna pagina li legge: è lo stesso difetto trovato e corretto il 26/7 per la sola home. E le landing che Marco aveva nominato sono ~12 (/prezzi, /collage, /diagrammi, /immaginia-vs-canva…): nessuna è nell'elenco. O si servono davvero, o si tolgono dall'elenco finché non lo sono.

---

### 96 · 91 · La timeline dello Studio Video a più tracce — *chiesta il 28/7, mai risalita in roadmap*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Tracce separate per video, audio e testo, con trascinamento; e le clip devono sopravvivere alla chiusura della pagina (oggi si salvano i testi, non i filmati).

**Confine completo:** Tracce separate per video, audio e testo, con trascinamento; e le clip devono sopravvivere alla chiusura della pagina (oggi si salvano i testi, non i filmati). ⚠️ Non è dimenticata per caso: sta scritta in CONTINUA.md (righe 7754-7761) dentro un elenco «Cosa NON è stato fatto» di una nota di rilascio del 27/7, insieme ad altre due. Nessuna delle tre è mai risalita nella coda — ed è il motivo per cui l'elenco della voce 6 dice «restano transizioni, ritaglio e keyframe» senza nominarle.

---

### 97 · 92 · Chi c'è durante la beta resta gratis dopo — *detta il 28/7, mai registrata*

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** Serve una data di taglio o un piano «beta storico».

**Confine completo:** Marco: «*appena sarà uscita dalla fase alfa e andremo in beta, lo metteremo gratuito per tutti per un certo periodo. Poi chiederemo di farci pagare qualcosa ai nuovi utenti*». ⚠️ Il codice fa il contrario: abbonamento.ts legge solo BETA_OPEN_ACCESS, un interruttore globale senza data né campo per utente — il giorno in cui si spegne, tutti perdono il Pro insieme, compresi i primi che ci hanno creduto. Serve una data di taglio o un piano «beta storico». Da Marco: quanto dura il periodo e cosa esattamente conservano. Fatto il 16/8 (22f8decf): piano «beta storico» con marcatore per-utente — la registrazione scrive betaStorico finché la beta è aperta, la migrate copre la coorte già presente, e risolviPiano conserva il Pro (funzioni subito, quote alla chiusura) senza mai ridurre un abbonamento pagato.

---

### 98 · 93 · I modelli AI commerciali dentro il Pro — *chiesta il 30/7, mai registrata*

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** Serve il tetto di uso equo per utente, il conteggio, e il ripiego sul modello gratuito quando il tetto è raggiunto — altrimenti un solo utente può costare più di quanto paga.

**Confine completo:** Marco: «*vorrei metterci delle intelligenze a pagamento per il PRO*», e aveva chiesto anche il costo. Lo studio dei costi è stato fatto (docs/COSTI-MODELLI-AI-PRO.md); accenderli no. Serve il tetto di uso equo per utente, il conteggio, e il ripiego sul modello gratuito quando il tetto è raggiunto — altrimenti un solo utente può costare più di quanto paga. Da Marco: aprire e pagare l'accesso al fornitore.

---

### 99 · 94 · Un agente che pubblica sui social ogni giorno, per Immaginia — *chiesta il 27/7, mai registrata*

**🟡 PARZIALE** · **🌍 Io + esterno**

**Prossimo passo:** Marco: «*dobbiamo creare un agente che ogni giorno crei post per Immaginia… dobbiamo pubblicare dei post regolarmente sui social*». ⚠️ Da non confondere con la voce 78 (come ci facciamo conoscere), che è la strategia:…

**Confine completo:** Marco: «*dobbiamo creare un agente che ogni giorno crei post per Immaginia… dobbiamo pubblicare dei post regolarmente sui social*». ⚠️ Da non confondere con la voce 78 (come ci facciamo conoscere), che è la strategia: questa è la macchina. Il pezzo vive fuori da questo clone, in C:\content-os\ con n8n e Postiz. Da Marco: gli account social del marchio, che sono suoi.

---

### 100 · 95 · Lo stato di elaborazione su TUTTE le operazioni lente — *criterio dettato da Marco il 5/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il confine originale resta più stretto di ciò che è stato consegnato: Marco aveva chiesto tre stati visibili — in corso, completata, errore — anche per i filtri complessi.

**Confine completo:** Il meccanismo comune e la mutua esclusione sono pubblicati: generazione AI, rimozione sfondo, miglioramento e adattamento mostrano l'attesa, l'errore e poi il risultato. Il confine originale resta più stretto di ciò che è stato consegnato: Marco aveva chiesto tre stati visibili — in corso, completata, errore — anche per i filtri complessi. I filtri attuali sono sincroni: la banda «in corso» non può essere disegnata prima che il lavoro finisca e non compare una conferma esplicita «completata». La voce si chiude quando questo residuo è osservabile senza bloccare l'interfaccia, oppure se Marco approva esplicitamente che il risultato stesso valga come completamento.

---

### 101 · 96 · I limiti scritti sulla pagina di confronto non sono quelli veri — *chiesta il 2/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Due cose, tutte e due in casa: (a) un limite giornaliero non esiste nel codice, quindi o si costruisce o si smette di scriverlo; (b) il numero che sta sulla pagina non è quello che il codice applica — cioè una riga falsa…

**Confine completo:** Marco: «*generare immagini: scrivi gratis, lascia perdere. Scrivi i limiti giornalieri, alta risoluzione in arrivo*». ⚠️ Due cose, tutte e due in casa: (a) un limite giornaliero non esiste nel codice, quindi o si costruisce o si smette di scriverlo; (b) il numero che sta sulla pagina non è quello che il codice applica — cioè una riga falsa su una pagina che vive di onestà, la stessa famiglia della voce 33. Spenta il 16/8: la frase «8 al minuto» era in tre superfici (confronto, generazione, avviso) e il test la certificava; ora tutto deriva da RITMO_GENERAZIONE (8 ogni 15 minuti) usata anche dall'enforcement. Resta aperto il verso lungo: quando il ritmo diventerà per-piano (oggi è per indirizzo), entra fra i limiti governati della 133

---

### 102 · 97 · La collezione «poster che dicono qualcosa» — *idea di Marco del 29/7*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Le sue idee creative (la foca con la pelliccia, il post del cieco) diventano modelli veri dentro Immaginia, in una collezione riconoscibile; e ogni articolo del blog finisce con il modello scaricabile di cui parla. ⚠️ Si…

**Confine completo:** Le sue idee creative (la foca con la pelliccia, il post del cieco) diventano modelli veri dentro Immaginia, in una collezione riconoscibile; e ogni articolo del blog finisce con il modello scaricabile di cui parla. ⚠️ Si intreccia con la voce 33 e con la issue #6: i modelli incorporati sono dieci e fermi al 17 luglio, quindi questa è anche un modo di far nascere quelli che la pagina di confronto promette.

---

### 103 · X10 · Decidere se esiste davvero il programma Immaginia Creators

**⛔ BLOCCATA** · **🤝 Marco + io**

**Prossimo passo:** Marco decide sì/no e budget. La pagina oggi non promette compensi. Il piano stimato storico è 14–18 mila euro, escluso sviluppo: non si riapre finché non esistono ricavi o un budget esplicito.

**Dove e tempo:** Decisione commerciale di Marco · 5 minuti, esecuzione futura

**Confine completo:** Marco decide sì/no e budget. La pagina oggi non promette compensi. Il piano stimato storico è 14–18 mila euro, escluso sviluppo: non si riapre finché non esistono ricavi o un budget esplicito.

---

### 104 · 117 · Registro completo delle generazioni e console Admin — *chiesta da Marco il 12/8; ampliata dopo la sua precisazione «oltre al prompt voglio anche le opzioni che l'utente ha selezionato»*

**🟡 PARZIALE** · **🌍 Io + esterno**

**Prossimo passo:** Creare schema/migrazione e pipeline con generationId, ricetta completa versionata, file ed esiti; poi una console Admin paginata, filtrabile e con registro di ogni apertura/esportazione.

**Confine completo:** Quello che esiste oggi e' parziale: salvaImmagineGenerata() conserva soltanto le ultime 100 immagini di ogni abbonato reale; la riga porta chiave, userId, un solo prompt già ampliato e tagliato a 500 caratteri, larghezza, altezza e data. Le immagini gratuite vivono come data: URL nella pagina, lo storico locale ricorda solo la ricetta testuale e i file già persi non sono recuperabili. Il nuovo registro assegna un generationId a ogni tentativo autenticato futuro e salva: persona/piano/superficie/data; prompt originale integrale entro il limite dichiarato, lingua, eventuale ottimizzazione o traduzione e prompt finale; stile con ID ed etichetta (nessuno, Fotografia, Illustrazione, Acquerello, Render 3D, Minimal, Disegno a matita); rapporto con ID ed etichetta (1:1, 16:9, 9:16, 3:4, 4:3), misure richieste e misure reali; uno snapshot JSON versionato di tutte le opzioni presenti e future; modello/versione, fornitore effettivo, percorso principale o ripiego, passaggi, seme e request ID quando disponibili; stato in coda/riuscita/fallita/bloccata, motivo, durata, costo stimato, hash/chiave del file, Gallery, cancellazione e legal hold. Non si ricopia a mano l'elenco dei controlli: la pagina manda la scelta strutturata e lo snapshot conserva automaticamente quelli nuovi. La console Admin e' paginata, ricercabile per persona, testo, lingua, stile, rapporto, modello, esito e date; apre originale e ricetta, sfoca in anteprima i risultati sensibili, separa visualizzazione/esportazione/moderazione e registra chi, quando e perché. Nessun accesso si deduce dal percorso del file e nessuna cancellazione parte dalla griglia senza conferma forte. La demo anonima resta effimera e senza salvataggio, coerente con la voce 105.

---

### 105 · 129 · Gallery Immaginia dei prompt migliori, privata per impostazione predefinita — *chiesta da Marco il 12/8*

**🔴 NON INIZIATA** · **🌍 Io + esterno**

**Prossimo passo:** Costruire gli stati Privata→Candidata→Pubblicata, consenso separato, coda editoriale Admin, ritiro e scheda pubblica con prompt/ricetta approvati e segnalazione.

**Confine completo:** Ogni generazione nasce Privata. Solo il comando esplicito e non preselezionato «Proponi alla Gallery» crea una candidatura e mostra prima della conferma esattamente immagine, prompt, stile, rapporto, modello e attribuzione che diventeranno pubblici. L'Admin ha una coda di curatela, può accettare, mettere in evidenza, rifiutare o ritirare per qualità, linea editoriale, rischio o reclamo senza toccare il progetto privato né l'account; candidare non garantisce pubblicazione. La persona può ritirare candidatura o opera pubblicata; nuove esposizioni cessano subito e la rimozione tecnica avviene entro la durata dichiarata. La scheda pubblica porta «Creato con AI», provenienza, data, ricetta approvata e segnalazione; attribuzione, permesso di remix, addestramento, vendita come stock e campagne esterne sono scelte separate, mai una licenza nascosta nel pulsante Genera. La licenza Gallery da far validare e' non esclusiva, mondiale, gratuita e sublicenziabile solo ai fornitori tecnici necessari per ospitare, ridimensionare, tradurre il prompt, mostrare e promuovere la Gallery/Immaginia per la durata dichiarata. Pubblicazione disponibile soltanto agli account registrati; nessun contenuto privato viene pescato dall'Admin per il marketing.

---

### 106 · 130 · Patto legale, conservazione e poteri sulle generazioni AI — *chiesta da Marco il 12/8; ampliata il 13/8 con archivio separato dopo la rimozione cliente*

**🟡 PARZIALE** · **🌍 Io + esterno**

**Prossimo passo:** Usare il rapporto aggiornato per redigere Privacy, Condizioni, AUP, Gallery, archivio separato, ricorsi e procedura autorità; attivare solo dopo revisione di un legale italiano e traduzioni.

**Confine completo:** Ricerca primaria completata su Canva, Adobe, OpenAI, Microsoft, Freepik, Leonardo, Midjourney, Ideogram e Stability, insieme a GDPR, clausole abusive, servizi digitali, DSA, AI Act e diritto d'autore UE: rapporto e fonti in docs/RAPPORTO-LEGALE-GENERAZIONI-AI.md. Strategia: nei rapporti con Immaginia la persona mantiene gli input e riceve gli eventuali diritti di Immaginia sull'output nella misura in cui esistono; nessuna promessa di esclusività o assenza di diritti altrui. Sul privato, licenza stretta per servizio, sicurezza, regole e legge; sulla Gallery, licenza separata della voce 129; addestramento e marketing esterno hanno opt-in propri. Due archivi, non una cancellazione finta: la raccolta cliente segue servizio, quote e rimozione; la voce 135 prevede un archivio legale/sicurezza separato dopo la rimozione, soltanto se finalità, base giuridica, categorie e durata sono dichiarate nella Privacy e validate. Non si promette «per sempre»: si adotta il massimo periodo che un legale possa motivare, con revisione e cancellazione automatica; legal hold limitato a dati, persone, intervallo e procedimento. Storage freddo e deduplica contengono i costi. Poteri: AUP precisa, scala da rifiuto della generazione a chiusura; intervento immediato per illegalità grave, frode, sicurezza o rischio imminente, altrimenti motivo specifico, preavviso/cura, ricorso, esportazione sicura e rimborso quando dovuto. La Gallery resta editorialmente discrezionale; l'account non si chiude per antipatia. Autorità: canale dedicato, identità/competenza/base legale validate, minimo necessario, registro, avviso salvo divieto, emergenza solo per morte o grave danno fisico imminente e obblighi legali specifici; nessun pulsante informale «manda alla polizia» e nessuna consegna automatica dell'intero database. Prima dell'attivazione vanno revisionati da un legale italiano Privacy, Condizioni, AUP, condizioni Gallery, DSA, trasferimenti/fornitori, eventuale DPIA e trasparenza AI Act/C2PA, poi tradotti in tutte le lingue supportate.

---

### 107 · 119 · Collaudare account/Community dopo la migrazione Admin — *chiesta da Marco il 12/8; migrazione verificata il 13/8*

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** Con la migrazione già applicata, provare in anteprima con due account ownership, salvataggio, nuova pubblicazione, ritiro, copia e revisioni; chiudere soltanto dopo il collaudo vivo.

**Confine completo:** Il codice non equivale ancora alla funzione collaudata. Il pannello Admin mostra 85 voci applicate, comprese le strutture Planner/Community previste: non si chiede più di rieseguire la migrazione. Restano anteprima privata e due account reali per ownership, salvataggio, nuova pubblicazione, ritiro, copia e revisioni. Soltanto quel collaudo può chiudere la voce.

---

### 108 · 120 · Collaudare Salva, riapri e correggi sul cloud — *chiesta da Marco il 12/8; migrazione verificata il 13/8*

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** Con la migrazione già applicata, provare con due account salvataggio, riapertura, conflitto fra schede, quote 3/50/250, recupero e PDF identico dopo riapertura.

**Confine completo:** Il prodotto è implementato nel codice e lo schema è applicato: documento versionato, snapshot tema, locale/cloud, recupero, revisioni, Apri/Rinomina/Duplica/Cestino/Ripristina e PDF identico dopo riapertura. Restano due account reali, conflitto fra due schede, quote 3/50/250 e recupero. Non dichiarare il collaudo completo prima di quelle prove.

---

### 109 · 121 · Collaudare font Unicode e preflight KDP sul runtime finale — *chiesta da Marco il 12/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Misurare su anteprima Vercel il pacchetto font da circa 52 MiB e il picco memoria Unicode/456; poi fare una prova di stampa. PDF/X e CMYK restano fuori dal confine attuale.

**Confine completo:** Core implementato: sette famiglie Noto TTF/OFL verificate coprono latino, greco, cirillico, arabo, cinese SC/TC, giapponese e coreano; fallback di stile controllato, font incorporati, preflight su pagine, trim/bleed, safe area, gutter, link e glifi. I font statici pesano circa 52 MiB; un PDF Unicode da 456 pagine ha toccato circa 476 MiB nel banco locale. Restano benchmark nell'anteprima Vercel e prova di stampa. PDF/X, CMYK e crocini restano futuri e non sono una promessa corrente.

---

### 110 · 122 · Chiudere i test automatici lunghi e Community autenticata — *chiesta da Marco il 12/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Dopo le migrazioni, eseguire E2E autenticato con due account e database; rendere permanente anche il confronto raster. Gli altri gate 91/456, Unicode, KDP, mobile, build e budget sono già verdi.

**Confine completo:** Ripetibili adesso: 91/456 pagine reali, export server, KDP senza link, Unicode, Planner salvato, mobile, accessibilità, build e budget. La suite Planner conta 193 prove e l'intera suite 2.769. Restano il confronto raster permanente nel gate e soprattutto l'E2E con database e due account reali per ownership, conflitto, pubblicazione, ritiro e copia dopo le migrazioni Admin.

---

### 111 · 123 · Completare calendario internazionale e fonti Pro — *chiesta da Marco il 12/8; ampliata con Google, calendari lunari, sport e feste locali*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Configurare e provare OAuth Google con due account, poi aggiungere selezione delle suddivisioni regionali e completare le etichette PDF; schema, paese, durata e festività sono già collegati.

**Confine completo:** Core consegnato nel codice: paese distinto dalla lingua, primo giorno visibile, durata libera 1–24 mesi, festività OpenHolidays versionate/personalizzate e filtro che non spaccia le feste regionali o comunali per nazionali. Il pannello Fonti calendario Pro collega Google Calendar in sola lettura con consenso separato, importa file .ics e feed ICS, offre privacy «titoli»/«solo occupato» e incorpora nel Planner soltanto uno snapshot senza token o URL segreti. Pro ha 5 fonti e 2 account Google; Ultra 20 fonti e 5 account. Gli eventi compaiono davvero su mese, settimana e giorno nell'anteprima e nel PDF. Confine onesto: il calendario lunare o sportivo entra se Google lo espone come vero calendario selezionabile oppure tramite un feed ICS; una semplice modalità visiva di Google non è una fonte sincronizzabile. Restano applicare v58, configurare l'OAuth Google, collaudare due account reali, aggiungere la selezione delle suddivisioni regionali e completare le etichette PDF in tutte le lingue.

---

### 112 · 125 · Community con ricerca, autori e moderazione — *chiesta da Marco il 12/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Collegare al client ricerca e paginazione già disponibili; aggiungere autore, attribuzione, preferiti, segnalazioni, moderazione Admin, licenza e audit.

**Confine completo:** Il backend sa paginare e cercare, ma il client mostra soltanto i primi 24 e perde l'autore. Servono query e filtri, caricamento successivo, profilo autore, attribuzione, descrizione e licenza d'uso, preferiti, segnalazione, moderazione Admin, ritiro e audit. Copiare deve restare uno snapshot indipendente e i contatori idempotenti. Consultare e copiare per uso personale resta Gratis; pubblicazione autore avanzata, collezioni e strumenti editoriali possono essere Pro; vendita e licenza commerciale non entrano senza regole legali.

---

### 113 · 126 · Import/export temi e riconciliazione offline — *chiesta da Marco il 12/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Esporre Importa/Esporta tema con anteprima, backup, migrazione di schema e scelta esplicita nei conflitti fra copia locale e cloud.

**Confine completo:** Le funzioni pure esistono ma non hanno interfaccia. Servono Esporta JSON, Importa con anteprima e conferma, backup prima di replace, migrazioni di schema, recupero delle voci sane, conflitti locale/cloud espliciti e scelta fra le due revisioni senza perdere la bozza. Il trasferimento manuale di un tema personale può restare Gratis; sync multi-dispositivo, cronologia e riconciliazione automatica sono capacità Pro.

---

### 114 · 127 · Far crescere il catalogo Planner senza perdere provenienza — *chiesto da Marco il 12/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Aggiungere gestione Admin/versionata, traduzioni, ricerca e nuove collezioni licenziate al catalogo built-in già funzionante.

**Confine completo:** Catalogo built-in consegnato: 4 planner, 4 tracker, 5 carte, 3 pattern e 4 temi premium con anteprime PDF vere, compatibilità profilo/formato, piano minimo e provenienza; le dieci famiglie storiche restano Gratis. Restano catalogo dinamico/Admin, revisioni pubblicate, ricerca più ricca, traduzioni editoriali e nuove collezioni con licenza verificata.

---

### 115 · 128 · Chiudere livello commerciale e prodotto Planner futuro — *chiesta da Marco il 12/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Definire con Marco e un legale licenza commerciale e seller kit; soltanto dopo progettare nome, SKU, prezzi, checkout, SSO, sconto Pro e accesso Ultra del prodotto separato.

**Confine completo:** Già funzionanti nel codice: Pagina viva con URL/QR stabile, proposta AI con conferma, e ZIP Etsy dichiarato bozza. Non ancora consegnati: licenza commerciale e diritti sui file, listing/seller kit definitivo, varianti in serie, app Planner separata, nome/dominio, SKU, listino, checkout, SSO, percentuale di sconto Pro e accesso Ultra. Nessuna di queste condizioni va inventata nel codice. Il core deve restare condiviso, non un fork divergente. L'export account è autenticato e ricalcola firma/piano sul server; tuttavia la protezione premium non è DRM contro una quasi-copia ricostruita a mano, finché gli snapshot premium non restano opachi sul server.

---

### 116 · 112 · Ritocco del ritratto, e gli effetti «cartone» — *proposta mia, dall'analisi di PaddleGAN chiesta da Marco il 12/8 · da studiare*

**🟡 PARZIALE** · **🌍 Io + esterno**

**Prossimo passo:** Prima di scegliere un motore, verificare uso commerciale di codice, singoli pesi e dati; se supera il controllo, progettare ritocco volto lato server e gli effetti come capacità interne.

**Confine completo:** Sono due ipotesi, non due modelli approvati. AnimeGANv2 (18 MB) e photo2cartoon (21 MB) sono abbastanza piccoli da meritare una prova tecnica nel browser, ma il peso dice soltanto che il download e' sostenibile: non concede diritti commerciali. La licenza Apache-2.0 di PaddleGAN copre il codice del framework, non automaticamente ogni checkpoint ne' i dati con cui e' stato addestrato. Prima di esportare o incorporare qualunque modello vanno verificati, modello per modello, licenza del codice, licenza del singolo peso, provenienza e condizioni dei dati, uso commerciale e obblighi di attribuzione; in assenza di una risposta chiara si prende soltanto l'idea. GFPGAN (293 MB) non entra nel browser e non diventa per questo una funzione Pro certa: un eventuale servizio server si valuta soltanto con un modello o fornitore commercialmente autorizzato, costo e tempi misurati, consenso esplicito, regione, conservazione e cancellazione dichiarate. Un volto e' un dato personale. Il confine di prodotto resta il restauro, non il cambio d'identita'.

---

### 117 · 113 · Il pennello dice cosa vuole, non solo dove — *proposta mia, dall'analisi di MagicQuill chiesta da Marco il 12/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Trasformare la sola gomma in tre pennelli espliciti — aggiungi, togli, ricolora — con risultato modificabile, undo unico e nessun campo di testo obbligatorio.

**Confine completo:** Oggi la Gomma Magica e' muta: si pennella e si cancella, punto. L'idea e' che l'intenzione la dichiari lo strumento invece di un campo di testo — tre pennelli: aggiungi, togli, ricolora. ⚠️ Di MagicQuill si prende l'idea e nient'altro: e' CC BY-NC 4.0, letto nel file LICENSE e non nel README, e la regola 7 dice che da una CC-NC si prende solo ispirazione, mai codice ne' pesi. E comunque non entrerebbe: 25 GB di pesi e una GPU da 8 GB. Il confine: si costruisce sul motore che abbiamo gia' (src/lib/inpaint.ts), non si apre un modello nuovo. «Togli» e' il motore di oggi, «ricolora» e' una regolazione locale, e solo «aggiungi» aspetta la V2 dell'inpainting. ⚠️ E la V2 ha un problema che nessuno stava guardando: la roadmap la stima 2-3 giorni su MI-GAN onnx, ma la repo di MI-GAN ha l'ultimo commit a novembre 2024, nessuna release e nessun peso pubblicato, e su Hugging Face una versione ONNX non l'ho trovata. Il lavoro vero e' l'esportazione, e non e' stimato.

---

### 118 · 114 · Il confronto prima e dopo, dentro l'operazione — *proposta mia, dall'analisi di filerobot-image-editor chiesta da Marco il 12/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Aggiungere un confronto prima/dopo trascinabile dentro le operazioni AI, accessibile da tastiera e gesto, senza duplicare il file né alterare l'undo.

**Confine completo:** Un cursore che scopre l'originale sotto il risultato, per rimozione sfondo, ingrandimento, gomma magica e filtri. Cercato nell'editor: non c'e'. ⚠️ Non e' la voce 41: quella confronta due versioni salvate, questa vive dentro una singola operazione — e' il gesto che rende visibile il valore di una funzione AI nel momento esatto in cui finisce, che e' anche il momento in cui l'utente decide se fidarsi. Si fa in canvas, nessuna dipendenza nuova. ⚠️ Di filerobot si prende l'idea, non il codice: e' MIT ma gira su Konva e noi su Fabric.js — stessa situazione di vue-fabric-editor nel documento 05, si traducono i moduli. E il resto del suo elenco ce l'abbiamo gia': luminosita', contrasto, tinta, saturazione, nitidezza, sfocatura, vibranza, grana e vignettatura sono tutte nell'editor, misurate.

---

### 119 · 115 · Una diapositiva-immagine torna modificabile — *proposta mia, dall'analisi di image-to-editable-ppt-skill chiesta da Marco il 12/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Prototipare un import deterministico: OCR→caselle di testo, geometria semplice→forme, resto→immagine dichiarata; misurare fedeltà e tempo prima di promettere PPTX completo.

**Confine completo:** ⚠️ C'e' un'asimmetria, e non era scritta da nessuna parte: con pptxgenjs esportiamo in PowerPoint, ma un PPTX o una diapositiva-immagine di qualcun altro non si importano. Chi arriva da un altro strumento porta i suoi file: e' la stessa leva per cui l'import PSD era stato definito «un differenziatore enorme» nel documento 05. La tassonomia da rubare e' la parte che oggi manca ai Livelli Magici: il testo leggibile torna casella di testo, la geometria semplice torna forma, e cio' che non si smonta resta un'immagine dichiarata invece di essere indovinata. ⛔ Il confine lo dettano gli autori stessi di quella skill: la ricostruzione a colpi di agente costa oltre dieci minuti a pagina, dieci pagine bruciano una quota di cinque ore, e loro scrivono di non usarla senza un bisogno forte. Qui si fa deterministico e istantaneo, come i Livelli Magici di oggi — e se una pagina non si smonta, lo si dice invece di inventarla.

---

### 120 · 142 · Template professionali, community e contributori — *recuperata e riconciliata il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Questa voce è il programma completo dei template, della community e dei contributori: il testo integrale con obiettivo, fasi, modello dati, revisioni, tag, moderazione, idoneità a Contributore e SEO vive nel blocco…

**Confine completo:** Stato: 🟡 PARZIALE. Tipi: ✨ nuova implementazione · 🔧 miglioramento tecnico · 🎨 miglioramento grafico/UX. Questa voce è il programma completo dei template, della community e dei contributori: il testo integrale con obiettivo, fasi, modello dati, revisioni, tag, moderazione, idoneità a Contributore e SEO vive nel blocco «Template professionali, community e contributori di Immaginia» più in basso in questo file e resta la fonte di verità; questa riga lo riassume senza duplicarlo. Cosa esiste: editor esistente, primi template incorporati, base di tag e progetti. Cosa manca: modifica completa via editor, revisioni e pubblicazione sicura, tag strutturati, template pubblici derivati dai progetti degli utenti, moderazione, idoneità Contributore, pagine pubbliche e SEO. Confine: non costruire un secondo editor; ogni capacità si aggancia a quello esistente, e la bellezza e il piacere d uso dei modelli sono un requisito, non un di più. Criteri di accettazione: ogni punto del blocco integrale ha una prova; ecosistema creator con provenienza e attribuzione leggibili; nessuna regressione dell editor. Dipendenze/licenze: nessun asset o template di terzi importato senza verifica commerciale; grammatica e provenienza proprie; analytics dei modelli senza dati personali. Prove: i gate del blocco integrale e le suite editor esistenti. Collegamenti: #141 è la tappa di prodotto di questo programma; #125 ne condivide moderazione e attribuzione; #149 ne deriva le famiglie tramite Style/Remix; senza duplicare le funzioni già descritte in #136–#141.

---

### 121 · 143 · Rilevamento affidabile del browser per l'automazione — *recuperata e riconciliata il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Cosa manca: l integrazione coordinata su main e la pubblicazione.

**Confine completo:** Stato: 🟡 PARZIALE, commit locale non integrato su main né pubblicato. Tipi: 🐛 correzione bug · 🔧 miglioramento tecnico. Cosa esiste: una precedenza deterministica — CHROMIUM_PATH esplicito e valido vince sempre; in sua assenza si usa l eseguibile esatto di Playwright solo se esiste ed è eseguibile; poi Chrome di sistema incluso /opt/google/chrome/chrome; un percorso esplicito ma non valido restituisce un errore chiaro invece di ripiegare in silenzio. La prova deterministica è già presente. Cosa manca: l integrazione coordinata su main e la pubblicazione. Confine: nessun ripiego silenzioso; l errore va reso visibile. Criteri di accettazione: i cinque casi di precedenza restano verdi dopo l integrazione; nessuna regressione dell automazione. Dipendenze/licenze: solo Playwright e Chrome di sistema, nessuna dipendenza nuova. Prove: la controprova deterministica esistente, mantenuta nel gruppo che gira in CI. Collegamenti: specifica storica integrale conservata nell appendice «Altre voci dimenticate recuperate».

---

### 122 · 144 · Sei difetti di navigazione e scrittura nell'editor — *recuperata e riconciliata il 16/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Stato: 🔴 NON INIZIATA; la diagnosi è registrata, nessuno dei sei criteri consegnato. Tipi: 🐛 correzione bug · 🎨 miglioramento grafico/UX. A Blocchi di contenuto: tenerli in Elementi è una scelta esplicita nel…

**Confine completo:** Stato: 🔴 NON INIZIATA; la diagnosi è registrata, nessuno dei sei criteri consegnato. Tipi: 🐛 correzione bug · 🎨 miglioramento grafico/UX. A Blocchi di contenuto: tenerli in Elementi è una scelta esplicita nel sorgente; la soluzione è una categoria «Blocchi», non un trasloco cieco. B Persistenza sottocategorie: il componente è fuori da ogni condizione view e compare in coda a Forme, Frecce e altre viste; rendere esplicita l appartenenza alla vista e provarne presenza/assenza. C Cursore: difetto visivo confermato, causa non provata; testare testo normale/grassetto, font caricato e lazy, zoom 25/50/100/200%, ridimensionamento e riapertura, confrontando il caret Fabric con il grafema reale. D Anteprime template: gli asset esistono ma il pannello non gestisce onError; distinguere asset mancante, URL guasto e caricamento, con fallback dignitoso. E Correttore italiano: public/dict/it.txt non contiene «elettricista»; costruire un corpus di parole comuni e forme flesse da fonti compatibili, misurando precisione e falsi positivi, mantenendo «Aggiungi al dizionario». F Tutti i formati: introdurre all come vista, non come sesta copia dei dati, mantenendo le cinque categorie, formato personalizzato, tastiera, lettore di schermo, telefono e 36 lingue. Criteri di accettazione: prima controprove rosse per ogni difetto, poi correzione minima; nessuna eccezione per la sola parola «elettricista» e nessun placeholder che nasconda un URL rotto. Dipendenze/licenze: dizionario da fonti compatibili con l uso commerciale. Prove: sei controprove indipendenti. Collegamenti: #138 (libreria creativa) e #142 (template) per anteprime e categorie, senza duplicarne le funzioni.

---

### 123 · 145 · Roadmap pubblica professionale, sintetica e riservata — *recuperata e riconciliata il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Stato: 🟡 PARZIALE, candidata locale non integrata né pubblicata. Tipi: 🐛 correzione bug · 🎨 miglioramento grafico/UX. Difetto reale: la pagina pubblica presenta ancora troppo diario tecnico e informazioni interne;…

**Confine completo:** Stato: 🟡 PARZIALE, candidata locale non integrata né pubblicata. Tipi: 🐛 correzione bug · 🎨 miglioramento grafico/UX. Difetto reale: la pagina pubblica presenta ancora troppo diario tecnico e informazioni interne; dichiarare «i dettagli restano privati» non basta se il resto espone riferimenti operativi. Tracciamento recuperato: il ramo pulito codex/139-roadmap-professionale contiene il commit 9dfa02617d44a783d0495dfd54a8cb615476d7c9 che tocca pagina, controllo di coerenza e prova browser; il numero del ramo è sbagliato perché 139 sono i dati visuali, e l etichetta provvisoria 142 di un vecchio inventario non è il numero canonico — questa voce 145 elimina l ambiguità. Soluzione: mantenere ROADMAP.md completo come registro interno e costruire la pagina pubblica da un modello curato con soli risultati, vantaggi per chi usa Immaginia, priorità comprensibili e prossimi traguardi; escludere per progettazione nomi e contatti, costi e limiti interni, fornitori, infrastruttura, percorsi, credenziali, procedure di rilascio, incidenti e istruzioni operative. Criteri di accettazione: scansione dell HTML renderizzato; controprove che inserendo dati riservati fittizi rendano rosso il gate; pagina accessibile su telefono e desktop; nessun collegamento dalla superficie pubblica al registro interno. Dipendenze/licenze: nessuna dipendenza nuova; integrazione su un ramo fresco dalla main. Prove: gate anti-fuga e prova browser. Confine: pubblicazione solo dopo audit e autorizzazione esplicita. Collegamenti: privacy e sicurezza condivise con #129 (Gallery) e #130.

---

### 124 · 146 · Salvataggio affidabile e comando manuale visibile «Salva ora» — *recuperata e riconciliata il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Cosa manca: non è visibile, su telefono non è utilizzabile e, quando la mutazione fallisce, la navbar mostra solo «Salvataggio non riuscito» senza pulsante Salva ora/Riprova; il messaggio ricorre e va trovata la causa,…

**Confine completo:** Stato: 🟡 PARZIALE, meccanismo presente ma esperienza e affidabilità insufficienti. Tipi: 🐛 correzione bug · ✨ nuova implementazione · 🎨 miglioramento grafico/UX. Cosa esiste: l editor autosalva e intercetta Ctrl/Cmd+S chiamando save(true), quindi una via manuale tecnica c è. Cosa manca: non è visibile, su telefono non è utilizzabile e, quando la mutazione fallisce, la navbar mostra solo «Salvataggio non riuscito» senza pulsante Salva ora/Riprova; il messaggio ricorre e va trovata la causa, non nascosta. Diagnosi: riprodurre conservando risposta e categoria dell errore — rete, sessione/autorizzazione, 409, payload troppo grande, immagine non serializzabile, limite server o 5xx — senza dati sensibili nei log; lo stato distingue sporco, in coda, in salvataggio, salvato, fallito e ambiguo, e un errore non diventa mai «Salvato» finché il server non conferma. Soluzione: un comando accessibile Salva ora in barra e menu mobile che in errore diventa Riprova e usa la coda unica dell autosalvataggio con flush, senza PATCH parallele; mostra l ora dell ultimo salvataggio confermato, impedisce doppi clic e offre «Scarica una copia del progetto completo» se il server non risponde. Criteri di accettazione: controprove per rete, 401, 409, 413 e 500; un clic una sola richiesta; il successo rimuove l errore; ricaricando torna il JSON confermato; il fallimento non perde undo, pagine, immagini o titolo; desktop, telefono, tastiera e 36 lingue. Dipendenze/licenze: nessuna dipendenza nuova. Prove: cinque controprove di errore più il percorso felice. Collegamenti: privacy dei log condivisa con #135; nessuna duplicazione del motore di salvataggio.

---

### 125 · 147 · «2 mesi gratis» solo sul pagamento annuale — *recuperata e riconciliata il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Stato: 🟡 PARZIALE — correzione integrata su main al commit 732a8c66, riportata pubblicata in produzione dalla riconciliazione del 16/8; resta la verifica finale sul sito vivo.

**Confine completo:** Stato: 🟡 PARZIALE — correzione integrata su main al commit 732a8c66, riportata pubblicata in produzione dalla riconciliazione del 16/8; resta la verifica finale sul sito vivo. Tipi: 🐛 correzione bug. Comportamento originale: con ?periodo=mensile il link Mensile riceveva aria-current e i prezzi passavano alla periodicità mensile, ma il contrassegno prezzi-sconto-annuale continuava a dire «2 mesi gratis». Causa: il paragrafo dello sconto veniva reso sempre, fuori da ogni condizione, e mesiRegalati(proMese, proAnno) descrive il confronto annuale, non il piano mensile. Soluzione: rendere il badge solo nel ramo annuale, rimuoverlo dal DOM e dall albero accessibile passando a Mensile, senza placeholder vuoto né salto delle schede, e ripristinarlo tornando ad Annuale con il valore derivato dal listino canonico. Criteri di accettazione: Annuale → un solo badge corretto; Mensile via URL e dopo clic → zero badge e zero annuncio per lettore di schermo; ritorno ad Annuale → badge ripristinato; prezzi Pro/Ultra e aria-current coerenti; desktop e telefono; nessuna regressione alla beta né duplicazione della formula. Dipendenze/licenze: nessuna dipendenza nuova; il valore viene dal listino canonico. Prove: controprove sui due periodi e sull albero accessibile. Collegamenti: la specifica storica e la nota di stato restano nell appendice «Altre voci dimenticate recuperate»; nessun prezzo scritto a mano.

---

### 126 · 148 · Magic Start — dal foglio bianco a una prima proposta — *recuperata e riconciliata il 16/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Cosa manca: un Magic Start che da poche scelte o da un prompt propone una prima composizione già bella e modificabile a livelli, non un placeholder rasterizzato.

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione · 🎨 miglioramento grafico/UX. Cosa esiste: l editor e i generatori sono presenti, ma l ingresso è un foglio bianco. Cosa manca: un Magic Start che da poche scelte o da un prompt propone una prima composizione già bella e modificabile a livelli, non un placeholder rasterizzato. Confine: ogni proposta deve nascere modificabile e piacevole; il piacere d uso è un requisito. Criteri di accettazione: dal prompt alla tela in un passo; livelli veri; nessuna anteprima che poi esce diversa; accessibile da tastiera, telefono e 36 lingue. Dipendenze/licenze: riusa i motori di generazione già collegati, con i loro tetti di spesa; nessuna dipendenza esterna nuova senza verifica commerciale. Prove: controprova che il risultato è a livelli e riapribile. Collegamenti: condivide l ingresso con #138 (libreria creativa unificata) e alimenta #142 (template) e #153 (AI canvas) senza duplicarne le funzioni.

---

### 127 · 149 · Style/Remix — stile riusabile e remix con provenienza — *recuperata e riconciliata il 16/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Cosa manca: estrarre da un progetto una definizione di stile — colori, tipografia, spaziature, trattamento immagini — e applicarla o remixarla su altri progetti, con provenienza e attribuzione visibili.

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione · 🎨 miglioramento grafico/UX. Cosa esiste: progetti e template, ma nessun modo di catturare uno stile e riusarlo. Cosa manca: estrarre da un progetto una definizione di stile — colori, tipografia, spaziature, trattamento immagini — e applicarla o remixarla su altri progetti, con provenienza e attribuzione visibili. Confine: condivisione e remix sono permessi separati e opt-in, non una sola spunta; nessun addestramento implicito. Criteri di accettazione: stile estratto e riapplicato in modo deterministico; catena di attribuzione conservata; licenza d uso comprensibile; privacy dei progetti privati intatta. Dipendenze/licenze: licenze a strati per privato, remix e marketing; confini delle dipendenze verificati. Prove: controprova che il remix conserva provenienza e non tocca i progetti privati. Collegamenti: #125 (Community) fornisce autori, moderazione e attribuzione; #142 (template) ne riceve le famiglie; ecosistema creator condiviso, senza duplicare le funzioni di #129 (Gallery).

---

### 128 · 150 · Memories — raccolte di ricordi private per impostazione — *recuperata e riconciliata il 16/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Cosa manca: raccolte di Memories private per impostazione predefinita, con condivisione opt-in, e un analytics che misura senza dati personali.

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione · 🎨 miglioramento grafico/UX. Cosa esiste: progetti e immagini generate restano dell utente, ma non c è un contenitore di ricordi. Cosa manca: raccolte di Memories private per impostazione predefinita, con condivisione opt-in, e un analytics che misura senza dati personali. Confine: privata all origine; nessuna pubblicazione o addestramento senza consenso separato; PhotoBook resta la voce #136 e non si duplica il suo core né il suo renderer. Criteri di accettazione: creazione, ordinamento e ricerca delle raccolte; condivisione revocabile; nessun ricordo lascia la raccolta senza un sì esplicito. Dipendenze/licenze: riusa l archivio esistente; conservazione motivata come in #130. Prove: controprova che una raccolta nasce privata e che la condivisione è reversibile. Collegamenti: #136 (PhotoBook) trasforma i ricordi in un libro bello; #135 (rimozione e archivio) per privacy e cancellazione; senza duplicare le funzioni di #136–#141.

---

### 129 · 151 · Collaborative Book — un libro a più mani in tempo reale — *recuperata e riconciliata il 16/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Cosa manca: un Collaborative Book con presenza, ruoli e permessi, e convergenza CRDT senza perdite su pagine, testo e immagini.

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione · 🔧 miglioramento tecnico. Cosa esiste: documenti e revisioni sul cloud, ma senza modifica simultanea di un libro. Cosa manca: un Collaborative Book con presenza, ruoli e permessi, e convergenza CRDT senza perdite su pagine, testo e immagini. Confine: si appoggia al motore di collaborazione simultanea; non si costruisce un secondo trasporto. Criteri di accettazione: due sessioni sullo stesso libro convergono; permessi rispettati; riconnessione senza perdite; conflitti risolti in modo prevedibile; privacy e sicurezza dei contenuti. Dipendenze/licenze: confronto fra trasporto gestito e VPS su costi e affidabilità; confini delle dipendenze verificati. Prove: controprova di convergenza e di riconnessione. Collegamenti: #134 (collaborazione simultanea come Google Docs e Canva) è il motore condiviso; si integra con #136 (PhotoBook) e #150 (Memories) senza duplicarne le funzioni.

---

### 130 · 152 · Riflusso intelligente del formato — *recuperata e riconciliata il 16/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Cosa manca: un riflusso intelligente che, cambiando formato o dimensione, ricolloca testo e blocchi rispettando gerarchia, zone ammesse, densità e limiti di testo, senza sovrapposizioni né testo tagliato.

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: 🔧 miglioramento tecnico · 🎨 miglioramento grafico/UX. Cosa esiste: i formati e i preset ci sono, ma il cambio di formato non ridispone il contenuto. Cosa manca: un riflusso intelligente che, cambiando formato o dimensione, ricolloca testo e blocchi rispettando gerarchia, zone ammesse, densità e limiti di testo, senza sovrapposizioni né testo tagliato. Confine: deterministico e reversibile; nessuna rasterizzazione. Criteri di accettazione: i casi estremi — testo lungo, molte immagini, formati verticali e orizzontali — restano leggibili; undo unico; accessibile. Dipendenze/licenze: nessuna dipendenza nuova. Prove: controprove che riempiono i casi estremi e verificano l assenza di sovrapposizioni. Collegamenti: condivide la grammatica di zone e densità con #142 (template) e #141; senza duplicarne le funzioni.

---

### 131 · 153 · AI canvas — una tela che collabora alla composizione — *recuperata e riconciliata il 16/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Cosa manca: un AI canvas dove l assistente propone, sistema e completa la composizione mantenendo livelli veri — titolo, sottotitolo, pulsante e logo non si cuociono nell immagine.

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione · 🎨 miglioramento grafico/UX. Cosa esiste: generazione AI di immagini e strumenti di editing separati. Cosa manca: un AI canvas dove l assistente propone, sistema e completa la composizione mantenendo livelli veri — titolo, sottotitolo, pulsante e logo non si cuociono nell immagine. Confine: l assistente propone, la persona conferma; bellezza e piacere d uso sono requisiti; nessuna anteprima che poi esce diversa. Criteri di accettazione: ogni suggerimento è modificabile e reversibile; confronto prima/dopo integrato; accessibile da tastiera e gesto; tetti di spesa rispettati. Dipendenze/licenze: riusa i motori già collegati con i loro costi; nessuna dipendenza nuova senza verifica commerciale. Prove: controprova che i livelli restano separati e che l undo è unico. Collegamenti: #114 (confronto prima e dopo) è il gesto condiviso; #148 (Magic Start) è l ingresso; #12 e #15 per hero a livelli; senza duplicarne le funzioni.

---

### 132 · 154 · Tabelle professionali — *recuperata e riconciliata il 16/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Cosa manca: tabelle professionali con righe, colonne, intestazioni, unione celle, stili, allineamenti, Brand Kit e import da CSV/TSV, che restano dati modificabili nel progetto e non immagini.

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione · 🎨 miglioramento grafico/UX. Cosa esiste: i grafici sono passati a nove tipi e accettano dati testuali, ma non ci sono tabelle vere. Cosa manca: tabelle professionali con righe, colonne, intestazioni, unione celle, stili, allineamenti, Brand Kit e import da CSV/TSV, che restano dati modificabili nel progetto e non immagini. Confine: nessuna rasterizzazione; accessibilità come requisito. Criteri di accettazione: creazione e modifica dopo l inserimento; intestazioni annunciate al lettore di schermo; riapertura, undo ed export verificati; telefono e 36 lingue. Dipendenze/licenze: nessuna dipendenza nuova. Prove: controprove su modifica, accessibilità e riapertura. Collegamenti: #139 (dati visuali completi e modificabili) condivide il modello dati e l import CSV/TSV/JSON; complementare ai grafici senza duplicarne le funzioni.

---

### 133 · 155 · Strumenti creativi strutturali — *recuperata e riconciliata il 16/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Cosa manca: griglie e guide, allineamenti e distribuzione intelligenti, blocchi e componenti riusabili, così la composizione è precisa e la bellezza è raggiungibile senza fatica.

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione · 🔧 miglioramento tecnico. Cosa esiste: una libreria creativa in crescita, ma senza strumenti strutturali. Cosa manca: griglie e guide, allineamenti e distribuzione intelligenti, blocchi e componenti riusabili, così la composizione è precisa e la bellezza è raggiungibile senza fatica. Confine: ogni strumento resta modificabile e reversibile; il piacere d uso è un requisito. Criteri di accettazione: allineamenti e distribuzione deterministici; componenti aggiornabili in un posto solo; undo unico; accessibile. Dipendenze/licenze: nessuna dipendenza nuova; provenienza degli asset verificata. Prove: controprove su allineamento, distribuzione e aggiornamento dei componenti. Collegamenti: #138 (libreria creativa unificata e piacevole) è la casa di questi strumenti; si coordina con #152 (riflusso) e #142 (template) senza duplicarne le funzioni.

---

### 134 · 156 · Traduzione completa dell'immagine — *recuperata e riconciliata il 16/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Cosa manca: rilevare tutto il testo in un immagine, tradurlo conservando posizione, stile, colore e leggibilità, mostrando il testo originale e permettendo revisione; conservare nomi, numeri e negazioni.

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione · 🔧 miglioramento tecnico. Cosa esiste: OCR e resa del testo separati, ma nessuna traduzione integrale dell immagine. Cosa manca: rilevare tutto il testo in un immagine, tradurlo conservando posizione, stile, colore e leggibilità, mostrando il testo originale e permettendo revisione; conservare nomi, numeri e negazioni. Confine: se un passaggio fallisce si mostra l originale, mai una traduzione inventata; privacy dei contenuti rispettata. Criteri di accettazione: testo tradotto in caselle modificabili, non rasterizzato; nomi/numeri/negazioni conservati; copertura di più lingue; nessuna anteprima che poi esce diversa. Dipendenze/licenze: modello di traduzione con licenza commerciale verificata; confini delle dipendenze espliciti; costi a consumo con tetto. Prove: controprove su fedeltà, negazioni e ripiego all originale. Collegamenti: #107 (traduzione/ottimizzazione del prompt) condivide i principi di conservazione; #144-E (correttore) per la qualità linguistica; senza duplicarne le funzioni.

---

### 135 · 158 · Convertire un video in audio — *chiesta da Marco il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Cosa manca perché sia davvero «convertire»: (a) ⚠️ -acodec copy (page.tsx:1685) non converte niente: cambia solo il contenitore, quindi da mp4/mov/m4v esce .m4a (AAC) e da tutto il resto .ogg — niente MP3, niente WAV,…

**Confine completo:** Parole di Marco: «Aggiungi la possibilità di convertire video in audio». Stato: 🟡 PARZIALE — esiste già qualcosa, ma non è una conversione. Misurato il 16/8. Nello Studio Video c'è il comando «Estrai audio (.m4a)»: funzione extractAudio in src/app/video/page.tsx:1671-1699, pulsante a src/app/video/page.tsx:2444-2447, etichetta video.audio in src/lib/i18n/it.ts:133. Il sottotitolo della pagina lo promette già ai visitatori — «Taglia, estrai l'audio o cattura un fotogramma» (src/lib/i18n/it.ts:124) — e tutto avviene nel browser con ffmpeg.wasm: il file non esce dal computer. Cosa manca perché sia davvero «convertire»: (a) ⚠️ -acodec copy (page.tsx:1685) non converte niente: cambia solo il contenitore, quindi da mp4/mov/m4v esce .m4a (AAC) e da tutto il resto .ogg — niente MP3, niente WAV, nessuna scelta di formato o di bitrate. È esattamente la parola che Marco ha usato, e oggi non c'è; (b) funziona solo sulla clip selezionata, e solo se è un video (page.tsx:1672): non sul montaggio finito, non su un file lasciato fuori dalla sequenza, non su più file insieme; (c) se il video non ha traccia audio -acodec copy fallisce e il messaggio mostrato è la stringa grezza di ffmpeg (page.tsx:1696), non «questo video non ha audio»; (d) non esiste nessuna porta d'ingresso fuori dallo Studio Video: niente pagina-strumento come /collage o /rimuovi-sfondo, quindi nessuna riga in src/app/sitemap.ts — chi cerca «convertire video in audio» non trova Immaginia. Duplicato? No. La voce 6 (ritaglio e keyframe) e la 91 (timeline a più tracce) sono altre due cose e nessuna delle due nomina l'estrazione dell'audio. Criteri per dirla chiusa: si sceglie il formato d'uscita fra almeno MP3 e WAV e il file esce ricodificato per davvero; si può estrarre dal montaggio intero oltre che da una clip; un video muto lo dice con parole sue; una prova in browser che legge i byte del file prodotto e ne verifica il formato — non l'esistenza del pulsante. Non verificato: nessuna prova automatica esegue ffmpeg.wasm per davvero (limite già dichiarato dalla voce 6), quindi il comando di oggi è letto nel codice, non visto girare.

---

### 136 · 159 · Inserire un video in un progetto grafico — *chiesta da Marco il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** La lettura che assumo, e che va confermata: il vuoto vero è (b), perché (a) è già consegnato — ma Marco non ha detto in quale superficie, e la differenza è fra «già fatto» e un lavoro grosso.

**Confine completo:** Parole di Marco: «Aggiungi la possibilità di inserire un video». Stato: 🟡 PARZIALE, e dipende da DOVE — sono due risposte opposte. Misurato il 16/8. (a) Nello Studio Video esiste già: il campo di caricamento della timeline accetta video/*,image/* (src/features/video/timeline.tsx:618) e addFiles (src/app/video/page.tsx:744-775) crea una clip kind: "video" leggendone la durata dai metadati. (b) Nell'editor grafico non esiste: ogni ingresso file accetta soltanto immagini — src/features/editor/components/image-sidebar.tsx:178, frame-sidebar.tsx:232 e :421, qr-sidebar.tsx:624, watermark-panel.tsx:176 — e in tutto src/features/editor/ la parola «video» compare solo come formato di uscita della registrazione (utils/editor-animation.ts:80-83). Sulla tela di Fabric non c'è nessun oggetto video. ⚠️ La lettura che assumo, e che va confermata: il vuoto vero è (b), perché (a) è già consegnato — ma Marco non ha detto in quale superficie, e la differenza è fra «già fatto» e un lavoro grosso. Cosa manca per (b): un oggetto video sulla tela, con anteprima e fotogramma di copertina; la riproduzione dentro l'editor; che cosa succede nell'esportazione ferma (PNG/PDF: un fermo immagine? quale?) e in quella animata; il peso del file e dove si conservano i byte; i limiti per piano. Duplicato? No, ma va collegata: la 91 (timeline a più tracce) e la 6 (ritaglio e keyframe) stanno dentro lo Studio Video, e nessuna delle due parla della tela dell'editor. Criteri per dirla chiusa: decisa e scritta qui la superficie; se è l'editor, un video si trascina sulla tela, si vede muoversi, sopravvive al salvataggio e alla riapertura, ed è dichiarato che cosa esce in ogni formato d'esportazione; una prova in browser che verifica l'effetto (il livello nasce, il fotogramma cambia), non l'esistenza del pulsante. Non verificato: niente di (b) è stato provato, perché non esiste.

---

### 137 · 160 · Importare un audio — *chiesta da Marco il 16/8, e lui l'ha scritta col punto interrogativo*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Cosa serve chiedere a Marco, prima di scrivere una riga di codice: dove — dentro lo Studio Video o anche nell'editor grafico?

**Confine completo:** Parole di Marco, punto interrogativo compreso: «Aggiungere la possibilità di importare audio?». ⚠️ Registrata come richiesta DA CONFERMARE sul perimetro, non come deciso: il punto interrogativo è suo e non si toglie leggendolo. Stato: 🟡 PARZIALE. Misurato il 16/8. Nello Studio Video un audio si importa già, ma soltanto come musica di sottofondo: addMusic in src/app/video/page.tsx:1046-1052, campo accept="audio/*" a src/app/video/page.tsx:2088-2092, e accanto il generatore di musica AI che consegna un file allo stesso comando (page.tsx:2103). Nell'editor grafico non c'è nessun ingresso audio. I limiti di quello che c'è, misurati: (a) un file solo — Array.from(files)[0] (page.tsx:1047) — e ogni nuovo caricamento sostituisce il precedente; (b) nessun taglio, nessuno spostamento nel tempo, nessuna dissolvenza: l'unico comando è il volume (page.tsx:1064-1067); (c) ⚠️ la traccia audio della timeline è un conteggio, non una corsia: vale 1 quando c'è musica e 0 quando non c'è (src/features/video/timeline-model.ts:170, TrackKind a :154) — quindi l'audio non si vede e non si trascina; (d) non sopravvive alla chiusura della pagina: il salvataggio scrive solo i testi e lo dichiara nel commento a src/app/video/page.tsx:902-908, mentre il supporto per la musica esiste già nel modulo di archiviazione ma non è cablato (src/features/video/project-storage.ts:100). Cosa serve chiedere a Marco, prima di scrivere una riga di codice: dove — dentro lo Studio Video o anche nell'editor grafico? che cosa deve poter fare l'audio importato — solo suonare sotto, o essere tagliato e spostato come una clip? quante tracce? Senza queste tre risposte il perimetro non c'è, ed è probabilmente il motivo per cui lui ha messo il punto interrogativo. Duplicato? In parte sì, e va collegata invece che rifatta: la 91 chiede tracce separate per video, audio e testo con il trascinamento, e che le clip sopravvivano alla chiusura della pagina — cioè copre già (b), (c) e (d). Se la risposta di Marco è «dentro lo Studio Video», questa voce si chiude dentro la 91 e non resta autonoma; se è «anche nell'editor», resta. Criteri per dirla chiusa: perimetro deciso e scritto qui; l'audio importato fa quello che il perimetro dice; sopravvive alla riapertura; una prova in browser che verifica l'effetto sul file esportato. Non verificato: la mescolata della musica in esportazione (page.tsx:1523-1534) è letta nel codice, non vista girare — nessuna prova automatica esegue ffmpeg.wasm.

---

</details>

## Completate — non tornano nella coda

Queste sono le attività che comparivano nell'ordine corrente e sono state
chiuse con una prova. Sono separate perché una cosa finita non deve rubare una
posizione a ciò che resta da fare.

| Stato | ID | Cosa | Prova sintetica |
|---|---:|---|---|
| ✅ **COMPLETATA** | **111** | **clic e zoom sull'immagine generata** | Chiusa il 13/8. Risultati nuovi e immagini conservate aprono lo stesso visore senza avviare Scarica o Apri nell'editor. Clic/Invio, pulsanti, rotella e pizzico ingrandiscono; trascinamento, Adatta, 100%, Esc, X e tocco esterno sono provati su computer e… |
| ✅ **COMPLETATA** | **108** | **Home esplicita e uscita sicura dall'editor** | Chiusa il 14/8. Un comando Home con icona e parola nella prima riga della barra — quella che su telefono non scorre — raggiungibile da tastiera, e tutte le uscite passano dallo stesso cancello: logo, «Crea nuovo», collaborazione, registrazione dalla demo e il… |
| ✅ **COMPLETATA** | **104** | **le icone tecniche per i diagrammi** | CHIUSA IL 10/8 COME DOPPIONE, ed era nata da un'analisi mia sbagliata — aperta e chiusa in poche ore. Avevo letto un solo array in shape-sidebar.tsx, contato 48 icone, e concluso che il pannello ne avesse 48, proponendo di portarne 375 da Tabler. ⚠️ Tabler è… |
| ✅ **COMPLETATA** | **30** | **la pagina dei prezzi promette due cose che il codice non fa** | Chiusa il 5/8. Le due righe false sono uscite da /prezzi — e con loro «rimozione dello sfondo», che era gratis e la stessa pagina lo diceva trenta righe più sotto. È entrata la cosa che mancava: i modelli riservati, l'unica che il codice riserva davvero. ⚠️ E… |
| ✅ **COMPLETATA** | **83** | **il testo bianco torna nero da solo** | CHIUSA l'8/8, e la causa era una sola riga. ⚠️ Riprodotto in browser prima di correggere, con la sequenza esatta: testo nero → si applica un'ombra (effectBaseFill = #000000) → si cambia il colore in bianco (schermo #ffffff, ricordato #000000) → si cambia… |
| ✅ **COMPLETATA** | **103** | **chi compra Ultra riceve 5 GB invece di 100** | Chiusa l'8/8, da due sessioni insieme e con quattro correzioni. spazioDelPiano prendeva un booleano: due soli livelli, quindi il terzo era *inesprimibile* — non un errore di calcolo, un livello che nel codice non c'era. Adesso sono 500 MB · 25 GB · 100 GB, e i… |
| ✅ **COMPLETATA** | **51** | **«Impostazioni» nel menu sotto l'avatar** | Chiusa il 5/8. Fuori da DEST in sidebar-routes.tsx, dentro user-menu-analytics.tsx come collegamento vero (asChild + <Link>). ⚠️ Ha sfondato il budget e il tetto NON è stato alzato: l'icona Gift è costata 335 byte in un chunk condiviso che l'editor scarica… |
| ✅ **COMPLETATA** | **52** | **«Premi» nel menu sotto l'avatar** | Chiusa il 5/8. Fuori da DEST in sidebar-routes.tsx, dentro user-menu-analytics.tsx come collegamento vero (asChild + <Link>). ⚠️ Ha sfondato il budget e il tetto NON è stato alzato: l'icona Gift è costata 335 byte in un chunk condiviso che l'editor scarica… |
| ✅ **COMPLETATA** | **84** | **l'immagine di sfondo non si può spostare** | Chiusa il 7/8, ed era fatta a metà, non mancante. Mettere una foto come sfondo funzionava già (pannello «Sfondo» → Foto); quello che ne usciva però era un oggetto qualunque. Misurato in browser prima di correggere: selectable: true, evented: true, hasControls:… |
| ✅ **COMPLETATA** | **`/rimuovi-sfondo` smette di fingere, e il diario smette di contarsi male** | **/rimuovi-sfondo smette di fingere, e il diario smette di contarsi male** | Chiuse il 9/8, chieste da Marco dopo la rilettura («*procedi anche con il punto 1 e 2 dei tuoi*»). (1) La pagina pubblica era un prototipo: dettaglio e misure nel blocco «Due blocchi esterni» qui sopra, alla voce (b). (2) Il diario aveva otto coppie di blocchi… |
| ✅ **COMPLETATA** | **la lista «Dove siamo» torna derivata, e stavolta qualcuno la sorveglia** | **la lista «Dove siamo» torna derivata, e stavolta qualcuno la sorveglia** | Chiusa l'8/8 sera, chiesta da Marco dopo una rilettura integrale («*procedi con i punti 1 e 2*»). ⚠️ Il difetto: docs/DOVE-SIAMO.md dichiara in cima di essere generato — «*se dice una cosa diversa dalla roadmap, ha ragione la roadmap*» — e veniva ritoccato a… |
| ✅ **COMPLETATA** | **la console `/admin` prende la grafica nuova** | **la console /admin prende la grafica nuova** | Chiusa l'8/8, in quattro fasi e un push solo. Sorgente di verità: design/immaginia-admin.html, il prototipo approvato, entrato nel repo. Token in oklch nei due temi con l'interruttore che ricorda la scelta · rotaia da 264px che sotto i 920px diventa un… |
| ✅ **COMPLETATA** | **87** | **«Community» esce dalla barra e va sotto l'avatar** | Chiusa l'8/8, chiesta da Marco guardando /reputazione. Terza applicazione dello stesso criterio, dopo Analytics (3/8) e Premi+Impostazioni (5/8): la barra laterale serve a CREARE, il menu dell'avatar alle cose TUE — e /reputazione è portfolio, critiche… |
| ✅ **COMPLETATA** | **86** | **Motore Planner e sistema temi — completato** | Prima versione chiusa l'8/8, anteprima navigabile l'11/8, Atelier e libreria temi il 12/8. Planner Studio conserva profili digitale/stampa/KDP, 7 formati, 4 sistemi, pagine anno/mese/settimana/giorno, tracker, note, link, segnalibri e il link per creare un… |
| ✅ **COMPLETATA** | **85** | **chi scrive le bozze di risposta ai ticket** | Chiusa l'8/8. Il meccanismo delle bozze c'era dal 31/7 (voce 19: l'assistente deposita, Marco approva); mancava chi le scrive. Marco: «mettiamo una llm che legge tutto il ticket e con delle regole che dare propone una risposta», sul modello del suo OpenWA AI… |
| ✅ **COMPLETATA** | **118** | **Planner nella Dashboard e firma del piano Gratis** | Chiusa il 12/8. Planner Studio non è più un comando dell'editor né una voce impropria del menu Esporta: è il quarto percorso della Dashboard e apre il configuratore senza creare un falso progetto quadrato. La policy arriva dal piano realmente pagante, non… |
| ✅ **COMPLETATA** | **L1** | **la sorgente canonica di prezzi, piani e quote** | Chiusa l'8/8. listino.ts: zero import (importare qui costò 1.245 byte sul pacchetto dell'editor, misurato) e soldi in centesimi interi — in virgola mobile 7.9 × 12 fa 94.80000000000001, e su una fattura diventa il centesimo di differenza fra quello che il sito… |
| ✅ **COMPLETATA** | **L2** | **/prezzi rifatta: chrome, selettore mensile/annuale, tre schede, confronto, FAQ** | Chiusa l'8/8. Telaio condiviso, tre schede, tabella a undici righe che su telefono smette di essere una tabella, sette domande (anche FAQPage, da lo stesso array che rende i <details>), zero cifre nel JSX. ⚠️ Il selettore non ha JavaScript: due link a… |
| ✅ **COMPLETATA** | **L3** | **entitlement unico lato server** | Chiusa l'8/8. Le risposte a «chi ha diritto a cosa» erano quattro, non tre: puoUsareIlPro, pianoDi, haPro in spazio.ts e usePaywall. Due divergevano davvero, e nello stesso modo — leggevano solo la riga subscription, quindi ignoravano un piano assegnato dal… |
| ✅ **COMPLETATA** | **L4** | **Stripe: otto Price ID, Subscription Schedule, webhook idempotenti** | Prima parte fatta l'8/8: il checkout sceglie fra gli otto. Il browser manda piano+periodicita, mai un prezzo e mai la fascia — quella la conta il server dai posti rimasti. Se il prezzo di quella fascia non è configurato rifiuta, invece di far pagare altro.… |
| ✅ **COMPLETATA** | **L4b** | **il paywall vende solo il mensile** | Chiusa l'8/8 sera. Aveva un pulsante solo, cablato sul mensile, sotto un testo che diceva «con l'annuale 2 mesi sono in regalo»: nominava un'offerta e poi non la vendeva. Adesso la scelta è dentro la finestra, con l'annuale preselezionato — stessa decisione… |
| ✅ **COMPLETATA** | **L7-L9** | **persistenza immagini · quote AI e tetto di spesa · telemetria, pannello, interruttori** | PRIMA DI RIPARTIRE DA QUI, LEGGERE QUESTA RIGA. L'8/8 sera Marco ha fermato una sessione che stava per cominciare L7: «attenzione potrei aver già fatto questo lavoro». Aveva ragione, e guardando il disco invece della roadmap è venuto fuori che le cartelle di… |
| ✅ **COMPLETATA** | **L10** | **motore musicale** | Chiuso il 9/8, e con questo il mandato del lancio è completo lato codice. Il piano Ultra vendeva «30 canzoni con voce al mese, più 10 di bonus» con il motore nemmeno scelto: si vendeva una cosa che non esiste. Il modello è ACE-Step, primo nella classifica che… |
| ✅ **COMPLETATA** | **un'immagine già sul foglio va nello sfondo** | **un'immagine già sul foglio va nello sfondo** | Chiusa il 9/8. Le parole di Marco, per intero, perché la volta scorsa la sua richiesta non si è ritrovata cercandola con le sue: «*Io voglio che l'immagine vada nello sfondo. Ho provato e questa cosa ancora non è stata fatta… puoi vedere che l'immagine del… |
| ✅ **COMPLETATA** | **lo sfondo si aggiusta, e poi torna intoccabile** | **lo sfondo si aggiusta, e poi torna intoccabile** | Chiusa il 9/8, ed è la seconda metà della riga qui sopra. Marco, guardando la consegna: «*nei livelli non si vede che l'immagine è stata impostata come sfondo. Soprattutto quando è impostata come sfondo, voglio poterla aggiustare, spostare, modificare,… |
| ✅ **COMPLETATA** | **una foto non si deforma più per sbaglio** | **una foto non si deforma più per sbaglio** | Chiusa il 9/8. Marco, con lo scatto dell'editor: «*se vado sui pallini bianchi centrali, l'immagine si deforma. Verifica come funziona Photoshop o Illustrator, cerchiamo di adattarci a questo standard*». ⚠️ Verificato, e i due programmi non dicono la stessa… |
| ✅ **COMPLETATA** | **la cifra di Canva ha una fonte, e il criterio delle segnalazioni è quello del contratto** | **la cifra di Canva ha una fonte, e il criterio delle segnalazioni è quello del contratto** | Chiusa il 10/8 (Marco: «*fai anche le altre due voci*»). Prima di toccare niente: quattro indagini in parallelo più una critica di completezza, che ha smontato due misure dei rapporti stessi e trovato due difetti che nessuno aveva visto. (1) «Altrove 12… |
| ✅ **COMPLETATA** | **i premi si spendono una volta sola, e tre promesse smettono di essere false** | **i premi si spendono una volta sola, e tre promesse smettono di essere false** | Chiusa il 9/8 (Marco: «*fai le prime tre voci*»). (1) Il doppio incasso. Chi maturava tre mesi di Pro li trasformava in un buono Stripe alla prima cassa, e il conto non calava: statoPremi ricalcolava il saldo dal maturato a ogni lettura e nessuno scriveva da… |
| ✅ **COMPLETATA** | **le foto si vedono anche senza account** | **le foto si vedono anche senza account** | Chiusa il 9/8. Trovato misurando la produzione: /api/images e /api/images/search rispondevano 401 a chi non ha un account, quindi su /demo — l'unica superficie dell'editor senza account, dove mandano tutte le pagine-strumento e la pagina degli annunci /prova —… |
| ✅ **COMPLETATA** | **il cancello sulle rotte pubbliche** | **il cancello sulle rotte pubbliche** | Chiuso il 9/8, chiesto da Marco dopo l'ispezione delle rotte. ⚠️ Perche' mancava, ed e' la parte istruttiva: il difetto delle foto e' vissuto dal commit di fondazione fino a ieri non perche' nessuno guardasse, ma perche' nessun cancello poteva vederlo — tutte… |
| ✅ **COMPLETATA** | **65** | **il motore musicale si sceglie fra le repository gia' date** | Chiusa il 9/8 col blocco L10, e il 9/8 e' diventata GRATIS. Il modello e' ACE-Step, primo nella classifica che Marco aveva dato il 31/7: licenza codice MIT e pesi Apache-2.0 verificati alla fonte. ⚠️ Non passa piu' da un fornitore a pagamento: lo stesso… |
| ✅ **COMPLETATA** | **62** | **effetti veri sul testo** | CHIUSA l'8/8. Quattro forme su tracciato (arco, onda, bandiera, cerchio) più Rise; ombre Block e 3D; texture dentro le lettere, quattro motivi generati da codice; mesh che deforma il disegno della lettera. ⚠️ E per strada tre difetti vivi dal #57: un testo… |
| ✅ **COMPLETATA** | **77** | **la pagina d'ingresso e' spoglia** | Chiusa il 9/8. Pannello diviso: il valore accanto al modulo invece che da nessuna parte. ⛔ La repository indicata NON e' stata usata — Nazia-99/Premium-Sign-Up-Login-UI non ha licenza, quindi per difetto tutti i diritti riservati: stessa idea, rifatta col… |
| ✅ **COMPLETATA** | **45** | **«chiedo una critica» in pubblico** | Chiusa il 13/8. Il modulo è sulla pagina pubblica del lavoro e la nuova notifica dedicata arriva al proprietario soltanto dopo una critica salvata; doppioni, autoreferenzialità e guasti della notifica non perdono la critica. Prove mirate 13/13, typecheck e… |
| ✅ **COMPLETATA** | **74** | **il primo articolo con la copertina va pubblicato** | Chiusa il 13/8. L'articolo «PNG, JPG, WebP o SVG: quale formato usare?» è pubblico con copertina originale, card e hero reali; build e smoke verdi, immagine sociale verificata in produzione a 1200×630 nella revisione a1e1c72f. |
| ✅ **COMPLETATA** | **75** | **progetti smette di duplicare il link di home** | Chiusa il 13/8. La destinazione duplicata è uscita dalla navigazione: resta una sola Home verso /dashboard. La prova dedicata è verde 6/6 e la correzione è pubblicata nella revisione 9a70d4a4. |
| ✅ **COMPLETATA** | **76** | **i prezzi vecchi escono da _landing.html** | CHIUSA il 9/8, su richiesta di Marco. La diagnosi del 6/8 era giusta in pieno: una mina, non un difetto vivo. Rimisurato sul sito vivo — di quelle cifre non ne arriva nessuna, perche' localizeLandingHtml sostituisce l'intera sezione con l'invito alla beta a… |
| ✅ **COMPLETATA** | **88** | **la quota AI cambia col piano** | Chiusa l'8/8 sera. Fino a quel giorno non esisteva nessun tetto per piano: chi paga e chi non paga avevano lo stesso trattamento, quindi il Pro non offriva la cosa che la pagina dei prezzi gli attribuisce. Adesso aiMese sta nel listino canonico (gratis 40 ·… |
| ✅ **COMPLETATA** | **116** | **/sign-in parla con la voce di Immaginia** | Chiusa il 13/8. Il copy approvato ha sostituito il confronto con Canva in tutte le 36 lingue supportate, senza hardcode o chiavi grezze e senza cambiare accesso, Google o GitHub. Prove 6/6 e collaudo pubblico di Marco; pubblicata nella revisione 9a70d4a4. |
| ✅ **COMPLETATA** | **124** | **completare il compositore fino alla singola occorrenza** | Chiusa il 12/8. Il documento conserva un pageOrder leggero: si seleziona qualunque pagina fisica — anche una settimana o giornata specifica — e la si porta prima, su, giù o ultima senza materializzare 456 tele. Anteprima, miniature, navigazione, PDF e firma… |
| ✅ **COMPLETATA** | **98** | **ogni consegna dice cosa posso fare da solo** | Chiusa l'8/8 sera, ed è stata Marco a chiuderla chiedendola per la sesta volta. Era «una riga in CLAUDE.md, non un lavoro» — e non essendo scritta veniva rispettata a intermittenza. Adesso è la regola 21, e pretende tre cose che prima si perdevano: due elenchi… |
| ✅ **COMPLETATA** | **X01** | **Migrazione v53 per recesso e rimborso applicata** | Marco ha eseguito la migrazione dal pannello il 12/8. Il risultato è rimasto 74 voci applicate, ed è corretto: non sono 74 sole tabelle, ma l'inventario misto di tabelle, colonne e marcatori dello schema; recesso_richiesta era già compresa nelle 74. La salute… |
| ✅ **COMPLETATA** | **X04** | **Collegamento Google e GitHub provato su un account reale** | Il 12/8 ho eseguito uscita e rientro prima con Google e poi con GitHub nella sessione autorizzata. Entrambi hanno ricondotto allo stesso account marco.delia@gmail.com, con lo stesso profilo, piano Pro, stato dei due provider e progetto «Progetto senza titolo»… |
| ✅ **COMPLETATA** | **X90** | **Stripe live: otto prezzi e webhook completo** | Verificato il 10/8 in produzione: presenti: 8, attese: 8, nessun mancante/duplicato; endpoint con sette eventi, compresi rimborso e contestazione. |
| ✅ **COMPLETATA** | **X91** | **Search Console non segnala più pagine ingannevoli** | Il pannello Problemi di sicurezza mostra “Nessun problema rilevato”; la causa tecnica era già stata rimossa. |
| ✅ **COMPLETATA** | **X92** | **Credito OpenRouter disponibile** | Marco ha verificato 10,58 USD disponibili; le bozze ticket a pagamento possono funzionare e l'elenco dei ripieghi gratuiti è stato aggiornato. |
| ✅ **COMPLETATA** | **X93** | **CRON_SECRET protegge il cestino notturno** | La rotta pubblica passa dal vecchio 503 al 401 senza credenziali: la chiave esiste e il cron può autenticarsi. |
| ✅ **COMPLETATA** | **X94** | **Storage di produzione configurato e provato** | /api/storage-status dichiara 6/6 variabili e la prova reale ha scritto, riletto identico e cancellato l'oggetto. |
| ✅ **COMPLETATA** | **X95** | **Dominio principale attivo** | www.immaginia.com è il dominio vivo e canonico. |
| ✅ **COMPLETATA** | **X96** | **n8n self-hosted disponibile** | Istanza nostra attiva su n8n.primisugoogle.com; l'hosting non è più un blocco per le automazioni. |

<details>
<summary><strong>Apri lo storico completo delle 121 consegne e release</strong></summary>

Lo storico non è una seconda coda: documenta le consegne precedenti, dalla più
recente alla più antica. Il dettaglio e le prove restano in `ROADMAP.md`.

- ✅ 7 AGOSTO — voci 80 e 81 chiuse, e la issue #3 completata
- ✅ 7 AGOSTO — voce 70 chiusa: la home dice chi siamo, e c'è llms.txt
- ✅ 7 AGOSTO — voce 58 chiusa: le immagini generate restano tue
- ✅ 7 AGOSTO — «beta gratuita» due volte, e le due voci rimaste in italiano
- ✅ 5 AGOSTO — Google e GitHub entrano, e collegano l'account che hai già
- ✅ 5 AGOSTO — Premi e Impostazioni sotto l'avatar, e il budget che ha detto di no
- ✅ 5 AGOSTO — la prova della barra rapida misurava l'animazione, non l'esito
- ✅ 4 AGOSTO — i lavori 1, 2 e 3: due chiusi, il terzo misurato e riaperto
- ✅ 4 AGOSTO — audit integrale: l'ordine scritto ieri mentiva in quattro punti
- ✅ 3 AGOSTO — Google Analytics, dietro il consenso e con un interruttore
- ✅ 3 AGOSTO — Analytics sotto l'avatar, e i due cataloghi che nessuno allineava
- ✅ RELEASE 2026.08.03-103 — la pagina dei prezzi dice che non si può ancora comprare
- ✅ 3 AGOSTO — l'elenco che sorvegliava tutti, e che non sorvegliava nessuno
- ✅ 3 AGOSTO — il ramo era rosso, e la pagina rotta era ONLINE
- ✅ 3 AGOSTO — la distanza dal codice, e l'intensità che andava al contrario
- ✅ 3 AGOSTO — «l'immagine si deve vedere»: quattro difetti in fila
- ✅ 3 AGOSTO — il barcode artistico: la sagoma decide quali barre si vedono
- ✅ 2 AGOSTO — quattro voci della coda: i diagrammi dal testo e tre hero
- ✅ 2 AGOSTO — audit integrale: cinque incoerenze, e una promessa già consegnata che era LIVE
- ✅ 1 AGOSTO — le variabili d'ambiente hanno un elenco solo (punto 4 dell'audit)
- ✅ RELEASE 2026.08.03-102 — un conflitto lascia una traccia, col ritardo dentro
- ✅ RELEASE 2026.08.03-101 — il salvataggio smette di cancellare chi ha scritto prima
- ✅ RELEASE 2026.08.03-100 — nove home editoriali, con RTL e CJK provati
- ✅ RELEASE 2026.08.02-99 — i modelli per abbonati: il cartello c'era, la porta era aperta
- ✅ RELEASE 2026.08.02-98 — il pulsante «collega» in ChatGPT: la seconda metà
- ✅ RELEASE 2026.08.02-97 — il server MCP si collega a ChatGPT, con OAuth 2.1
- ✅ RELEASE 2026.08.02-96 — il pannello di controllo diventa un indice, e sul telefono si usa
- ✅ RELEASE 2026.08.02-95 — il voto sulla roadmap: le regole, non il pulsante
- ✅ RELEASE 2026.08.02-94 — i warning del build sono dichiarati
- ✅ RELEASE 2026.08.02-93 — la pagina dei traguardi: un registro tenuto e mai aperto
- ✅ RELEASE 2026.08.01-92 — le briciole di pane su tutte le pagine, non su due
- ✅ RELEASE 2026.08.01-91 — il caricamento passa alla versione nuova
- ✅ RELEASE 2026.08.01-90 — una correzione che non correggeva
- ✅ RELEASE 2026.08.01-89 — un caricamento che falliva senza spiegare
- ✅ RELEASE 2026.08.01-88 — MUSA V2 calibrata, e la calibrazione dice di non toccare niente
- ✅ RELEASE 2026.08.01-87 — l'assistente propone, Marco conferma
- ✅ RELEASE 2026.08.01-86 — un account limitato adesso sa di esserlo
- ✅ RELEASE 2026.07.31-85 — le azioni di moderazione vere
- ✅ RELEASE 2026.07.31-84 — il QR e i grafici a torta e a linea
- ✅ RELEASE 2026.07.31-83 — le bozze ai ticket, e il codice che passa da una PR
- ✅ RELEASE 2026.07.31-82 — icone, adesivi, cornici e grafici · e un difetto spedito ieri sera
- ✅ RELEASE 2026.07.31-81 — bottoni veri, tabelle e caroselli
- ✅ RELEASE 2026.07.31-80 — un post completo in una chiamata sola
- ✅ RELEASE 2026.07.31-79 — l'MCP sa creare: un progetto nasce da un token, non da un cookie
- ✅ RELEASE 2026.07.31-78 — la matitina di «Da spuntare», e due difetti trovati dalla prova
- ✅ RELEASE 2026.07.31-76 — il formato HERO c'è, e la coppia responsive ha un ostacolo con un nome
- ✅ RELEASE 2026.07.31-75 — il tetto sul peso dell'editor guarda dove il peso cresce
- ✅ RELEASE 2026.07.31-74 — la selezione a rettangolo come nei CAD
- ✅ RELEASE 2026.07.31-73 — la coda torna in cima, e smette di promettere il fatto
- ✅ RELEASE 2026.07.31-72 — lo spazio ha un limite, e la compressione lo fa bastare
- ✅ RELEASE 2026.07.31-71 — il flusso di revisione compare quando serve
- ✅ RELEASE 2026.07.31-70 — la bacheca, le cinque cose che mancavano
- ✅ RELEASE 2026.07.30-69 — pronti ad accendere gli annunci
- ✅ RELEASE 2026.07.30-68 — i premi arrivano in cassa, e la pagina che intercetta chi sta decidendo
- ✅ RELEASE 2026.07.30-67 — il giro dei premi si chiude, e il prezzo esiste
- ✅ RELEASE 2026.07.30-66 — calendario, «Pubblicato», filtri e premi
- ✅ RELEASE 2026.07.30-65 — chi se ne occupa, l'avviso, e la porta giusta
- ✅ RELEASE 2026.07.30-64 — la scheda della bacheca si apre
- ✅ RELEASE 2026.07.30-63 — le presentazioni col tuo brand, le clip a velocità variabile
- ✅ RELEASE 2026.07.30-62 — bacheche condivise, attestati sul profilo
- ✅ RELEASE 2026.07.30-61 — la bacheca, completata
- ✅ RELEASE 2026.07.30-60 — le bacheche che crei tu
- ✅ RELEASE 2026.07.30-59 — l'accesso segue il pagamento (il buco chiuso)
- ✅ DECISIONE DI MARCO (30/7) — la Bacheca · ✅ COSTRUITA dalla release 60
- ✅ 2i — LIVELLI MAGICI SU PIÙ OGGETTI: chiusa dalla release 55
- ✅ RELEASE 2026.07.30-58 — togliere un articolo, il difetto sotto carico, l'attestato che si manda
- ✅ RELEASE 2026.07.30-57 — template col tuo brand, blog dal pannello, aree nell'admin
- ✅ RELEASE 2026.07.30-56 — altri tre della coda: multi-brand, avatar, CI parallela
- ✅ RELEASE 2026.07.30-55 — i primi tre della coda autonoma, chiusi
- ✅ RELEASE 2026.07.29-53 — il ramo era rosso da cinque commit, e il blog non aveva una porta
- ✅ RELEASE 2026.07.29-52 — il Cestino non ci portava, e il logo era doppio
- ✅ RELEASE 2026.07.29-51 — «Post social» chiede dove pubblichi (richiesta di Marco, chiusa)
- ✅ RELEASE 2026.07.29-50 — le cinque viste non filtravano niente (voce 1)
- ✅ RELEASE 2026.07.29-49 — il ramo era rosso, e le code dicevano il passato
- ✅ RISOLTA 27/7 — lo sfondo ricostruito conserva il fantasma del soggetto
- ✅ RELEASE 2026.07.29-48 — le anteprime, e una causa sola dietro a quattro guasti
- ✅ RELEASE 2026.07.29-47 — un megabyte in meno, e i difetti che Marco vedeva ogni giorno
- ✅ RELEASE 2026.07.29-46 — il blocco 1b chiuso (Ctrl+K, campagne) e le foto del telefono
- ✅ RELEASE 2026.07.29-45 — il telefono, gli export e le prove che mentivano
- ✅ RELEASE 2026.07.28-44 — le immagini che sparivano (incidente, e cosa ha insegnato)
- ✅ RELEASE 2026.07.28-43 — il «+» della testata (voce 2b), come ponte
- ✅ RELEASE 2026.07.28-42 — il motore del Controllo qualità (blocco 1b, prima parte)
- ✅ RELEASE 2026.07.28-41 — Analytics per chi crea (blocco 1d)
- ✅ RELEASE 2026.07.28-40 — Brand Kit (blocco 1c)
- ✅ RELEASE 2026.07.28-39 — due gate che mentivano, e un difetto vero sotto
- ✅ RELEASE 2026.07.28-38 — la sezione template, guardata per la prima volta
- ✅ RELEASE 2026.07.27-37 — la Dashboard allineata al mockup, e i tre punti che restano fuori
- ✅ RELEASE 2026.07.27-36 — la Dashboard desktop riallineata al riferimento
- ✅ RELEASE 2026.07.27-35 — penna, mockup, animazioni: gli ultimi tre pezzi grossi
- ✅ RELEASE 2026.07.27-34 — le rifiniture del timbro, e due verdi che mentivano
- ✅ RELEASE 2026.07.27-33 — Cockpit 3, il seguito: le azioni escono dal menu
- ✅ RELEASE 2026.07.27-32 — la verifica trova due cose, e la seconda è grossa
- ✅ RELEASE 2026.07.27-31 — «Da completare»: cosa manca, detto prima
- ✅ RELEASE 2026.07.27-30 — Cockpit, intervento 3: due menu al posto di dieci pulsanti
- ✅ RELEASE 2026.07.27-29 — blocchi di contenuto e «i miei blocchi»
- ✅ RELEASE 2026.07.27-28 — cinque voci su nove: traffico, maschere pronte, ricolorazione, statistiche
- ✅ RELEASE 2026.07.27-27 — la coda dice tutto quello che c'è da fare
- ✅ RELEASE 2026.07.27-26 — Creative Cockpit, interventi 1 e 2
- ✅ RELEASE 2026.07.27-25 — gli strumenti hanno una porta d'ingresso
- ✅ RELEASE 2026.07.26-24 — dove va il traffico di Neon, e come farlo scendere
- ✅ RELEASE 2026.07.26-23 — «il timbro non funziona»: aveva ragione, e i colpevoli erano due
- ✅ RELEASE 2026.07.26-22 — il timbro provato da un browser, non solo dai test
- ✅ RELEASE 2026.07.26-21 — il timbro rifatto: livello separato, anteprima, fluidità
- ✅ RELEASE 2026.07.26-20 — il timbro che non si poteva usare, le maschere, il blocco
- ✅ RELEASE 2026.07.26-19 — punto 4 chiuso: timbro, cornici e una funzione che nessuno poteva aprire
- ✅ RELEASE 2026.07.26-18 — bacchetta, fusione, WebP e inviti che funzionano
- ✅ RELEASE 2026.07.26-17 — generatore, critica, email e sesto split
- ✅ RELEASE 2026.07.26-16 — otto cantieri, changelog e guida di migrazione
- ✅ RELEASE 2026.07.25-15 — team e Kanban, sottotitoli, app, reputazione, diagrammi
- ✅ RELEASE 2026.07.25-14 — SEO, editor pagine e cutover pronto
- ✅ RELEASE 2026.07.24-13 — notifica ticket e piano editor pagine
- ✅ RELEASE 2026.07.24-12 — cinque blocchi autonomi completati
- ✅ RELEASE 2026.07.24-11 — terzo refactoring e tipi di dominio
- ✅ RELEASE 2026.07.24-10 — protocollo permanente e coda autonoma
- ✅ RELEASE 2026.07.24-9 — audit degli stati e clipboard cross-project
- ✅ RELEASE 2026.07.24-8 — hotfix caricamento progetti
- ✅ RELEASE 2026.07.24-7 — MUSA V1, Quest, mercati locali e anteprime vere
- ✅ RELEASE 2026.07.24-6 — anteprima Admin a schermo intero
- ✅ RELEASE 2026.07.24-5 — progetti amministrabili per proprietario
- ✅ RELEASE 2026.07.24-2 — punti autonomi 1–10 completati
- ✅ FATTO (in produzione) — sintesi

</details>

---

*Generato da `scripts/genera-lista.mjs` leggendo `ROADMAP.md`.*
