# Roadmap unica — tutto Immaginia, senza liste parallele

> **Questo è il documento da leggere.** È generato da `ROADMAP.md` con
> `npm run lista` e non si modifica a mano. Il controllo automatico lo
> rigenera in memoria: se cambia una voce, questo file deve cambiare con lei.
>
> **Ordine unico:** attività mie, decisioni di Marco e interventi esterni sono
> nella stessa graduatoria. Il criterio resta il costo di lasciarle aperte un
> mese. Le completate stanno sotto e non rientrano in coda.
>
> Aggiornato: 2026-08-24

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
| **149** | **31** | **95** | **1** | **22** | **104** | **45** |

## Lista operativa completa, in ordine di priorità

| # | Stato | Chi | ID | Cosa | Prossimo passo |
|---:|---|---|---:|---|---|
| **1** | 🟡 **PARZIALE** | 🤖 Io | **106** | **Proporzioni native dalla generazione all'editor — *riaperta il 13/8 dopo il collaudo vivo di Marco; integrata in locale il 17/8, non pubblicata*** | Lo Space ufficiale e' integrato in locale e verificato con i test. Restano la pubblicazione ufficiale e la prova autenticata dei cinque preset sui byte reali: finche' quella prova non e' verde la voce resta parziale. |
| **2** | 🟡 **PARZIALE** | 🤖 Io | **132** | **Modalità giorno/notte unica in tutto il sito — *chiesta da Marco il 13/8 dopo il collaudo di /roadmap*** | Creare un provider globale Giorno/Notte/Sistema, migrare le superfici a token comuni, persistere la scelta e provare tutte le pagine chiave in entrambi i temi senza lampi o contrasti insufficienti. |
| **3** | 🟡 **PARZIALE** | 🌍 Io + esterno | **135** | **Rimuovi dalla mia raccolta, conserva nell'archivio legale — *chiesta da Marco il 13/8*** | Costruire rimozione dalla raccolta e archivio separato con ricetta completa, cifratura, accessi motivati e scadenze; prima dell'attivazione far validare Privacy, basi giuridiche, durate e procedura autorità. |
| **4** | 🟡 **PARZIALE** | 🤖 Io | **134** | **Collaborazione simultanea come Google Docs e Canva — *richiesta precedente di Marco, riconfermata il 13/8*** | Prototipare due sessioni sullo stesso progetto con presenza e CRDT, confrontare trasporto gestito e VPS su costi/affidabilità, poi provare convergenza, permessi e riconnessione senza perdite. |
| **5** | 🟡 **PARZIALE** | 🤖 Io | **157** | **Chi entra nel pannello /Admin: admin e superuser — *chiesta da Marco il 16/8, corretta da lui il 17/8*** | Resta la pubblicazione dal pannello Admin e la verifica contro il database vero: da questo clone DATABASE_URL non punta a Neon, quindi il ruolo di un utente qui non si può leggere. |
| **6** | 🟡 **PARZIALE** | 🤖 Io | **107** | **Prompt ottimizzati prima della generazione — in TUTTE le lingue — *chiesta da Marco l'11/8, assenza verificata; allargata a tutte le lingue il 22/8: «lo deve fare in tutte le lingue»*** | Aggiungere sul server una traduzione/ottimizzazione visiva italiano→inglese che conserva nomi, numeri, colori e negazioni; mostrare il prompt interpretato e usare l'originale se il passaggio fallisce. |
| **7** | 🟡 **PARZIALE** | 🌍 Io + esterno | **109** | **Salvataggio visibile su Google Drive — *chiesto da Marco l'11/8, non esiste ancora*** | Progettare consenso Drive separato, cartella scelta e permesso minimo; salvare progetto modificabile e anteprima aggiornando lo stesso file. Verificare prima limiti e revisione OAuth di Google. |
| **8** | 🟡 **PARZIALE** | 🤖 Io | **110** | **Qualità verificabile del preset Render 3D — *verifica chiesta da Marco l'11/8*** | Costruire una raccolta fissa di scene e un confronto su geometria, materiali, luce, fedeltà e proporzioni, così ogni cambio di modello rende visibile un peggioramento. |
| **9** | 🟡 **PARZIALE** | 🤖 Io | **136** | **Immaginia PhotoBook: da fotografie a un libro già bello — *chiesta direttamente da Marco il 13/8; prima fase dell'audit completata*** | Completare il prototipo del core PhotoBook e della prima proposta intelligente: import robusto, curation, famiglie estetiche, geometria unica editor/PDF e prova di stampa. Non introdurre un secondo canvas o renderer senza una misura che lo giustifichi. |
| **10** | 🟡 **PARZIALE** | 🤖 Io | **137** | **Versione online e data dell'ultimo aggiornamento nel pannello Admin e nel footer — *chiesta da Marco il 14/8 durante l'audit della pubblicazione*** | Definire una ricevuta canonica dell'ultimo deploy riuscito e far leggere la stessa sorgente ad Admin e footer; distinguere sempre versione online e checkout in preparazione, con prove su successo, fallimento e commit locale avanti. |
| **11** | ⛔ **BLOCCATA** | 🌍 Marco + legale italiano | **X02** | **Dati societari e revisione legale prima del primo incasso** | Completare nei Termini Registro Imprese, capitale sociale e dati obbligatori; far rivedere Termini, Privacy, recesso/rimborsi e funzioni sociali/premi da un professionista. Il codice e la ricerca li preparo io; identità… |
| **12** | 🔵 **IN LAVORAZIONE** | 🤖 Io | **138** | **Libreria creativa unificata e piacevole — *chiesta da Marco il 14/8 dopo il confronto diretto con HyCanvas e Presenton*** | Completare foglio vuoto guidato, ricerca trasversale, preferiti/recenti comuni, upload font sicuro e catalogo template/layout. Sono già verdi localmente 8 mosaici, quantità vere, 9 grafici, icone animate e 12 coppie tipografiche. |
| **13** | ⛔ **BLOCCATA** | 🤝 Marco + io | **X03** | **Autorizzare e collaudare le vendite Pro, senza aprire Ultra** | Dopo X02 Marco autorizza un collaudo controllato. Oggi /prezzi dichiara correttamente «non si può comprare nulla» e mostra «Entra nella beta»: la migrazione non doveva cambiare quella pagina. Per il collaudo io abilito… |
| **14** | 🟡 **PARZIALE** | 🤖 Io | **139** | **Dati visuali completi e modificabili — *chiesta da Marco il 14/8; prima tranche verificata localmente*** | Aprire un grafico già inserito e modificarne dati, assi, legenda, etichette, palette/Brand Kit e riepilogo accessibile; poi provare riapertura, undo ed export. I 9 tipi e l'import testo/CSV/TSV/JSON sono già verdi localmente. |
| **15** | 🟡 **PARZIALE** | 🤖 Io | **140** | **Icone e adesivi animati con provenienza — *chiesta da Marco il 14/8; prima tranche verificata localmente*** | Ampliare i preset già verdi con adesivi animati a provenienza verificata, preferiti, velocità, riduci movimento, fallback statico e una matrice chiara degli export. Le 12.294 icone MIT sono già animabili come SVG senza duplicare il catalogo. |
| **16** | 🔴 **NON INIZIATA** | 🤖 Io | **141** | **Template Studio — *DIREZIONE da Marco 17/8: «i template yft si convertono in inglese, se entrano». Coerente con «il mercato è il mondo».* e presentazioni ricche, senza pagine bianche — *chiesta da Marco il 14/8; Presenton usato come benchmark funzionale*** | Costruire il Template Studio e portare il catalogo per tappe ad almeno 60 layout e 200 template modificabili, con categorie, densità, limiti di contenuto, Brand Kit e prove sui casi estremi. |
| **17** | 🟡 **PARZIALE** | 🤝 Io + Marco | **33** | **🟡 «E ne nascono ogni giorno»: la frase resta, e diventa vera con n8n — *DECISO da Marco il 4/8: «quando attiveremo n8n saranno decine al giorno». Tutto lavoro nostro: Template Factory, programmazione, misura.* — *trovata il 4/8 · decisa da Marco lo stesso giorno · avanzata l'8/8*** | Attivare davvero la Template Factory sul nostro n8n, programmarla e misurare che pubblichi nuovi modelli con continuità; la promessa «ogni giorno» si chiude solo con corse reali. |
| **18** | 🟡 **PARZIALE** | 🤝 Marco + io | **X05** | **Ripulire GitHub usando lo stato vivo, non i numeri del 4 agosto** | Io preparo il verdetto finale; Marco decide i gesti pubblici. Stato misurato il 12/8: 6 rami di lavoro oltre main/staging, PR bozze #18 e #7, issue aperte #4, #5, #6, #9; la #3 è già chiusa. |
| **19** | 🟡 **PARZIALE** | 🌍 Io + esterno | **53** | **Dossier sul marchio «Immaginia» — *chiesta da Marco il 5/8*** | Completare ricerca di anteriorità, classi e rischi del marchio; preparare costi e raccomandazione. Deposito e parere finale restano a Marco e a un professionista. |
| **20** | 🟡 **PARZIALE** | 🤖 Io | **78** | **Collocamento sul mercato: come ci facciamo conoscere — *chiesta da Marco il 6/8, misurata il 7/8*** | Chiudere il posizionamento scegliendo pubblico prioritario, problema ricorrente, messaggio, canali e prova di domanda; poi misurare una campagna piccola prima di spendere davvero. |
| **21** | 🟡 **PARZIALE** | 🤖 Io | **32** | **🟡 Spezzare src/lib/i18n/en.ts — *aperta il 3/8, avanzata molto il 7/8, non chiusa*** | Il confine: TranslationKey = keyof typeof en lega i tipi al file intero, e ogni chiave deve esistere in tutti e 32 i dizionari o tsc si rompe — quindi non si tolgono chiavi, si divide il caricamento per superficie. |
| **22** | 🟡 **PARZIALE** | 🤖 Io | **82** | **🟡 La dashboard pesa il doppio dell'editor — *trovata il 7/8 inseguendo una pista falsa, primo colpo dato la sera stessa*** | Come è saltata fuori: cercavo la conferma che «l'editor si porta dietro la dashboard», frase mia e falsa (nessun import fra i due, zero occorrenze cercando 50 stringhe uniche nei chunk dell'editor, dashboard-client nel… |
| **23** | ⛔ **BLOCCATA** | 🤝 Io + Marco | **79** | **Il cestino si svuota da solo dopo 60 giorni 🔶 — *ramo Neon AUTORIZZATO da Marco il 17/8: «Ramo Neon per i test: via, si crea». Restano il bucket isolato e la prova a fuoco.* — *chiesta da Marco il 7/8 · codice completo il 7/8. Mai visto cancellare una riga vera.*** | Perche' resta aperta, e adesso e' UNA COSA SOLA: questo codice non ha mai cancellato una riga vera. |
| **24** | 🔴 **NON INIZIATA** | 🤖 Io | **39** | **Upscale V2 — *entrata in coda il 4/8*** | Il confine è il peso: gira nel browser solo se il modello sta in pochi decine di MB, come BiRefNet. |
| **25** | 🟡 **PARZIALE** | 🤖 Io | **67** | **Le dieci schermate autenticate si verificano da telefono — *ritrovata il 6/8 rileggendo due mesi di conversazioni*** | Il confine: dieci schermate montate col contenuto vero e guardate a 320, 375 e 414 px. |
| **26** | 🟡 **PARZIALE** | 🤖 Io | **68** | **Il gemello si verifica senza aprire il browser — *ritrovata il 6/8 rileggendo due mesi di conversazioni*** | Il confine: la prova d'isolamento del database gira da sola, senza che Marco apra niente. |
| **27** | 🟡 **PARZIALE** | 🤖 Io | **64** | **L'OCR riconosce anche il font originale — *ritrovata il 6/8 rileggendo due mesi di conversazioni*** | Il 29/7: «*Nei livelli magici quando l'OCR riconosce i testi, deve trovare anche il font corretto. |
| **28** | 🔴 **NON INIZIATA** | 🤝 Marco + io | **X11** | **Consegnare il PNG originale del mockup per il confronto pixel** | Approvato da Marco il 19/8. Punto di ricezione PRONTO: /home/immaginia/mockup-originale/ — un file solo, qualsiasi nome; appena c'è, parto col confronto e sistemo gli scarti. Un'immagine vista soltanto in una vecchia… |
| **29** | 🟡 **PARZIALE** | 🤖 Io | **69** | **Il bilancio previsionale copre i primi dodici mesi — *ritrovata il 6/8 rileggendo due mesi di conversazioni*** | Il 30/7: «*mi serve un piano economico-finanziario, un bilancio previsionale… il primo mese sono 1.000 €, il secondo 3.000, dal quarto inizierei a incassare, massima esposizione al sesto mese con 6.000. |
| **30** | ⛔ **BLOCCATA** | 🤝 Marco + io | **X12** | **Decidere cosa fa il pulsante “+” nell'editor da telefono** | Marco sceglie il comportamento di prodotto; io lo implemento e verifico che non copra il canvas. Va definita una sola azione primaria, non un menu casuale diverso dal desktop. |
| **31** | 🟡 **PARZIALE** | 🌍 Io + esterno | **71** | **Il video si pubblica direttamente sulle reti — *ritrovata il 6/8 rileggendo due mesi di conversazioni*** | Il 28/7: «*manca la possibilita' di pubblicare su Instagram, Facebook, Youtube*». |
| **32** | 🔴 **NON INIZIATA** | 🤖 Io | **56** | **Carta e griglie stampabili — *segnalata da Marco il 5/8 con [incompetech.com/graphpaper](https://incompetech.com/graphpaper/)*** | Non va confusa con grid-guides.ts, che disegna su contextTop ed è esclusa da export e salvataggio per costruzione: quella è un aiuto al disegno, questa è il contenuto. |
| **33** | 🔴 **NON INIZIATA** | 🤖 Io | **60** | **Vettoriale AI, e da immagine a vettoriale — *aperta il 6/8 dal confronto con Kittl*** | (b) La generazione vettoriale da una frase pretende un modello che produca tracciati, non pixel: va scelto, e va misurato quanto costa per immagine. |
| **34** | 🟡 **PARZIALE** | 🤖 Io | **61** | **Un ingresso solo per l'AI, dentro l'editor — *aperta il 6/8 dal confronto con Kittl*** | Abbiamo otto rotte AI (remove-bg, generate-image, write-text, translate, magic-design, deck-outline, diagramma, magic-eraser): piu' di quanto la gente creda, ma otto pulsanti che l'utente deve trovare e comporre. |
| **35** | 🟡 **PARZIALE** | 🤖 Io | **9** | **SDK plugin interno (permessi e sandbox) e workflow n8n esportabili** | Il confine, detto: e' una giuntura, non una fabbrica di grafica bella — fondo colorato e due scritte. |
| **36** | 🟡 **PARZIALE** | 🤖 Io | **15** | **Hero — *DIREZIONE da Marco 17/8: «i template yft si convertono in inglese, se entrano». Coerente con «il mercato è il mondo».*: modelli professionali** | Resta: il giudizio estetico di Marco sulle tre miniature, far crescere il catalogo verso il confronto con la 12, e il rilascio |
| **37** | 🟡 **PARZIALE** | 🤖 Io | **4** | **Reel automatici — *aggiunta il 30/7 e mai entrata in nessuna coda*** | Il difficile non è montare (ffmpeg.wasm, montaggio e cottura ci sono): è decidere il ritmo — quanto dura una scena, dove cade il testo |
| **38** | 🔴 **NON INIZIATA** | 🤖 Io | **12** | **Hero: generazione AI con i livelli separati** | Il divieto è più importante della funzione: titolo, sottotitolo, pulsante e logo non si cuociono nell'immagine. Se escono rasterizzati la funzione è da buttare, non da correggere |
| **39** | 🟡 **PARZIALE** | 🤖 Io | **57** | **«Scollega» un provider, col divieto di togliere l'ultimo — *aperta il 5/8 dal lavoro sul collegamento*** | Il motivo del rinvio, che resta valido: scollegare può chiudere fuori di casa. |
| **40** | 🟡 **PARZIALE** | 🤖 Io | **35** | **Ricompense che si sentono — *entrata in coda il 4/8*** | XP, livelli e attestati verificabili ci sono dal 24/7; manca il premio concreto — pacchetti di modelli sbloccati, elementi nuovi, un contrassegno pubblico. |
| **41** | ⛔ **BLOCCATA** | 🌍 Marco + hosting | **X08** | **Decidere il cutover dell'app da Vercel Hobby al VPS ServerPlan** | Scegliere se avviare il passaggio. Il database resta Neon; sul VPS vanno verificati accesso SSH, container, backup, osservabilità e Cloudflare Tunnel. Questa decisione sblocca collaborazione in tempo reale e lavagna. |
| **42** | 🟡 **PARZIALE** | 🤖 Io | **36** | **Contatti fra chi crea e chi cerca — *entrata in coda il 4/8*** | Portfolio, reputazione su fatti verificati e critica strutturata sono attivi; manca il pezzo del contatto — cioè il motivo per cui uno costruisce un portfolio. |
| **43** | 🟡 **PARZIALE** | 🤖 Io | **41** | **Confronto visuale fra versioni — *entrata in coda il 4/8*** | La cronologia V1 c'è dal 24/7: snapshot, autore, orario, ripristino. Mancano il confronto visuale fra due versioni e gli snapshot con un nome dato a mano — che è ciò che rende una cronologia usabile invece che solo… |
| **44** | 🟡 **PARZIALE** | 🤖 Io | **43** | **Diagrammi: il testo dentro la forma — *entrata in coda il 4/8*** | Lo strumento diagrammi ha connettori e disposizione automatica, e dal 2/8 nasce anche dal testo. Restano due rifiniture che si vedono subito: il testo che si adatta dentro la casella invece di uscirne, e le etichette sui… |
| **45** | 🟡 **PARZIALE** | 🤖 Io | **6** | **Studio Video: transizioni, ritaglio e keyframe — *la pausa è stata tolta da Marco il 2/8*** | Senza transizioni resta il concat senza ricodifica di sempre; se l'unione con le transizioni fallisce lo dice invece di consegnare tagli netti in silenzio. |
| **46** | 🟡 **PARZIALE** | 🤖 Io | **29b** | **PSD: i testi restano testo, e DXF invece di DWG — *verifica chiesta da Marco il 2/8*** | E la stringa che l'utente legge oggi («ogni livello diventa un oggetto separato e modificabile») è ottimistica: vale come oggetto, non come testo — quella frase va corretta subito, indipendentemente dal resto. |
| **47** | 🟡 **PARZIALE** | 🤝 Io + Marco | **25b** | **Home davvero per lingua — *Marco: «lo facciamo già?»* · riscritta il 3/8** | Che cosa resta aperto, verificato il 3/8: page_content non ha una dimensione lingua (zero occorrenze di locale in lib/server/page-content-store.ts), quindi i testi modificabili dal pannello sono condivisi fra tutte e… |
| **48** | ⛔ **BLOCCATA** | 🤖 Io | **11** | **Hero: la coppia desktop+mobile collegata** | Bloccata da un fatto del modello dati, non dal tempo: PageState non ha misure per pagina e projects ha UNA sola coppia width/height. Due tavole di misure diverse nello stesso progetto vogliono prima quella modifica — e… |
| **49** | 🟡 **PARZIALE** | 🤖 Io | **38** | **Feed con qualità e diversità — *entrata in coda il 4/8*** | Manca la dimensione qualità e un vincolo di diversità. |
| **50** | 🟡 **PARZIALE** | 🤝 Io + Marco | **10** | **Adapter distribuito del rate-limit** | L'adapter lo scrivo io; accenderlo vuol dire scegliere dove tenere il conteggio → lì serve Marco |
| **51** | 🟡 **PARZIALE** | 🤖 Io | **37** | **Font gratuiti in crescita — *entrata in coda il 4/8, misurata il 6/8 dal confronto con Kittl*** | Serve iniezione @font-face a richiesta + elenco virtualizzato + anteprime: ~10-15 giornate, di cui la voce dominante e' la curatela — 2.000 font non curati sono peggio di 155 curati. |
| **52** | 🟡 **PARZIALE** | 🤖 Io | **44** | **Le sezioni storiche della homepage — *entrata in coda il 4/8*** | Il confine è quello di sempre — niente markup libero dal database. |
| **53** | 🔴 **NON INIZIATA** | 🤖 Io | **46** | **Valutare WebCodecs — *entrata in coda il 4/8*** | *Dal blocco B dell'analisi concorrenza, approvata da Marco il 26/7: «da decidere INSIEME alle animazioni, non dopo».* L'export video passa da ffmpeg.wasm; WebCodecs usa l'accelerazione hardware. ⚠️ È una valutazione, non… |
| **54** | 🟡 **PARZIALE** | 🤖 Io | **42** | **Sesto split — *entrata in coda il 4/8*** | Circa 260 as any e alcuni moduli ancora grandi. È igiene, non funzione: sta in coda perché ogni as any è un punto dove il tipo non protegge, e si scopre in produzione. Fuori dalla pagina pubblica per scelta: a chi usa… |
| **55** | 🟡 **PARZIALE** | 🤖 Io | **40** | **Le lingue che la home promette e l'applicazione non parla — *entrata in coda il 4/8, riscritta il 7/8 perche' non nominava le lingue chieste da Marco*** | Il confine: aprire l'applicazione con la lingua del browser impostata su arabo e non vedere una parola d'inglese. |
| **56** | ⛔ **BLOCCATA** | 🤝 Io + Marco | **26** | **Prezzi per mercato — *cifre DECISE da Marco il 17/8 (sotto): non più «servi tu» — resta chiudere il difetto del STRIPE_PRICE_ID e costruire il pannello per nazione.* — *Marco: «in America 9,99 invece di 7,99»*** | Il difetto del singolo STRIPE_PRICE_ID va chiuso PRIMA. |
| **57** | ⛔ **BLOCCATA** | 🌍 Marco + Apple/Google | **X07** | **Aprire gli account sviluppatore per pubblicare le app** | Marco decide la spesa e crea gli account con la propria identità; io preparo build, schede, icone e controlli. Capacitor è già la base tecnica, ma senza account nessuno store accetta la pubblicazione. |
| **58** | ⛔ **BLOCCATA** | 🤝 Io + Marco | **22** | **Anima una foto: da immagine ferma a video — *segnalata da Marco il 2/8 con la repo [LongCat-Video](https://github.com/meituan-longcat/LongCat-Video)*** | Sei confini: (1) il modello si sceglie sul prezzo per secondo di video e sulla qualità, non su questa repo — la repo è la prova che la cosa si può fare, non la strada; (2) un video richiede minuti, quindi serve una coda,… |
| **59** | 🔴 **NON INIZIATA** | 🤖 Io | **72** | **La fustella 3D si progetta e si stampa — *ritrovata il 6/8 rileggendo due mesi di conversazioni*** | Il confine: un PDF che una tipografia accetta, con linee di taglio e di piega distinte. |
| **60** | ⛔ **BLOCCATA** | 🤝 Io + Marco | **73** | **Le pagine modello prendono il prefisso di lingua — *DECISO da Marco il 17/8: «MERCATO: il mondo, non l'Italia». La decisione sblocca la scelta; la risposta tecnica va proposta con il perché e fermata lì.* — *ritrovata il 6/8 rileggendo due mesi di conversazioni*** | Non serve per forza il prefisso — serve una decisione scritta, e se la risposta e' no, il perche'. |
| **61** | 🟡 **PARZIALE** | 🤝 Io + Marco | **100** | **I prezzi salgono dal secondo anno, e il primo vale una volta sola — *dettata da Marco l'8/8, mai registrata*** | Eseguire un acquisto controllato e verificare che il prezzo del primo anno non torni dopo interruzione o riattivazione; il codice è pronto, manca la prova Stripe viva. |
| **62** | 🟡 **PARZIALE** | 🤝 Io + Marco | **101** | **I primi 500 valgono anche in annuale, e il posto non si libera — *dettata l'8/8, mai registrata*** | Eseguire un acquisto annuale controllato e verificare assegnazione atomica e permanente di uno dei primi 500 posti; il codice è pronto, manca la prova Stripe viva. |
| **63** | ⛔ **BLOCCATA** | 🤝 Marco + io | **X06** | **Rivedere consumo e carta Neon il 30 agosto** | Il 30/8 confrontare consumo con la base dell'8/8 (37,89 CU-ore, 0,07 GB spazio, 0,05 GB trasferimento). Se rientra nel gratuito, Marco può togliere la carta; altrimenti non cambia nulla e io analizzo la voce che sfora. |
| **64** | 🟡 **PARZIALE** | 🤝 Io + Marco | **102** | **Nessuno può essere aumentato senza preavviso — *dettata l'8/8, mai registrata*** | Completare email e procedura di preavviso, poi verificarle su un aumento simulato senza cambiare il prezzo di nessun cliente reale. |
| **65** | 🟡 **PARZIALE** | 🤝 Io + Marco | **89** | **Misurare la pubblicità prima di spenderci — *chiesta il 30/7, mai registrata*** | Marco: «*dobbiamo fare della pubblicità, tanta, sui social, su TikTok… dobbiamo trovare un sistema che ci aiuti*». ⚠️ Il punto non è la campagna, è che oggi non sapremmo dire da dove arriva chi arriva: mancano i link… |
| **66** | 🟡 **PARZIALE** | 🤖 Io | **90** | **L'editor delle pagine statiche funziona solo per la home — *chiesta il 24/7 e data per fatta il 25/7*** | Consegnata come «✅ Fatto», ma per un terzo. Misurato: src/lib/page-content.ts dichiara EDITABLE_PAGES = { home, modelli, gallery }, e cercando chi legge il contenuto pubblicato si trova una sola chiamata,… |
| **67** | 🟡 **PARZIALE** | 🤖 Io | **91** | **La timeline dello Studio Video a più tracce — *chiesta il 28/7, mai risalita in roadmap*** | Tracce separate per video, audio e testo, con trascinamento; e le clip devono sopravvivere alla chiusura della pagina (oggi si salvano i testi, non i filmati). |
| **68** | 🟡 **PARZIALE** | 🤝 Io + Marco | **92** | **Chi c'è in beta resta gratis — *data DECISA da Marco il 17/8: «si chiude il giorno del primo annuncio». Piano beta storico consegnato il 16/8.* — *detta il 28/7, mai registrata*** | Serve una data di taglio o un piano «beta storico». |
| **69** | ⛔ **BLOCCATA** | 🌍 Utenti reali + io | **X09** | **Calibrare MUSA V2 solo dopo dati reali sufficienti** | Non alzare o abbassare soglie a intuito. Raccolgo le misure quando la beta ha volume sufficiente e propongo la taratura; fino ad allora la configurazione verificata resta ferma. |
| **70** | 🟡 **PARZIALE** | 🤝 Io + Marco | **93** | **I modelli AI commerciali dentro il Pro — *chiesta il 30/7, mai registrata*** | Serve il tetto di uso equo per utente, il conteggio, e il ripiego sul modello gratuito quando il tetto è raggiunto — altrimenti un solo utente può costare più di quanto paga. |
| **71** | 🟡 **PARZIALE** | 🌍 Io + esterno | **94** | **Un agente che pubblica sui social ogni giorno, per Immaginia — *chiesta il 27/7, mai registrata*** | Marco: «*dobbiamo creare un agente che ogni giorno crei post per Immaginia… dobbiamo pubblicare dei post regolarmente sui social*». ⚠️ Da non confondere con la voce 78 (come ci facciamo conoscere), che è la strategia:… |
| **72** | 🟡 **PARZIALE** | 🤖 Io | **95** | **Lo stato di elaborazione su TUTTE le operazioni lente — *criterio dettato da Marco il 5/8*** | Il confine originale resta più stretto di ciò che è stato consegnato: Marco aveva chiesto tre stati visibili — in corso, completata, errore — anche per i filtri complessi. |
| **73** | 🟡 **PARZIALE** | 🤖 Io | **96** | **I limiti scritti sulla pagina di confronto non sono quelli veri — *chiesta il 2/8*** | Due cose, tutte e due in casa: (a) un limite giornaliero non esiste nel codice, quindi o si costruisce o si smette di scriverlo; (b) il numero che sta sulla pagina non è quello che il codice applica — cioè una riga falsa… |
| **74** | 🟡 **PARZIALE** | 🤖 Io | **97** | **La collezione «poster che dicono qualcosa» — *idea di Marco del 29/7*** | Le sue idee creative (la foca con la pelliccia, il post del cieco) diventano modelli veri dentro Immaginia, in una collezione riconoscibile; e ogni articolo del blog finisce con il modello scaricabile di cui parla. ⚠️ Si… |
| **75** | 🟡 **PARZIALE** | 🌍 Io + esterno | **117** | **Registro completo delle generazioni e console Admin — *chiesta da Marco il 12/8; ampliata dopo la sua precisazione «oltre al prompt voglio anche le opzioni che l'utente ha selezionato»*** | Creare schema/migrazione e pipeline con generationId, ricetta completa versionata, file ed esiti; poi una console Admin paginata, filtrabile e con registro di ogni apertura/esportazione. |
| **76** | 🟡 **PARZIALE** | 🌍 Io + esterno | **129** | **Gallery Immaginia dei prompt migliori, privata per impostazione predefinita — *chiesta da Marco il 12/8*** | Costruire gli stati Privata→Candidata→Pubblicata, consenso separato, coda editoriale Admin, ritiro e scheda pubblica con prompt/ricetta approvati e segnalazione. |
| **77** | 🟡 **PARZIALE** | 🌍 Io + esterno | **130** | **Patto legale, conservazione e poteri sulle generazioni AI — *chiesta da Marco il 12/8; ampliata il 13/8 con archivio separato dopo la rimozione cliente*** | Usare il rapporto aggiornato per redigere Privacy, Condizioni, AUP, Gallery, archivio separato, ricorsi e procedura autorità; attivare solo dopo revisione di un legale italiano e traduzioni. |
| **78** | 🟡 **PARZIALE** | 🤝 Io + Marco | **119** | **Collaudare account/Community dopo la migrazione Admin — *chiesta da Marco il 12/8; migrazione verificata il 13/8*** | Con la migrazione già applicata, provare in anteprima con due account ownership, salvataggio, nuova pubblicazione, ritiro, copia e revisioni; chiudere soltanto dopo il collaudo vivo. |
| **79** | 🟡 **PARZIALE** | 🤝 Io + Marco | **120** | **Collaudare Salva, riapri e correggi sul cloud — *chiesta da Marco il 12/8; migrazione verificata il 13/8*** | Con la migrazione già applicata, provare con due account salvataggio, riapertura, conflitto fra schede, quote 3/50/250, recupero e PDF identico dopo riapertura. |
| **80** | ⛔ **BLOCCATA** | 🤝 Marco + io | **X10** | **Decidere se esiste davvero il programma Immaginia Creators** | Marco decide sì/no e budget. La pagina oggi non promette compensi. Il piano stimato storico è 14–18 mila euro, escluso sviluppo: non si riapre finché non esistono ricavi o un budget esplicito. |
| **81** | 🟡 **PARZIALE** | 🤖 Io | **121** | **Collaudare font Unicode e preflight KDP sul runtime finale — *chiesta da Marco il 12/8*** | Misurare su anteprima Vercel il pacchetto font da circa 52 MiB e il picco memoria Unicode/456; poi fare una prova di stampa. PDF/X e CMYK restano fuori dal confine attuale. |
| **82** | 🟡 **PARZIALE** | 🤖 Io | **122** | **Chiudere i test automatici lunghi e Community autenticata — *chiesta da Marco il 12/8*** | Dopo le migrazioni, eseguire E2E autenticato con due account e database; rendere permanente anche il confronto raster. Gli altri gate 91/456, Unicode, KDP, mobile, build e budget sono già verdi. |
| **83** | 🟡 **PARZIALE** | 🤖 Io | **123** | **Completare calendario internazionale e fonti Pro — *chiesta da Marco il 12/8; ampliata con Google, calendari lunari, sport e feste locali*** | Configurare e provare OAuth Google con due account, poi aggiungere selezione delle suddivisioni regionali e completare le etichette PDF; schema, paese, durata e festività sono già collegati. |
| **84** | 🟡 **PARZIALE** | 🤖 Io | **125** | **Community con ricerca, autori e moderazione — *chiesta da Marco il 12/8*** | Collegare al client ricerca e paginazione già disponibili; aggiungere autore, attribuzione, preferiti, segnalazioni, moderazione Admin, licenza e audit. |
| **85** | 🟡 **PARZIALE** | 🤖 Io | **126** | **Import/export temi e riconciliazione offline — *chiesta da Marco il 12/8*** | Esporre Importa/Esporta tema con anteprima, backup, migrazione di schema e scelta esplicita nei conflitti fra copia locale e cloud. |
| **86** | 🟡 **PARZIALE** | 🤖 Io | **127** | **Far crescere il catalogo Planner senza perdere provenienza — *chiesto da Marco il 12/8*** | Aggiungere gestione Admin/versionata, traduzioni, ricerca e nuove collezioni licenziate al catalogo built-in già funzionante. |
| **87** | ⛔ **BLOCCATA** | 🌍 Marco + io | **X14** | **Licenza di remix** | Nel database non c'è nessun campo licenza sui progetti: la libertà di copiare ciò che è pubblico è scritta nell'identità del prodotto e non è ancora un dato. Serve la decisione di Marco su quale licenza, più una… |
| **88** | 🟡 **PARZIALE** | 🤖 Io | **128** | **Chiudere livello commerciale e prodotto Planner futuro — *chiesta da Marco il 12/8*** | Definire con Marco e un legale licenza commerciale e seller kit; soltanto dopo progettare nome, SKU, prezzi, checkout, SSO, sconto Pro e accesso Ultra del prodotto separato. |
| **89** | ⛔ **BLOCCATA** | 🌍 Marco + legale | **X15** | **Controllo privacy e minori** | Nessun campo età, nessun trattamento differenziato. È una scelta legale prima che tecnica: sotto una certa età cambiano consensi, visibilità del profilo e trattamento dei dati. |
| **90** | 🟡 **PARZIALE** | 🌍 Io + esterno | **112** | **Ritocco del ritratto, e gli effetti «cartone» — *proposta mia, dall'analisi di PaddleGAN chiesta da Marco il 12/8 · da studiare*** | Prima di scegliere un motore, verificare uso commerciale di codice, singoli pesi e dati; se supera il controllo, progettare ritocco volto lato server e gli effetti come capacità interne. |
| **91** | ⛔ **BLOCCATA** | 🤝 Marco + io | **X16** | **Generatore video e generatore suoni** | Da valutare, e la valutazione è di Marco perché è una decisione di spesa: senza provider gratuiti seri, ogni generazione costa. ⚠️ Proposta di separazione (da confermare): Marco ha chiesto i suoni il 19/8 — «generatore… |
| **92** | 🟡 **PARZIALE** | 🤖 Io | **113** | **Il pennello dice cosa vuole, non solo dove — *proposta mia, dall'analisi di MagicQuill chiesta da Marco il 12/8*** | Trasformare la sola gomma in tre pennelli espliciti — aggiungi, togli, ricolora — con risultato modificabile, undo unico e nessun campo di testo obbligatorio. |
| **93** | ⛔ **BLOCCATA** | 🤝 Marco + io | **X17** | **Il webhook deve sentire anche i rimborsi e le contestazioni** | Nel cruscotto Stripe, l'endpoint del nostro webhook va iscritto anche a charge.refunded e charge.dispute.created. Il codice che toglie il premio quando un pagamento torna indietro c'è ed è provato, ma Stripe quegli… |
| **94** | 🔴 **NON INIZIATA** | 🤖 Io | **114** | **Il confronto prima e dopo, dentro l'operazione — *proposta mia, dall'analisi di filerobot-image-editor chiesta da Marco il 12/8*** | Aggiungere un confronto prima/dopo trascinabile dentro le operazioni AI, accessibile da tastiera e gesto, senza duplicare il file né alterare l'undo. |
| **95** | ⛔ **BLOCCATA** | 🤝 Marco + io | **X18** | **Quanto sconto riceve chi usa un codice invito** | Da decidere: percentuale, durata, tetto. Il codice dell'invito esiste; la politica economica no. |
| **96** | 🟡 **PARZIALE** | 🤖 Io | **115** | **Una diapositiva-immagine torna modificabile — *proposta mia, dall'analisi di image-to-editable-ppt-skill chiesta da Marco il 12/8*** | Prototipare un import deterministico: OCR→caselle di testo, geometria semplice→forme, resto→immagine dichiarata; misurare fedeltà e tempo prima di promettere PPTX completo. |
| **97** | ⛔ **BLOCCATA** | 🤝 Marco + ramo Neon | **X19** | **La collisione concorrente sul collegamento** | L'integrità è garantita dalla chiave primaria composta, l'esperienza no: che cosa vede una persona quando due linkAccount corrono insieme non è stato misurato. Serve un ramo di database su Neon per provarlo. |
| **98** | 🟡 **PARZIALE** | 🤖 Io | **142** | **Template professionali, community e contributori — *recuperata e riconciliata il 16/8*** | Questa voce è il programma completo dei template, della community e dei contributori: il testo integrale con obiettivo, fasi, modello dati, revisioni, tag, moderazione, idoneità a Contributore e SEO vive nel blocco… |
| **99** | 🔴 **NON INIZIATA** | 🤝 Marco + io | **X20** | **Calendario editoriale e social** | Calendario ed esportazione sono lavoro mio; la pubblicazione automatica no: richiede approvazioni delle piattaforme e, in alcuni casi, una società verificata. |
| **100** | 🟡 **PARZIALE** | 🤖 Io | **144** | **Sei difetti di navigazione e scrittura nell'editor — *recuperata e riconciliata il 16/8*** | Stato: 🟡 PARZIALE — difetto D consegnato il 17/8 (8333252a): le anteprime dei template gestiscono l'errore con ripiego onesto; restano A (categoria Blocchi), B (sottocategorie), C (cursore), E (correttore), F (tutti i… |
| **101** | 🟡 **PARZIALE** | 🤝 Marco + io | **X21** | **I minuti di GitHub Actions** | Rientrata il 10/8: il workflow Quality è attivo ma con solo workflow_dispatch (manuale) come trigger — nessuna corsa automatica dal 10/8, quindi nessun minuto consumato. L'allarme era reale al 3/8 (2.028 minuti su 2.000… |
| **102** | 🟡 **PARZIALE** | 🤖 Io | **145** | **Roadmap pubblica professionale, sintetica e riservata — *recuperata e riconciliata il 16/8*** | Stato: 🟡 PARZIALE, candidata locale non integrata né pubblicata. Tipi: 🐛 correzione bug · 🎨 miglioramento grafico/UX. Difetto reale: la pagina pubblica presenta ancora troppo diario tecnico e informazioni interne;… |
| **103** | 🟡 **PARZIALE** | 🤖 Io | **146** | **Salvataggio affidabile e comando manuale visibile «Salva ora» — *recuperata e riconciliata il 16/8*** | Cosa manca: non è visibile, su telefono non è utilizzabile e, quando la mutazione fallisce, la navbar mostra solo «Salvataggio non riuscito» senza pulsante Salva ora/Riprova; il messaggio ricorre e va trovata la causa,… |
| **104** | 🟡 **PARZIALE** | 🤖 Io | **148** | **Magic Start — dal foglio bianco a una prima proposta — *recuperata e riconciliata il 16/8*** | Cosa manca: un Magic Start che da poche scelte o da un prompt propone una prima composizione già bella e modificabile a livelli, non un placeholder rasterizzato. |
| **105** | 🟡 **PARZIALE** | 🤖 Io | **149** | **Style/Remix — stile riusabile e remix con provenienza — *recuperata e riconciliata il 16/8*** | Cosa manca: estrarre da un progetto una definizione di stile — colori, tipografia, spaziature, trattamento immagini — e applicarla o remixarla su altri progetti, con provenienza e attribuzione visibili. |
| **106** | 🟡 **PARZIALE** | 🤖 Io | **150** | **Memories — raccolte di ricordi private per impostazione — *recuperata e riconciliata il 16/8*** | Cosa manca: raccolte di Memories private per impostazione predefinita, con condivisione opt-in, e un analytics che misura senza dati personali. |
| **107** | 🟡 **PARZIALE** | 🤖 Io | **151** | **Collaborative Book — un libro a più mani in tempo reale — *recuperata e riconciliata il 16/8*** | Cosa manca: un Collaborative Book con presenza, ruoli e permessi, e convergenza CRDT senza perdite su pagine, testo e immagini. |
| **108** | 🟡 **PARZIALE** | 🤖 Io | **152** | **Riflusso intelligente del formato — *recuperata e riconciliata il 16/8*** | Cosa manca: un riflusso intelligente che, cambiando formato o dimensione, ricolloca testo e blocchi rispettando gerarchia, zone ammesse, densità e limiti di testo, senza sovrapposizioni né testo tagliato. |
| **109** | 🟡 **PARZIALE** | 🤖 Io | **153** | **AI canvas — una tela che collabora alla composizione — *recuperata e riconciliata il 16/8*** | Cosa manca: un AI canvas dove l assistente propone, sistema e completa la composizione mantenendo livelli veri — titolo, sottotitolo, pulsante e logo non si cuociono nell immagine. |
| **110** | 🟡 **PARZIALE** | 🤖 Io | **154** | **Tabelle — *DIREZIONE da Marco 17/8: «yft-design: si prendono gli algoritmi, non i template cinesi». Licenze verificate prima di prendere.* — *recuperata e riconciliata il 16/8*** | Cosa manca: tabelle professionali con righe, colonne, intestazioni, unione celle, stili, allineamenti, Brand Kit e import da CSV/TSV, che restano dati modificabili nel progetto e non immagini. |
| **111** | 🟡 **PARZIALE** | 🤖 Io | **155** | **Strumenti — *DIREZIONE da Marco 17/8: «yft-design: si prendono gli algoritmi, non i template cinesi». Licenze verificate prima di prendere.* — *recuperata e riconciliata il 16/8*** | Cosa manca: griglie e guide, allineamenti e distribuzione intelligenti, blocchi e componenti riusabili, così la composizione è precisa e la bellezza è raggiungibile senza fatica. |
| **112** | 🟡 **PARZIALE** | 🤖 Io | **156** | **Traduzione completa dell'immagine — *recuperata e riconciliata il 16/8*** | Cosa manca: rilevare tutto il testo in un immagine, tradurlo conservando posizione, stile, colore e leggibilità, mostrando il testo originale e permettendo revisione; conservare nomi, numeri e negazioni. |
| **113** | 🟡 **PARZIALE** | 🤖 Io | **159** | **Inserire un video in un progetto grafico — *chiesta da Marco il 16/8, superficie decisa il 17/8: la tela dell'editor grafico*** | Prova a fuoco: smoke-video-editor-159.mjs, 11/11 — filmato VERO CC0 committato in e2e/materiali/, carica → oggetto sulla tela → dipinge il foglio → ferma dal pannello → il secondo avanza e resta → il documento salvato… |
| **114** | 🟡 **PARZIALE** | 🤖 Io | **160** | **Importare un audio — *perimetro DECISO da Marco il 17/8: «prima #160 (audio nell'editor), poi #159 (video)»*** | Con «anche nell'editor» la voce resta autonoma. |
| **115** | 🔴 **NON INIZIATA** | 🤖 Io | **162** | **I numeri dei limiti AI, decisi — *decisi da Marco il 17/8*** | Portare l'Ultra da 1.500 a 1.200 al mese ovunque sia scritto, costruire il tetto giornaliero che oggi non esiste (circa 5 Free, 25 Pro, nessuno per Ultra) e spostare l'anti-raffica dall'indirizzo di rete alla persona. In pubblico si dichiara solo il mese, scritto «fino a»; il numero giornaliero va nelle condizioni d'uso e nel messaggio del blocco, e il conto interno si tiene a crediti. Poi le quattro leve: messaggio del blocco che vende, ricarica una-tantum, primo muro sbloccabile una volta sola, rollover al 20%. |
| **116** | 🔴 **NON INIZIATA** | 🤖 Io | **161** | **Chi può regalare quota AI, e chi no — *decisa da Marco il 17/8*** | Separare nel server i due poteri: l'admin frena o sospende, solo il superuser aumenta la quota oltre il piano pagato. Il pulsante vietato si mostra disabilitato con la spiegazione, e ogni regalo entra nel registro della voce 133 con chi, quando, quanto e perche'. |
| **117** | 🔴 **NON INIZIATA** | 🤖 Io | **163** | **La scala dei ruoli, e la moderazione dei contenuti pubblici — *decisa da Marco il 17/8*** | Aggiungere revisore e moderatore ai tre ruoli di oggi, scrivendo per ognuno anche cio' che NON puo' fare, e costruire coda delle segnalazioni, motivazione scritta, appello a una persona diversa e registro non riscrivibile. La notte e' decisa: si risponde la mattina e lo si dichiara, poi un sistema automatico propone e una persona decide, motiva e risponde ai ricorsi. |
| **118** | 🔴 **NON INIZIATA** | 🤖 Io | **164** | **Dal progetto al template, dal template alla comunità — *decisa da Marco il 17/8*** | Costruire le tre porte — progetto, template, comunita' — con consenso separato, approvazione nostra e ritiro che non tocca le copie altrui. La visibilita' e' decisa: proposto, poi approvato e visibile a Pro e Ultra, poi eventualmente reso libero per tutti dal solo superuser, con ogni passaggio registrato e sempre reversibile. |
| **119** | 🔴 **NON INIZIATA** | 🤖 Io | **165** | **Superare Canva sull'audio — taglio in mezzo, trascinamento preciso, più tracce — *voce nuova voluta da Marco il 17/8: «il punto interrogativo si toglie, è deciso»*** | Stato: 🔴 NON INIZIATA, e ⛔ NON SI APRE prima che la #160 sia chiusa E pubblicata. Tipi: ✨ nuova implementazione · 🎨 miglioramento grafico/UX. Perché esiste: le recensioni del 2026 dicono che l'audio è il punto DEBOLE… |
| **120** | 🔴 **NON INIZIATA** | 🤖 Io | **166** | **Condividere su WhatsApp — *voce nuova richiesta da Marco il 18/8*** | Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione. Parole di Marco: «se ho un progetto e lo voglio condividere, copio il link e lo mando tramite WhatsApp e lo faccio manualmente: aggiungi l'opzione al tasto… |
| **121** | 🔴 **NON INIZIATA** | 🤖 Io | **167** | **Un QR del progetto nel pannello Condividi — *voce nuova richiesta da Marco il 18/8*** | Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione. Sempre dal pannello «Condividi»: un comando che genera un QR del link del progetto — lo inquadri e apri il progetto. ⚠️ NON DUPLICA LA VOCE QR DELL'EDITOR: nella… |
| **122** | 🔴 **NON INIZIATA** | 🤖 Io | **169** | **Una foto sotto un gruppo di cornici — *voce nuova richiesta da Marco il 18/8*** | La foto si deve poter spostare e ingrandire dentro il gruppo (una volta sola, per tutte le cornici). |
| **123** | 🔴 **NON INIZIATA** | 🤖 Io | **170** | **Notifiche sulle note nei progetti condivisi — *voce nuova richiesta da Marco il 18/8, con decisione già presa*** | Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione · 💰 leva commerciale. Una nota aggiunta a un progetto condiviso avvisa le persone con cui è condiviso. DECISO DA MARCO: utenti FREE → solo campanella dentro il sito;… |
| **124** | 🟡 **PARZIALE** | 🤖 Io | **171** | **Incolla immagine dagli appunti — *voce nuova richiesta da Marco il 18/8*** | Stato: 🟡 PARZIALE — il codice c'è e funziona dal 18/8, misurato il 23/8; manca solo la prova in browser. |
| **125** | 🔴 **NON INIZIATA** | 🤖 Io | **172** | **Inserisci immagine dentro una forma — *voce nuova richiesta da Marco il 18/8*** | Va aggiunta lì, nella colonna delle proprietà della forma: la forma fa da sagoma alla foto. |
| **126** | 🟡 **PARZIALE** | 🤖 Io | **173** | **Il nome dei livelli si deve vedere — *voce nuova richiesta da Marco il 18/8*** | Nel pannello Livelli ogni livello deve mostrare un'etichetta: anche solo 1, 2, 3, 4, 5, oppure un nome corto. |
| **127** | 🔴 **NON INIZIATA** | 🤖 Io | **174** | **Raggruppare dal pannello Livelli — *voce nuova richiesta da Marco il 18/8*** | Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione · 🎨 miglioramento grafico/UX. Selezione multipla nel pannello Livelli e comando «raggruppa» da lì (e «separare», il contrario, stesso posto). Criteri di… |
| **128** | 🔴 **NON INIZIATA** | 🤖 Io | **175** | **«Salva ora» diventa un'icona — *voce nuova richiesta da Marco il 18/8*** | Deve mostrare anche lo STATO: salvato, sto salvando, non salvato — un'icona muta su un salvataggio spaventa più di una scritta. |
| **129** | 🟡 **PARZIALE** | 🤖 Io | **176** | **Riordino del pannello Elementi — *voce nuova richiesta da Marco il 18/8, con decisione già presa*** | In «Elementi» non ci devono stare «Blocchi contenuto» e «Numeri e statistiche». |
| **130** | 🟡 **PARZIALE** | 🤖 Io | **177** | **BUG: il video caricato non si vede — *difetto segnalato da Marco il 18/8, voce 159*** | Stato: 🟡 RIPARATO in codice, da pubblicare. Tipi: 🐛 correzione bug. Parole di Marco: «esce la forma ma il video non si vede». CAUSA TROVATA E MISURATA: TIPI_FILE in file-headers.ts non conosceva mp4 né webm — il file… |
| **131** | 🟡 **PARZIALE** | 🤖 Io | **178** | **Quarantena dichiarata: controllo negativo della community su Playwright 1.61.1 — *debito registrato il 18/8*** | Non è stato corretto il 20/8, e la ragione va scritta: allargare la tolleranza di una prova mentre si pubblica una correzione diversa è il modo migliore per far passare in silenzio un difetto vero. |
| **132** | 🟡 **PARZIALE** | 🤖 Io | **182** | **Il registro delle corse di pubblicazione: log conservato, report strutturato e pannello onesto — *richiesta di Marco il 18/8, dopo la pubblicazione con tre suite rosse di cui il pannello ne nominava due*** | Resta: il deploy di endpoint e pannello (col prossimo push), GET /api/admin/migrate per la tabella publish_run, l'installazione dei binari aggiornati sul Linux, e gli occhi di Marco sulla barra durante una pubblicazione… |
| **133** | 🟡 **PARZIALE** | 🤖 Io | **183** | **URL localizzate per ogni pagina, funzione ed elemento — *principio detto da Marco il 19/8 dopo aver letto la roadmap pubblica: «Immaginia non è un prodotto italiano»*** | Resta (ed è il principio): ogni altra pagina, funzione ed elemento — le pagine-strumento italiane (/prezzi, /genera-immagini…) vanno portate allo stesso trattamento, una tranche per area. |
| **134** | 🟡 **PARZIALE** | 🤖 Io | **184** | **Programma Creator — proposta economica (INTERNA) — *richiesta di Marco il 19/8: «proposte serie… ma non devi scrivere cose private al pubblico»*** | Stato: 🔴 PROPOSTA, aspetta le decisioni di Marco. Tipi: 🔧 decisione di prodotto + economia. La pagina pubblica ora racconta filosofia, che cosa ci sarà e quando; il denaro sta qui. A · Fondo Creator trimestrale: si… |
| **135** | 🔴 **NON INIZIATA** | 🤖 Io | **185** | **Il video importato non si vede — *segnalato da Marco il 19/8: «sembra che faccia l'importazione del video, ma poi non si vede»*** | Stato: 🔴 REGISTRATA, in attesa del file. Non è la 177 (quella è online dal 18/8). La prova ha un filmato solo. Le piste già misurate: (a) scaleToWidth annullato da scaleToHeight — un 16:9 su foglio quadrato esce largo… |
| **136** | 🟡 **PARZIALE** | 🤖 Io | **186** | **Tradurre tutto in tutte le lingue — *ordinato da Marco il 19/8: «la roadmap pubblica deve essere tradotta in tutte le lingue, parti dall'inglese»*** | Il gate di coerenza guadagna 4 controlli: le tre liste devono avere lo stesso numero di voci in ogni lingua — il tipo TypeScript garantisce le chiavi, non le lunghezze — e il ripiego deve puntare a en. |
| **137** | 🔴 **NON INIZIATA** | 🤖 Io | **187** | **Il segno che dice «qui va una foto» — *ordinata da Marco il 19/8: «per convenzione le immagini Frame hanno dentro un elemento distintivo, lo aggiungi anche alle nostre? (noi non abbiamo nulla)»*** | Criteri di accettazione: (1) pittogramma dell'immagine — cerchio-sole e profilo di collina — in un grigio più chiaro, ritagliato dalla sagoma (su una stella non deve sbordare dalle punte); (2) stesso disegno… |
| **138** | 🔴 **NON INIZIATA** | 🤖 Io | **188** | **La libreria delle forme: da 8 a molte — *ordinata da Marco il 19/8: «da lidojs.com che trovi su github ruba tutti i temi dei frame»*** | La prima: ogni forma nuova sarà un fabric.Path e passerà per la stessa strada, quindi la prova sul rimpicciolimento va estesa alle forme nuove, non ripetuta a mano. |
| **139** | 🔴 **NON INIZIATA** | 🤖 Io | **190** | **«Salvataggio non riuscito» deve lasciare una traccia leggibile — *chiesta da Marco il 20/8*** | Parole di Marco: «quando scrive salvataggio non riuscito deve scrivere in un log l'errore in modo che tu lo possa analizzare». |
| **140** | 🔴 **NON INIZIATA** | 🤖 Io | **191** | **Le miniature dei template: 28 su 35 sono rotte in produzione — *trovata misurando il 20/8, decisa da Marco lo stesso giorno*** | Criteri di accettazione: tutte e 35 le miniature rispondono 200 sul vivo; il controllo in lettura resta stretto (niente SVG); le due copie della regola diventano una sola, o un controllo dichiara che dicono la stessa… |
| **141** | 🔴 **NON INIZIATA** | 🤖 Io | **192** | **I 17 template predefiniti vivono nel codice e non si possono modificare — *chiesta da Marco il 20/8*** | Criteri di accettazione: i 17 compaiono in Gestione template e si modificano come gli altri; ⚠️ le pagine pubbliche che già esistono non si sdoppiano — gli indirizzi /modelli/<categoria>/<slug> devono restare quelli, o… |
| **142** | 🔴 **NON INIZIATA** | 🤖 Io | **195** | **node muore dentro la raccolta rifiuti di V8 su questo computer — *misurata il 20/8 leggendo i due core dump*** | L'HARDWARE NON È ESCLUSO, e va detto: questo è un i5-1135G7 con memoria senza ECC, quindi un errore di memoria silenzioso non lascerebbe traccia. |
| **143** | 🟡 **PARZIALE** | 🤖 Io | **198** | **La gerarchia del testo appiattita su cinque pagine di marketing — *effetto collaterale del passaggio ai token, misurato il 22/8*** | Quello che NON va fatto: rimettere text-slate-300/200 scritti a mano — tornerebbero a essere colori fuori tema, e check:grafica li riconterebbe (62 → 82). |
| **144** | ⛔ **BLOCCATA** | 🤝 Io + Marco | **199** | **La carta delle pagine pubbliche resta chiara anche di notte — *misurata il 22/8 dalla sonda del contrasto, appena le e' stato dato un occhio notturno*** | Misurato in un browser vero: in tema notte il token --background diventa 250 42% 11%, ma getComputedStyle(document.body).backgroundColor resta rgb(250, 248, 245). |
| **145** | ⛔ **BLOCCATA** | 🤝 Io + Marco | **200** | **Il pulsante «Continua» si cancella sotto il mouse — *misurata il 22/8 sul cruscotto, compositando l'alfa a mano*** | Criteri di accettazione: sull'hover la scritta resta sopra 4,5 in tutti e due i temi, misurata compositando l'alfa a mano e non con getComputedStyle; e l'hover scurisce invece di schiarire, come vuole la regola della… |
| **146** | ⛔ **BLOCCATA** | 🤝 Io + Marco | **201** | **L'intestazione del pannello d'aiuto non segue il tema — *misurata il 22/8, trovata per strada mentre si riparava il suo hover*** | E' anche il motivo per cui la riparazione dell'hover del 22/8 e' arrivata solo a 5,71 di notte: il difetto e' a monte dell'hover, e va detto invece di sembrare un lavoro fatto a meta'. |
| **147** | 🟡 **PARZIALE** | 🤖 Io | **202** | **Manca il ruolo «velo chiaro su superficie scura» — *censite il 22/8: 48 righe col nome in prestito, i pixel giusti*** | I pixel sono giusti; manca il nome. |
| **148** | 🔴 **NON INIZIATA** | 🤖 Io | **213** | **La trama del testo non torna riaprendo il progetto — *segnalato da Marco il 22/8 sul progetto 0f26ce72-297b-423e-b675-1b9dbfc00d29: «anche se viene registrato correttamente che ci deve essere l'opzione trame, chiudendo e riaprendo il progetto le modifiche non si vedono»*** | Criteri di accettazione: una prova che applica una trama, salva, ricarica e verifica che il fill sia ancora un Pattern e che il colore di base sia quello scelto; la stessa prova deve essere rossa oggi, o non prova nulla. |
| **149** | 🔴 **NON INIZIATA** | 🤖 Io | **214** | **Il testo con la trama «Punti» non si riesce a selezionare — *segnalato da Marco il 22/8 sullo stesso progetto: «"punti" non prende il focus in nessun modo, mentre righe quadrati e grana li posso evidenziare, selezionare e prendere il focus per modificarli»*** | QUELLO CHE MI MANCA PER MISURARE: il JSON del progetto, per leggere coordinate, selectable, evented e ordine dei quattro oggetti. |

<details>
<summary><strong>Apri i dettagli completi delle 149 attività</strong></summary>

### 1 · 106 · Proporzioni native dalla generazione all'editor — *riaperta il 13/8 dopo il collaudo vivo di Marco; integrata in locale il 17/8, non pubblicata*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Lo Space ufficiale e' integrato in locale e verificato con i test. Restano la pubblicazione ufficiale e la prova autenticata dei cinque preset sui byte reali: finche' quella prova non e' verde la voce resta parziale.

**Confine completo:** La parte consegnata resta valida: il server misura i byte, rifiuta con 422 una proporzione diversa, conserva le dimensioni reali e non ritaglia né stira. Che cosa è cambiato il 17/8, in locale: la generazione passa dallo Space ufficiale black-forest-labs-flux-1-schnell.hf.space (generaConSpace in src/lib/server/flux-space.ts), che è la strada primaria e unica; i cinque preset gli passano width/height esatti — parametri posizionali di /gradio_api/call/infer — e una risposta con proporzione o taglia diversa viene rifiutata, mai ritagliata né stirata; l'indirizzo del file tornato e il token viaggiano dentro un'allowlist esatta sull'host (uguaglianza, mai includes né endsWith), e il testo d'errore del servizio viene ripulito prima di finire nei registri; nessuna seconda generazione può partire, perché il ripiego è () => Promise.resolve(null) e il cancello di coerenza lo pretende per forma invece che per elenco di nomi vietati — quindi un guasto dello Space non apre nessun fornitore a consumo, né oggi né con un nome inventato domani. Come è stato misurato: tests/flux-space-106.test.ts 55/55 (rieseguito in modo indipendente), 136/136 unitarie mirate, tsc/lint/coerenza roadmap verdi, e 22 prove ostili rosse prima della cura — cioè partono da una risposta ostile, non da quella che ci aspettiamo. ⚠️ Che cosa NON è vero, e va detto perché era stato scritto: questo codice non ha generato 5/5 preset dal vivo; il token nuovo non è stato validato contro lo Space — Marco l'ha inserito su Vercel, ma da qui non lo leggiamo né lo estraiamo; e non esiste più un «router HF a pagamento come ripiego onesto», perché per FLUX.1-schnell non c'è nessun mapping hf-inference e tutti e cinque i fornitori vivi sono a consumo. Le uniche misure vive sono due: una sola prova anonima, che ha confermato il contratto e l'event_id ma è finita event:error; e il 16/8, col codice precedente, 1216 × 688 e 688 × 1216 nati esatti. Resta da fare: la pubblicazione ufficiale, e la prova autenticata dei cinque preset sui byte reali. ⚠️ Se il token su Vercel non autentica lo Space, la generazione non è ancora ripristinata — e finché quella prova non è verde la voce resta 🟡, non ✅. ⚠️ LA PROVA DAL VIVO È STATA FATTA IL 22/8, ED È ANDATA 0 SU 5. ChatGPT, dal browser, ha provato tutti e cinque i preset con lo stesso testo: nessuna immagine, e lo stesso identico messaggio cinque volte. I tempi: 63,079 · 62,783 · 63,330 · 64,226 secondi — quattro fallimenti dentro 1,4 secondi l'uno dall'altro. Non è una coda che va e viene: è un muro fisso, ed è nostro (maxDuration = 60). Il dettaglio completo sta nella voce 197. ⚠️ Che cosa dice questo del token, e che cosa NON dice. Non lo promuove e non lo condanna: dice solo che una bocciatura veloce è esclusa. Un token assente dà senza-token prima di toccare la rete, uno rifiutato dà invio-rifiutato col codice HTTP: tutti e due sarebbero arrivati al browser in meno di un secondo, come frase leggibile. A 63 secondi non arriva niente perché la funzione viene spenta prima di poter parlare. Quindi la domanda del token resta aperta, ma si è ristretta: finché non togliamo il muro dei 60 secondi, questa prova non può rispondere né sì né no — ed è il motivo per cui la 197 viene prima della 106, non dopo.

---

### 2 · 132 · Modalità giorno/notte unica in tutto il sito — *chiesta da Marco il 13/8 dopo il collaudo di /roadmap*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Creare un provider globale Giorno/Notte/Sistema, migrare le superfici a token comuni, persistere la scelta e provare tutte le pagine chiave in entrambi i temi senza lampi o contrasti insufficienti.

**Confine completo:** Oggi l'Admin ha token chiaro/scuro propri, mentre varie superfici pubbliche e strumenti hanno fondi fissi: la scelta non attraversa l'applicazione. Il confine è un tema globale con tre scelte — Giorno, Notte, Sistema — applicato prima del primo disegno della pagina e persistito per account e, prima dell'accesso, nel browser. Marketing, /roadmap, /sign-in, Dashboard, editor, strumenti e Admin devono usare gli stessi ruoli cromatici, con contrasto verificato in entrambi i temi e nessuna pagina che torni chiara o scura da sola.

---

### 3 · 135 · Rimuovi dalla mia raccolta, conserva nell'archivio legale — *chiesta da Marco il 13/8*

**🟡 PARZIALE** · **🌍 Io + esterno**

**Prossimo passo:** Costruire rimozione dalla raccolta e archivio separato con ricetta completa, cifratura, accessi motivati e scadenze; prima dell'attivazione far validare Privacy, basi giuridiche, durate e procedura autorità.

**Confine completo:** Nel generatore ogni immagine deve avere Rimuovi dalla mia raccolta con conferma e ripristino breve. Per il cliente spariscono anteprima, cronologia, ricerca, collegamenti e quota; il contenuto non viene più usato per assistenza ordinaria, Gallery, marketing o addestramento. Immaginia conserva però in un archivio separato l'originale e la ricetta completa della voce 117 — prompt, lingua, stile, proporzione, misure, tutte le opzioni, modello, fornitore, esito, persona e date — con cifratura, hash, stato ritirata_cliente, accesso nominativo motivato e log immutabile. La Privacy e l'informativa breve davanti a Genera devono spiegare in modo chiaro questa seconda conservazione, finalità, basi giuridiche, durate e diritti: non si progetta una cancellazione apparente o segreta. Allo scadere il record viene eliminato salvo legal hold specifico; una richiesta delle autorità passa dalla procedura della voce 130 e produce soltanto il sottoinsieme necessario.

---

### 4 · 134 · Collaborazione simultanea come Google Docs e Canva — *richiesta precedente di Marco, riconfermata il 13/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Prototipare due sessioni sullo stesso progetto con presenza e CRDT, confrontare trasporto gestito e VPS su costi/affidabilità, poi provare convergenza, permessi e riconnessione senza perdite.

**Confine completo:** La base asincrona è completa: C1 condivisione/ruoli, C2 commenti e approvazione, C3 versioni e ripristino. C4 deve diventare una funzione visibile e provabile: due persone autorizzate aprono lo stesso progetto e vedono presenza, avatar, cursori, selezioni, oggetti mossi e testi modificati quasi in tempo reale; riconnessione e modifiche concorrenti convergono senza sovrascrivere il lavoro, e permessi/revoca valgono subito. Prima si confrontano CRDT e servizio/trasporto gestito con l'architettura attuale; un eventuale costo o cutover richiede Marco, ma non cancella il requisito.

---

### 5 · 157 · Chi entra nel pannello /Admin: admin e superuser — *chiesta da Marco il 16/8, corretta da lui il 17/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Resta la pubblicazione dal pannello Admin e la verifica contro il database vero: da questo clone DATABASE_URL non punta a Neon, quindi il ruolo di un utente qui non si può leggere.

**Confine completo:** Stato: 🟡 PARZIALE — fatta in codice e integrata localmente nel main con il commit 9eec0330; restano la pubblicazione dal pannello e la verifica contro il database vero. Chi APRE il pannello e le sue rotte di lettura: admin e superuser, tutti e due, con la sessione e senza chiave. Chi CAMBIA i ruoli e rivendica il superuser: il solo superuser — GET /claim-superuser è passata da allowAdminRead a allowAdminSuper, cioè un admin non si dà più il grado di capo da solo, ed è l'unica cosa che non torna indietro. La chiave d'avvio ADMIN_SETUP_KEY apre soltanto a trono vuoto, finché nel sistema non esiste ancora alcun superuser; con il database che non risponde non apre, perché aprire «perché non so» è aprire. Un'eccezione sola, e misurata: lo SQLSTATE 42703 sulla colonna role prima della migrate v3 significa che la colonna non esiste ancora, quindi nessuno può essere superuser — trono vuoto, la chiave apre; qualunque altro guasto vale «non so» e tiene chiuso. Senza quella distinzione la chiave si chiudeva davanti alla migrate che avrebbe creato la colonna: stallo perfetto al primo avvio, ed era un difetto vero. Anonimo e utente senza ruolo non entrano nei dati. La decisione dei ruoli vive in un posto solo, src/lib/server/admin-auth.ts, e src/app/api/storage-status/route.ts non ne tiene più una copia per conto suo. Prove reali, tutte locali: 13/13 sul contratto dei ruoli, 4.152/4.152 unitari, gruppo core 21/21, smoke 85/85 al primo colpo, admin 22/22, con typecheck, lint, tetti di qualità e consistenza roadmap verdi. Resta la pubblicazione dal pannello Admin e la verifica contro il database vero: da questo clone DATABASE_URL non punta a Neon, quindi il ruolo di un utente qui non si può leggere. ⚠️ Perché la voce ha cambiato verso, e va detto: il 16/8 Marco aveva chiesto «Solo il super user deve avere accesso al pannello di controllo /Admin», la prima consegna del 17/8 (notte) aveva chiuso la porta all'admin, e il 17/8 lui si è corretto — parole sue, «157 entrambi». Quella prima consegna è stata rifatta, non rattoppata: la vista «solo superuser» è sparita, le prove sono state corrette invece che cancellate, ed è stata aggiunta la prova negativa che l'admin non si promuove. Trovato per strada: le prove in browser usavano admin-topbar come segnale d'ingresso, ma quell'elemento vive nel layout e c'è anche davanti al modulo della chiave — passavano per il motivo sbagliato; ora il segnale è admin-stats. Come stava prima, misurato il 16/8 leggendo il codice (resta qui perché spiega la mappa delle superfici toccate): I ruoli sono tre e il commento in cima a src/app/api/[[...route]]/admin.ts:1-15 lo dichiara: user, admin (vede il pannello), superuser (vede il pannello e cambia i ruoli). La guardia che apre è allowAdminRead (src/lib/server/admin-auth.ts:52-55): passa con admin, con superuser e con la chiave ADMIN_SETUP_KEY (admin-auth.ts:20-24). Contate: 37 punti d'accesso sotto quella guardia contro 44 già riservati al solo superuser (allowAdminSuper, admin-auth.ts:57-60). Che cosa vedeva un admin — e torna a vedere — in concreto: l'elenco utenti con le email, fino a 500 righe (admin.ts:796-800) e il contenuto di qualunque progetto (admin.ts:414-420), oltre a statistiche (:361), abbonamenti (:372), attività (:401), analitica (:445), segnalazioni (:483), ticket (:517), pagine del sito (:973) e coda delle proposte (:949). La PAGINA non ha una guardia propria: src/app/admin/layout.tsx non chiama auth() e non fa nessun redirect, e src/middleware.ts:19-23 dichiara nel proprio commento di non farne — quindi /admin si carica per chiunque, e un anonimo trova il modulo della chiave (src/app/admin/page.tsx:335-380). Il cancello vero sta nei dati: la sessione si prova a src/app/admin/page.tsx:195-204, e chi è admin o superuser entra senza chiave. Le superfici che la voce ha toccato, e come stanno oggi: (a) le 37 guardie allowAdminRead aprono di nuovo ad admin e superuser, quindi elenco utenti, anteprime dei progetti, statistiche, abbonamenti, segnalazioni, ticket, pagine e proposte tornano visibili all'admin, come prima; (b) la voce di menu «Pannello di controllo» ricompare all'admin (src/features/auth/components/user-button.tsx, chiave dash.adminPanel), e quella riga governa solo la visibilità: la regola che decide è server-side; (c) /api/admin/me è ciò che quel menu legge; (d) POST /set-role e l'approvazione delle proposte erano già solo superuser e non sono cambiate; (e) GET /claim-superuser era invece aperta al livello admin, ed è la porta che è stata chiusa: ora passa da allowAdminSuper; (f) src/app/api/storage-status/route.ts ripeteva la coppia di ruoli fuori da admin-auth.ts e ora importa ruoloApreIlPannello invece di riscriverla — una copia della regola invecchia da sola, e il 17/8 è successo davvero: diceva «solo superuser» mentre il pannello era già tornato ad aprire all'admin; (g) la chiave ADMIN_SETUP_KEY resta la via del primo avvio a database vuoto, e solo quella. ⚠️ Non è una falla viva, e va detto perché non si confonda l'urgenza: nessuno diventa admin da solo — set-role è superuser (admin.ts:704), approvare una proposta è superuser (admin.ts:960) e AZIONI_PER_TIPO esclude apposta superuser dalle azioni proponibili (src/lib/server/proposte.ts:89-95). L'esposizione riguarda gli account che Marco stesso ha promosso: è privilegio in più, non una scala aperta. Le due domande aperte hanno avuto risposta da Marco il 17/8: il ruolo admin non sparisce e non resta senza pannello — rientra; la chiave d'avvio non è una via d'ingresso ordinaria, vale solo al primo avvio a trono vuoto. Che cosa è verificato, e come: l'admin entra e vede i dati, il superuser pure, l'anonimo e l'utente senza ruolo no, con il 401 vero dal server; l'admin che tenta claim-superuser prende 401 pur essendo dentro il pannello; il primo avvio con la chiave a database vuoto funziona, colonna role ancora assente compresa, provato iniettando il conteggio invece di aspettare il caso felice. Le prove in browser distinguono i tre esiti, e il segnale d'ingresso è admin-stats, non un elemento del layout che c'è comunque. Non verificato: nulla è stato provato contro il database vero — da questo clone DATABASE_URL non punta a Neon, quindi il ruolo di un utente qui non si può leggere — e nulla è pubblicato.

---

### 6 · 107 · Prompt ottimizzati prima della generazione — in TUTTE le lingue — *chiesta da Marco l'11/8, assenza verificata; allargata a tutte le lingue il 22/8: «lo deve fare in tutte le lingue»*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Aggiungere sul server una traduzione/ottimizzazione visiva italiano→inglese che conserva nomi, numeri, colori e negazioni; mostrare il prompt interpretato e usare l'originale se il passaggio fallisce.

**Confine completo:** buildImagePrompt pulisce gli spazi e aggiunge soltanto lo stile inglese; il testo italiano arriva invariato a FLUX. Serve un passaggio server che conserva l'originale e produce un inglese visivo conciso, preservando nomi, numeri, colori, termini culturali, testo fra virgolette e negazioni. Il prompt interpretato si vede e si modifica; l'ottimizzazione si disattiva; un timeout usa l'originale; la preparazione non consuma una seconda quota. Prima tranche online dal 16/8: su /genera-immagini il pulsante «Come lo legge l'AI (in inglese)» mostra la preparazione con l'originale intatto, i numeri verificati e il ripiego dichiarato; OpenRouter estratto in un modulo solo. Seconda superficie consegnata il 18/8: la barra AI dell'editor (aperta anche dal deep-link ?strumento=ai) ha l'anteprima con ripiego dichiarato e «Usa questa versione»; la prova browser copre entrambe le superfici. Resta: la verifica dal vivo con la chiave vera (lo Space HF risponde, 200 il 18/8 sera). ⚠️ ALLARGATA IL 22/8 — Marco: «lo deve fare in tutte le lingue». Il titolo diceva «prompt italiani» e il pannello dice «Come lo legge l'AI (in inglese)»: ma un utente che scrive in spagnolo, arabo o giapponese ha lo stesso identico problema, e oggi il suo testo arriva a FLUX invariato come ci arrivava l'italiano. Cosa cambia: la preparazione non assume più l'italiano in partenza — riconosce la lingua scritta e produce lo stesso inglese visivo conciso, con le stesse garanzie di conservazione (nomi, numeri, colori, termini culturali, testo fra virgolette, negazioni). Cosa NON cambia: l'originale resta intatto e visibile, il ripiego resta dichiarato, i numeri continuano a verificarsi da soli. ⚠️ Il confine da non superare: se la lingua non si riconosce con sicurezza, si usa l'originale — mai indovinare la lingua e tradurre a caso. Prove da aggiungere: almeno una lingua non latina (arabo o giapponese) e una a caratteri latini ma non italiana (spagnolo), con la controprova che nomi e numeri restano identici. Collegamenti: #40 (le lingue che la home promette e l'applicazione non parla), #186 (tradurre tutto in tutte le lingue — 65 dizionari), #156 (traduzione dell'immagine: stessi principi di conservazione).

---

### 7 · 109 · Salvataggio visibile su Google Drive — *chiesto da Marco l'11/8, non esiste ancora*

**🟡 PARZIALE** · **🌍 Io + esterno**

**Prossimo passo:** Progettare consenso Drive separato, cartella scelta e permesso minimo; salvare progetto modificabile e anteprima aggiornando lo stesso file. Verificare prima limiti e revisione OAuth di Google.

**Confine completo:** L'accesso con Google è presente, il salvataggio nel Drive personale no. I documenti citano Drive soltanto come backup cifrato dell'infrastruttura. Prima versione: consenso separato dal login, permesso limitato ai file creati o scelti, cartella visibile scelta dall'utente, copia modificabile più anteprima, identificativo ricordato per aggiornare lo stesso file, token cifrato e revocabile. Immaginia resta la fonte principale e Drive una copia unidirezionale.

---

### 8 · 110 · Qualità verificabile del preset Render 3D — *verifica chiesta da Marco l'11/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Costruire una raccolta fissa di scene e un confronto su geometria, materiali, luce, fedeltà e proporzioni, così ogni cambio di modello rende visibile un peggioramento.

**Confine completo:** Il guasto non è riprodotto: la prova viva ha dato un render coerente, con geometria leggibile, materiali, luce morbida e profondità, in 1216 × 688. Il suggerimento corrente è generico e il modello veloce può variare. Il confine: raccolta fissa di oggetti, personaggi, prodotti, interni ed esterni; stile più preciso ma subordinato al prompt; controllo di geometria, materiali, luce, fedeltà e proporzioni; nessun cambio di modello se peggiora la raccolta.

---

### 9 · 136 · Immaginia PhotoBook: da fotografie a un libro già bello — *chiesta direttamente da Marco il 13/8; prima fase dell'audit completata*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Completare il prototipo del core PhotoBook e della prima proposta intelligente: import robusto, curation, famiglie estetiche, geometria unica editor/PDF e prova di stampa. Non introdurre un secondo canvas o renderer senza una misura che lo giustifichi.

**Confine completo:** Il confine non è “un editor di pagine”. Dopo l'upload, la prima esperienza deve essere una proposta già bella: selezione e controllo qualità, quasi-duplicati, sequenza narrativa, varietà, crop e ritmo; poi personalizzazione. Famiglie estetiche vere: Minimal, Editorial, Wedding, Travel, Family, Baby, Luxury, Portfolio, Scrapbook e Polaroid. Copertina, dorso, retro, spread, bleed, safe area, gutter, DPI e PDF devono condividere la stessa geometria fra schermo e stampa. Photo-Book-Binder è MIT ma, allo stato attuale, è un prototipo monolitico senza test e con auto-fill sequenziale, solo A6, memoria/data URL fragili ed export raster non sufficiente per promettere prestampa professionale: non si integra intero. Si studiano imposizione, crop, doppie pagine e cache, poi si riscrivono soltanto le logiche che superano invarianti e prove di stampa. GraphicMeat/PhotoBooks è “all rights reserved”: riferimento di comportamento, zero codice. React/Fabric e jsPDF sono il punto di partenza perché già presenti; Konva, pdf-lib o un renderer server entrano solo se un prototipo misurato dimostra un vantaggio. Audit e piano: docs/AUDIT-PHOTOBOOK.md. La funzione resta parziale finché una persona comune non ottiene senza istruzioni una prima proposta professionale e tutti i dodici controlli estetici/UX non sono verdi.

---

### 10 · 137 · Versione online e data dell'ultimo aggiornamento nel pannello Admin e nel footer — *chiesta da Marco il 14/8 durante l'audit della pubblicazione*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Definire una ricevuta canonica dell'ultimo deploy riuscito e far leggere la stessa sorgente ad Admin e footer; distinguere sempre versione online e checkout in preparazione, con prove su successo, fallimento e commit locale avanti.

**Confine completo:** Nel riquadro Pubblicazione da Linux compaiono tre fatti distinti: Versione online, con numero di versione e commit breve effettivamente distribuito; Ultimo aggiornamento, con data e ora dell'ultimo deploy riuscito; Versione in preparazione, soltanto quando il checkout Linux contiene commit o modifiche non ancora pubblicati. La sorgente canonica è una ricevuta scritta dal flusso ufficiale soltanto dopo il successo reale del deploy e contenente almeno versione vAAAA.MM.GG.N, commit completo, data/ora, identificativo e URL del deployment. Un tentativo fallito non aggiorna la ricevuta e non consuma il numero. Admin e footer leggono la stessa sorgente; il footer mostra una riga compatta come «Immaginia v2026.08.14.1 · aggiornata il 14/08/2026 alle 11:30». Il commit locale può essere mostrato esclusivamente come in preparazione, mai sotto l'etichetta online. Prove: checkout uguale al deploy (nessuna preparazione), checkout avanti (preparazione visibile), deploy fallito (online invariato), deploy riuscito (numero/data/commit aggiornati insieme), rendering Admin e footer sulla stessa ricevuta. Online dal 16/8: la build porta con sé commit e istante di costruzione, il footer serve «Immaginia v2026.08.16 · aggiornata il 16/08/2026 alle …» (verificato sul vivo con curl) e il pannello ha le tre card. Un build fallito non produce deployment, quindi non può avanzare la ricevuta. Resta: gli occhi di Marco sulla card Admin dopo l'accesso, e la nota che l'ora è quella della costruzione

---

### 11 · X02 · Dati societari e revisione legale prima del primo incasso

**⛔ BLOCCATA** · **🌍 Marco + legale italiano**

**Prossimo passo:** Completare nei Termini Registro Imprese, capitale sociale e dati obbligatori; far rivedere Termini, Privacy, recesso/rimborsi e funzioni sociali/premi da un professionista. Il codice e la ricerca li preparo io; identità…

**Dove e tempo:** Documenti societari di Marco + avvocato italiano · 2–5 giorni lavorativi esterni

**Confine completo:** Completare nei Termini Registro Imprese, capitale sociale e dati obbligatori; far rivedere Termini, Privacy, recesso/rimborsi e funzioni sociali/premi da un professionista. Il codice e la ricerca li preparo io; identità e parere non posso inventarli.

---

### 12 · 138 · Libreria creativa unificata e piacevole — *chiesta da Marco il 14/8 dopo il confronto diretto con HyCanvas e Presenton*

**🔵 IN LAVORAZIONE** · **🤖 Io**

**Prossimo passo:** Completare foglio vuoto guidato, ricerca trasversale, preferiti/recenti comuni, upload font sicuro e catalogo template/layout. Sono già verdi localmente 8 mosaici, quantità vere, 9 grafici, icone animate e 12 coppie tipografiche.

**Confine completo:** Non parte da zero. Immaginia possiede 12.294 icone vettoriali ricercabili, 100 sticker, cornici fotografiche con riempimento e ritaglio, 8 mosaici, tabelle, nove grafici, QR e barcode, 10 stili di testo, 155 famiglie font curate, 14 template incorporati e presentazioni AI modificabili. Il difetto misurato è che queste capacità vivono in pannelli, categorie e preferenze diverse: una persona vede un foglio bianco e non capisce cosa possiede. Il confine è un ingresso editoriale unico e gradevole: partenze sul foglio vuoto; categorie visive con quantità e anteprime; ricerca trasversale; recenti e preferiti; accesso diretto a mosaici, dati/codici e icone; caricamento differito che non gonfia il primo pacchetto; tastiera, lettore di schermo e telefono. Prove di prodotto: una persona deve raggiungere in massimo due gesti template, mosaico, icona, grafico/tabella, QR e presentazione AI; chiude un pannello senza perdere il lavoro; nessuna categoria vuota o pulsante senza nome. Tranche verificate localmente: «Mosaici e griglie» apre gli 8 layout dal centro di Elementi; categorie e grafici dichiarano l'ampiezza reale; i 9 grafici e le icone animate restano vettoriali; Testo mostra 12 coppie curate costruite con i 155 font già ospitati. Ogni coppia crea due Textbox distinti, con font, posizione, identità, ruolo e provenienza serializzati: titolo e corpo si riscrivono e si spostano separatamente. La smoke ha inserito Editorial, verificato Playfair Display + Source Serif 4, due posizioni e nessuna rasterizzazione. Restano foglio vuoto guidato, ricerca trasversale, recenti/preferiti comuni, accessi diretti alle altre famiglie, upload font con licenza/salvataggio sicuri e il catalogo template/layout molto più ricco.

---

### 13 · X03 · Autorizzare e collaudare le vendite Pro, senza aprire Ultra

**⛔ BLOCCATA** · **🤝 Marco + io**

**Prossimo passo:** Dopo X02 Marco autorizza un collaudo controllato. Oggi /prezzi dichiara correttamente «non si può comprare nulla» e mostra «Entra nella beta»: la migrazione non doveva cambiare quella pagina. Per il collaudo io abilito…

**Dove e tempo:** Revisione legale X02 + decisione di Marco + [www.immaginia.com/prezzi](https://www.immaginia.com/prezzi) · 20 minuti insieme

**Confine completo:** Dopo X02 Marco autorizza un collaudo controllato. Oggi /prezzi dichiara correttamente «non si può comprare nulla» e mostra «Entra nella beta»: la migrazione non doveva cambiare quella pagina. Per il collaudo io abilito soltanto il percorso concordato; Marco autorizza un acquisto reale con carta e account di prova separato; io verifico Stripe, diritto Pro, fattura, rinnovo e recesso. Nessun acquisto è stato eseguito in questa verifica. L'apertura pubblica richiede un secondo sì esplicito.

---

### 14 · 139 · Dati visuali completi e modificabili — *chiesta da Marco il 14/8; prima tranche verificata localmente*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Aprire un grafico già inserito e modificarne dati, assi, legenda, etichette, palette/Brand Kit e riepilogo accessibile; poi provare riapertura, undo ed export. I 9 tipi e l'import testo/CSV/TSV/JSON sono già verdi localmente.

**Confine completo:** ChartType copre ora nove famiglie: barre, raggruppate, impilate, linea, area, torta, ciambella, dispersione e radar. Testo semplice, serie separate da  | , CSV, TSV e JSON entrano nella stessa fonte; chartType e chartData viaggiano nel JSON del progetto. Il browser ha costruito tutti i nove grafici come gruppi da 9–18 livelli vettoriali, zero immagini, con due serie CSV conservate. Resta aperta: selezionare un grafico già inserito e modificarne dati, assi, legenda, etichette, colori/Brand Kit e testo accessibile; invalidi con riga/colonna; prove di riapertura, undo e tutti gli export. QR e barcode esistenti restano una capacità già consegnata.

---

### 15 · 140 · Icone e adesivi animati con provenienza — *chiesta da Marco il 14/8; prima tranche verificata localmente*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Ampliare i preset già verdi con adesivi animati a provenienza verificata, preferiti, velocità, riduci movimento, fallback statico e una matrice chiara degli export. Le 12.294 icone MIT sono già animabili come SVG senza duplicare il catalogo.

**Confine completo:** Primo blocco consegnato senza importare un catalogo concorrente: le 12.294 icone MIT già presenti possono nascere Ferme, Pulsa, Fluttua o Oscilla dalla stessa libreria. Restano gruppi SVG vettoriali e colorabili; prima di object:added ricevono un objectId e il modello temporale anim, quindi il primo autosalvataggio, undo e JSON del progetto conservano già ingresso, uscita e ciclo. La smoke ha selezionato Pulsa, inserito un risultato della ricerca differita, verificato gruppo/provenienza MIT, serializzazione e variazione reale della scala durante l'anteprima; tutti i controlli storici su colore, telefono e caricamento pigro restano verdi. Il motore esistente esporta animazioni in video/GIF, ma la voce resta parziale: servono collezioni di adesivi animati con licenza/provenienza leggibile, recenti/preferiti comuni, velocità, rispetto di «riduci movimento», fallback statico e una matrice esplicita che dica prima quali export mantengono il movimento. Formati esterni entrano solo dopo verifica commerciale; nessun pacchetto, asset o template HyCanvas viene copiato.

---

### 16 · 141 · Template Studio — *DIREZIONE da Marco 17/8: «i template yft si convertono in inglese, se entrano». Coerente con «il mercato è il mondo».* e presentazioni ricche, senza pagine bianche — *chiesta da Marco il 14/8; Presenton usato come benchmark funzionale*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Costruire il Template Studio e portare il catalogo per tappe ad almeno 60 layout e 200 template modificabili, con categorie, densità, limiti di contenuto, Brand Kit e prove sui casi estremi.

**Confine completo:** Base reale: 14 template incorporati, presentazioni AI con 3 stili e 7 tipi di slide, più Brand Kit, pagine multiple e PPTX. Divario reale: catalogo piccolo, pochi layout riutilizzabili, ricerca/categorie deboli e nessun percorso per trasformare un buon layout in una famiglia controllata. Prima soglia: almeno 60 layout professionali e 200 template realmente modificabili, distribuiti fra social, presentazioni, marketing, eventi, istruzione, stampa e personale; quantità da fonte canonica, non scritte a mano. Ogni layout dichiara zone, contenuti ammessi, densità bassa/media/alta, limiti di testo, immagini e accessibilità; le prove riempiono i casi estremi per impedire sovrapposizioni e testo tagliato. Upload/import PPTX→layout si coordina con la voce 115; generazione continua con la 33; qualità con la 15 e Community con la 125. Presenton è Apache-2.0 ma non si importano automaticamente i suoi template: si implementa una grammatica nostra, con provenienza e revisione editoriale.

---

### 17 · 33 · 🟡 «E ne nascono ogni giorno»: la frase resta, e diventa vera con n8n — *DECISO da Marco il 4/8: «quando attiveremo n8n saranno decine al giorno». Tutto lavoro nostro: Template Factory, programmazione, misura.* — *trovata il 4/8 · decisa da Marco lo stesso giorno · avanzata l'8/8*

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** Attivare davvero la Template Factory sul nostro n8n, programmarla e misurare che pubblichi nuovi modelli con continuità; la promessa «ogni giorno» si chiude solo con corse reali.

**Confine completo:** ✅ AVANZATA l'8/8, e la misura è cambiata: i modelli incorporati sono passati da 10 a 14, e l'ultimo non è più del 17 luglio — erano ventidue giorni che non ne nasceva nessuno. I quattro nuovi (Saldi, Festival, Citazione, Menu ristorante) sono stati costruiti dentro l'editor vero, come i dieci di prima e non scrivendo il JSON a mano: un JSON scritto a mano ha coordinate che nessuno ha mai visto rendere. Usano gli effetti della voce 62 — ombra a blocco, testo ad arco, texture dentro le lettere, estrusione 3D — quindi il catalogo mostra anche che cosa sa fare l'editor invece di limitarsi a riempirsi. ⚠️ Verificato che si aprano: tutti e quattro caricati col percorso vero (loadJson), effetti conservati, zero errori di pagina — un modello che non si apre è peggio di un modello che non c'è, perché la scheda promette e il clic rompe. ⚠️ E una trappola della miniatura, misurata guardando il primo PNG: il ritaglio va fatto con lo zoom azzerato, o toDataURL taglia altrove e la miniatura esce con mezzo foglio. ⚠️ La voce NON si chiude: quattro modelli in un giorno non sono «ogni giorno». Ciò che la chiude resta la fabbrica n8n (voce 9), che gira sulla macchina di Marco. | ⚠️ La frase NON si tocca, ed è una decisione di Marco: «quando attiveremo n8n saranno decine al giorno». Cambia quindi la natura della voce: non è più «correggi un testo», è «fai quello che il testo promette» — e diventa un pezzo della voce 9 (workflow n8n), non un lavoro suo. Fino ad allora resta un debito dichiarato: la misura del 4/8 è che i modelli incorporati sono 10 e l'ultimo è del 17 luglio. ⚠️ Chi riprende non riapra la discussione sul testo: è già stata fatta. Il lavoro è la fabbrica dei modelli, e la PR #8 ne ha uno pronto e mai unito. *(Il testo che segue è la descrizione originale del difetto, tenuta perché la misura serve.)*

---

### 18 · X05 · Ripulire GitHub usando lo stato vivo, non i numeri del 4 agosto

**🟡 PARZIALE** · **🤝 Marco + io**

**Prossimo passo:** Io preparo il verdetto finale; Marco decide i gesti pubblici. Stato misurato il 12/8: 6 rami di lavoro oltre main/staging, PR bozze #18 e #7, issue aperte #4, #5, #6, #9; la #3 è già chiusa.

**Dove e tempo:** [Rami](https://github.com/MarcoDeliaBot/immaginia/branches) · [PR](https://github.com/MarcoDeliaBot/immaginia/pulls) · [Issue](https://github.com/MarcoDeliaBot/immaginia/issues) · 15–30 minuti

**Confine completo:** Io preparo il verdetto finale; Marco decide i gesti pubblici. Stato misurato il 12/8: 6 rami di lavoro oltre main/staging, PR bozze #18 e #7, issue aperte #4, #5, #6, #9; la #3 è già chiusa.

---

### 19 · 53 · Dossier sul marchio «Immaginia» — *chiesta da Marco il 5/8*

**🟡 PARZIALE** · **🌍 Io + esterno**

**Prossimo passo:** Completare ricerca di anteriorità, classi e rischi del marchio; preparare costi e raccomandazione. Deposito e parere finale restano a Marco e a un professionista.

**Confine completo:** ⚠️ Questa voce è la RICERCA, non il deposito: depositare è una spesa e una firma, e sta nella lista «serve Marco». Che cosa consegno: (a) l'elenco dei marchi identici e simili — la sonda giusta è il nome e la radice «immagin-», perché la somiglianza si valuta anche foneticamente e in italiano «immagine» è una parola comune, il che è il rischio principale: un marchio troppo descrittivo del prodotto è debole o rifiutato proprio nelle classi che servono; (b) le classi di Nizza con il perché di ognuna — la 9 (software), la 42 (SaaS), la 35 (pubblicità e servizi commerciali) e la 41 se conta la parte formativa; (c) i territori — UE (EUIPO, un deposito per ventisette paesi) contro il solo IT, con costo indicativo e differenza pratica; (d) le date che contano, cioè il periodo di opposizione e i cinque anni entro cui il marchio va usato o decade. ⛔ Quello che NON faccio, e non è una formalità: una ricerca di anteriorità fatta da me non è un parere di libertà d'uso. Una banca dati dice se un marchio *esiste*, non se il nostro *confliggerebbe* — quel giudizio è di un consulente in proprietà industriale. Il dossier serve a farlo costare poco e a farlo bene, non a sostituirlo. Fuori dalla pagina pubblica: dire che si sta valutando equivale a dire che oggi non è registrato, e in UE vale il primo che deposita.

---

### 20 · 78 · Collocamento sul mercato: come ci facciamo conoscere — *chiesta da Marco il 6/8, misurata il 7/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Chiudere il posizionamento scegliendo pubblico prioritario, problema ricorrente, messaggio, canali e prova di domanda; poi misurare una campagna piccola prima di spendere davvero.

**Confine completo:** I numeri, misurati: 77 pagine pubbliche nostre (9 home per lingua, 50 di /modelli, 6 pagine-strumento, 1 articolo di blog, 1 confronto) contro 103.797 di Canva — di cui 3.926 solo in italiano — e 683 di Kittl. Le nostre sei pagine-strumento hanno 223-444 parole e nessuna FAQPage; quella equivalente di Kittl ne ha 1.313 con FAQ. E /immaginia-vs-canva, che ne ha 1.567 con FAQ e briciole, e' il formato che funziona e ce l'abbiamo gia' scritto: va replicato, non inventato.

---

### 21 · 32 · 🟡 Spezzare src/lib/i18n/en.ts — *aperta il 3/8, avanzata molto il 7/8, non chiusa*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il confine: TranslationKey = keyof typeof en lega i tipi al file intero, e ogni chiave deve esistere in tutti e 32 i dizionari o tsc si rompe — quindi non si tolgono chiavi, si divide il caricamento per superficie.

**Confine completo:** Il confine: TranslationKey = keyof typeof en lega i tipi al file intero, e ogni chiave deve esistere in tutti e 32 i dizionari o tsc si rompe — quindi non si tolgono chiavi, si divide il caricamento per superficie. Le chiavi estratte vivono in un en-<gruppo>.ts che la superficie registra all'import; il tipo si compone in chiavi.ts, un file di soli tipi che a runtime non esiste — se en.ts toccasse il modulo estratto anche solo con import type, webpack li terrebbe insieme e il risparmio sparirebbe (misurato due volte il 4/8). ⚠️ Fatto il 7/8, e i numeri sono questi: fuori sei gruppi (accesso, account, social, dashboard, collaborazione, bacheche) per 295 chiavi; en.ts 99.608 → 79.342 byte; pacchetto iniziale dell'editor 418.996 → 408.163; tetto 423.500 → 410.500, sceso due volte e mai alzato; peso totale per aprire l'editor 1.680.859 → 1.670.144 (tetto 1.694.000 → 1.673.000). Due cose andate storte e corrette: il cancello delle registrazioni leggeva i commenti (settima volta che quella trappola costa) e ragionava per prefisso, cosa che rendeva impossibile estrarre social e dash — di cui l'editor usa 2 chiavi su 93 e 3 su 139; ora guarda le chiavi esatte. Nuova prova permanente e2e/smoke-i18n-estratti.mjs: l'elenco dei gruppi si deriva da src/lib/i18n/en-*.ts, quindi un'estrazione futura senza una pagina dove guardarla diventa rossa. Cosa resta: 37.891 byte in gruppi che l'editor non usa, ma è una coda lunga — quest 3.921 B (intrecciato con lib/quest.ts, che costruisce le chiavi a runtime ed è importato da tre moduli server, compresi gli attestati pubblici), poi ~70 gruppi piccoli. Il peso restante (bc 4.508, props 4.415, hero 3.561, navbar 3.529, ai, diagram, stamp, settings) è dell'editor: non si sposta, si può solo caricare pigramente. ⚠️ QUI C'ERA UNA PISTA, ED ERA FALSA — ritirata il 7/8 sera, sei ore dopo averla scritta. Diceva che la rotta dell'editor si porta dietro dashboard-client e la testata della dashboard. Non è vero, e smentirlo è costato tre misure indipendenti: nessun percorso di import fra i due (499 file raggiungibili dall'albero della rotta, zero sotto app/(dashboard)/); zero occorrenze cercando 50 stringhe uniche di quelle superfici dentro i 17 chunk iniziali dell'editor; e dashboard-client sì compare nel manifesto dell'editor, ma con chunks: [], cioè zero byte. L'errore di lettura era mio: clientModules elenca tutte le frontiere client dell'app, identiche su tutte e 77 le rotte — vederci dentro un nome non dice niente sulla rotta. Il seguito sta nella voce 82, che è quello che la pista falsa ha fatto trovare per davvero.

---

### 22 · 82 · 🟡 La dashboard pesa il doppio dell'editor — *trovata il 7/8 inseguendo una pista falsa, primo colpo dato la sera stessa*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Come è saltata fuori: cercavo la conferma che «l'editor si porta dietro la dashboard», frase mia e falsa (nessun import fra i due, zero occorrenze cercando 50 stringhe uniche nei chunk dell'editor, dashboard-client nel…

**Confine completo:** Come è saltata fuori: cercavo la conferma che «l'editor si porta dietro la dashboard», frase mia e falsa (nessun import fra i due, zero occorrenze cercando 50 stringhe uniche nei chunk dell'editor, dashboard-client nel manifesto dell'editor pesa chunks: []). ⚠️ La ricerca ha trovato tre cose vere: il budget saltava in silenzio il chunk della pagina editor (12.476 byte, manifesto percent-encoded — corretto, e ora un file dichiarato e non trovato è rosso); nessun controllo guardava il CSS (365.628 byte, 852 regole @font-face — ora c'è un tetto, sul compresso perché fa 10:1); e la dashboard pesava 798.770 byte contro i 433.814 dell'editor. ✅ COSA È STATO FATTO il 7/8 sera: en.ts è il fallback SINCRONO di t() — l'editor non lo scarica (il suo guscio è differito), lo scaricano le ALTRE pagine. Dentro c'erano 860 chiavi in 50 gruppi citati solo da file dell'editor. Estratte in en-editor.ts, registrate da features/editor/components/editor.tsx (la radice sempre montata, già differita). Misurato in browser con npm run misura:editor: /dashboard 837→798 kB, home 709→670, /gallery 744→705 — ~39 kB in meno su ogni pagina, l'editor +3. ⚠️ rail.* (550 byte) è rimasto in en.ts di proposito: sono le etichette dentro editor-plugin-manifest.ts, che la pagina dell'editor importa staticamente — estraendole i 44 kB finivano nel pacchetto iniziale dell'editor (433.814 → 475.093 misurati). 550 byte per non pagarne 41.000 dall'altra parte. ✅ COSA È STATO FATTO L'8/8 SERA — 40.025 byte, misurati uno per uno: 747.545 → 707.520, ogni mossa pesata da sola su una build sua (.next-peso, così la sessione accanto non veniva sovrascritta). I tre deltà qui sotto fanno 40.076: i 51 byte di differenza sono il marcatore della data e l'aggancio dell'anteprima, cioè il costo della prova, e stanno scritti perché un totale che non torna è il modo più veloce per non essere creduti.

---

### 23 · 79 · Il cestino si svuota da solo dopo 60 giorni 🔶 — *ramo Neon AUTORIZZATO da Marco il 17/8: «Ramo Neon per i test: via, si crea». Restano il bucket isolato e la prova a fuoco.* — *chiesta da Marco il 7/8 · codice completo il 7/8. Mai visto cancellare una riga vera.*

**⛔ BLOCCATA** · **🤝 Io + Marco**

**Prossimo passo:** Perche' resta aperta, e adesso e' UNA COSA SOLA: questo codice non ha mai cancellato una riga vera.

**Confine completo:** ✅ Fatto: la regola pura in lib/cestino.ts (9 unitarie, collaudate), il conto alla rovescia sulla scheda dentro il cestino, la riga nei termini, l'anteprima che conta senza toccare (cestino-analisi.ts + pannello in /admin), la cancellazione vera (cestino-pota.ts, rotta POST /api/admin/cestino-pota, pulsante «Elimina definitivamente») e l'automatismo: corsa notturna vercel.json → /api/cron/cestino, piu' una pulizia dei propri scaduti quando qualcuno butta qualcosa. 13 unitarie sulle invarianti + 7 controlli in browser, tutti collaudati rompendo il codice. ⚠️ La cosa meno ovvia, ed e' quella che conta: il conto NON parte da quando hai buttato il progetto, parte da quando l'avviso e' andato online — altrimenti il giorno dell'accensione sparirebbe di colpo tutto cio' che sta in cestino da oltre due mesi, cioe' la punizione piu' dura proprio per chi ha buttato le cose prima che la regola esistesse. Conseguenza dichiarata: nessun progetto puo' sparire prima del 6 ottobre 2026. ⛔ Perche' resta aperta, e adesso e' UNA COSA SOLA: questo codice non ha mai cancellato una riga vera. Non per pigrizia — per costruzione: la condizione di scadenza rende impossibile trovare un progetto scaduto prima del 6 ottobre, quindi la prova a fuoco non e' rimandabile a domani, e' rimandata *dalla regola stessa*. Le 13 unitarie guardano il testo del sorgente (ordine delle DELETE, liste di tabelle che coincidono, chiave della corsa notturna): prendono il riordino distratto, non un errore di SQL. ⚠️ Il confine che resta: far sparire un progetto scaduto per intero su dati veri, e guardarlo succedere. 8/8 — il blocco NON era quello che questa riga diceva da giorni. Diceva «serve il ramo di prova su Neon, aiuto esterno: Marco»: aprendo la console si scopre che un ramo staging c'era gia', fatto da lui il 6/8. Ne ho creato uno dedicato e usa-e-getta, prova-cestino (copia di production, si autodistrugge il 15/8), per non disturbare staging. Quello che manca davvero e' una riga in .env.local: quel file contiene solo AUTH_SECRET, AUTH_TRUST_HOST e NEXTAUTH_URL, nessun DATABASE_URL — ecco perche' da questa macchina non gira nessuna verifica su dati veri. E' una password, quindi la mette Marco: istruzioni in [docs/COSE-DI-MARCO.md](docs/COSE-DI-MARCO.md). ⛔ E c'e' un pericolo trovato lo stesso giorno, che vale piu' del ramo: il database si ramifica, il magazzino dei file no. Il bucket e' uno solo, condiviso con la produzione, e la cancellazione toglie anche i file — quindi una prova col database finto e lo storage vero cancellerebbe file veri di persone vere, per sempre. ⛔ LA VECCHIA PROCEDURA E' STATA TOLTA DA QUI IL 10/8, E NON VA RIMESSA. Diceva: «la prova si fa senza nessuna variabile STORAGE_*, perche' senza, il codice usa un magazzino finto il cui delete() non fa niente». Era pericolosa, ed e' scritta qui solo perche' chi la ritrova in una conversazione vecchia sappia che e' stata ritirata. ⛔ NESSUNA PROVA DISTRUTTIVA SENZA UN BUCKET O UN PREFISSO R2 DAVVERO ISOLATO. ⛔ E IL MOTIVO E' UN DIFETTO CHE QUELLA PROCEDURA SFRUTTAVA. Quel delete() che «non fa niente» riusciva, e la potatura ne concludeva che il file era stato tolto: cancellava le righe di user_file, faceva scendere i contatori e portava via la riga del progetto — mentre gli oggetti erano ancora su R2, adesso pagati e senza piu' nessuna traccia. Cioe' la prova avrebbe toccato user_file sul serio, al contrario di quanto questa riga dichiarava. E non serviva una prova per innescarlo: basta che una delle cinque variabili STORAGE_* si svuoti su Vercel (rotazione delle chiavi, un refuso), ed e' gia' successo il 28/7 con STORAGE_PUBLIC_URL. Dal 10/8 un magazzino non configurato ferma le operazioni distruttive invece di lasciarle passare in silenzio: il progetto resta scaduto e la corsa dopo riprova. Quindi la prova a fuoco va ripensata, ed e' un lavoro nuovo, non questo: serve un bucket di prova vero (o un prefisso separato), non l'assenza di configurazione. ✅ E il gesto che questa riga dava per mancante — CRON_SECRET su Vercel — e' stato fatto l'8/8. La corsa notturna sceglie di fallire chiusa (la rotta e' raggiungibile da Internet e distrugge dati), quindi la si misura dal codice di rifiuto e non dal pannello: l'8/8 alle 23:48 /api/cron/cestino risponde 401, cioe' «chiave presente, e la chiamata senza chiave rifiutata», dove il 7/8 rispondeva 503, cioe' «nessuna chiave configurata». ⚠️ Fino al 6 ottobre 2026 quella corsa trovera' zero progetti scaduti per costruzione, e lo registrera' comunque ogni notte: un registro vuoto qui non e' un guasto.

---

### 24 · 39 · Upscale V2 — *entrata in coda il 4/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Il confine è il peso: gira nel browser solo se il modello sta in pochi decine di MB, come BiRefNet.

**Confine completo:** *Richiesta di Marco del 18/7, mai entrata in coda.* L'ingrandimento V1 esiste (src/lib/upscale.ts). Il V2 è Real-ESRGAN, che ricostruisce il dettaglio invece di interpolarlo. Il confine è il peso: gira nel browser solo se il modello sta in pochi decine di MB, come BiRefNet.

---

### 25 · 67 · Le dieci schermate autenticate si verificano da telefono — *ritrovata il 6/8 rileggendo due mesi di conversazioni*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il confine: dieci schermate montate col contenuto vero e guardate a 320, 375 e 414 px.

**Confine completo:** Il 4/8, cinque volte: «*non dichiarare completato il lavoro finche' la Dashboard reale da autenticati non e' stata verificata visivamente e funzionalmente su piu' larghezze mobile*», con l'elenco: Home, Progetti, Template, AI Studio, Brand Kit, Pubblica, Comunita', Account, Bacheca, Analytics, Attivita'. Oggi dev/dashboard-vera/[schermata]/page.tsx monta il contenuto reale di una sola schermata (home), e lo dice in un commento: nessuna voce di roadmap, nessuna riga in STATO.html. ⚠️ Il lavoro risulta chiuso e il residuo e' invisibile. Il confine: dieci schermate montate col contenuto vero e guardate a 320, 375 e 414 px.

---

### 26 · 68 · Il gemello si verifica senza aprire il browser — *ritrovata il 6/8 rileggendo due mesi di conversazioni*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il confine: la prova d'isolamento del database gira da sola, senza che Marco apra niente.

**Confine completo:** Il 2/8 Marco ha chiesto e ottenuto conferma del meccanismo che fa passare curl e le suite automatiche attraverso la protezione del sito di prova: VERCEL_AUTOMATION_BYPASS_SECRET con l'intestazione x-vercel-protection-bypass, gratuito sul piano Hobby. Di quello scambio non e' rimasto niente: zero occorrenze in tutto il repository. Persi con lui anche il branch Neon Schema-only (invece di una copia dei dati veri), l'indirizzo stabile legato al ramo, e la tabella delle credenziali da tenere assenti su Preview. ⚠️ Il danno non e' teorico: la voce del gemello afferma il falso su cosa si puo' automatizzare. Il confine: la prova d'isolamento del database gira da sola, senza che Marco apra niente.

---

### 27 · 64 · L'OCR riconosce anche il font originale — *ritrovata il 6/8 rileggendo due mesi di conversazioni*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il 29/7: «*Nei livelli magici quando l'OCR riconosce i testi, deve trovare anche il font corretto.

**Confine completo:** Il 29/7: «*Nei livelli magici quando l'OCR riconosce i testi, deve trovare anche il font corretto. dimmi se hai capito, puoi farlo?*». Oggi magic-layers-sidebar.tsx porta la scritta a testo modificabile e si ferma li': nessuna logica di riconoscimento del carattere, nessun ripiego ragionato. L'OCR compare dodici volte in ROADMAP.md, mai accostato al font. ⚠️ E' il pezzo che rende utile «scritte → testo modificabile»: senza, l'utente deve indovinare il carattere e riscriverlo. Il confine: il testo riestratto nasce col font piu' vicino fra quelli che abbiamo, e se non c'e' una corrispondenza credibile lo dice invece di scegliere a caso. ⛔ PaddleOCR-VL e' stato misurato e non entra nel browser: circa 1,9 GB di pesi utilizzabili contro circa 15,6 MB dell'OCR attuale e contro il tetto pratico di 98 MB di BiRefNet, che a 1024 px arriva gia' all'esaurimento della memoria WASM. Non e' quindi l'evoluzione gratuita di PP-OCRv4 e non va promesso come soluzione della voce. Resta soltanto un possibile pilot Pro server asincrono, da studiare: coda e tempi per pagina, costo per documento e tetto per piano, consenso prima dell'invio, regione del fornitore, cifratura, tempi di conservazione e cancellazione devono essere definiti prima di qualunque prova. Anche sul server il riconoscimento del font va misurato su un campione reale: il nome della tecnologia non dimostra il risultato.

---

### 28 · X11 · Consegnare il PNG originale del mockup per il confronto pixel

**🔴 NON INIZIATA** · **🤝 Marco + io**

**Prossimo passo:** Approvato da Marco il 19/8. Punto di ricezione PRONTO: /home/immaginia/mockup-originale/ — un file solo, qualsiasi nome; appena c'è, parto col confronto e sistemo gli scarti. Un'immagine vista soltanto in una vecchia…

**Dove e tempo:** /home/immaginia/mockup-originale/ · 1 minuto di Marco

**Confine completo:** Approvato da Marco il 19/8. Punto di ricezione PRONTO: /home/immaginia/mockup-originale/ — un file solo, qualsiasi nome; appena c'è, parto col confronto e sistemo gli scarti. Un'immagine vista soltanto in una vecchia conversazione non è un file riproducibile.

---

### 29 · 69 · Il bilancio previsionale copre i primi dodici mesi — *ritrovata il 6/8 rileggendo due mesi di conversazioni*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il 30/7: «*mi serve un piano economico-finanziario, un bilancio previsionale… il primo mese sono 1.000 €, il secondo 3.000, dal quarto inizierei a incassare, massima esposizione al sesto mese con 6.000.

**Confine completo:** Il 30/7: «*mi serve un piano economico-finanziario, un bilancio previsionale… il primo mese sono 1.000 €, il secondo 3.000, dal quarto inizierei a incassare, massima esposizione al sesto mese con 6.000. Capito? Io ho bisogno di questo*», piu' «*in quanto tempo riusciremo ad avere questi 25.000 utenti? (Dammi una stima realistica.)*». La roadmap ha registrato benissimo il pareggio, le tasse, l'Irlanda e il tetto pubblicitario — ma nessuna riga mese per mese, e cita due volte una pagina di conti che non e' nel repository. Il confine: una tabella dei dodici mesi con uscite, entrate e cassa, dentro docs/, non in una chat. Il documento esiste dal 16/8: Documenti\Immaginia\previsione-12-mesi-2026-08-16.md sul computer di Marco — dodici mesi, tre scenari, le formule e le tre incognite che spostano il risultato. Resta: riempirlo coi numeri veri appena #117 misura il costo per operazione AI e /admin conta gli utenti attuali

---

### 30 · X12 · Decidere cosa fa il pulsante “+” nell'editor da telefono

**⛔ BLOCCATA** · **🤝 Marco + io**

**Prossimo passo:** Marco sceglie il comportamento di prodotto; io lo implemento e verifico che non copra il canvas. Va definita una sola azione primaria, non un menu casuale diverso dal desktop.

**Dove e tempo:** Decisione in chat · 1 minuto

**Confine completo:** Marco sceglie il comportamento di prodotto; io lo implemento e verifico che non copra il canvas. Va definita una sola azione primaria, non un menu casuale diverso dal desktop.

---

### 31 · 71 · Il video si pubblica direttamente sulle reti — *ritrovata il 6/8 rileggendo due mesi di conversazioni*

**🟡 PARZIALE** · **🌍 Io + esterno**

**Prossimo passo:** Il 28/7: «*manca la possibilita' di pubblicare su Instagram, Facebook, Youtube*».

**Confine completo:** Il 28/7: «*manca la possibilita' di pubblicare su Instagram, Facebook, Youtube*». Il rinvio e' motivato bene — OAuth, revisione Meta e Google, verifica dell'azienda — ma quella motivazione vive solo in features/video/share.ts, che nessuno apre leggendo la roadmap. L'elenco dei mancanti dello Studio Video dice «restano sottotitoli automatici, transizioni, velocita', titoli animati» e non la nomina. Oggi c'e' navigator.share, che il commento stesso dichiara «*non sostituisce i connettori veri*» e che funziona solo da telefono. Il confine: o i connettori veri, o la riga scritta in chiaro fra i mancanti — non un commento.

---

### 32 · 56 · Carta e griglie stampabili — *segnalata da Marco il 5/8 con [incompetech.com/graphpaper](https://incompetech.com/graphpaper/)*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Non va confusa con grid-guides.ts, che disegna su contextTop ed è esclusa da export e salvataggio per costruzione: quella è un aiuto al disegno, questa è il contenuto.

**Confine completo:** Che cos'è: 77 generatori di carta stampabile in sette famiglie — quadretti, puntinata, isometrica, esagonale, triangolare, polare, logaritmica, pentagrammi musicali, Cornell, storyboard, prospettiva a uno e due punti, goban, mappe esagonali numerate, ternaria, punto croce, spirali, calligrafia. ⚡ La ragione per cui è poco lavoro non è ottimismo: è la forma del sorgente, misurata il 5/8 leggendo la pagina in browser. I generatori non scrivono un PDF: ognuno è un oggetto {id, name, blurb, spacing, weight, extras[], draw(p)} e draw restituisce una display list di sole sette primitive — L linea, P polilinea (con flag «chiusa»), D disco pieno, C cerchio, T testo, R rettangolo, S stile. Il PDF nasce dopo, in dlToPdfOps(p, dl), 3.180 caratteri, l'unico punto dell'intero file che conosce il formato d'uscita. Quindi il lavoro non è «portare 77 generatori»: è scrivere la funzione gemella — dlToFabric(dl) o dlToSvg(dl) — e i 77 arrivano insieme. Gli extras sono a loro volta dichiarativi (undici tipi: chk, num, sel, col, txt, pct, wt, gridleft/right/top/bottom), quindi anche il pannello dei parametri si genera, invece di scriverne 77. Licenza: CC0 1.0, pubblico dominio — letterale sulla pagina: «This file and the PDFs it produces are released under CC0 1.0 (public domain). Based on the original Perl graph paper generators by Kevin MacLeod.» È sopra la soglia della regola 7 (MIT/Apache/BSD): CC0 non chiede nemmeno l'attribuzione. ⚠️ La citeremo lo stesso, in THIRD-PARTY-NOTICES.md e nella pagina: non è un obbligo, è il motivo per cui esistono cose come questa. Le due superfici, e sono lavori diversi. (a) *Strumento nell'editor*: la carta diventa un livello vero del progetto, quindi ci disegni sopra, ci metti il logo e la esporti in PNG/PDF come qualsiasi altra cosa. ⛔ Non va confusa con grid-guides.ts, che disegna su contextTop ed è esclusa da export e salvataggio per costruzione: quella è un aiuto al disegno, questa è il contenuto. (b) *Pagina pubblica* costruita con features/marketing/tool-landing.tsx (che pretende limits), sul modello di /collage e /rimuovi-sfondo, col pulsante verso /demo?strumento=… e la riga in src/app/sitemap.ts nello stesso commit — un gate vede solo dove lo si punta, e l'audit SEO legge la sitemap. «Carta quadrettata da stampare» è una ricerca costante, e la concorrenza è fatta di siti pieni di pubblicità. I confini da non fingere completati. (1) ⛔ Il peso non entra nell'editor: ~238 KB di JavaScript contro 140 byte liberi nel pacchetto iniziale. Si carica con import() alla prima apertura dello strumento — la strada già presa per la penna Bézier (editor-pen-bridge.ts), e qui più giusta ancora: nessuno apre l'editor *per caso* volendo carta millimetrata. (2) Il PDF si esporta dal nostro motore, non dal loro: editor-exporters.ts fa già PDF e PDF da stampa, e due generatori di PDF vuol dire due comportamenti sullo stesso pulsante Scarica. Del loro si prende la geometria, non l'uscita. (3) Le misure in millimetri devono restare vere sulla carta: un quadretto da 5 mm che esce da 4,7 rende lo strumento inutile proprio a chi lo cerca — la prova è misurare il PDF esportato, non guardare l'anteprima. (4) I 77 non entrano in un pannello solo: servono le sette famiglie come gruppi, con anteprima vera di ognuna — «il contenuto È l'interfaccia, mai icone generiche», e qui l'anteprima si genera dalla display list a costo quasi zero. (5) ⚠️ Non è su GitHub, e non serve che lo sia: cercato il 5/8, l'unico repository col nome giusto (epswartz/graphpaper) è un altro progetto. L'applicazione è il sorgente — un file HTML solo, 447 KB, zero risorse esterne (misurate: nessuna richiesta di rete oltre al documento) — e il sito la offre sotto il titolo «Copy, Remix, Reuse».

---

### 33 · 60 · Vettoriale AI, e da immagine a vettoriale — *aperta il 6/8 dal confronto con Kittl*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** (b) La generazione vettoriale da una frase pretende un modello che produca tracciati, non pixel: va scelto, e va misurato quanto costa per immagine.

**Confine completo:** Sono DUE lavori, e conviene tenerli separati. (a) Il vectorizer raster→SVG si fa in casa e non dipende da nessuno: nel repo non c'e' nulla del genere (nessun potrace/imagetracer), mentre l'export SVG vero esiste gia' (editor-exporters.ts). E' la meta' che possiamo consegnare da soli. (b) La generazione vettoriale da una frase pretende un modello che produca tracciati, non pixel: va scelto, e va misurato quanto costa per immagine. ⚠️ Perche' e' la piu' visibile: chi arriva da Illustrator prova subito «trasformo questo PNG in vettoriale», non trova il pulsante, e archivia Immaginia come «filtro per immagini». Il confine da non fingere consegnato: un SVG che si riapre nell'editor con i tracciati modificabili, non un PNG dentro un <image>.

---

### 34 · 61 · Un ingresso solo per l'AI, dentro l'editor — *aperta il 6/8 dal confronto con Kittl*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Abbiamo otto rotte AI (remove-bg, generate-image, write-text, translate, magic-design, deck-outline, diagramma, magic-eraser): piu' di quanto la gente creda, ma otto pulsanti che l'utente deve trovare e comporre.

**Confine completo:** Abbiamo otto rotte AI (remove-bg, generate-image, write-text, translate, magic-design, deck-outline, diagramma, magic-eraser): piu' di quanto la gente creda, ma otto pulsanti che l'utente deve trovare e comporre. ⚠️ La parte difficile e' gia' scritta e non ce ne stiamo accorgendo: api/mcp.ts ha lo schema dei comandi, i token con ambito, la coda e — cosa che Kittl non ha — proposte che una persona conferma prima che tocchino il progetto. Oggi quel motore parla solo agli assistenti ESTERNI. Il lavoro e' la superficie: un campo di testo nell'editor che parli allo stesso motore, col freno umano che gia' esiste. Il confine: una frase digitata cambia davvero il foglio, dopo una conferma.

---

### 35 · 9 · SDK plugin interno (permessi e sandbox) e workflow n8n esportabili

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il confine, detto: e' una giuntura, non una fabbrica di grafica bella — fondo colorato e due scritte.

**Confine completo:** 🔶 META' CHIUSA il 4/8: il workflow n8n c'e'. n8n/template-factory.json si importa in n8n e sforna modelli passando da POST /api/templates/ingest — la porta esisteva dal 22 luglio e in dodici giorni non ci era passato niente. ⚠️ Il nodo che costruisce il corpo e' GENERATO da scripts/build-n8n-workflow.mjs a partire da features/templates/n8n-payload.ts, che ha 14 prove: scriverlo a mano dentro il JSON sarebbe stato codice che nessuno puo' provare, e una copia del modulo — il difetto dei due cataloghi di icone. Un gate (test:n8n-workflow, dentro npm run check) si fa rosso se i due divergono, collaudato. E fra le prove ce n'e' una che esegue il codice del workflow come lo esegue n8n: se la trasformazione producesse JavaScript rotto, tutti gli altri unitari resterebbero verdi e la fabbrica non sfornerebbe niente in silenzio. Guida in docs/N8N.md. ⚠️ Il confine, detto: e' una giuntura, non una fabbrica di grafica bella — fondo colorato e due scritte. La qualita' dei modelli e' la voce 15. Resta aperta la meta' SDK plugin: permessi e sandbox non sono stati toccati

---

### 36 · 15 · Hero — *DIREZIONE da Marco 17/8: «i template yft si convertono in inglese, se entrano». Coerente con «il mercato è il mondo».*: modelli professionali

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Resta: il giudizio estetico di Marco sulle tre miniature, far crescere il catalogo verso il confronto con la 12, e il rilascio

**Confine completo:** «Completamente modificabile» vuol dire livelli veri: un modello che è un'immagine sola è un placeholder col vestito buono. Primi tre hero consegnati il 16/8 (commit 02dd653a, nel lotto da pubblicare): lancio prodotto, conferenza e studio minimal, 1920×1080, 11-15 oggetti vivi, miniature ritagliate dal render vero. Resta: il giudizio estetico di Marco sulle tre miniature, far crescere il catalogo verso il confronto con la 12, e il rilascio

---

### 37 · 4 · Reel automatici — *aggiunta il 30/7 e mai entrata in nessuna coda*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il difficile non è montare (ffmpeg.wasm, montaggio e cottura ci sono): è decidere il ritmo — quanto dura una scena, dove cade il testo

**Confine completo:** Il difficile non è montare (ffmpeg.wasm, montaggio e cottura ci sono): è decidere il ritmo — quanto dura una scena, dove cade il testo

---

### 38 · 12 · Hero: generazione AI con i livelli separati

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Il divieto è più importante della funzione: titolo, sottotitolo, pulsante e logo non si cuociono nell'immagine. Se escono rasterizzati la funzione è da buttare, non da correggere

**Confine completo:** Il divieto è più importante della funzione: titolo, sottotitolo, pulsante e logo non si cuociono nell'immagine. Se escono rasterizzati la funzione è da buttare, non da correggere

---

### 39 · 57 · «Scollega» un provider, col divieto di togliere l'ultimo — *aperta il 5/8 dal lavoro sul collegamento*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il motivo del rinvio, che resta valido: scollegare può chiudere fuori di casa.

**Confine completo:** ⚠️ Non è una voce che ho trovato: è quella che ho lasciato aperta di proposito, e Marco l'ha decisa sapendolo. Dal 5/8 si può collegare Google e GitHub da /account; scollegare no, e questo rende il collegamento una porta a senso unico: chi collega l'account Google sbagliato non ha modo di tornare indietro dall'interfaccia, e quel providerAccountId non è riusabile altrove perché è chiave primaria. Il motivo del rinvio, che resta valido: scollegare può chiudere fuori di casa. Chi collega Google e poi toglie la password — o chi arriva da un invito e non ne ha mai avuta una — il giorno in cui Google gli nega l'accesso non ha più nessuna porta. Quindi il lavoro non è il pulsante: è il divieto di togliere l'ultimo metodo rimasto, che va calcolato sul server (password presente + provider collegati) e non nell'interfaccia, dove chiunque può aggirarlo. unlinkAccount esiste già nell'adapter Drizzle: la parte facile è quella. Il confine da non fingere completato: una prova che tenta di togliere l'ultimo metodo e riceve un rifiuto, non una prova che il pulsante compare.

---

### 40 · 35 · Ricompense che si sentono — *entrata in coda il 4/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** XP, livelli e attestati verificabili ci sono dal 24/7; manca il premio concreto — pacchetti di modelli sbloccati, elementi nuovi, un contrassegno pubblico.

**Confine completo:** Promessa pubblica viva, e non era in nessuna coda. XP, livelli e attestati verificabili ci sono dal 24/7; manca il premio concreto — pacchetti di modelli sbloccati, elementi nuovi, un contrassegno pubblico. Il confine: senza una ricompensa che si senta, gli XP restano decorativi, e la pagina lo dice già.

---

### 41 · X08 · Decidere il cutover dell'app da Vercel Hobby al VPS ServerPlan

**⛔ BLOCCATA** · **🌍 Marco + hosting**

**Prossimo passo:** Scegliere se avviare il passaggio. Il database resta Neon; sul VPS vanno verificati accesso SSH, container, backup, osservabilità e Cloudflare Tunnel. Questa decisione sblocca collaborazione in tempo reale e lavagna.

**Dove e tempo:** Accesso VPS/Cloudflare di Marco · decisione 10 minuti; lavoro tecnico successivo mio

**Confine completo:** Scegliere se avviare il passaggio. Il database resta Neon; sul VPS vanno verificati accesso SSH, container, backup, osservabilità e Cloudflare Tunnel. Questa decisione sblocca collaborazione in tempo reale e lavagna.

---

### 42 · 36 · Contatti fra chi crea e chi cerca — *entrata in coda il 4/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Portfolio, reputazione su fatti verificati e critica strutturata sono attivi; manca il pezzo del contatto — cioè il motivo per cui uno costruisce un portfolio.

**Confine completo:** Promessa pubblica viva. Portfolio, reputazione su fatti verificati e critica strutturata sono attivi; manca il pezzo del contatto — cioè il motivo per cui uno costruisce un portfolio. Il confine è il rumore: un modo di farsi contattare che non diventi una casella di spam.

---

### 43 · 41 · Confronto visuale fra versioni — *entrata in coda il 4/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** La cronologia V1 c'è dal 24/7: snapshot, autore, orario, ripristino. Mancano il confronto visuale fra due versioni e gli snapshot con un nome dato a mano — che è ciò che rende una cronologia usabile invece che solo…

**Confine completo:** La cronologia V1 c'è dal 24/7: snapshot, autore, orario, ripristino. Mancano il confronto visuale fra due versioni e gli snapshot con un nome dato a mano — che è ciò che rende una cronologia usabile invece che solo presente.

---

### 44 · 43 · Diagrammi: il testo dentro la forma — *entrata in coda il 4/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Lo strumento diagrammi ha connettori e disposizione automatica, e dal 2/8 nasce anche dal testo. Restano due rifiniture che si vedono subito: il testo che si adatta dentro la casella invece di uscirne, e le etichette sui…

**Confine completo:** Lo strumento diagrammi ha connettori e disposizione automatica, e dal 2/8 nasce anche dal testo. Restano due rifiniture che si vedono subito: il testo che si adatta dentro la casella invece di uscirne, e le etichette sui connettori.

---

### 45 · 6 · Studio Video: transizioni, ritaglio e keyframe — *la pausa è stata tolta da Marco il 2/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Senza transizioni resta il concat senza ricodifica di sempre; se l'unione con le transizioni fallisce lo dice invece di consegnare tagli netti in silenzio.

**Confine completo:** ⚠️ Erano quattro, adesso sono tre. Chiusa il 2/8: l'animazione dei testi esce nel file. Fino a ieri l'esportazione cuoceva un PNG per testo a metà della sua vita, cioè a regime, e il limite era scritto in page.tsx — onesto, ma restava il difetto peggiore possibile: *l'anteprima prometteva una cosa e il file ne consegnava un'altra*. Adesso il tempo si taglia in segmenti (overlay-segments.ts): dentro le rampe si campiona, fuori si cuoce una volta sola, e ogni fotogramma porta tutti i testi visibili insieme — così il numero di immagini dipende da quanta animazione c'è, non da quanti testi ci sono. Chiusa anche la seconda il 3/8: le transizioni sono COLLEGATE. Il 2/8 il modello del tempo era fatto e provato ma non agganciato a niente — le unitarie verdi e nessun pulsante. Adesso: quattro tipi (dissolvenza, dal nero, dal bianco, scorrimento), la durata col cursore e il numero VERO accanto (fra clip corte si stringe da sola), l'anteprima che compone due clip sovrapposte, la timeline che accavalla le barre, il montaggio che si accorcia e l'export con xfade/acrossfade. Cinque punti collegati, un solo calcolo: nessuno rifà il conto, così anteprima, timeline e file non possono divergere. Senza transizioni resta il concat senza ricodifica di sempre; se l'unione con le transizioni fallisce lo dice invece di consegnare tagli netti in silenzio. 47 unitarie, 13 in browser (a metà dissolvenza il pixel è r=127 b=128, a metà «dal nero» è (0,0,0)), cinque suite video esistenti senza regressioni. ⚠️ Nessuna prova automatica esegue davvero ffmpeg.wasm: è il motivo dell'avviso. Restano due, e sono di natura diversa dalle prime: · ritaglio dell'inquadratura · keyframe. ⚠️ Non le ha chieste Marco. Le ha aggiunte una nostra revisione del codice il 31/7 (ddca996), che aveva verificato la voce e trovato la lista dei mancanti incompleta rispetto a quello che il codice fa davvero. Sono quindi una proposta nostra, non un debito: restano in coda perché ci sembrano giuste, non perché siano state promesse

---

### 46 · 29b · PSD: i testi restano testo, e DXF invece di DWG — *verifica chiesta da Marco il 2/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** E la stringa che l'utente legge oggi («ogni livello diventa un oggetto separato e modificabile») è ottimistica: vale come oggetto, non come testo — quella frase va corretta subito, indipendentemente dal resto.

**Confine completo:** Il PSD funziona già, e bene: livelli separati, nome col percorso del gruppo, ordine, visibilità, opacità cumulata gruppo×livello, fusioni mappate, tutto nel browser senza upload, con un solo Undo per l'intero import e una prova e2e che scrive un PSD vero con ag-psd e lo rilegge. Quindi la voce non è «importare i PSD»: è cosa si perde. ⚠️ Le scritte diventano immagini: psd-import.ts non legge mai il testo del livello e non crea nessun Textbox — zero occorrenze, verificato. Si spostano e si scalano, non si riscrivono. E la stringa che l'utente legge oggi («ogni livello diventa un oggetto separato e modificabile») è ottimistica: vale come oggetto, non come testo — quella frase va corretta subito, indipendentemente dal resto. Si perdono anche maschere, effetti e smart object, questi ultimi scartati di proposito. DWG e DXF non esistono: zero righe nel codice, zero dipendenze — la parola «CAD» che si trova in giro è soltanto il verso di trascinamento del rettangolo di selezione (rel. 74), niente a che vedere. Il confine: il DWG è fuori portata per licenza, non per tempo. È un binario proprietario e l'unico lettore libero maturo è GPL-3, che la regola 7 vieta anche in WASM; le alternative sono un SDK commerciale o una conversione in cloud, che contraddice il «il file resta nel browser» scritto nell'editor. La strada onesta è il DXF, che ha parser MIT e può passare da SVG riusando importSvgAsLayers, dicendo all'utente di esportare in DXF da AutoCAD. Un import DXF «leggibile» è medio; uno fedele (blocchi, quote, tratteggi, spline, unità) è un progetto a sé, e prometterlo intero sarebbe una bugia.

---

### 47 · 25b · Home davvero per lingua — *Marco: «lo facciamo già?»* · riscritta il 3/8

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** Che cosa resta aperto, verificato il 3/8: page_content non ha una dimensione lingua (zero occorrenze di locale in lib/server/page-content-store.ts), quindi i testi modificabili dal pannello sono condivisi fra tutte e…

**Confine completo:** ⚠️ Questa voce descriveva un mondo che non esiste più, ed è il difetto che ha motivato la 0a. Diceva «Ci sono quattro URL» e «le sezioni gratis e how restano in italiano»: dalla release 100 le home sono nove (arabo con RTL al primo caricamento, cinese semplificato e tradizionale, giapponese, coreano) e quel difetto è corretto — benefici, strumenti e footer hanno contenuti editoriali propri. Il gate non poteva accorgersene: sorveglia che la voce esista nelle tre code, non che il suo testo sia ancora vero. Che cosa resta aperto, verificato il 3/8: page_content non ha una dimensione lingua (zero occorrenze di locale in lib/server/page-content-store.ts), quindi i testi modificabili dal pannello sono condivisi fra tutte e nove le home — cambiarli in italiano li cambia anche in arabo. La voce è cresciuta con loro: prima erano quattro superfici a divergere, adesso nove. Il confine non è tecnico, è editoriale e resta di Marco: una lingua senza redazione propria eredita l'italiano o non mostra niente? La mia proposta: ereditare i blocchi (una promozione deve raggiungere tutti) e non gli override di sezione — riscrivere l'h1 in italiano dentro una pagina dichiarata lang="ar" con hreflang è una bugia ai motori e ai lettori di schermo.

---

### 48 · 11 · Hero: la coppia desktop+mobile collegata

**⛔ BLOCCATA** · **🤖 Io**

**Prossimo passo:** Bloccata da un fatto del modello dati, non dal tempo: PageState non ha misure per pagina e projects ha UNA sola coppia width/height. Due tavole di misure diverse nello stesso progetto vogliono prima quella modifica — e…

**Confine completo:** ⛔ Bloccata da un fatto del modello dati, non dal tempo: PageState non ha misure per pagina e projects ha UNA sola coppia width/height. Due tavole di misure diverse nello stesso progetto vogliono prima quella modifica — e tocca l'editor, le miniature, l'export e i progetti già esistenti

---

### 49 · 38 · Feed con qualità e diversità — *entrata in coda il 4/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Manca la dimensione qualità e un vincolo di diversità.

**Confine completo:** Il feed ordina per popolarità, e la popolarità si autoalimenta: chi è già visto viene visto ancora. Manca la dimensione qualità e un vincolo di diversità. ⚠️ Confina con MUSA: le regole vanno versionate e confrontabili, o non si sa se hanno migliorato qualcosa.

---

### 50 · 10 · Adapter distribuito del rate-limit

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** L'adapter lo scrivo io; accenderlo vuol dire scegliere dove tenere il conteggio → lì serve Marco

**Confine completo:** La giuntura setRateLimitStore è pronta dal 24/7 e il controllo di resilienza verifica che il sistema dichiari se è condiviso o per istanza. L'adapter lo scrivo io; accenderlo vuol dire scegliere dove tenere il conteggio → lì serve Marco

---

### 51 · 37 · Font gratuiti in crescita — *entrata in coda il 4/8, misurata il 6/8 dal confronto con Kittl*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Serve iniezione @font-face a richiesta + elenco virtualizzato + anteprime: ~10-15 giornate, di cui la voce dominante e' la curatela — 2.000 font non curati sono peggio di 155 curati.

**Confine completo:** Promessa pubblica viva. ⚠️ I numeri veri, misurati sul clone, ribaltano la premessa in nostro favore: Kittl non ha «migliaia di font» — dichiara 1.400 STILI, che a 4-6 pesi per famiglia fanno 200-350 famiglie, contro le nostre 155. Il divario e' 2×, non 20×. E non li mette dietro il piano a pagamento: i 130+ Monotype sono in tutti i piani, quello che fanno pagare e' l'uso commerciale dell'export. Il tetto raggiungibile e' 2.096 famiglie, cioe' l'intero catalogo @fontsource che gia' usiamo: zero euro di licenze, storage ~0,10 €/mese, banda irrilevante (il browser scarica solo i font usati). ⛔ Il costo vero e' altrove: oggi fonts-design.css ha 231 @import statici (389 KB grezzi / 16 KB gzip) caricati all'apertura dell'editor; a 2.096 famiglie diventerebbero ~450 KB gzip che bloccano il primo disegno. Serve iniezione @font-face a richiesta + elenco virtualizzato + anteprime: ~10-15 giornate, di cui la voce dominante e' la curatela — 2.000 font non curati sono peggio di 155 curati. 🔴 E c'e' una non conformita' da chiudere subito, mezza giornata: la licenza OFL pretende che copyright e testo di licenza accompagnino la distribuzione, e non abbiamo una pagina di attribuzioni dei font. Si genera dai file LICENSE dentro ogni pacchetto @fontsource. ⛔ Un catalogo con font a pagamento va SCARTATO, non prezzato: Adobe Fonts vieta per nome il nostro caso («where your customers select and apply fonts to their own text»), e la Server license di MyFonts esclude il «SaaS where the service is the product».

---

### 52 · 44 · Le sezioni storiche della homepage — *entrata in coda il 4/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il confine è quello di sempre — niente markup libero dal database.

**Confine completo:** Dal pannello si aggiungono blocchi nuovi alla home, ma le sezioni storiche non si modificano: sono nel codice. Il confine è quello di sempre — niente markup libero dal database. Fuori dalla pagina pubblica per scelta: è una funzione del pannello, non del prodotto.

---

### 53 · 46 · Valutare WebCodecs — *entrata in coda il 4/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** *Dal blocco B dell'analisi concorrenza, approvata da Marco il 26/7: «da decidere INSIEME alle animazioni, non dopo».* L'export video passa da ffmpeg.wasm; WebCodecs usa l'accelerazione hardware. ⚠️ È una valutazione, non…

**Confine completo:** *Dal blocco B dell'analisi concorrenza, approvata da Marco il 26/7: «da decidere INSIEME alle animazioni, non dopo».* L'export video passa da ffmpeg.wasm; WebCodecs usa l'accelerazione hardware. ⚠️ È una valutazione, non un lavoro: il risultato può benissimo essere «restiamo dove siamo». Fuori dalla pagina pubblica: è una scelta di motore.

---

### 54 · 42 · Sesto split — *entrata in coda il 4/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Circa 260 as any e alcuni moduli ancora grandi. È igiene, non funzione: sta in coda perché ogni as any è un punto dove il tipo non protegge, e si scopre in produzione. Fuori dalla pagina pubblica per scelta: a chi usa…

**Confine completo:** Circa 260 as any e alcuni moduli ancora grandi. È igiene, non funzione: sta in coda perché ogni as any è un punto dove il tipo non protegge, e si scopre in produzione. Fuori dalla pagina pubblica per scelta: a chi usa Immaginia non dice niente.

---

### 55 · 40 · Le lingue che la home promette e l'applicazione non parla — *entrata in coda il 4/8, riscritta il 7/8 perche' non nominava le lingue chieste da Marco*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il confine: aprire l'applicazione con la lingua del browser impostata su arabo e non vedere una parola d'inglese.

**Confine completo:** ⚠️ Il difetto non e' «mancano delle lingue»: e' che le PROMETTIAMO GIA'. Le nove home di marketing (lib/landing-locales.ts) esistono in ar_sa arabo, zh_cn e zh_tw cinese, ja_jp giapponese, ko_kr coreano, piu' inglese, italiano, portoghese e russo: chi arriva da una ricerca in arabo trova una pagina in arabo, entra — e l'applicazione gli parla in inglese. I 32 dizionari in src/lib/i18n/ sono tutti europei, misurato: nessun file ar, ja, ko, zh. Marco le ha chieste per nome il 6/8 («*non vedo la traduzione in coreano, cinese, giapponese, arabo*»), e prima ancora il 29/7. ⛔ Dipende dalla voce 32: ogni lingua nuova e' un file da 110 KB, e finche' il dizionario pesa sul pacchetto iniziale aggiungerne e' piu' caro di quanto sembri — l'arabo aggiunge anche il verso destra-sinistra, che tocca l'impaginazione, non solo le parole. Mancano anche serbo, bosniaco, macedone e montenegrino, ma quelle nessuno le sta promettendo. Il confine: aprire l'applicazione con la lingua del browser impostata su arabo e non vedere una parola d'inglese. ⚠️ META' CHIUSA IL 12/8, e una riga qui sopra era FALSA. Questa voce diceva che «ogni lingua nuova e' un file da 110 KB e finche' il dizionario pesa sul pacchetto iniziale aggiungerne e' piu' caro di quanto sembri», e ci legava la dipendenza dalla voce 32: misurato, non e' vero. I dizionari si caricano con import() dinamico, un pezzo separato per lingua (i18n/index.ts riga 6), quindi una lingua nuova non pesa sul caricamento iniziale. Il tappo dichiarato non c'era. Fatto il 12/8: arabo, cinese, giapponese e coreano sono nel prodotto — CODICI_LINGUA da 32 a 36, i caricatori, il selettore, le due mappe legali, il locale Stripe (ja/ko/zh mappati, l'arabo dichiarato senza), e i testi legali della conferma d'ordine TRADOTTI (70 chiavi per lingua, segnaposto verificati uno per uno). Il verso destra-sinistra non e' stato scritto perche' c'era gia': htmlDirFromPath legge la lingua scelta. ⚠️ SONO QUATTRO, NON CINQUE: zh_cn e zh_tw sono due home ma una lingua sola d'interfaccia (i codici sono a due lettere), quindi chi arriva da /zh_tw trova l'interfaccia in semplificato — decisione aperta. ⛔ QUELLO CHE RESTA, ed e' la parte grossa: i 2176 messaggi dell'interfaccia sono ancora in inglese in tutte e quattro. Si riscrivono con scripts/i18n-traduci.mjs, che tocca solo cio' che e' identico all'inglese e quindi non puo' calpestare lavoro fatto; quanto manca lo dice scripts/i18n-controlla.mjs, che e' la misura. ⛔ E i testi legali vanno fatti rileggere a un legale prima di aprire le vendite in quei mercati: non e' urgente, PIANI_A_PAGAMENTO_ATTIVI e' falso.

---

### 56 · 26 · Prezzi per mercato — *cifre DECISE da Marco il 17/8 (sotto): non più «servi tu» — resta chiudere il difetto del STRIPE_PRICE_ID e costruire il pannello per nazione.* — *Marco: «in America 9,99 invece di 7,99»*

**⛔ BLOCCATA** · **🤝 Io + Marco**

**Prossimo passo:** Il difetto del singolo STRIPE_PRICE_ID va chiuso PRIMA.

**Confine completo:** DECISIONI FINALI DI MARCO, 17/8: default mondiale 9,99 $/mese (primo anno), 5,99 $/mese (primi 500), 11,99 $/mese (rinnovo). Pannello Admin per nazione con override manuale. Il paese lo decide il server (misurato: Canva geolocalizza). Studio prezzi completo in questa riga. ⛔ Per accendere: Marco crea i Price ID su Stripe per valuta (minimo $ ed €). Il difetto del singolo STRIPE_PRICE_ID va chiuso PRIMA. Marketing: 300 €/mese per i primi 3 mesi, poi autofinanziato. Legale: nessun avvocato ancora — X02 resta bloccante per incassare

---

### 57 · X07 · Aprire gli account sviluppatore per pubblicare le app

**⛔ BLOCCATA** · **🌍 Marco + Apple/Google**

**Prossimo passo:** Marco decide la spesa e crea gli account con la propria identità; io preparo build, schede, icone e controlli. Capacitor è già la base tecnica, ma senza account nessuno store accetta la pubblicazione.

**Dove e tempo:** [Apple Developer](https://developer.apple.com/programs/) e [Google Play Console](https://play.google.com/console/about/) · 30–60 minuti + verifica esterna

**Confine completo:** Marco decide la spesa e crea gli account con la propria identità; io preparo build, schede, icone e controlli. Capacitor è già la base tecnica, ma senza account nessuno store accetta la pubblicazione.

---

### 58 · 22 · Anima una foto: da immagine ferma a video — *segnalata da Marco il 2/8 con la repo [LongCat-Video](https://github.com/meituan-longcat/LongCat-Video)*

**⛔ BLOCCATA** · **🤝 Io + Marco**

**Prossimo passo:** Sei confini: (1) il modello si sceglie sul prezzo per secondo di video e sulla qualità, non su questa repo — la repo è la prova che la cosa si può fare, non la strada; (2) un video richiede minuti, quindi serve una coda,…

**Confine completo:** ⚠️ Il modello NON si ospita: si compra a secondi. LongCat-Video è MIT e fa esattamente questo, ma sono 13,6 miliardi di parametri: il paper dichiara 116,5 s per 93 fotogrammi 720p su una singola H800, e la VRAM non la dichiara nessuno — né il paper né la scheda su Hugging Face. Nel browser non entra per un ordine di grandezza, non per una mancata ottimizzazione (BiRefNet Lite, che gira davvero da noi, pesa 98 MB). Quindi si passa da Replicate, che è già collegato per FLUX. Sei confini: (1) il modello si sceglie sul prezzo per secondo di video e sulla qualità, non su questa repo — la repo è la prova che la cosa si può fare, non la strada; (2) un video richiede minuti, quindi serve una coda, non un'attesa: chiudere la scheda non deve perdere il lavoro; (3) il costo si vede prima, e c'è un tetto per persona — senza, una persona sola brucia il budget di tutti; (4) se il fornitore fallisce a metà non si consuma la quota: un video che non arriva non si paga; (5) solo Pro, perché a differenza della rimozione sfondo qui ogni clic costa soldi veri a Marco; (6) nessuna anteprima che poi esce diversa — o si mostra il risultato vero o non si mostra niente. ⛔ Accenderla è di Marco: scegliere il modello e aprire la spesa non sono decisioni mie. Il resto lo scrivo io, spento.

---

### 59 · 72 · La fustella 3D si progetta e si stampa — *ritrovata il 6/8 rileggendo due mesi di conversazioni*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Il confine: un PDF che una tipografia accetta, con linee di taglio e di piega distinte.

**Confine completo:** Il 31/7: «*progetta e stampa Fustella 3d (lo abbiamo implementato?) (se non lo abbiamo fatto aggiungiamolo alle cose da fare)*». La parola «fustella» compare in tutto il repository solo nel dizionario ortografico italiano. La cosa piu' vicina, product-mockups.ts, e' un'anteprima fotografica: non un tracciato stampabile con pieghe, alette e crocini. Le categorie dei modelli sono quattro, nessuna di packaging. ⚠️ Si lega alla voce 56 (carta e griglie stampabili) e a una lacuna gia' nota: non abbiamo abbondanza ne' crocini di taglio. Il confine: un PDF che una tipografia accetta, con linee di taglio e di piega distinte.

---

### 60 · 73 · Le pagine modello prendono il prefisso di lingua — *DECISO da Marco il 17/8: «MERCATO: il mondo, non l'Italia». La decisione sblocca la scelta; la risposta tecnica va proposta con il perché e fermata lì.* — *ritrovata il 6/8 rileggendo due mesi di conversazioni*

**⛔ BLOCCATA** · **🤝 Io + Marco**

**Prossimo passo:** Non serve per forza il prefisso — serve una decisione scritta, e se la risposta e' no, il perche'.

**Confine completo:** Il 31/7: «*se questo e' IT lo slug dovrebbe essere /it/modelli/… dimmi tu se ho pensato male*». Non ha avuto risposta in nessun documento. Oggi (marketing)/[locale]/page.tsx esiste solo per le nove home editoriali, mentre modelli/[slug]/[template]/page.tsx non ha nessun segmento di lingua e non dichiara alternates.languages. Le pagine modello sono le foglie SEO, cioe' quelle che dovrebbero intercettare le ricerche: sono monolingua per indirizzo mentre il resto del sito e' in nove. ⚠️ Non serve per forza il prefisso — serve una decisione scritta, e se la risposta e' no, il perche'.

---

### 61 · 100 · I prezzi salgono dal secondo anno, e il primo vale una volta sola — *dettata da Marco l'8/8, mai registrata*

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** Eseguire un acquisto controllato e verificare che il prezzo del primo anno non torni dopo interruzione o riattivazione; il codice è pronto, manca la prova Stripe viva.

**Confine completo:** Pro mensile: 12 cicli a 7,90 €, dal tredicesimo 8,90 €. Annuale: primo periodo scontato, poi 89 €. ⚠️ E la regola che rende tutto difficile: il prezzo iniziale si applica una volta sola per persona — cancellazione, riattivazione, cambio email o cambio di periodicità non lo fanno ripartire. Serve quindi ricordare, per cliente Stripe, che il primo anno è già stato usato. Da Marco: i Price ID (voce 99). Mio: il modello dei prezzi, il calendario dell'aumento e le prove.

---

### 62 · 101 · I primi 500 valgono anche in annuale, e il posto non si libera — *dettata l'8/8, mai registrata*

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** Eseguire un acquisto annuale controllato e verificare assegnazione atomica e permanente di uno dei primi 500 posti; il codice è pronto, manca la prova Stripe viva.

**Confine completo:** 5,90 €/mese oppure 59 €/anno. Il posto si assegna alla prima attivazione pagata e in modo atomico (due checkout simultanei non possono prendere lo stesso numero); il contatore non scende quando qualcuno disdice; un cliente occupa un posto solo anche cambiando piano; la disponibilità la decide il server, mai il browser. Il prezzo resta bloccato ai rinnovi finché l'abbonamento non si interrompe. ⚠️ Oggi _landing.html promette ancora «Primi 500: 4,90 € a vita», che è un terzo prezzo ancora diverso (voce 76).

---

### 63 · X06 · Rivedere consumo e carta Neon il 30 agosto

**⛔ BLOCCATA** · **🤝 Marco + io**

**Prossimo passo:** Il 30/8 confrontare consumo con la base dell'8/8 (37,89 CU-ore, 0,07 GB spazio, 0,05 GB trasferimento). Se rientra nel gratuito, Marco può togliere la carta; altrimenti non cambia nulla e io analizzo la voce che sfora.

**Dove e tempo:** [Neon Billing](https://console.neon.tech/app/org-restless-queen-65289255/billing) · 5 minuti il 30/8/2026

**Confine completo:** Il 30/8 confrontare consumo con la base dell'8/8 (37,89 CU-ore, 0,07 GB spazio, 0,05 GB trasferimento). Se rientra nel gratuito, Marco può togliere la carta; altrimenti non cambia nulla e io analizzo la voce che sfora.

---

### 64 · 102 · Nessuno può essere aumentato senza preavviso — *dettata l'8/8, mai registrata*

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** Completare email e procedura di preavviso, poi verificarle su un aumento simulato senza cambiare il prezzo di nessun cliente reale.

**Confine completo:** Almeno 30 giorni prima del primo aumento e prima di ogni rinnovo annuale. E il prezzo va mostrato tre volte: al checkout (attuale, data e prezzo successivo), dentro /account, e nelle email. ⚠️ È la voce che protegge dalle contestazioni: un aumento silenzioso su un abbonamento ricorrente è il modo più rapido di prendersi una richiesta di rimborso. Mio per intero — sono email transazionali e testi — ma dipende dalla voce 85, che definisce quando l'aumento scatta.

---

### 65 · 89 · Misurare la pubblicità prima di spenderci — *chiesta il 30/7, mai registrata*

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** Marco: «*dobbiamo fare della pubblicità, tanta, sui social, su TikTok… dobbiamo trovare un sistema che ci aiuti*». ⚠️ Il punto non è la campagna, è che oggi non sapremmo dire da dove arriva chi arriva: mancano i link…

**Confine completo:** Marco: «*dobbiamo fare della pubblicità, tanta, sui social, su TikTok… dobbiamo trovare un sistema che ci aiuti*». ⚠️ Il punto non è la campagna, è che oggi non sapremmo dire da dove arriva chi arriva: mancano i link tracciati (i parametri di campagna letti e conservati sull'iscrizione), una pagina d'atterraggio per campagna, e un riquadro nel pannello che dica quanti arrivano, quanti creano un progetto e quanti tornano. Spendere prima di avere questo vuol dire non sapere mai quale euro ha funzionato. Si intreccia con la voce 78.

---

### 66 · 90 · L'editor delle pagine statiche funziona solo per la home — *chiesta il 24/7 e data per fatta il 25/7*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Consegnata come «✅ Fatto», ma per un terzo. Misurato: src/lib/page-content.ts dichiara EDITABLE_PAGES = { home, modelli, gallery }, e cercando chi legge il contenuto pubblicato si trova una sola chiamata,…

**Confine completo:** ⚠️ Consegnata come «✅ Fatto», ma per un terzo. Misurato: src/lib/page-content.ts dichiara EDITABLE_PAGES = { home, modelli, gallery }, e cercando chi legge il contenuto pubblicato si trova una sola chiamata, localized-landing.tsx:133 per home. Modelli e Galleria si modificano, si pubblicano, e nessuna pagina li legge: è lo stesso difetto trovato e corretto il 26/7 per la sola home. E le landing che Marco aveva nominato sono ~12 (/prezzi, /collage, /diagrammi, /immaginia-vs-canva…): nessuna è nell'elenco. O si servono davvero, o si tolgono dall'elenco finché non lo sono.

---

### 67 · 91 · La timeline dello Studio Video a più tracce — *chiesta il 28/7, mai risalita in roadmap*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Tracce separate per video, audio e testo, con trascinamento; e le clip devono sopravvivere alla chiusura della pagina (oggi si salvano i testi, non i filmati).

**Confine completo:** Tracce separate per video, audio e testo, con trascinamento; e le clip devono sopravvivere alla chiusura della pagina (oggi si salvano i testi, non i filmati). ⚠️ Non è dimenticata per caso: sta scritta in CONTINUA.md (righe 7754-7761) dentro un elenco «Cosa NON è stato fatto» di una nota di rilascio del 27/7, insieme ad altre due. Nessuna delle tre è mai risalita nella coda — ed è il motivo per cui l'elenco della voce 6 dice «restano transizioni, ritaglio e keyframe» senza nominarle.

---

### 68 · 92 · Chi c'è in beta resta gratis — *data DECISA da Marco il 17/8: «si chiude il giorno del primo annuncio». Piano beta storico consegnato il 16/8.* — *detta il 28/7, mai registrata*

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** Serve una data di taglio o un piano «beta storico».

**Confine completo:** Marco: «*appena sarà uscita dalla fase alfa e andremo in beta, lo metteremo gratuito per tutti per un certo periodo. Poi chiederemo di farci pagare qualcosa ai nuovi utenti*». ⚠️ Il codice fa il contrario: abbonamento.ts legge solo BETA_OPEN_ACCESS, un interruttore globale senza data né campo per utente — il giorno in cui si spegne, tutti perdono il Pro insieme, compresi i primi che ci hanno creduto. Serve una data di taglio o un piano «beta storico». Da Marco: quanto dura il periodo e cosa esattamente conservano. Fatto il 16/8 (22f8decf): piano «beta storico» con marcatore per-utente — la registrazione scrive betaStorico finché la beta è aperta, la migrate copre la coorte già presente, e risolviPiano conserva il Pro (funzioni subito, quote alla chiusura) senza mai ridurre un abbonamento pagato.

---

### 69 · X09 · Calibrare MUSA V2 solo dopo dati reali sufficienti

**⛔ BLOCCATA** · **🌍 Utenti reali + io**

**Prossimo passo:** Non alzare o abbassare soglie a intuito. Raccolgo le misure quando la beta ha volume sufficiente e propongo la taratura; fino ad allora la configurazione verificata resta ferma.

**Dove e tempo:** Nessuna azione di Marco ora · rivalutare dopo uso reale

**Confine completo:** Non alzare o abbassare soglie a intuito. Raccolgo le misure quando la beta ha volume sufficiente e propongo la taratura; fino ad allora la configurazione verificata resta ferma.

---

### 70 · 93 · I modelli AI commerciali dentro il Pro — *chiesta il 30/7, mai registrata*

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** Serve il tetto di uso equo per utente, il conteggio, e il ripiego sul modello gratuito quando il tetto è raggiunto — altrimenti un solo utente può costare più di quanto paga.

**Confine completo:** Marco: «*vorrei metterci delle intelligenze a pagamento per il PRO*», e aveva chiesto anche il costo. Lo studio dei costi è stato fatto (docs/COSTI-MODELLI-AI-PRO.md); accenderli no. Serve il tetto di uso equo per utente, il conteggio, e il ripiego sul modello gratuito quando il tetto è raggiunto — altrimenti un solo utente può costare più di quanto paga. Da Marco: aprire e pagare l'accesso al fornitore.

---

### 71 · 94 · Un agente che pubblica sui social ogni giorno, per Immaginia — *chiesta il 27/7, mai registrata*

**🟡 PARZIALE** · **🌍 Io + esterno**

**Prossimo passo:** Marco: «*dobbiamo creare un agente che ogni giorno crei post per Immaginia… dobbiamo pubblicare dei post regolarmente sui social*». ⚠️ Da non confondere con la voce 78 (come ci facciamo conoscere), che è la strategia:…

**Confine completo:** Marco: «*dobbiamo creare un agente che ogni giorno crei post per Immaginia… dobbiamo pubblicare dei post regolarmente sui social*». ⚠️ Da non confondere con la voce 78 (come ci facciamo conoscere), che è la strategia: questa è la macchina. Il pezzo vive fuori da questo clone, in C:\content-os\ con n8n e Postiz. Da Marco: gli account social del marchio, che sono suoi.

---

### 72 · 95 · Lo stato di elaborazione su TUTTE le operazioni lente — *criterio dettato da Marco il 5/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il confine originale resta più stretto di ciò che è stato consegnato: Marco aveva chiesto tre stati visibili — in corso, completata, errore — anche per i filtri complessi.

**Confine completo:** Il meccanismo comune e la mutua esclusione sono pubblicati: generazione AI, rimozione sfondo, miglioramento e adattamento mostrano l'attesa, l'errore e poi il risultato. Il confine originale resta più stretto di ciò che è stato consegnato: Marco aveva chiesto tre stati visibili — in corso, completata, errore — anche per i filtri complessi. I filtri attuali sono sincroni: la banda «in corso» non può essere disegnata prima che il lavoro finisca e non compare una conferma esplicita «completata». La voce si chiude quando questo residuo è osservabile senza bloccare l'interfaccia, oppure se Marco approva esplicitamente che il risultato stesso valga come completamento.

---

### 73 · 96 · I limiti scritti sulla pagina di confronto non sono quelli veri — *chiesta il 2/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Due cose, tutte e due in casa: (a) un limite giornaliero non esiste nel codice, quindi o si costruisce o si smette di scriverlo; (b) il numero che sta sulla pagina non è quello che il codice applica — cioè una riga falsa…

**Confine completo:** Marco: «*generare immagini: scrivi gratis, lascia perdere. Scrivi i limiti giornalieri, alta risoluzione in arrivo*». ⚠️ Due cose, tutte e due in casa: (a) un limite giornaliero non esiste nel codice, quindi o si costruisce o si smette di scriverlo; (b) il numero che sta sulla pagina non è quello che il codice applica — cioè una riga falsa su una pagina che vive di onestà, la stessa famiglia della voce 33. Spenta il 16/8: la frase «8 al minuto» era in tre superfici (confronto, generazione, avviso) e il test la certificava; ora tutto deriva da RITMO_GENERAZIONE (8 ogni 15 minuti) usata anche dall'enforcement. Resta aperto il verso lungo: quando il ritmo diventerà per-piano (oggi è per indirizzo), entra fra i limiti governati della 133

---

### 74 · 97 · La collezione «poster che dicono qualcosa» — *idea di Marco del 29/7*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Le sue idee creative (la foca con la pelliccia, il post del cieco) diventano modelli veri dentro Immaginia, in una collezione riconoscibile; e ogni articolo del blog finisce con il modello scaricabile di cui parla. ⚠️ Si…

**Confine completo:** Le sue idee creative (la foca con la pelliccia, il post del cieco) diventano modelli veri dentro Immaginia, in una collezione riconoscibile; e ogni articolo del blog finisce con il modello scaricabile di cui parla. ⚠️ Si intreccia con la voce 33 e con la issue #6: i modelli incorporati sono dieci e fermi al 17 luglio, quindi questa è anche un modo di far nascere quelli che la pagina di confronto promette.

---

### 75 · 117 · Registro completo delle generazioni e console Admin — *chiesta da Marco il 12/8; ampliata dopo la sua precisazione «oltre al prompt voglio anche le opzioni che l'utente ha selezionato»*

**🟡 PARZIALE** · **🌍 Io + esterno**

**Prossimo passo:** Creare schema/migrazione e pipeline con generationId, ricetta completa versionata, file ed esiti; poi una console Admin paginata, filtrabile e con registro di ogni apertura/esportazione.

**Confine completo:** Quello che esiste oggi e' parziale: salvaImmagineGenerata() conserva soltanto le ultime 100 immagini di ogni abbonato reale; la riga porta chiave, userId, un solo prompt già ampliato e tagliato a 500 caratteri, larghezza, altezza e data. Le immagini gratuite vivono come data: URL nella pagina, lo storico locale ricorda solo la ricetta testuale e i file già persi non sono recuperabili. Il nuovo registro assegna un generationId a ogni tentativo autenticato futuro e salva: persona/piano/superficie/data; prompt originale integrale entro il limite dichiarato, lingua, eventuale ottimizzazione o traduzione e prompt finale; stile con ID ed etichetta (nessuno, Fotografia, Illustrazione, Acquerello, Render 3D, Minimal, Disegno a matita); rapporto con ID ed etichetta (1:1, 16:9, 9:16, 3:4, 4:3), misure richieste e misure reali; uno snapshot JSON versionato di tutte le opzioni presenti e future; modello/versione, fornitore effettivo, percorso principale o ripiego, passaggi, seme e request ID quando disponibili; stato in coda/riuscita/fallita/bloccata, motivo, durata, costo stimato, hash/chiave del file, Gallery, cancellazione e legal hold. Non si ricopia a mano l'elenco dei controlli: la pagina manda la scelta strutturata e lo snapshot conserva automaticamente quelli nuovi. La console Admin e' paginata, ricercabile per persona, testo, lingua, stile, rapporto, modello, esito e date; apre originale e ricetta, sfoca in anteprima i risultati sensibili, separa visualizzazione/esportazione/moderazione e registra chi, quando e perché. Nessun accesso si deduce dal percorso del file e nessuna cancellazione parte dalla griglia senza conferma forte. La demo anonima resta effimera e senza salvataggio, coerente con la voce 105.

---

### 76 · 129 · Gallery Immaginia dei prompt migliori, privata per impostazione predefinita — *chiesta da Marco il 12/8*

**🟡 PARZIALE** · **🌍 Io + esterno**

**Prossimo passo:** Costruire gli stati Privata→Candidata→Pubblicata, consenso separato, coda editoriale Admin, ritiro e scheda pubblica con prompt/ricetta approvati e segnalazione.

**Confine completo:** Ogni generazione nasce Privata. Solo il comando esplicito e non preselezionato «Proponi alla Gallery» crea una candidatura e mostra prima della conferma esattamente immagine, prompt, stile, rapporto, modello e attribuzione che diventeranno pubblici. L'Admin ha una coda di curatela, può accettare, mettere in evidenza, rifiutare o ritirare per qualità, linea editoriale, rischio o reclamo senza toccare il progetto privato né l'account; candidare non garantisce pubblicazione. La persona può ritirare candidatura o opera pubblicata; nuove esposizioni cessano subito e la rimozione tecnica avviene entro la durata dichiarata. La scheda pubblica porta «Creato con AI», provenienza, data, ricetta approvata e segnalazione; attribuzione, permesso di remix, addestramento, vendita come stock e campagne esterne sono scelte separate, mai una licenza nascosta nel pulsante Genera. La licenza Gallery da far validare e' non esclusiva, mondiale, gratuita e sublicenziabile solo ai fornitori tecnici necessari per ospitare, ridimensionare, tradurre il prompt, mostrare e promuovere la Gallery/Immaginia per la durata dichiarata. Pubblicazione disponibile soltanto agli account registrati; nessun contenuto privato viene pescato dall'Admin per il marketing.

---

### 77 · 130 · Patto legale, conservazione e poteri sulle generazioni AI — *chiesta da Marco il 12/8; ampliata il 13/8 con archivio separato dopo la rimozione cliente*

**🟡 PARZIALE** · **🌍 Io + esterno**

**Prossimo passo:** Usare il rapporto aggiornato per redigere Privacy, Condizioni, AUP, Gallery, archivio separato, ricorsi e procedura autorità; attivare solo dopo revisione di un legale italiano e traduzioni.

**Confine completo:** Ricerca primaria completata su Canva, Adobe, OpenAI, Microsoft, Freepik, Leonardo, Midjourney, Ideogram e Stability, insieme a GDPR, clausole abusive, servizi digitali, DSA, AI Act e diritto d'autore UE: rapporto e fonti in docs/RAPPORTO-LEGALE-GENERAZIONI-AI.md. Strategia: nei rapporti con Immaginia la persona mantiene gli input e riceve gli eventuali diritti di Immaginia sull'output nella misura in cui esistono; nessuna promessa di esclusività o assenza di diritti altrui. Sul privato, licenza stretta per servizio, sicurezza, regole e legge; sulla Gallery, licenza separata della voce 129; addestramento e marketing esterno hanno opt-in propri. Due archivi, non una cancellazione finta: la raccolta cliente segue servizio, quote e rimozione; la voce 135 prevede un archivio legale/sicurezza separato dopo la rimozione, soltanto se finalità, base giuridica, categorie e durata sono dichiarate nella Privacy e validate. Non si promette «per sempre»: si adotta il massimo periodo che un legale possa motivare, con revisione e cancellazione automatica; legal hold limitato a dati, persone, intervallo e procedimento. Storage freddo e deduplica contengono i costi. Poteri: AUP precisa, scala da rifiuto della generazione a chiusura; intervento immediato per illegalità grave, frode, sicurezza o rischio imminente, altrimenti motivo specifico, preavviso/cura, ricorso, esportazione sicura e rimborso quando dovuto. La Gallery resta editorialmente discrezionale; l'account non si chiude per antipatia. Autorità: canale dedicato, identità/competenza/base legale validate, minimo necessario, registro, avviso salvo divieto, emergenza solo per morte o grave danno fisico imminente e obblighi legali specifici; nessun pulsante informale «manda alla polizia» e nessuna consegna automatica dell'intero database. Prima dell'attivazione vanno revisionati da un legale italiano Privacy, Condizioni, AUP, condizioni Gallery, DSA, trasferimenti/fornitori, eventuale DPIA e trasparenza AI Act/C2PA, poi tradotti in tutte le lingue supportate.

---

### 78 · 119 · Collaudare account/Community dopo la migrazione Admin — *chiesta da Marco il 12/8; migrazione verificata il 13/8*

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** Con la migrazione già applicata, provare in anteprima con due account ownership, salvataggio, nuova pubblicazione, ritiro, copia e revisioni; chiudere soltanto dopo il collaudo vivo.

**Confine completo:** Il codice non equivale ancora alla funzione collaudata. Il pannello Admin mostra 85 voci applicate, comprese le strutture Planner/Community previste: non si chiede più di rieseguire la migrazione. Restano anteprima privata e due account reali per ownership, salvataggio, nuova pubblicazione, ritiro, copia e revisioni. Soltanto quel collaudo può chiudere la voce.

---

### 79 · 120 · Collaudare Salva, riapri e correggi sul cloud — *chiesta da Marco il 12/8; migrazione verificata il 13/8*

**🟡 PARZIALE** · **🤝 Io + Marco**

**Prossimo passo:** Con la migrazione già applicata, provare con due account salvataggio, riapertura, conflitto fra schede, quote 3/50/250, recupero e PDF identico dopo riapertura.

**Confine completo:** Il prodotto è implementato nel codice e lo schema è applicato: documento versionato, snapshot tema, locale/cloud, recupero, revisioni, Apri/Rinomina/Duplica/Cestino/Ripristina e PDF identico dopo riapertura. Restano due account reali, conflitto fra due schede, quote 3/50/250 e recupero. Non dichiarare il collaudo completo prima di quelle prove.

---

### 80 · X10 · Decidere se esiste davvero il programma Immaginia Creators

**⛔ BLOCCATA** · **🤝 Marco + io**

**Prossimo passo:** Marco decide sì/no e budget. La pagina oggi non promette compensi. Il piano stimato storico è 14–18 mila euro, escluso sviluppo: non si riapre finché non esistono ricavi o un budget esplicito.

**Dove e tempo:** Decisione commerciale di Marco · 5 minuti, esecuzione futura

**Confine completo:** Marco decide sì/no e budget. La pagina oggi non promette compensi. Il piano stimato storico è 14–18 mila euro, escluso sviluppo: non si riapre finché non esistono ricavi o un budget esplicito.

---

### 81 · 121 · Collaudare font Unicode e preflight KDP sul runtime finale — *chiesta da Marco il 12/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Misurare su anteprima Vercel il pacchetto font da circa 52 MiB e il picco memoria Unicode/456; poi fare una prova di stampa. PDF/X e CMYK restano fuori dal confine attuale.

**Confine completo:** Core implementato: sette famiglie Noto TTF/OFL verificate coprono latino, greco, cirillico, arabo, cinese SC/TC, giapponese e coreano; fallback di stile controllato, font incorporati, preflight su pagine, trim/bleed, safe area, gutter, link e glifi. I font statici pesano circa 52 MiB; un PDF Unicode da 456 pagine ha toccato circa 476 MiB nel banco locale. Restano benchmark nell'anteprima Vercel e prova di stampa. PDF/X, CMYK e crocini restano futuri e non sono una promessa corrente.

---

### 82 · 122 · Chiudere i test automatici lunghi e Community autenticata — *chiesta da Marco il 12/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Dopo le migrazioni, eseguire E2E autenticato con due account e database; rendere permanente anche il confronto raster. Gli altri gate 91/456, Unicode, KDP, mobile, build e budget sono già verdi.

**Confine completo:** Ripetibili adesso: 91/456 pagine reali, export server, KDP senza link, Unicode, Planner salvato, mobile, accessibilità, build e budget. La suite Planner conta 193 prove e l'intera suite 2.769. Restano il confronto raster permanente nel gate e soprattutto l'E2E con database e due account reali per ownership, conflitto, pubblicazione, ritiro e copia dopo le migrazioni Admin.

---

### 83 · 123 · Completare calendario internazionale e fonti Pro — *chiesta da Marco il 12/8; ampliata con Google, calendari lunari, sport e feste locali*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Configurare e provare OAuth Google con due account, poi aggiungere selezione delle suddivisioni regionali e completare le etichette PDF; schema, paese, durata e festività sono già collegati.

**Confine completo:** Core consegnato nel codice: paese distinto dalla lingua, primo giorno visibile, durata libera 1–24 mesi, festività OpenHolidays versionate/personalizzate e filtro che non spaccia le feste regionali o comunali per nazionali. Il pannello Fonti calendario Pro collega Google Calendar in sola lettura con consenso separato, importa file .ics e feed ICS, offre privacy «titoli»/«solo occupato» e incorpora nel Planner soltanto uno snapshot senza token o URL segreti. Pro ha 5 fonti e 2 account Google; Ultra 20 fonti e 5 account. Gli eventi compaiono davvero su mese, settimana e giorno nell'anteprima e nel PDF. Confine onesto: il calendario lunare o sportivo entra se Google lo espone come vero calendario selezionabile oppure tramite un feed ICS; una semplice modalità visiva di Google non è una fonte sincronizzabile. Restano applicare v58, configurare l'OAuth Google, collaudare due account reali, aggiungere la selezione delle suddivisioni regionali e completare le etichette PDF in tutte le lingue.

---

### 84 · 125 · Community con ricerca, autori e moderazione — *chiesta da Marco il 12/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Collegare al client ricerca e paginazione già disponibili; aggiungere autore, attribuzione, preferiti, segnalazioni, moderazione Admin, licenza e audit.

**Confine completo:** Il backend sa paginare e cercare, ma il client mostra soltanto i primi 24 e perde l'autore. Servono query e filtri, caricamento successivo, profilo autore, attribuzione, descrizione e licenza d'uso, preferiti, segnalazione, moderazione Admin, ritiro e audit. Copiare deve restare uno snapshot indipendente e i contatori idempotenti. Consultare e copiare per uso personale resta Gratis; pubblicazione autore avanzata, collezioni e strumenti editoriali possono essere Pro; vendita e licenza commerciale non entrano senza regole legali.

---

### 85 · 126 · Import/export temi e riconciliazione offline — *chiesta da Marco il 12/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Esporre Importa/Esporta tema con anteprima, backup, migrazione di schema e scelta esplicita nei conflitti fra copia locale e cloud.

**Confine completo:** Le funzioni pure esistono ma non hanno interfaccia. Servono Esporta JSON, Importa con anteprima e conferma, backup prima di replace, migrazioni di schema, recupero delle voci sane, conflitti locale/cloud espliciti e scelta fra le due revisioni senza perdere la bozza. Il trasferimento manuale di un tema personale può restare Gratis; sync multi-dispositivo, cronologia e riconciliazione automatica sono capacità Pro.

---

### 86 · 127 · Far crescere il catalogo Planner senza perdere provenienza — *chiesto da Marco il 12/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Aggiungere gestione Admin/versionata, traduzioni, ricerca e nuove collezioni licenziate al catalogo built-in già funzionante.

**Confine completo:** Catalogo built-in consegnato: 4 planner, 4 tracker, 5 carte, 3 pattern e 4 temi premium con anteprime PDF vere, compatibilità profilo/formato, piano minimo e provenienza; le dieci famiglie storiche restano Gratis. Restano catalogo dinamico/Admin, revisioni pubblicate, ricerca più ricca, traduzioni editoriali e nuove collezioni con licenza verificata.

---

### 87 · X14 · Licenza di remix

**⛔ BLOCCATA** · **🌍 Marco + io**

**Prossimo passo:** Nel database non c'è nessun campo licenza sui progetti: la libertà di copiare ciò che è pubblico è scritta nell'identità del prodotto e non è ancora un dato. Serve la decisione di Marco su quale licenza, più una…

**Dove e tempo:** Decisione di Marco + legale · 1 minuto di decisione, poi lavoro mio

**Confine completo:** Nel database non c'è nessun campo licenza sui progetti: la libertà di copiare ciò che è pubblico è scritta nell'identità del prodotto e non è ancora un dato. Serve la decisione di Marco su quale licenza, più una validazione legale. Il codice viene dopo, ed è la parte facile.

---

### 88 · 128 · Chiudere livello commerciale e prodotto Planner futuro — *chiesta da Marco il 12/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Definire con Marco e un legale licenza commerciale e seller kit; soltanto dopo progettare nome, SKU, prezzi, checkout, SSO, sconto Pro e accesso Ultra del prodotto separato.

**Confine completo:** Già funzionanti nel codice: Pagina viva con URL/QR stabile, proposta AI con conferma, e ZIP Etsy dichiarato bozza. Non ancora consegnati: licenza commerciale e diritti sui file, listing/seller kit definitivo, varianti in serie, app Planner separata, nome/dominio, SKU, listino, checkout, SSO, percentuale di sconto Pro e accesso Ultra. Nessuna di queste condizioni va inventata nel codice. Il core deve restare condiviso, non un fork divergente. L'export account è autenticato e ricalcola firma/piano sul server; tuttavia la protezione premium non è DRM contro una quasi-copia ricostruita a mano, finché gli snapshot premium non restano opachi sul server.

---

### 89 · X15 · Controllo privacy e minori

**⛔ BLOCCATA** · **🌍 Marco + legale**

**Prossimo passo:** Nessun campo età, nessun trattamento differenziato. È una scelta legale prima che tecnica: sotto una certa età cambiano consensi, visibilità del profilo e trattamento dei dati.

**Dove e tempo:** Decisione legale di Marco · da valutare

**Confine completo:** Nessun campo età, nessun trattamento differenziato. È una scelta legale prima che tecnica: sotto una certa età cambiano consensi, visibilità del profilo e trattamento dei dati.

---

### 90 · 112 · Ritocco del ritratto, e gli effetti «cartone» — *proposta mia, dall'analisi di PaddleGAN chiesta da Marco il 12/8 · da studiare*

**🟡 PARZIALE** · **🌍 Io + esterno**

**Prossimo passo:** Prima di scegliere un motore, verificare uso commerciale di codice, singoli pesi e dati; se supera il controllo, progettare ritocco volto lato server e gli effetti come capacità interne.

**Confine completo:** Sono due ipotesi, non due modelli approvati. AnimeGANv2 (18 MB) e photo2cartoon (21 MB) sono abbastanza piccoli da meritare una prova tecnica nel browser, ma il peso dice soltanto che il download e' sostenibile: non concede diritti commerciali. La licenza Apache-2.0 di PaddleGAN copre il codice del framework, non automaticamente ogni checkpoint ne' i dati con cui e' stato addestrato. Prima di esportare o incorporare qualunque modello vanno verificati, modello per modello, licenza del codice, licenza del singolo peso, provenienza e condizioni dei dati, uso commerciale e obblighi di attribuzione; in assenza di una risposta chiara si prende soltanto l'idea. GFPGAN (293 MB) non entra nel browser e non diventa per questo una funzione Pro certa: un eventuale servizio server si valuta soltanto con un modello o fornitore commercialmente autorizzato, costo e tempi misurati, consenso esplicito, regione, conservazione e cancellazione dichiarate. Un volto e' un dato personale. Il confine di prodotto resta il restauro, non il cambio d'identita'.

---

### 91 · X16 · Generatore video e generatore suoni

**⛔ BLOCCATA** · **🤝 Marco + io**

**Prossimo passo:** Da valutare, e la valutazione è di Marco perché è una decisione di spesa: senza provider gratuiti seri, ogni generazione costa. ⚠️ Proposta di separazione (da confermare): Marco ha chiesto i suoni il 19/8 — «generatore…

**Dove e tempo:** Decisione di Marco · 2 minuti

**Confine completo:** ⛔ Da valutare, e la valutazione è di Marco perché è una decisione di spesa: senza provider gratuiti seri, ogni generazione costa. ⚠️ Proposta di separazione (da confermare): Marco ha chiesto i suoni il 19/8 — «generatore suoni» meriterebbe una voce propria, distinta dal video che è una spesa e una complessità maggiore. Separarle permetterebbe di costruire i suoni prima senza trascinarsi il video.

---

### 92 · 113 · Il pennello dice cosa vuole, non solo dove — *proposta mia, dall'analisi di MagicQuill chiesta da Marco il 12/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Trasformare la sola gomma in tre pennelli espliciti — aggiungi, togli, ricolora — con risultato modificabile, undo unico e nessun campo di testo obbligatorio.

**Confine completo:** Oggi la Gomma Magica e' muta: si pennella e si cancella, punto. L'idea e' che l'intenzione la dichiari lo strumento invece di un campo di testo — tre pennelli: aggiungi, togli, ricolora. ⚠️ Di MagicQuill si prende l'idea e nient'altro: e' CC BY-NC 4.0, letto nel file LICENSE e non nel README, e la regola 7 dice che da una CC-NC si prende solo ispirazione, mai codice ne' pesi. E comunque non entrerebbe: 25 GB di pesi e una GPU da 8 GB. Il confine: si costruisce sul motore che abbiamo gia' (src/lib/inpaint.ts), non si apre un modello nuovo. «Togli» e' il motore di oggi, «ricolora» e' una regolazione locale, e solo «aggiungi» aspetta la V2 dell'inpainting. ⚠️ E la V2 ha un problema che nessuno stava guardando: la roadmap la stima 2-3 giorni su MI-GAN onnx, ma la repo di MI-GAN ha l'ultimo commit a novembre 2024, nessuna release e nessun peso pubblicato, e su Hugging Face una versione ONNX non l'ho trovata. Il lavoro vero e' l'esportazione, e non e' stimato.

---

### 93 · X17 · Il webhook deve sentire anche i rimborsi e le contestazioni

**⛔ BLOCCATA** · **🤝 Marco + io**

**Prossimo passo:** Nel cruscotto Stripe, l'endpoint del nostro webhook va iscritto anche a charge.refunded e charge.dispute.created. Il codice che toglie il premio quando un pagamento torna indietro c'è ed è provato, ma Stripe quegli…

**Dove e tempo:** [Stripe Dashboard](https://dashboard.stripe.com/webhooks) · 2 minuti di Marco

**Confine completo:** Nel cruscotto Stripe, l'endpoint del nostro webhook va iscritto anche a charge.refunded e charge.dispute.created. Il codice che toglie il premio quando un pagamento torna indietro c'è ed è provato, ma Stripe quegli eventi non ce li manda finché nessuno glielo chiede.

---

### 94 · 114 · Il confronto prima e dopo, dentro l'operazione — *proposta mia, dall'analisi di filerobot-image-editor chiesta da Marco il 12/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Aggiungere un confronto prima/dopo trascinabile dentro le operazioni AI, accessibile da tastiera e gesto, senza duplicare il file né alterare l'undo.

**Confine completo:** Un cursore che scopre l'originale sotto il risultato, per rimozione sfondo, ingrandimento, gomma magica e filtri. Cercato nell'editor il 12/8: non c'era. ✅ Scritto su un ramo locale il 15/8, sul ramo claude/114-prima-dopo-main-1cd575 che parte da 1cd575c1 e porta 524ece03 piu' l'audit dello stesso giorno. Tutte e quattro le operazioni passano da un solo imbuto (conConfronto): cattura il «prima» un istante prima di toccare i pixel, revoca l'istantanea su ogni uscita — errore, corsa rifiutata, nessun risultato — e non accende nessuna tenda quando un «dopo» non esiste. Il livello e' solo DOM: non crea oggetti Fabric, non entra negli export e non produce passi di Annulla. ⚠️ Misurato in locale e senza browser: typecheck, lint, 3.436 prove unitarie, i18n e registro i18n, orfane e2e, gruppi di suite, prove tradotte, coerenza roadmap e audit di runtime, tutti verdi il 15/8 sul contenitore Linux. La prova in browser e2e/smoke-confronto.mjs non e' stata eseguita, e nemmeno build, budget o prove di rete. ⛔ Non integrata su main, non inviata, non pubblicata: nessun deploy, nessuna verifica in produzione. Prossimo passo: corsa in browser, poi integrazione coordinata — tre sessioni vive toccano gli stessi file (95 sull'editor, 125 sui dizionari, 44 su package.json e STATO.html). ⚠️ Non e' la voce 41: quella confronta due versioni salvate, questa vive dentro una singola operazione — e' il gesto che rende visibile il valore di una funzione AI nel momento esatto in cui finisce, che e' anche il momento in cui l'utente decide se fidarsi. Si fa in canvas, nessuna dipendenza nuova. ⚠️ Di filerobot si prende l'idea, non il codice: e' MIT ma gira su Konva e noi su Fabric.js — stessa situazione di vue-fabric-editor nel documento 05, si traducono i moduli. E il resto del suo elenco ce l'abbiamo gia': luminosita', contrasto, tinta, saturazione, nitidezza, sfocatura, vibranza, grana e vignettatura sono tutte nell'editor, misurate.

---

### 95 · X18 · Quanto sconto riceve chi usa un codice invito

**⛔ BLOCCATA** · **🤝 Marco + io**

**Prossimo passo:** Da decidere: percentuale, durata, tetto. Il codice dell'invito esiste; la politica economica no.

**Dove e tempo:** Decisione di Marco · 1 minuto

**Confine completo:** Da decidere: percentuale, durata, tetto. Il codice dell'invito esiste; la politica economica no.

---

### 96 · 115 · Una diapositiva-immagine torna modificabile — *proposta mia, dall'analisi di image-to-editable-ppt-skill chiesta da Marco il 12/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Prototipare un import deterministico: OCR→caselle di testo, geometria semplice→forme, resto→immagine dichiarata; misurare fedeltà e tempo prima di promettere PPTX completo.

**Confine completo:** ⚠️ C'e' un'asimmetria, e non era scritta da nessuna parte: con pptxgenjs esportiamo in PowerPoint, ma un PPTX o una diapositiva-immagine di qualcun altro non si importano. Chi arriva da un altro strumento porta i suoi file: e' la stessa leva per cui l'import PSD era stato definito «un differenziatore enorme» nel documento 05. La tassonomia da rubare e' la parte che oggi manca ai Livelli Magici: il testo leggibile torna casella di testo, la geometria semplice torna forma, e cio' che non si smonta resta un'immagine dichiarata invece di essere indovinata. ⛔ Il confine lo dettano gli autori stessi di quella skill: la ricostruzione a colpi di agente costa oltre dieci minuti a pagina, dieci pagine bruciano una quota di cinque ore, e loro scrivono di non usarla senza un bisogno forte. Qui si fa deterministico e istantaneo, come i Livelli Magici di oggi — e se una pagina non si smonta, lo si dice invece di inventarla.

---

### 97 · X19 · La collisione concorrente sul collegamento

**⛔ BLOCCATA** · **🤝 Marco + ramo Neon**

**Prossimo passo:** L'integrità è garantita dalla chiave primaria composta, l'esperienza no: che cosa vede una persona quando due linkAccount corrono insieme non è stato misurato. Serve un ramo di database su Neon per provarlo.

**Dove e tempo:** Ramo Neon di Marco · lavoro mio dopo il ramo

**Confine completo:** L'integrità è garantita dalla chiave primaria composta, l'esperienza no: che cosa vede una persona quando due linkAccount corrono insieme non è stato misurato. Serve un ramo di database su Neon per provarlo.

---

### 98 · 142 · Template professionali, community e contributori — *recuperata e riconciliata il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Questa voce è il programma completo dei template, della community e dei contributori: il testo integrale con obiettivo, fasi, modello dati, revisioni, tag, moderazione, idoneità a Contributore e SEO vive nel blocco…

**Confine completo:** Stato: 🟡 PARZIALE. Tipi: ✨ nuova implementazione · 🔧 miglioramento tecnico · 🎨 miglioramento grafico/UX. Questa voce è il programma completo dei template, della community e dei contributori: il testo integrale con obiettivo, fasi, modello dati, revisioni, tag, moderazione, idoneità a Contributore e SEO vive nel blocco «Template professionali, community e contributori di Immaginia» più in basso in questo file e resta la fonte di verità; questa riga lo riassume senza duplicarlo. Cosa esiste: editor esistente, primi template incorporati, base di tag e progetti. Cosa manca: modifica completa via editor, revisioni e pubblicazione sicura, tag strutturati, template pubblici derivati dai progetti degli utenti, moderazione, idoneità Contributore, pagine pubbliche e SEO. Confine: non costruire un secondo editor; ogni capacità si aggancia a quello esistente, e la bellezza e il piacere d uso dei modelli sono un requisito, non un di più. Criteri di accettazione: ogni punto del blocco integrale ha una prova; ecosistema creator con provenienza e attribuzione leggibili; nessuna regressione dell editor. Dipendenze/licenze: nessun asset o template di terzi importato senza verifica commerciale; grammatica e provenienza proprie; analytics dei modelli senza dati personali. Prove: i gate del blocco integrale e le suite editor esistenti. Collegamenti: #141 è la tappa di prodotto di questo programma; #125 ne condivide moderazione e attribuzione; #149 ne deriva le famiglie tramite Style/Remix; senza duplicare le funzioni già descritte in #136–#141.

---

### 99 · X20 · Calendario editoriale e social

**🔴 NON INIZIATA** · **🤝 Marco + io**

**Prossimo passo:** Calendario ed esportazione sono lavoro mio; la pubblicazione automatica no: richiede approvazioni delle piattaforme e, in alcuni casi, una società verificata.

**Dove e tempo:** Approvazioni piattaforme + eventualmente società verificata · da valutare

**Confine completo:** Calendario ed esportazione sono lavoro mio; la pubblicazione automatica no: richiede approvazioni delle piattaforme e, in alcuni casi, una società verificata.

---

### 100 · 144 · Sei difetti di navigazione e scrittura nell'editor — *recuperata e riconciliata il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Stato: 🟡 PARZIALE — difetto D consegnato il 17/8 (8333252a): le anteprime dei template gestiscono l'errore con ripiego onesto; restano A (categoria Blocchi), B (sottocategorie), C (cursore), E (correttore), F (tutti i…

**Confine completo:** Stato: 🟡 PARZIALE — difetto D consegnato il 17/8 (8333252a): le anteprime dei template gestiscono l'errore con ripiego onesto; restano A (categoria Blocchi), B (sottocategorie), C (cursore), E (correttore), F (tutti i formati). Tipi: 🐛 correzione bug · 🎨 miglioramento grafico/UX. A Blocchi di contenuto: tenerli in Elementi è una scelta esplicita nel sorgente; la soluzione è una categoria «Blocchi», non un trasloco cieco. B Persistenza sottocategorie: il componente è fuori da ogni condizione view e compare in coda a Forme, Frecce e altre viste; rendere esplicita l appartenenza alla vista e provarne presenza/assenza. C Cursore: difetto visivo confermato, causa non provata; testare testo normale/grassetto, font caricato e lazy, zoom 25/50/100/200%, ridimensionamento e riapertura, confrontando il caret Fabric con il grafema reale. D Anteprime template: gli asset esistono ma il pannello non gestisce onError; distinguere asset mancante, URL guasto e caricamento, con fallback dignitoso. E Correttore italiano: public/dict/it.txt non contiene «elettricista»; costruire un corpus di parole comuni e forme flesse da fonti compatibili, misurando precisione e falsi positivi, mantenendo «Aggiungi al dizionario». F Tutti i formati: introdurre all come vista, non come sesta copia dei dati, mantenendo le cinque categorie, formato personalizzato, tastiera, lettore di schermo, telefono e 36 lingue. Criteri di accettazione: prima controprove rosse per ogni difetto, poi correzione minima; nessuna eccezione per la sola parola «elettricista» e nessun placeholder che nasconda un URL rotto. Dipendenze/licenze: dizionario da fonti compatibili con l uso commerciale. Prove: sei controprove indipendenti. Collegamenti: #138 (libreria creativa) e #142 (template) per anteprime e categorie, senza duplicarne le funzioni.

---

### 101 · X21 · I minuti di GitHub Actions

**🟡 PARZIALE** · **🤝 Marco + io**

**Prossimo passo:** Rientrata il 10/8: il workflow Quality è attivo ma con solo workflow_dispatch (manuale) come trigger — nessuna corsa automatica dal 10/8, quindi nessun minuto consumato. L'allarme era reale al 3/8 (2.028 minuti su 2.000…

**Dove e tempo:** Nessuna azione di Marco ora · sorvegliato dal guard rail

**Confine completo:** ⚠️ Rientrata il 10/8: il workflow Quality è attivo ma con solo workflow_dispatch (manuale) come trigger — nessuna corsa automatica dal 10/8, quindi nessun minuto consumato. L'allarme era reale al 3/8 (2.028 minuti su 2.000 in tre giorni, ogni corsa ~25 minuti) e la soluzione è stata disabilitare i trigger automatici. Se qualcuno li riattivasse, l'allarme torna vivo: il guard rail della pubblicazione lo impedisce.

---

### 102 · 145 · Roadmap pubblica professionale, sintetica e riservata — *recuperata e riconciliata il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Stato: 🟡 PARZIALE, candidata locale non integrata né pubblicata. Tipi: 🐛 correzione bug · 🎨 miglioramento grafico/UX. Difetto reale: la pagina pubblica presenta ancora troppo diario tecnico e informazioni interne;…

**Confine completo:** Stato: 🟡 PARZIALE, candidata locale non integrata né pubblicata. Tipi: 🐛 correzione bug · 🎨 miglioramento grafico/UX. Difetto reale: la pagina pubblica presenta ancora troppo diario tecnico e informazioni interne; dichiarare «i dettagli restano privati» non basta se il resto espone riferimenti operativi. Tracciamento recuperato: il ramo pulito codex/139-roadmap-professionale contiene il commit 9dfa02617d44a783d0495dfd54a8cb615476d7c9 che tocca pagina, controllo di coerenza e prova browser; il numero del ramo è sbagliato perché 139 sono i dati visuali, e l etichetta provvisoria 142 di un vecchio inventario non è il numero canonico — questa voce 145 elimina l ambiguità. Soluzione: mantenere ROADMAP.md completo come registro interno e costruire la pagina pubblica da un modello curato con soli risultati, vantaggi per chi usa Immaginia, priorità comprensibili e prossimi traguardi; escludere per progettazione nomi e contatti, costi e limiti interni, fornitori, infrastruttura, percorsi, credenziali, procedure di rilascio, incidenti e istruzioni operative. Criteri di accettazione: scansione dell HTML renderizzato; controprove che inserendo dati riservati fittizi rendano rosso il gate; pagina accessibile su telefono e desktop; nessun collegamento dalla superficie pubblica al registro interno. Dipendenze/licenze: nessuna dipendenza nuova; integrazione su un ramo fresco dalla main. Prove: gate anti-fuga e prova browser. Confine: pubblicazione solo dopo audit e autorizzazione esplicita. Collegamenti: privacy e sicurezza condivise con #129 (Gallery) e #130.

---

### 103 · 146 · Salvataggio affidabile e comando manuale visibile «Salva ora» — *recuperata e riconciliata il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Cosa manca: non è visibile, su telefono non è utilizzabile e, quando la mutazione fallisce, la navbar mostra solo «Salvataggio non riuscito» senza pulsante Salva ora/Riprova; il messaggio ricorre e va trovata la causa,…

**Confine completo:** Stato: 🟡 PARZIALE — il 17/8 sera «Salva ora» e «Riprova» visibili nella navbar (f21eb68c), it/en veri e ripiego nelle altre 34 lingue; restano menu mobile, ora dell'ultimo salvataggio, copia offline e le cinque controprove di errore. Tipi: 🐛 correzione bug · ✨ nuova implementazione · 🎨 miglioramento grafico/UX. Cosa esiste: l editor autosalva e intercetta Ctrl/Cmd+S chiamando save(true), quindi una via manuale tecnica c è. Cosa manca: non è visibile, su telefono non è utilizzabile e, quando la mutazione fallisce, la navbar mostra solo «Salvataggio non riuscito» senza pulsante Salva ora/Riprova; il messaggio ricorre e va trovata la causa, non nascosta. Diagnosi: riprodurre conservando risposta e categoria dell errore — rete, sessione/autorizzazione, 409, payload troppo grande, immagine non serializzabile, limite server o 5xx — senza dati sensibili nei log; lo stato distingue sporco, in coda, in salvataggio, salvato, fallito e ambiguo, e un errore non diventa mai «Salvato» finché il server non conferma. Soluzione: un comando accessibile Salva ora in barra e menu mobile che in errore diventa Riprova e usa la coda unica dell autosalvataggio con flush, senza PATCH parallele; mostra l ora dell ultimo salvataggio confermato, impedisce doppi clic e offre «Scarica una copia del progetto completo» se il server non risponde. Criteri di accettazione: controprove per rete, 401, 409, 413 e 500; un clic una sola richiesta; il successo rimuove l errore; ricaricando torna il JSON confermato; il fallimento non perde undo, pagine, immagini o titolo; desktop, telefono, tastiera e 36 lingue. Dipendenze/licenze: nessuna dipendenza nuova. Prove: cinque controprove di errore più il percorso felice. Collegamenti: privacy dei log condivisa con #135; nessuna duplicazione del motore di salvataggio.

---

### 104 · 148 · Magic Start — dal foglio bianco a una prima proposta — *recuperata e riconciliata il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Cosa manca: un Magic Start che da poche scelte o da un prompt propone una prima composizione già bella e modificabile a livelli, non un placeholder rasterizzato.

**Confine completo:** Stato: 🟡 PARZIALE — prima tranche consegnata il 17/8 (400ba46b): magic-start.ts, dal prompt alla proposta a livelli veri, 7/7; restano l'ingresso nell'editor, le scelte grafiche e la prova in browser. Tipi: ✨ nuova implementazione · 🎨 miglioramento grafico/UX. Cosa esiste: l editor e i generatori sono presenti, ma l ingresso è un foglio bianco. Cosa manca: un Magic Start che da poche scelte o da un prompt propone una prima composizione già bella e modificabile a livelli, non un placeholder rasterizzato. Confine: ogni proposta deve nascere modificabile e piacevole; il piacere d uso è un requisito. Criteri di accettazione: dal prompt alla tela in un passo; livelli veri; nessuna anteprima che poi esce diversa; accessibile da tastiera, telefono e 36 lingue. Dipendenze/licenze: riusa i motori di generazione già collegati, con i loro tetti di spesa; nessuna dipendenza esterna nuova senza verifica commerciale. Prove: controprova che il risultato è a livelli e riapribile. Collegamenti: condivide l ingresso con #138 (libreria creativa unificata) e alimenta #142 (template) e #153 (AI canvas) senza duplicarne le funzioni.

---

### 105 · 149 · Style/Remix — stile riusabile e remix con provenienza — *recuperata e riconciliata il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Cosa manca: estrarre da un progetto una definizione di stile — colori, tipografia, spaziature, trattamento immagini — e applicarla o remixarla su altri progetti, con provenienza e attribuzione visibili.

**Confine completo:** Stato: 🟡 PARZIALE — prima tranche consegnata il 17/8 (cb00db57): stile-remix.ts, stile estratto e riapplicato in modo deterministico, catena di attribuzione e permessi separati, 7/7; restano l'interfaccia, le famiglie e la prova in browser. Tipi: ✨ nuova implementazione · 🎨 miglioramento grafico/UX. Cosa esiste: progetti e template, ma nessun modo di catturare uno stile e riusarlo. Cosa manca: estrarre da un progetto una definizione di stile — colori, tipografia, spaziature, trattamento immagini — e applicarla o remixarla su altri progetti, con provenienza e attribuzione visibili. Confine: condivisione e remix sono permessi separati e opt-in, non una sola spunta; nessun addestramento implicito. Criteri di accettazione: stile estratto e riapplicato in modo deterministico; catena di attribuzione conservata; licenza d uso comprensibile; privacy dei progetti privati intatta. Dipendenze/licenze: licenze a strati per privato, remix e marketing; confini delle dipendenze verificati. Prove: controprova che il remix conserva provenienza e non tocca i progetti privati. Collegamenti: #125 (Community) fornisce autori, moderazione e attribuzione; #142 (template) ne riceve le famiglie; ecosistema creator condiviso, senza duplicare le funzioni di #129 (Gallery).

---

### 106 · 150 · Memories — raccolte di ricordi private per impostazione — *recuperata e riconciliata il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Cosa manca: raccolte di Memories private per impostazione predefinita, con condivisione opt-in, e un analytics che misura senza dati personali.

**Confine completo:** Stato: 🟡 PARZIALE — prima tranche consegnata il 17/8 (c1788bb7): modello-raccolte.ts, raccolte private per costruzione e condivisione revocabile col token che muore, 5/5; restano la pagina, il database e l'analytics vero. Tipi: ✨ nuova implementazione · 🎨 miglioramento grafico/UX. Cosa esiste: progetti e immagini generate restano dell utente, ma non c è un contenitore di ricordi. Cosa manca: raccolte di Memories private per impostazione predefinita, con condivisione opt-in, e un analytics che misura senza dati personali. Confine: privata all origine; nessuna pubblicazione o addestramento senza consenso separato; PhotoBook resta la voce #136 e non si duplica il suo core né il suo renderer. Criteri di accettazione: creazione, ordinamento e ricerca delle raccolte; condivisione revocabile; nessun ricordo lascia la raccolta senza un sì esplicito. Dipendenze/licenze: riusa l archivio esistente; conservazione motivata come in #130. Prove: controprova che una raccolta nasce privata e che la condivisione è reversibile. Collegamenti: #136 (PhotoBook) trasforma i ricordi in un libro bello; #135 (rimozione e archivio) per privacy e cancellazione; senza duplicare le funzioni di #136–#141.

---

### 107 · 151 · Collaborative Book — un libro a più mani in tempo reale — *recuperata e riconciliata il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Cosa manca: un Collaborative Book con presenza, ruoli e permessi, e convergenza CRDT senza perdite su pagine, testo e immagini.

**Confine completo:** Stato: 🟡 PARZIALE — prima tranche consegnata il 17/8 (81504de4): libro-collaborativo.ts, convergenza a unione con ordine stabile e permessi respinti alla fonte, 5/5; restano il trasporto (voce 134), la presenza e la prova a due sessioni vere. Tipi: ✨ nuova implementazione · 🔧 miglioramento tecnico. Cosa esiste: documenti e revisioni sul cloud, ma senza modifica simultanea di un libro. Cosa manca: un Collaborative Book con presenza, ruoli e permessi, e convergenza CRDT senza perdite su pagine, testo e immagini. Confine: si appoggia al motore di collaborazione simultanea; non si costruisce un secondo trasporto. Criteri di accettazione: due sessioni sullo stesso libro convergono; permessi rispettati; riconnessione senza perdite; conflitti risolti in modo prevedibile; privacy e sicurezza dei contenuti. Dipendenze/licenze: confronto fra trasporto gestito e VPS su costi e affidabilità; confini delle dipendenze verificati. Prove: controprova di convergenza e di riconnessione. Collegamenti: #134 (collaborazione simultanea come Google Docs e Canva) è il motore condiviso; si integra con #136 (PhotoBook) e #150 (Memories) senza duplicarne le funzioni.

---

### 108 · 152 · Riflusso intelligente del formato — *recuperata e riconciliata il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Cosa manca: un riflusso intelligente che, cambiando formato o dimensione, ricolloca testo e blocchi rispettando gerarchia, zone ammesse, densità e limiti di testo, senza sovrapposizioni né testo tagliato.

**Confine completo:** Stato: 🟡 PARZIALE — prima tranche consegnata il 17/8 (3a460e1a): riflusso-formato.ts, testo rimestato e immagini ripakcate a griglia senza sovrapposizioni, undo unico, 7/7; restano l'aggancio al cambio formato dell'editor e le prove sui formati veri. Tipi: 🔧 miglioramento tecnico · 🎨 miglioramento grafico/UX. Cosa esiste: i formati e i preset ci sono, ma il cambio di formato non ridispone il contenuto. Cosa manca: un riflusso intelligente che, cambiando formato o dimensione, ricolloca testo e blocchi rispettando gerarchia, zone ammesse, densità e limiti di testo, senza sovrapposizioni né testo tagliato. Confine: deterministico e reversibile; nessuna rasterizzazione. Criteri di accettazione: i casi estremi — testo lungo, molte immagini, formati verticali e orizzontali — restano leggibili; undo unico; accessibile. Dipendenze/licenze: nessuna dipendenza nuova. Prove: controprove che riempiono i casi estremi e verificano l assenza di sovrapposizioni. Collegamenti: condivide la grammatica di zone e densità con #142 (template) e #141; senza duplicarne le funzioni.

---

### 109 · 153 · AI canvas — una tela che collabora alla composizione — *recuperata e riconciliata il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Cosa manca: un AI canvas dove l assistente propone, sistema e completa la composizione mantenendo livelli veri — titolo, sottotitolo, pulsante e logo non si cuociono nell immagine.

**Confine completo:** Stato: 🟡 PARZIALE — prima tranche consegnata il 17/8 (9d669d42): ai-canvas.ts, l'assistente propone a livelli veri, la persona conferma, undo unico e costo zero, 6/6; restano l'assistente in pagina e il confronto prima/dopo visivo. Tipi: ✨ nuova implementazione · 🎨 miglioramento grafico/UX. Cosa esiste: generazione AI di immagini e strumenti di editing separati. Cosa manca: un AI canvas dove l assistente propone, sistema e completa la composizione mantenendo livelli veri — titolo, sottotitolo, pulsante e logo non si cuociono nell immagine. Confine: l assistente propone, la persona conferma; bellezza e piacere d uso sono requisiti; nessuna anteprima che poi esce diversa. Criteri di accettazione: ogni suggerimento è modificabile e reversibile; confronto prima/dopo integrato; accessibile da tastiera e gesto; tetti di spesa rispettati. Dipendenze/licenze: riusa i motori già collegati con i loro costi; nessuna dipendenza nuova senza verifica commerciale. Prove: controprova che i livelli restano separati e che l undo è unico. Collegamenti: #114 (confronto prima e dopo) è il gesto condiviso; #148 (Magic Start) è l ingresso; #12 e #15 per hero a livelli; senza duplicarne le funzioni.

---

### 110 · 154 · Tabelle — *DIREZIONE da Marco 17/8: «yft-design: si prendono gli algoritmi, non i template cinesi». Licenze verificate prima di prendere.* — *recuperata e riconciliata il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Cosa manca: tabelle professionali con righe, colonne, intestazioni, unione celle, stili, allineamenti, Brand Kit e import da CSV/TSV, che restano dati modificabili nel progetto e non immagini.

**Confine completo:** Stato: 🟡 PARZIALE — prima tranche consegnata il 17/8 (e4a62f72): tables-modello.ts, colonne, righe, colspan/rowspan e CSV con virgolette, 7/7; restano l'oggetto tabella nell'editor, gli stili Brand Kit e l'accessibilità. Tipi: ✨ nuova implementazione · 🎨 miglioramento grafico/UX. Cosa esiste: i grafici sono passati a nove tipi e accettano dati testuali, ma non ci sono tabelle vere. Cosa manca: tabelle professionali con righe, colonne, intestazioni, unione celle, stili, allineamenti, Brand Kit e import da CSV/TSV, che restano dati modificabili nel progetto e non immagini. Confine: nessuna rasterizzazione; accessibilità come requisito. Criteri di accettazione: creazione e modifica dopo l inserimento; intestazioni annunciate al lettore di schermo; riapertura, undo ed export verificati; telefono e 36 lingue. Dipendenze/licenze: nessuna dipendenza nuova. Prove: controprove su modifica, accessibilità e riapertura. Collegamenti: #139 (dati visuali completi e modificabili) condivide il modello dati e l import CSV/TSV/JSON; complementare ai grafici senza duplicarne le funzioni.

---

### 111 · 155 · Strumenti — *DIREZIONE da Marco 17/8: «yft-design: si prendono gli algoritmi, non i template cinesi». Licenze verificate prima di prendere.* — *recuperata e riconciliata il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Cosa manca: griglie e guide, allineamenti e distribuzione intelligenti, blocchi e componenti riusabili, così la composizione è precisa e la bellezza è raggiungibile senza fatica.

**Confine completo:** Stato: 🟡 PARZIALE — prima tranche consegnata il 17/8 (0534ea29): griglie-guide.ts, guide con snap del bordo più vicino e componenti aggiornabili in un posto solo, 7/7; restano i comandi in pagina e la prova in browser. Tipi: ✨ nuova implementazione · 🔧 miglioramento tecnico. Cosa esiste: una libreria creativa in crescita, ma senza strumenti strutturali. Cosa manca: griglie e guide, allineamenti e distribuzione intelligenti, blocchi e componenti riusabili, così la composizione è precisa e la bellezza è raggiungibile senza fatica. Confine: ogni strumento resta modificabile e reversibile; il piacere d uso è un requisito. Criteri di accettazione: allineamenti e distribuzione deterministici; componenti aggiornabili in un posto solo; undo unico; accessibile. Dipendenze/licenze: nessuna dipendenza nuova; provenienza degli asset verificata. Prove: controprove su allineamento, distribuzione e aggiornamento dei componenti. Collegamenti: #138 (libreria creativa unificata e piacevole) è la casa di questi strumenti; si coordina con #152 (riflusso) e #142 (template) senza duplicarne le funzioni.

---

### 112 · 156 · Traduzione completa dell'immagine — *recuperata e riconciliata il 16/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Cosa manca: rilevare tutto il testo in un immagine, tradurlo conservando posizione, stile, colore e leggibilità, mostrando il testo originale e permettendo revisione; conservare nomi, numeri e negazioni.

**Confine completo:** Stato: 🟡 PARZIALE — prima tranche consegnata il 17/8 (8efc57b9): traduzione-immagine.ts, fedeltà di nomi/numeri/negazioni, adattamento della misura e ripiego all'originale, 7/7; restano il motore OCR/traduzione e la prova su immagini vere. Tipi: ✨ nuova implementazione · 🔧 miglioramento tecnico. Cosa esiste: OCR e resa del testo separati, ma nessuna traduzione integrale dell immagine. Cosa manca: rilevare tutto il testo in un immagine, tradurlo conservando posizione, stile, colore e leggibilità, mostrando il testo originale e permettendo revisione; conservare nomi, numeri e negazioni. Confine: se un passaggio fallisce si mostra l originale, mai una traduzione inventata; privacy dei contenuti rispettata. Criteri di accettazione: testo tradotto in caselle modificabili, non rasterizzato; nomi/numeri/negazioni conservati; copertura di più lingue; nessuna anteprima che poi esce diversa. Dipendenze/licenze: modello di traduzione con licenza commerciale verificata; confini delle dipendenze espliciti; costi a consumo con tetto. Prove: controprove su fedeltà, negazioni e ripiego all originale. Collegamenti: #107 (traduzione/ottimizzazione del prompt) condivide i principi di conservazione; #144-E (correttore) per la qualità linguistica; senza duplicarne le funzioni.

---

### 113 · 159 · Inserire un video in un progetto grafico — *chiesta da Marco il 16/8, superficie decisa il 17/8: la tela dell'editor grafico*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Prova a fuoco: smoke-video-editor-159.mjs, 11/11 — filmato VERO CC0 committato in e2e/materiali/, carica → oggetto sulla tela → dipinge il foglio → ferma dal pannello → il secondo avanza e resta → il documento salvato…

**Confine completo:** Parole di Marco: «Aggiungi la possibilità di inserire un video». Stato: 🟡 PARZIALE — prima tranche consegnata il 17/8 (ZCode), superficie decisa da Marco: la tela dell'EDITOR grafico (nello Studio Video esiste già dal 16/8: la timeline accetta video/* e crea clip kind: "video"). Cosa c'è adesso: fabric.Video (src/features/editor/utils/editor-video.ts), una fabric.Image il cui elemento è un <video> muto in loop. Si carica dalla barra Immagini E dal menu «Importa» (voce Video, aggiunta il 18/8 su richiesta di Marco: due porte, una intenzione — mp4 e webm, tetto SUO di 64 MB, stessa porta /api/upload con i tipi estesi); l'anteprima parte muta; il pannello proprietà la ferma e riaccende; videoTime viaggia nel documento e alla riapertura il video riprende dallo stesso secondo; il save-guard «un salvataggio non può cancellare un'immagine» protegge anche il video (stessa modalità di perdita); export fermo (PNG/PDF/PPTX): il fotogramma visibile, dichiarato nel pannello e qui. Prova a fuoco: smoke-video-editor-159.mjs, 11/11 — filmato VERO CC0 committato in e2e/materiali/, carica → oggetto sulla tela → dipinge il foglio → ferma dal pannello → il secondo avanza e resta → il documento salvato contiene il video → riapertura: c'è ancora, riparte, dipinge. Quattro difetti li ha trovati la prova, non i cancelli (getter copiato come valore, oggetto nato 0×0 per il <video> senza width/naturalWidth, cache di fabric sporca a ogni fotogramma, rAF fermo nelle schede in secondo piano). Il riduttore (18/8, richiesta di Marco): sopra i 64 MB il filmato viene RICOMPRESSO nel browser con lo stesso ffmpeg.wasm dell'export (max 1280 di larghezza, x264 veloce) e solo il file leggero attraversa la rete — provato: 1.102 kB → 511 kB; se anche ridotto sfora, l'errore onesto coi numeri veri. Cosa resta per chiuderla: l'export ANIMATO che porti il movimento (oggi esce il fermo immagine), il fotogramma di copertina scelto, i limiti per piano, la prova con un utente vero.

---

### 114 · 160 · Importare un audio — *perimetro DECISO da Marco il 17/8: «prima #160 (audio nell'editor), poi #159 (video)»*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Con «anche nell'editor» la voce resta autonoma.

**Confine completo:** L'audio entra nell'editor grafico. Con «anche nell'editor» la voce resta autonoma. Superficie nuova: nessun ingresso audio nell'editor grafico oggi.

---

### 115 · 162 · I numeri dei limiti AI, decisi — *decisi da Marco il 17/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Portare l'Ultra da 1.500 a 1.200 al mese ovunque sia scritto, costruire il tetto giornaliero che oggi non esiste (circa 5 Free, 25 Pro, nessuno per Ultra) e spostare l'anti-raffica dall'indirizzo di rete alla persona. In pubblico si dichiara solo il mese, scritto «fino a»; il numero giornaliero va nelle condizioni d'uso e nel messaggio del blocco, e il conto interno si tiene a crediti. Poi le quattro leve: messaggio del blocco che vende, ricarica una-tantum, primo muro sbloccabile una volta sola, rollover al 20%.

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione · 🔧 miglioramento tecnico. I numeri, approvati da Marco il 17/8 e non più da discutere: Free 40 al mese e circa 5 al giorno — il muro si incontra presto, ed è voluto; Pro 400 al mese e 25 al giorno, e il 25 è deciso da lui perché è la leva che porta a Ultra; Ultra 1.200 al mese e nessun tetto giornaliero, il tetto è solo mensile. In più un anti-raffica a 15 minuti, per utente e per piano. ⚠️ Il 1.200 è un numero che Marco ha ABBASSATO il 17/8, dopo la prima stesura di questa voce: diceva 1.500, ed è ancora 1.500 nel codice e su due superfici pubbliche. Quindi la voce non si chiude senza averlo cambiato in tutti i posti che lo scrivono, misurati il 17/8: aiMese: 1_500 in src/features/prezzi/listino.ts (riga 118, l'unico che conta davvero), i due commenti che ne derivano il costo nello stesso file (righe 97 e 340), la stessa derivazione in src/features/storage/capacita.ts, la riga di vendita «1.500 operazioni AI al mese: quasi quattro volte il Pro» in src/features/prezzi/prezzi.ts — che con 1.200 diventa tre volte, quindi non basta sostituire la cifra, cambia la frase — la riga dell'Ultra non acquistabile su /prezzi e il commento del cancello in scripts/check-roadmap-consistency.mjs. ⚠️ Il 17/8 non sono stati cambiati, ed è una scelta scritta: questa voce è una registrazione, mentre quei file sono il listino che alimenta la pagina pubblica dei prezzi e un cancello che la sorveglia; farli passare dentro un commit di documenti significherebbe cambiare il listino senza che nessuno lo veda nel messaggio. Si cambiano quando la voce si apre, in un commit che si chiama così. Cosa esiste oggi, misurato il 17/8: il tetto mensile c'è, ma non è più tutto giusto (aiMese = 40 / 400 / 1.500 in src/features/prezzi/listino.ts): Free e Pro sono i numeri decisi, l'Ultra è rimasto al numero vecchio e va portato a 1.200; il tetto giornaliero non esiste, in nessun piano, e QuotePiano in src/lib/server/limiti-piani.ts non ha un campo per contenerlo; l'anti-raffica esiste ma è 8 ogni 15 minuti per indirizzo di rete (ai:${scope}:${ip} in src/app/api/[[...route]]/ai.ts, finestra da RITMO_GENERAZIONE in src/lib/image-prompt.ts), quindi due persone dietro la stessa rete si rubano la finestra a vicenda e una sola persona con due reti ne ha due. Cosa manca: il campo giornaliero nelle quote e nelle sovrascritture dell'Admin; il conteggio per giorno accanto a quello per mese; l'anti-raffica agganciata all'utente invece che all'indirizzo, con il numero che cambia per piano. ⚠️ Il verso per-piano dell'anti-raffica è già stato lasciato aperto dalla voce #96: ci si collega, non si riapre quella voce. In pubblico si dichiara SOLO il mese *(Marco, 17/8: «anche noi pubblichiamo solo i limiti mensili»)*. I tetti giornalieri restano interni: servono contro lo spam, non sono un argomento di vendita, e metterli in vetrina fa sembrare piccolo un piano che piccolo non è. Quindi sulle superfici pubbliche — roadmap, prezzi, confronto — si scrive fino a 40 / 400 / 1.200 al mese e nient'altro; e si scrive «fino a», non «hai», perché è un tetto, non una dotazione che qualcuno ti deve. La riga della roadmap pubblica è già stata riscritta così il 17/8 (src/app/(marketing)/roadmap/page.tsx), titolo compreso: diceva «al giorno» e adesso dice «ogni mese». ⚠️ MA un limite che non è scritto da nessuna parte è un limite occulto, e questo va coperto — non è una riserva sulla decisione di Marco, è il modo di eseguirla senza lasciare un fianco. In Europa una clausola che l'utente non ha potuto conoscere prima è attaccabile, e prima ancora della legge c'è il fatto concreto: un Pro che sbatte contro il muro al venticinquesimo tentativo senza sapere che esiste un muro non scrive un ticket, scrive una recensione. Le tre righe, e sono un criterio di chiusura di questa voce: (1) il numero giornaliero non è un titolo della roadmap pubblica né una riga del listino — corretto, ed è ciò che Marco ha deciso; (2) ma è scritto nelle condizioni d'uso e nelle FAQ, col numero, dichiarato per quello che è — un limite di sicurezza contro gli abusi, non una quota commerciale; (3) e il messaggio del blocco, quando scatta, lo dice in chiaro: quant'è il limite, perché esiste, quando si sblocca. Le tre cose insieme sono il confine fra «non lo pubblicizziamo» e «non te lo diciamo»: la prima è una scelta di vendita legittima, la seconda è un contenzioso. Il testo delle condizioni d'uso passa dalla #130, che è dove vive il patto legale, e non se ne apre un secondo. Si contano CREDITI, non generazioni *(deciso il 17/8)*. Oggi «40, 400, 1.200» significa «40, 400, 1.200 immagini», e finché l'unica cosa che si genera è un'immagine la bugia non si vede. Il giorno del video si vede tutta: una generazione video costa dalle 10 alle 20 volte un'immagine, quindi o si rimangia il numero pubblicato — che è il modo più veloce di perdere la fiducia di chi ha appena pagato — oppure si regala capacità che costa denaro vero. La forma decisa: dentro si conta a peso per funzione (crediti — un'immagine ne pesa uno, una generazione video pesa quello che costa, e il peso è dichiarato in un posto solo), fuori si dichiara un numero di immagini «fino a», che è la moneta che il cliente capisce. Non è furbizia: è esattamente ciò che fa Canva, ed è l'unico modo di aggiungere funzioni costose senza rimangiarsi un numero già promesso. ⚠️ Il conto in crediti va costruito adesso, non il giorno del video, perché convertire all'indietro dei contatori già pieni di «generazioni» significa decidere retroattivamente quanto valeva ciò che la gente ha già consumato. Rifiutati da Marco il 17/8, col motivo, perché fra sei mesi si deve poter sapere perché NON si sono fatti: i limiti settimanali sono rifiutati — una terza finestra fra il giorno e il mese non cambia il comportamento di nessuno e aggiunge un numero da spiegare in tre posti (il pannello, la fattura e il messaggio di blocco); la finestra da 5 ore è rifiutata — è un limite pensato per difendersi da un abuso che oggi non abbiamo misurato, mentre l'anti-raffica a 15 minuti copre già la raffica e il tetto giornaliero copre già la giornata. La finestra da 5 ore si riapre quando i dati mostreranno un abuso che sfugge a quei due, non prima. Le quattro leve commerciali, che fanno parte della voce e non sono un contorno: (1) il messaggio del blocco vende — dice quanto manca, quando si ricarica e cosa costerebbe non aspettare, perché un muro muto fa solo andare via; (2) ricarica una-tantum: si comprano 50 generazioni senza cambiare piano, per chi ha una scadenza e non un abbonamento; (3) il primo muro si sblocca gratis una volta sola — chi lo prova capisce cosa perde, e il regalo si dà quando insegna qualcosa; (4) rollover limitato: al massimo il 20% del non usato passa al mese dopo, e solo sui piani a pagamento — il non usato che scade è una promessa rotta, il rollover infinito è un regalo che non finisce mai. Criteri di accettazione: i sei numeri sono in un posto solo e ogni superficie li deriva, pagina di confronto compresa; il tetto giornaliero blocca davvero al 5° e al 25° tentativo del giorno e si libera a mezzanotte dichiarata; l'Ultra non incontra nessun tetto giornaliero; l'anti-raffica conta la persona, e due persone sulla stessa rete non si tolgono la finestra; il messaggio del blocco porta le quattro informazioni della leva 1; il rollover non supera mai il 20% e non tocca il piano Free. E i sei criteri che nascono dalle decisioni del pomeriggio del 17/8: l'Ultra dice 1.200 su ogni superficie e la stringa «1.500» non sopravvive in nessun file che parli di operazioni AI; nessuna superficie pubblica mostra un numero giornaliero; ogni superficie pubblica scrive «fino a» e mai «hai»; le condizioni d'uso contengono il numero giornaliero, chiamato limite di sicurezza contro gli abusi; il messaggio del blocco dice quant'è, perché esiste e quando si sblocca — e queste tre informazioni si leggono davvero, non si contano gli elementi; il contatore interno è a crediti, con il peso di ogni funzione dichiarato in un posto solo, mentre la superficie pubblica continua a parlare di immagini. Dipendenze/licenze: nessuna dipendenza nuova; la ricarica una-tantum passa da Stripe, quindi non si accende prima degli otto prezzi. Prove: unitarie sul conteggio giornaliero, sul rollover al 20% e sulla conversione crediti→immagini dichiarata; una controprova in browser che incontra il muro e legge le quattro informazioni nel messaggio — non l'esistenza del messaggio; e un cancello che cerca i numeri giornalieri sulle pagine pubbliche e diventa rosso se ricompaiono, perché quella riga è già stata scritta una volta e riscritta il giorno dopo: ciò che è successo una volta ricapita. Collegamenti: #133 (limiti governati dall'Admin) è la pagina che li mostrerà e li cambierà senza deploy; #96 ha già spento la bugia «8 al minuto» e ha lasciato aperto il verso per-piano; #161 decide chi può alzare questi numeri per una singola persona; #100, #101 e #102 sono i prezzi a cui la leva 2 si appoggia.

---

### 116 · 161 · Chi può regalare quota AI, e chi no — *decisa da Marco il 17/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Separare nel server i due poteri: l'admin frena o sospende, solo il superuser aumenta la quota oltre il piano pagato. Il pulsante vietato si mostra disabilitato con la spiegazione, e ogni regalo entra nel registro della voce 133 con chi, quando, quanto e perche'.

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: 🔧 miglioramento tecnico · 🎨 miglioramento grafico/UX. La decisione, in una riga: regalare quota costa soldi veri all'azienda, quindi non è un potere amministrativo ma un potere di spesa — e i due si separano. Chi può cosa, deciso: *frenare o sospendere* i consumi di un utente lo può fare un admin, perché frenare non costa niente e serve subito quando qualcuno abusa; *aumentare la quota oltre il piano pagato* — cioè regalare — lo può fare soltanto il superuser, perché ogni unità regalata è una spesa che arriva a Marco. Cosa esiste oggi, misurato il 17/8: le quote per piano stanno in src/features/prezzi/listino.ts (aiMese = 40 / 400 / 1.500) e le sovrascritture dell'Admin in src/lib/server/limiti-piani.ts, che le salva nel registro delle impostazioni con versione, autore e istante. Ma quella sovrascrittura è per piano, non per persona, e non distingue chi frena da chi regala: chi apre la pagina dei limiti può alzare un numero e basta. La guardia che apre il pannello è allowAdminRead e quella riservata al capo è allowAdminSuper (src/lib/server/admin-auth.ts), quindi il verso da usare esiste già. Cosa manca: (a) la separazione dei due poteri nella guardia del server, non nell'interfaccia — un admin che chiama la rotta a mano deve prendere un rifiuto, perché un potere che vive solo dentro un pulsante non è un potere; (b) il regalo al singolo utente, che oggi non esiste in nessuna forma; (c) il registro del regalo con chi, quando, quanto e perché, agganciato al registro effettivo consegnato dalla voce #133 invece di aprirne un secondo. Il confine da non fingere completato: il pulsante che un admin non può usare si mostra disabilitato con la spiegazione accanto, non nascosto — un potere invisibile insegna che il pannello è incompleto, un potere spiegato insegna com'è fatta la casa; e il perché del regalo è obbligatorio, perché un regalo senza motivo scritto è denaro che esce senza nome. Criteri di accettazione: un admin vede il pulsante del regalo disabilitato e ne legge il motivo; il superuser regala e la quota di quella persona cambia davvero; la rotta rifiuta l'admin anche saltando l'interfaccia, con il codice vero dal server e non con un messaggio dipinto dal client; il registro conserva chi, quando, quanto e perché, e non si riscrive; frenare e sospendere restano possibili all'admin e finiscono nello stesso registro. Dipendenze/licenze: nessuna dipendenza nuova; riusa admin-auth.ts e il registro della #133. Prove: controprova in browser sui tre esiti — l'admin frena e riesce, l'admin regala e viene respinto, il superuser regala e la quota cambia — più una prova che colpisce la rotta senza passare dal pannello, perché è lì che si vede se la guardia è vera. Collegamenti: #133 (limiti governati dall'Admin e registro effettivo, già fusa) è la casa di questa regola e non se ne apre un'altra; #157 (nel pannello entrano admin e superuser) è la scala d'accesso su cui questa si appoggia; #162 decide i numeri che si regalano; #163 estende la stessa separazione dei poteri a tutti i ruoli.

---

### 117 · 163 · La scala dei ruoli, e la moderazione dei contenuti pubblici — *decisa da Marco il 17/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Aggiungere revisore e moderatore ai tre ruoli di oggi, scrivendo per ognuno anche cio' che NON puo' fare, e costruire coda delle segnalazioni, motivazione scritta, appello a una persona diversa e registro non riscrivibile. La notte e' decisa: si risponde la mattina e lo si dichiara, poi un sistema automatico propone e una persona decide, motiva e risponde ai ricorsi.

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione · 🔧 miglioramento tecnico. Parole di Marco, 17/8: «*per ora Admin sarò solo io, Gloria ed Eva, poi aggiungeremo dei ruoli, come revisore, moderatore e altri che devi studiare, perché dobbiamo seguire i social e vedere se la gente pubblica oscenità, o qualcosa che va contro le nostre regole*». Cosa esiste oggi, misurato il 17/8: i ruoli sono tre — user, admin, superuser — e la regola vive in un posto solo (src/lib/server/admin-auth.ts); nessuno dei tre è fatto per moderare, quindi oggi chi guarda un contenuto segnalato è la stessa persona che vede le email di tutti e il contenuto di qualunque progetto. La scala decisa, dal meno al più potente, e per ognuno anche ciò che NON può fare — perché è la metà che conta: utente — può pubblicare, segnalare un contenuto altrui, chiedere la revisione di una decisione che lo riguarda; non può vedere le segnalazioni degli altri né sapere chi lo ha segnalato. revisore — vede la coda dei contenuti segnalati e propone un esito (lascia, nascondi, rimuovi), sempre con la motivazione scritta; non può eseguire nulla da solo, non vede l'email né i dati di fatturazione dell'autore, non chiude un appello. moderatore — esegue le azioni sui contenuti (nascondi, rimuovi, limita la visibilità, sospende un profilo a tempo), decide gli appelli di primo grado, e ogni sua azione nasce con la motivazione scritta; non può toccare piani, quote, rimborsi o prezzi, non può cancellare o riscrivere il registro delle decisioni, e non può moderare un contenuto proprio o di un profilo a cui è legato. admin — governa il prodotto e l'assistenza, frena o sospende i consumi (vedi #161), vede il pannello e i suoi dati; non può regalare quota oltre il piano pagato, non può darsi il grado di capo (claim-superuser è già chiusa dalla #157), non può cancellare le prove della moderazione. superuser — assegna i ruoli, regala quota, decide le eccezioni; non può far sparire una decisione dal registro: può aggiungere una riga che la ribalta, e la riga vecchia resta. Il principio, e non è una frase: separazione dei poteri — chi modera i contenuti non deve poter toccare i soldi, e chi tocca i soldi non deve poter cancellare le prove della moderazione. Un registro che chi comanda può riscrivere non è un registro: è un promemoria. La parte di legge, che in Europa non è opzionale (regolamento sui servizi digitali, DSA): (a) *segnalazione e azione* — un modo visibile per segnalare un contenuto, con conferma di ricezione e un esito; (b) *motivazione scritta* alla persona colpita — che cosa è stato tolto, in base a quale regola, chi lo ha deciso e come si contesta; (c) *diritto di appello* interno, gratuito, con un revisore diverso da chi ha deciso la prima volta; (d) un registro delle decisioni che non si può riscrivere, con l'istante, l'autore, la regola applicata e l'esito. Il confine da non fingere completato: i ruoli non si accendono senza la coda, la motivazione e l'appello — un moderatore senza appello è solo un potere in più; e nessuna azione di moderazione esiste se non lascia una riga nel registro. Criteri di accettazione: i cinque ruoli esistono nel codice in un posto solo; un revisore che tenta un'azione da moderatore prende un rifiuto dal server; un moderatore che tenta di cambiare un piano prende un rifiuto dal server; una rimozione produce la motivazione all'autore e la riga nel registro; l'appello arriva a una persona diversa; nessun ruolo, superuser compreso, riesce a cancellare una riga del registro; e per le due fasi decise il 17/8: il tempo di reazione notturno è scritto dove l'utente lo legge prima di segnalare, non nella risposta che arriva il giorno dopo; il registro tiene chi ha proposto e chi ha deciso in due campi distinti fin da subito, anche quando il proponente è una persona; e quando la fase 2 esisterà, una proposta automatica non produce nessun effetto finché una persona non la conferma. Dipendenze/licenze: nessuna dipendenza nuova; il testo delle regole e delle motivazioni va rivisto da un legale italiano insieme alla #130. Prove: controprova per ogni coppia ruolo/azione, comprese quelle negative (chi non può, non può) e chiamando le rotte senza passare dal pannello; una prova che il registro rifiuta la cancellazione; e una prova che una proposta non confermata lascia il contenuto visibile — cioè che l'automatico non esegue — perché è l'unica asserzione che distingue «propone» da «decide». ⚠️ La moderazione di notte: DECISA da Marco il 17/8 *(la domanda era «chi risponde alle 3 di notte quando qualcuno pubblica materiale illegale?», e la risposta adesso c'è).* Parole di Marco: «*Al momento rispondiamo la mattina, poi mettiamo un'AI che fa il nostro lavoro*». Sono due fasi, e vanno costruite tutte e due come sono state decise. Fase 1 — si risponde la mattina, e lo si DICHIARA. Non c'è turno di notte, non c'è reperibilità, la coda delle segnalazioni non sveglia nessuno: per un'azienda di tre persone è una scelta legittima, e diventa un difetto solo nel momento in cui la si lascia indovinare. Quindi il tempo di reazione notturno si scrive dove l'utente lo legge prima di segnalare — modulo di segnalazione, conferma di ricezione, condizioni d'uso — invece di essere promesso a voce e mancato. ⚠️ Il contenuto manifestamente illegale resta l'eccezione che non può aspettare il mattino: per quello serve almeno un recapito che arrivi davvero a una persona, e quale sia va deciso prima del primo caso, non durante. Fase 2 — un sistema automatico che PROPONE. Guarda la coda, classifica, propone l'esito e la motivazione, e fa il lavoro noioso di smistamento che oggi occupa la mattina di tre persone. Il vincolo, e non è negoziabile: l'automatico propone, non decide. La motivazione scritta resta, il ricorso resta, e una persona resta responsabile della decisione finale, col suo nome nel registro accanto a quello della proposta. ⚠️ È qui che si perde una causa: una cosa automatica che decide da sola, esegue, archivia e non ammette appello è precisamente ciò che il regolamento europeo sui servizi digitali non permette — l'uso di strumenti automatici va dichiarato e il ricorso deve arrivare a un essere umano. E la ragione pratica vale anche senza la legge: un filtro che sbaglia da solo cancella alle 3 di notte il lavoro di un cliente pagante, e la mattina non c'è una decisione da spiegare, c'è solo un danno da rimediare. Costruire la fase 1 con la coda e il registro giusti significa che la fase 2 si aggiunge come un proponente in più, senza riscrivere niente: se invece la fase 1 nasce senza il campo «chi ha proposto» distinto da «chi ha deciso», la fase 2 obbliga a rifarla. Collegamenti: #130 (patto legale e poteri sulle generazioni AI) ha già la ricerca primaria su DSA e servizi digitali e la scala da rifiuto a sospensione: la parte legale di questa voce si appoggia lì e non la riscrive; #157 ha già chiuso claim-superuser al solo superuser; #161 è la separazione contenuti/soldi applicata alla quota; #125 e #164 sono le superfici pubbliche che questa scala deve moderare.

---

### 118 · 164 · Dal progetto al template, dal template alla comunità — *decisa da Marco il 17/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Costruire le tre porte — progetto, template, comunita' — con consenso separato, approvazione nostra e ritiro che non tocca le copie altrui. La visibilita' e' decisa: proposto, poi approvato e visibile a Pro e Ultra, poi eventualmente reso libero per tutti dal solo superuser, con ogni passaggio registrato e sempre reversibile.

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione · 🎨 miglioramento grafico/UX. Parole di Marco, 17/8: «*dobbiamo decidere se un progetto (se il progetto diventa template) può essere dato alla comunity, una volta dato alla comunity se questo template sarà free o solo per gli utenti pro e ultra*». Le tre porte, in fila, e ognuna con chi decide, chi approva e come si torna indietro: (1) progetto → template. Decide l'autore, non serve approvazione: è una trasformazione privata, il template nasce nella sua libreria e nessun altro lo vede. Si torna indietro cancellando il template, e il progetto non si tocca. (2) template → candidato per la comunità. Decide l'autore, con un consenso separato — non una casella già spuntata dentro il salvataggio: chi regala un lavoro alla comunità deve saperlo nel momento in cui lo fa. Si torna indietro ritirando la candidatura finché nessuno l'ha ancora approvata. (3) candidato → pubblicato nella comunità. Approva noi, cioè revisore e moderatore della #163, su qualità e regole. Si torna indietro con il ritiro: il template sparisce dal catalogo, e chi lo aveva già usato tiene la propria copia — perché copiare è già oggi uno snapshot indipendente (vedi #125), e un progetto altrui non si smonta a distanza. ⚠️ Ogni porta lascia una riga nel registro: chi, quando, quale versione. LA VISIBILITÀ È DECISA — Marco, 17/8. Parole sue: «*di default devono essere approvati, se li approviamo passano a pro e ultra, poi posso metterli free*». Sono tre stati in fila, e non se ne salta nessuno: (1) proposto — l'autore ha candidato il modello e non lo vede nessun altro; (2) approvato — l'abbiamo guardato e accettato, ed entra nel catalogo di Pro e Ultra: è lo stato normale di un modello della comunità, quindi «riservato a Pro e Ultra» è il comportamento di partenza, non l'eccezione; (3) reso libero per tutti — una decisione separata, del superuser, presa modello per modello sui migliori. ⚠️ Il terzo stato non è un effetto collaterale del secondo: sono due gesti distinti, con due autori distinti e due momenti distinti — chi approva non regala. Ogni passaggio si registra con chi, quando e perché, e la visibilità si può sempre riportare indietro: da libero per tutti a Pro/Ultra, da approvato a proposto, perché un modello che si scopre difettoso dopo va potuto fermare senza doverlo cancellare. ⚠️ Questa decisione ribalta il consiglio del lavoro che sta scritto qui sotto (Strada B, tutto libero per tutti): Marco ha scelto l'opposto, ed è una scelta sua e commerciale. Le due strade restano scritte perché fra sei mesi si deve poter leggere che cosa era stato proposto e che cosa è stato deciso — non perché la cosa sia ancora aperta. IL COSTO DI QUESTA SCELTA, scritto adesso come condizione e non fra sei mesi come lamentela: ogni modello passa da una persona. Oggi siete tre e le proposte saranno poche a settimana: funziona, ed è anche il modo migliore di partire, perché le prime cento decisioni insegnano quali sono le regole vere. A cento proposte al giorno non funziona più, e il rimedio non è togliere l'approvazione — è avere già pronto il ruolo revisore della #163, che è esattamente il ruolo fatto per smaltire una coda senza avere i poteri di un moderatore. Quindi due condizioni operative: la porta 3 non si accende senza la coda e il ruolo revisore della #163, e il numero di proposte in attesa si misura dal primo giorno — è l'unico numero che dice *quando* la persona non basta più, e lo dice prima che la coda diventi un mese di arretrato. Le due strade che erano state studiate, e i loro costi: Strada A, decide l'autore (libero per tutti oppure riservato a Pro/Ultra, lo sceglie chi lo regala). *Pro:* è il suo lavoro, ed è la strada che porta più autori; permette un giorno di riconoscere qualcosa a chi produce i template migliori. *Contro:* il catalogo diventa una macchia di leopardo — chi cerca non capisce perché due template simili abbiano regole diverse — e la promessa «gratis» della pagina pubblica si sgretola una casella per volta. Strada B, decidiamo noi (una regola sola per tutto il catalogo). *Pro:* una frase sola da scrivere sulla pagina dei prezzi, nessuna sorpresa per chi cerca, e il catalogo resta un motivo per iscriversi invece che un negozio. *Contro:* l'autore non guadagna niente dal regalare, e senza un ritorno la comunità cresce più piano. Quale consiglia il lavoro: la Strada B con una riserva, cioè tutti i template della comunità liberi per tutti, e ciò che si riserva a Pro/Ultra sono gli strumenti attorno — pubblicare come autore con la propria scheda, le collezioni, le statistiche, l'export in massa. Il motivo è coerente con quello che la #125 ha già scritto («consultare e copiare per uso personale resta Gratis; pubblicazione autore avanzata, collezioni e strumenti editoriali possono essere Pro») e con la regola 17 di CLAUDE.md: si sceglie per l'utente. ⚠️ Marco ha deciso diversamente il 17/8 — approvato significa Pro e Ultra, e il libero per tutti è un secondo gesto — e la decisione presa vince sul consiglio scritto: il consiglio serviva a farla prendere con i costi davanti, e ha fatto il suo lavoro. Il caso brutto, che va deciso prima e non dopo: un template diventa popolare e poi si scopre che contiene materiale di terzi. Cosa succede a chi lo ha già usato: (a) il template esce dal catalogo subito e non si può più copiare; (b) chi lo ha già copiato tiene il proprio progetto — è una copia indipendente, e cancellare a distanza il lavoro di persone che non hanno fatto niente di male è peggio del difetto; (c) chi lo ha copiato riceve un avviso con il motivo e l'indicazione di che cosa deve sostituire se lo ha pubblicato o stampato; (d) se il materiale è illecito e non solo di terzi, la rimozione arriva anche alle copie, e questo va scritto nelle condizioni prima, non deciso il giorno in cui serve; (e) l'autore che l'ha caricato risponde secondo la scala della #163, e il registro conserva la catena. ⚠️ Senza (b) e (c) decisi in anticipo, il primo caso vero si risolve nel panico e nel modo peggiore per i clienti. Criteri di accettazione: le tre porte esistono e sono distinte nell'interfaccia; il consenso della porta 2 è separato e revocabile; il ritiro funziona e non tocca le copie altrui; i tre stati esistono e sono distinti — un modello approvato è visibile a Pro e Ultra e invisibile a un account gratuito finché qualcuno non lo rende libero, e la prova guarda che cosa vede l'account gratuito, non che cosa dice il campo; il passaggio a «libero per tutti» rifiuta un admin e riesce solo al superuser, dal server e non dall'interfaccia; ogni visibilità si riporta indietro e il catalogo lo riflette subito; il caso brutto ha una procedura eseguibile, non un paragrafo; ogni passaggio lascia una riga nel registro con chi, quando e perché. Dipendenze/licenze: nessuna dipendenza nuova; la licenza d'uso dei template della comunità va scritta con la #130 e con la licenza della Gallery della #129. Prove: controprova in browser sull'intero percorso con due account — l'autore candida, il moderatore approva, un secondo utente copia, il moderatore ritira, e la copia del secondo utente è ancora lì. Collegamenti: #125 (Community con ricerca, autori e moderazione) è la superficie dove queste porte si vedono, e ha già deciso che copiare resta uno snapshot indipendente; #129 è il percorso Privata→Candidata→Pubblicata già progettato per le immagini, e la porta 3 riusa quegli stati invece di inventarne altri; #141 e #142 riguardano la massa e la qualità del catalogo, non le sue porte; #163 fornisce i ruoli che approvano e ritirano.

---

### 119 · 165 · Superare Canva sull'audio — taglio in mezzo, trascinamento preciso, più tracce — *voce nuova voluta da Marco il 17/8: «il punto interrogativo si toglie, è deciso»*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Stato: 🔴 NON INIZIATA, e ⛔ NON SI APRE prima che la #160 sia chiusa E pubblicata. Tipi: ✨ nuova implementazione · 🎨 miglioramento grafico/UX. Perché esiste: le recensioni del 2026 dicono che l'audio è il punto DEBOLE…

**Confine completo:** Stato: 🔴 NON INIZIATA, e ⛔ NON SI APRE prima che la #160 sia chiusa E pubblicata. Tipi: ✨ nuova implementazione · 🎨 miglioramento grafico/UX. Perché esiste: le recensioni del 2026 dicono che l'audio è il punto DEBOLE di Canva — «per un vero controllo della timeline usa CapCut o DaVinci» — e le tre cose che gli mancano sono esattamente le tre che renderebbero Immaginia migliore: (1) tagliare l'audio IN MEZZO (split), che Canva non fa; (2) trascinare l'audio sulla corsia con precisione — nelle presentazioni Canva non ha nemmeno la corsia; (3) più di una traccia fuori dai video — voce sopra musica in una presentazione: Canva ne dà una sola. Il vincolo scritto nella voce: una funzione da fenomeno sopra un audio che sparisce quando chiudi la pagina non è un sorpasso, è una casa senza fondamenta — prima la #160 chiusa e pubblicata, poi questa. Criteri di accettazione: da decidersi all'apertura, con il modello a più tracce della #160 già in produzione come base. Dipendenze/licenze: nessuna nuova; il modello features/durata/audio.ts nasce lista apposta per questo. Prove: alla porta. Collegamenti: #160 è il prerequisito; #91 (timeline a più tracce) è la strada che questa completa; #141 (presentazioni) e #4 (reel) sono le superfici dove il sorpasso si vede.

---

### 120 · 166 · Condividere su WhatsApp — *voce nuova richiesta da Marco il 18/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione. Parole di Marco: «se ho un progetto e lo voglio condividere, copio il link e lo mando tramite WhatsApp e lo faccio manualmente: aggiungi l'opzione al tasto…

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione. Parole di Marco: «se ho un progetto e lo voglio condividere, copio il link e lo mando tramite WhatsApp e lo faccio manualmente: aggiungi l'opzione al tasto condividi». Nel pannello «Condividi» si aggiunge WhatsApp: manda il LINK del progetto, non l'immagine. Criteri di accettazione: il pulsante porta WhatsApp col link pronto (condivisione del sistema se disponibile, altrimenti link negli appunti e avviso onesto); prova in browser. Collegamenti: #145 (condivisione pubblica).

---

### 121 · 167 · Un QR del progetto nel pannello Condividi — *voce nuova richiesta da Marco il 18/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione. Sempre dal pannello «Condividi»: un comando che genera un QR del link del progetto — lo inquadri e apri il progetto. ⚠️ NON DUPLICA LA VOCE QR DELL'EDITOR: nella…

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione. Sempre dal pannello «Condividi»: un comando che genera un QR del link del progetto — lo inquadri e apri il progetto. ⚠️ NON DUPLICA LA VOCE QR DELL'EDITOR: nella colonna sinistra esiste già «QR» (qr-sidebar.tsx), che genera QR come elemento del disegno col motore qr-code-styling (caricato a richiesta). Questa voce riusa quel motore per generare il QR del link: cambia dove nasce (Condividi) e che cosa contiene (il link), non come si disegna. Criteri di accettazione: QR scaricabile dal pannello Condividi, motore condiviso non copiato. Collegamenti: #145; voce #78 (QR artistico).

---

### 122 · 169 · Una foto sotto un gruppo di cornici — *voce nuova richiesta da Marco il 18/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** La foto si deve poter spostare e ingrandire dentro il gruppo (una volta sola, per tutte le cornici).

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione. Se prendo due o più cornici o elementi e li raggruppo, devo poter mettere UNA sola immagine che si vede in sottofondo attraverso tutti i buchi — NON replicata in ognuna. La foto si deve poter spostare e ingrandire dentro il gruppo (una volta sola, per tutte le cornici). Criteri di accettazione: gruppo di N cornici + 1 foto sotto che attraversa tutti i buchi; spostare/ingrandire la foto dentro il gruppo; l'export la mostra com'è a schermo. Collegamenti: #61 (maschere); ≠ collage già integrato (quello riempie CELLE SINGOLE, questo attraversa il gruppo intero).

---

### 123 · 170 · Notifiche sulle note nei progetti condivisi — *voce nuova richiesta da Marco il 18/8, con decisione già presa*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione · 💰 leva commerciale. Una nota aggiunta a un progetto condiviso avvisa le persone con cui è condiviso. DECISO DA MARCO: utenti FREE → solo campanella dentro il sito;…

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione · 💰 leva commerciale. Una nota aggiunta a un progetto condiviso avvisa le persone con cui è condiviso. DECISO DA MARCO: utenti FREE → solo campanella dentro il sito; PRO e ULTRA → anche email. È anche una leva commerciale (il salto di piano si vede su una cosa quotidiana): registrarla come tale. Criteri di accettazione: nota → notifica in campanella per tutti; email solo Pro/Ultra; una prova che il gratuito NON riceve email e il Pro sì. Collegamenti: #59 (collaborazione), #131 (avvisi).

---

### 124 · 171 · Incolla immagine dagli appunti — *voce nuova richiesta da Marco il 18/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Stato: 🟡 PARZIALE — il codice c'è e funziona dal 18/8, misurato il 23/8; manca solo la prova in browser.

**Confine completo:** Stato: 🟡 PARZIALE — il codice c'è e funziona dal 18/8, misurato il 23/8; manca solo la prova in browser. Tipi: ✨ nuova implementazione. Ctrl+V incolla nell'editor un'immagine copiata (screenshot compreso). Criteri di accettazione: screenshot → Ctrl+V → l'immagine sul foglio; il testo copiato continua a fare quello che fa oggi; prova con la clipboard vera del browser. Collegamenti: porte d'ingresso dell'upload (#159: barra Immagini e Importa). ⚠️ MISURATO IL 23/8, e la riga diceva il falso: il lettore degli appunti c'è da tempo in src/features/editor/components/editor.tsx:1222-1290 — paste sulla finestra, nessuna intromissione mentre si scrive in un campo, getAsFile() sul primo image/*, editor.addImage, più il ramo dell'HTML con dentro un <img> (compreso data:image/) e il passaggio dal corridoio annunciaDopoInserimento della voce 180. Quello che manca è UNA cosa sola: nessuna suite di e2e/ preme Ctrl+V sull'editor, quindi per la regola del 27/7 la funzione non è consegnata. La voce resta aperta per la prova, non per il codice.

---

### 125 · 172 · Inserisci immagine dentro una forma — *voce nuova richiesta da Marco il 18/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Va aggiunta lì, nella colonna delle proprietà della forma: la forma fa da sagoma alla foto.

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione · 🎨 miglioramento grafico/UX. Parole di Marco: «se prendo una forma, sulla destra c'è la colonna opzioni, lì vedo Colore riempimento ma non c'è la voce inserisci immagine». Va aggiunta lì, nella colonna delle proprietà della forma: la forma fa da sagoma alla foto. Criteri di accettazione: forma selezionata → «Inserisci immagine» accanto a Colore riempimento → la foto entra nella sagoma e si sposta/scala dentro. Collegamenti: #61 (maschere); l'analogo per le cornici esiste già (fillFrameWithImage).

---

### 126 · 173 · Il nome dei livelli si deve vedere — *voce nuova richiesta da Marco il 18/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Nel pannello Livelli ogni livello deve mostrare un'etichetta: anche solo 1, 2, 3, 4, 5, oppure un nome corto.

**Confine completo:** Stato: 🟡 PARZIALE — etichetta, rinomina col doppio clic e matita consegnate; misurato il 23/8. Tipi: 🎨 miglioramento grafico/UX. Nel pannello Livelli ogni livello deve mostrare un'etichetta: anche solo 1, 2, 3, 4, 5, oppure un nome corto. Il numero è automatico, il nome lo scrive l'utente quando vuole. Criteri di accettazione: etichetta su ogni riga; doppio clic (o equivalente) per nominare; il nome viaggia nel documento e sopravvive alla riapertura. ⚠️ MISURATO IL 23/8: src/features/editor/components/layers-sidebar.tsx ha già labelFor (42), la rinomina col doppio clic (472), l'etichetta a 13px (490) e il pulsante matita (508), e la label viaggia nel documento tramite JSON_KEYS in serialization-keys.ts. Restano la prova che il nome sopravviva a salvataggio e riapertura, e il numero automatico 1, 2, 3 per i livelli senza nome.

---

### 127 · 174 · Raggruppare dal pannello Livelli — *voce nuova richiesta da Marco il 18/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione · 🎨 miglioramento grafico/UX. Selezione multipla nel pannello Livelli e comando «raggruppa» da lì (e «separare», il contrario, stesso posto). Criteri di…

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione · 🎨 miglioramento grafico/UX. Selezione multipla nel pannello Livelli e comando «raggruppa» da lì (e «separare», il contrario, stesso posto). Criteri di accettazione: clic/shift-clic sulle righe → raggruppa → il gruppo compare come riga; separare torna come prima; prova in browser col mouse vero. Collegamenti: #173 (etichette), gruppo Fabric esistente.

---

### 128 · 175 · «Salva ora» diventa un'icona — *voce nuova richiesta da Marco il 18/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Deve mostrare anche lo STATO: salvato, sto salvando, non salvato — un'icona muta su un salvataggio spaventa più di una scritta.

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: 🎨 miglioramento grafico/UX. Al posto della scritta, un'icona. Deve mostrare anche lo STATO: salvato, sto salvando, non salvato — un'icona muta su un salvataggio spaventa più di una scritta. Collegata alla #146 (salvataggio affidabile): l'icona dice la stessa verità che la #146 ha reso affidabile. Criteri di accettazione: icona con tre stati distinguibili anche senza testo (forma/colore/movimento) + tooltip esplicito; il flusso #146 (riprova incluso) resta raggiungibile. Collegamenti: #146, navbar esistente.

---

### 129 · 176 · Riordino del pannello Elementi — *voce nuova richiesta da Marco il 18/8, con decisione già presa*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** In «Elementi» non ci devono stare «Blocchi contenuto» e «Numeri e statistiche».

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: 🎨 miglioramento grafico/UX. In «Elementi» non ci devono stare «Blocchi contenuto» e «Numeri e statistiche». DECISO DA MARCO: «Blocchi contenuto» va sotto i Testi; «Numeri e statistiche» va sotto una categoria propria — «gli elementi hanno delle icone di categoria, fai un'icona e metti lì la categoria». Criteri di accettazione: Elementi senza quelle due voci; Blocchi raggiungibile da Testi; categoria nuova con icona sua per Numeri e statistiche; prova che nessuna funzione resta orfana. Collegamenti: #144-A (difetto della categoria Blocchi: questa voce la completa e la orienta).

---

### 130 · 177 · BUG: il video caricato non si vede — *difetto segnalato da Marco il 18/8, voce 159*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Stato: 🟡 RIPARATO in codice, da pubblicare. Tipi: 🐛 correzione bug. Parole di Marco: «esce la forma ma il video non si vede». CAUSA TROVATA E MISURATA: TIPI_FILE in file-headers.ts non conosceva mp4 né webm — il file…

**Confine completo:** Stato: 🟡 RIPARATO in codice, da pubblicare. Tipi: 🐛 correzione bug. Parole di Marco: «esce la forma ma il video non si vede». CAUSA TROVATA E MISURATA: TIPI_FILE in file-headers.ts non conosceva mp4 né webm — il file del video veniva servito come application/octet-stream + attachment + nosniff: il riquadro nasce (le misure le dà il caricamento), ma il <video> non decodifica niente di un «allegato da scaricare». E senza Accept-Ranges il seek salta e Safari non parte affatto. Cura: mp4/webm in TIPI_FILE; serveFile pura che onora Range (206/416/200, prova esausta); accept-ranges: bytes su tutto. Prove: tests/file-headers.test.ts 16/16 (tipo video, non-allegato, Range esausto: 206, 416, suffisso, oltre-fine, malformati ignorati). ⚠️ Sulla pagina pubblica NON ci va: è un difetto. Collegamenti: #159 (il video sulla tela), #78 (QR artistico: stesso meccanismo di servire). In più, richiesta di Marco: il bottone «Carica un'immagine» diventa «Carica media» in tutte le 36 lingue — accetta foto E video, l'etichetta non doveva mentire.

---

### 131 · 178 · Quarantena dichiarata: controllo negativo della community su Playwright 1.61.1 — *debito registrato il 18/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Non è stato corretto il 20/8, e la ragione va scritta: allargare la tolleranza di una prova mentre si pubblica una correzione diversa è il modo migliore per far passare in silenzio un difetto vero.

**Confine completo:** Stato: 🟡 IN QUARANTENA. Tipi: 🐛 correzione bug (debito di prova). Il controllo negativo della navigazione annullata (community 125) non si può provare con Playwright 1.61.1 dopo contesto saturo: route.abort su pagina non scatta in modo affidabile dopo 10+ pagine e 15+ route. La sentinella riapre il controllo quando Playwright cambia versione. Criteri di chiusura: Playwright aggiornato e il controllo passa. Prove: la sentinella nel codice (e2e/test-community-125.mjs, cerca «QUARANTENA»). |  | 178 | Quarantena dichiarata: controllo negativo della community su Playwright 1.61.1 — *debito registrato il 18/8* | Stato: 🟡 IN QUARANTENA. Tipi: 🐛 correzione bug (debito di prova). Il controllo negativo della navigazione annullata (community 125) non si può provare con Playwright 1.61.1 dopo contesto saturo: route.abort su pagina non scatta in modo affidabile dopo 10+ pagine e 15+ route. La sentinella riapre il controllo quando Playwright cambia versione. Criteri di chiusura: Playwright aggiornato e il controllo passa. Prove: la sentinella nel codice (e2e/test-community-125.mjs, cerca «QUARANTENA»). ⚠️ 20/8 — UN SECONDO PUNTO FRAGILE, MISURATO E NON CORRETTO. La corsa di pubblicazione delle 08:23 del 20/8 (commit 2f9d3a0d, che tocca soltanto editor-frames.ts) si è fermata su questa suite, ventesima verde su ventuno, con due righe rosse: «nessun guasto di pagina — console.error «Failed to load resource: net::ERR_FAILED» [/api/analytics/events]» e, di conseguenza, «nessuna scrittura fuori dal namespace: client_error». È il faro della telemetria che parte mentre la pagina si smonta. Due indizi che non è un difetto del prodotto: (1) test-editoriale si aspetta esattamente questo — POST /api/analytics/events — net::ERR_ABORTED (smontaggio=true), tollerato da 0 a 4 volte; (2) questa stessa suite era già rossa il 19/8 alle 15:41 su un commit che non la toccava, e verde in tutte le corse successive. Dove sta la fragilità: il ramo delle *richieste fallite* ha già le sue esenzioni per lo smontaggio — chunk abortiti, speculazioni di Next. Il ramo del console.error non ne ha nessuna: qualunque errore di rete scritto in console durante lo smontaggio diventa rosso. ⚠️ Non è stato corretto il 20/8, e la ragione va scritta: allargare la tolleranza di una prova mentre si pubblica una correzione diversa è il modo migliore per far passare in silenzio un difetto vero. Il rimedio giusto — la stessa esenzione del ramo gemello, cioè «solo a scena finita, solo su quel percorso, con un tetto dichiarato» — vuole un passaggio suo, con il suo controllo negativo.

---

### 132 · 182 · Il registro delle corse di pubblicazione: log conservato, report strutturato e pannello onesto — *richiesta di Marco il 18/8, dopo la pubblicazione con tre suite rosse di cui il pannello ne nominava due*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Resta: il deploy di endpoint e pannello (col prossimo push), GET /api/admin/migrate per la tabella publish_run, l'installazione dei binari aggiornati sul Linux, e gli occhi di Marco sulla barra durante una pubblicazione…

**Confine completo:** Stato: 🟡 PARZIALE, consegnata il 18/8 sul main locale (nessun push). Tipi: 🔧 miglioramento tecnico + 🎨 miglioramento UX. Il difetto pagato: l'agente cancellava il log di ogni corsa con un trap e del 18/8 sopravvivevano dodici righe schiacciate e tagliate a 1000 caratteri; per sapere quale fosse la terza suite rossa abbiamo rilanciato trenta minuti di staging già fatti. E «le prove sono fallite» e «la macchina non era in condizione di provare» mostravano la stessa frase. Consegnato: ogni corsa — pannello, orario automatico o riga di comando — lascia in ~/.local/state/immaginia/runs/ il log intero, nome con data e commit, RIPULITO dalle credenziali prima di considerarsi conservato (le forme img_pat_/img_oat_ a 43 caratteri sono le stesse già difese da scripts/immaginia-mcp.mjs; più token GitHub, Bearer lunghi, connessioni postgres:// e simili, cookie, e i valori esatti che l'agente consegna al generatore), rotazione alle ultime 20 corse e comunque niente oltre 30 giorni. Accanto al log una scheda JSON: passi [1/3][2/3][3/3] con tempi, esito e durata di ogni suite, prove fallite con file-controllo-messaggio esatti, stato della macchina all'inizio e alla fine (memoria disponibile, swap, porte 3000 e 3100, processi node), chi ha avviato la corsa e in quale modalità. La classificazione «prove-rosse» contro «macchina» nasce solo da prove scritte nel report (uscita per segnale, «Segmentation fault», porte occupate prima di iniziare, memoria sotto soglia); senza prove è «ignoto», che è un'informazione, non un fallimento. Il pannello /admin mostra la barra di avanzamento VERA — passo corrente, «suite 14 di 21» dallo staging, tempo dalla partenza, stima come mediana delle ultime cinque corse riuscite — e quando il Linux non ha ancora parlato lo dice, senza barre che si muovono da sole; sotto l'esito, l'elenco delle prove fallite col messaggio vero, «Apri il log completo» (il Linux lo carica al ciclo dopo, entro ~5 minuti) e lo storico delle ultime 20 corse. Lo storico vive in una tabella publish_run dedicata, non in app_setting che viene letta sempre per intero. Il registro non è mai il motivo per cui non si pubblica: cartella non creabile o non scrivibile → la corsa prosegue identica e lo dice a voce (provato sul banco). Prove: scripts/test-publish-run-report.mjs 5/5; test:local-publish 13/13 con log conservato e redatto in punta a punta, rotazione a 20, corsa che riesce senza cartella, uscita 139 classificata «macchina», prove rosse con file e messaggio esatti; unitarie 4822/4822; banco a secco dell'agente con server di controllo finto: report, esito con runId e log richiesto arrivano tutti. Resta: il deploy di endpoint e pannello (col prossimo push), GET /api/admin/migrate per la tabella publish_run, l'installazione dei binari aggiornati sul Linux, e gli occhi di Marco sulla barra durante una pubblicazione vera. Sulla pagina pubblica non compare: è uno strumento interno.

---

### 133 · 183 · URL localizzate per ogni pagina, funzione ed elemento — *principio detto da Marco il 19/8 dopo aver letto la roadmap pubblica: «Immaginia non è un prodotto italiano»*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Resta (ed è il principio): ogni altra pagina, funzione ed elemento — le pagine-strumento italiane (/prezzi, /genera-immagini…) vanno portate allo stesso trattamento, una tranche per area.

**Confine completo:** Stato: 🟡 PARZIALE, tranche 1 consegnata e pubblicata il 19/8. Tipi: 🎨 miglioramento UX + 🔧 miglioramento tecnico. Ricostruita il 19/8 e ripulita il 19/8 sera. Il sistema per-parola è stato eliminato (src/lib/percorsi-locali.ts cancellato): la logica adesso è quella della home, /{locale}/roadmap — /it_it/roadmap, /pt_pt/roadmap, /ru_ru/roadmap. Il middleware riscrive sulla rotta vera e semina il cookie immaginia.lang; gli hreflang sono dichiarati per tutti i 37 locale, 38 alternative con x-default, e col codice lingua valido (en-US, col trattino: la prima stesura scriveva en_us e i motori l'avrebbero ignorato). ⚠️ I 26 percorsi tradotti già pubblicati non sono stati abbandonati: /percorso, /feuille-de-route, /hoja-de-ruta… fino a /路线图 rispondono 308 permanente verso /{locale}/roadmap. Erano vivi in produzione e dichiarati come hreflang dalla pagina stessa: cancellarli senza redirect avrebbe fatto 26 × 404 in un colpo, contro il criterio scritto qui sotto. Resta (ed è il principio): ogni altra pagina, funzione ed elemento — le pagine-strumento italiane (/prezzi, /genera-immagini…) vanno portate allo stesso trattamento, una tranche per area. Criteri: ogni lingua raggiunge ogni pagina col suo percorso; hreflang sempre coerenti; nessun redirect che perda la lingua.

---

### 134 · 184 · Programma Creator — proposta economica (INTERNA) — *richiesta di Marco il 19/8: «proposte serie… ma non devi scrivere cose private al pubblico»*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Stato: 🔴 PROPOSTA, aspetta le decisioni di Marco. Tipi: 🔧 decisione di prodotto + economia. La pagina pubblica ora racconta filosofia, che cosa ci sarà e quando; il denaro sta qui. A · Fondo Creator trimestrale: si…

**Confine completo:** Stato: 🔴 PROPOSTA, aspetta le decisioni di Marco. Tipi: 🔧 decisione di prodotto + economia. La pagina pubblica ora racconta filosofia, che cosa ci sarà e quando; il denaro sta qui. A · Fondo Creator trimestrale: si apre quando l'MRR ≥ 2.000 €/mese per tre mesi consecutivi, al 5% dell'MRR; sale al 10% a MRR ≥ 10.000 €. Ripartito col registro degli utilizzi (creato→personalizzato→esportato), tetto del 25% del fondo per creator per trimestre — niente winner-take-all — pagamento posticipato, soglia minima 25 € (sotto, accumula). B · Brief editoriali a slot: quattro al mese all'inizio, compenso fisso dichiarato PRIMA (80–250 € a complessità), budget max 3% MRR, scelta per reputazione più revisione, rifiuti motivati. C · Fasce di prezzo dei modelli Creator: prezzo libero dentro fasce (0–19 €) quando esisterà il marketplace; trattenuta del 30% solo sulle vendite a utenti Free; per Pro/Ultra il modello è incluso e il creator è pagato a fisso-per-utilizzo dal fondo A. D · Buoni piattaforma (ponte, da subito): mesi Pro e quota AI come micro-premi per traguardi verificati — costano a margine, non cassa, e permettono di partire prima della soglia MRR. E · Anticipi una tantum: ai contributor più solidi dopo due trimestri di registro, ~150 € riconoscibili sul fondo A futuro. Decisioni di Marco: soglie e percentuali; forma contrattuale (collaborazione occasionale vs partita IVA — nota del legale); paese fiscale di partenza.

---

### 135 · 185 · Il video importato non si vede — *segnalato da Marco il 19/8: «sembra che faccia l'importazione del video, ma poi non si vede»*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Stato: 🔴 REGISTRATA, in attesa del file. Non è la 177 (quella è online dal 18/8). La prova ha un filmato solo. Le piste già misurate: (a) scaleToWidth annullato da scaleToHeight — un 16:9 su foglio quadrato esce largo…

**Confine completo:** Stato: 🔴 REGISTRATA, in attesa del file. Non è la 177 (quella è online dal 18/8). La prova ha un filmato solo. Le piste già misurate: (a) scaleToWidth annullato da scaleToHeight — un 16:9 su foglio quadrato esce largo quasi il doppio, tagliato ai lati; (b) crossOrigin fragile se i file escono da un dominio diverso; (c) /api/files può 503 prima di leggere. ⛔ Regola 8: si indaga, non si corregge di slancio.

---

### 136 · 186 · Tradurre tutto in tutte le lingue — *ordinato da Marco il 19/8: «la roadmap pubblica deve essere tradotta in tutte le lingue, parti dall'inglese»*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Il gate di coerenza guadagna 4 controlli: le tre liste devono avere lo stesso numero di voci in ogni lingua — il tipo TypeScript garantisce le chiavi, non le lunghezze — e il ripiego deve puntare a en.

**Confine completo:** Stato: 🟡 PARZIALE — tranche 1 consegnata il 19/8. Tipi: ✨ nuova implementazione + 🎨 miglioramento UX. Fatto: i contenuti della roadmap pubblica vivono in roadmap/contenuti.ts, uno per lingua; l'inglese è la base e l'italiano la seconda lingua scritta a mano; le altre 35 locale appoggiano l'inglese, mai l'italiano — servire italiano a chi ha chiesto il polacco è peggio che servire inglese, che almeno dichiariamo come lingua del prodotto. La lingua si legge dallo stesso helper del layout radice (htmlLangDaCookie), non da una copia: sul percorso con prefisso vince il percorso, dove il percorso tace vince il cookie, altrimenti inglese. Titolo e descrizione seguono la lingua (generateMetadata), e <main lang> non è più fisso a it. Prove: /roadmap in inglese, /it_it/roadmap in italiano, /pt_pt e /ru_ru che appoggiano l'inglese e non l'italiano, più il ripiego visto dal cookie con una lingua non tradotta (pl). Il gate di coerenza guadagna 4 controlli: le tre liste devono avere lo stesso numero di voci in ogni lingua — il tipo TypeScript garantisce le chiavi, non le lunghezze — e il ripiego deve puntare a en. Resta: le altre 35 lingue con un testo loro, e ogni altra pagina e funzione di Immaginia.

---

### 137 · 187 · Il segno che dice «qui va una foto» — *ordinata da Marco il 19/8: «per convenzione le immagini Frame hanno dentro un elemento distintivo, lo aggiungi anche alle nostre? (noi non abbiamo nulla)»*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Criteri di accettazione: (1) pittogramma dell'immagine — cerchio-sole e profilo di collina — in un grigio più chiaro, ritagliato dalla sagoma (su una stella non deve sbordare dalle punte); (2) stesso disegno…

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: 🎨 miglioramento grafico/UX. Misurato, non creduto: frame-sidebar.tsx righe 43-50 disegna un solo <path> in tinta unita #dbe1e6, e sul foglio editor-frames.ts riga 381 fa lo stesso. Marco ha ragione: non c'è nulla dentro. Oggi una sagoma grigia vuota e una forma grigia sono indistinguibili, e chi apre il pannello Frames non sa che cosa sta prendendo. Criteri di accettazione: (1) pittogramma dell'immagine — cerchio-sole e profilo di collina — in un grigio più chiaro, ritagliato dalla sagoma (su una stella non deve sbordare dalle punte); (2) stesso disegno nell'anteprima e sul foglio: se vale in un posto solo è peggio di non averlo; (3) si accende e si spegne in un punto solo — il frame torna vuoto in editor-frames.ts riga 525, il segno nasce e muore lì; (4) scala in percentuale, mai in pixel fissi; (5) regge le sagome sottili — brush è 400×114 e le lettere strette peggio: sotto una soglia solo il cerchio, sotto la seconda niente, meglio nudo che illeggibile; (6) nell'export non ci va, ed è un comportamento nuovo da provare; (7) aria-hidden. Prove: controprova rossa (frame vuoto, dentro non c'è nulla), poi verde su tre forme diverse; riempi → sparisce, svuota → torna; export senza pittogramma. Confini: non cambia il riempimento grigio, non tocca le maschere di utils/frames.ts. Collegamenti: #61, #138, #172. Bellezza: un pittogramma piantato nel centro geometrico di ogni sagoma è tecnicamente completo e mediocre — su una pennellata schiacciata e su un cuore il centro giusto non è lo stesso. Finché non è bello su tutte e 44, resta PARZIALE.

---

### 138 · 188 · La libreria delle forme: da 8 a molte — *ordinata da Marco il 19/8: «da lidojs.com che trovi su github ruba tutti i temi dei frame»*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** La prima: ogni forma nuova sarà un fabric.Path e passerà per la stessa strada, quindi la prova sul rimpicciolimento va estesa alle forme nuove, non ripetuta a mano.

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione. Misurato: il catalogo è di 44 frame — 8 forme (BASE_FRAMES: cerchio, arrotondato, blob, pennellata, arco, stella, cuore, esagono) più 36 lettere e cifre generate da Montserrat 900. ⛔ DUE COSE LA BLOCCAVANO: la prima è sciolta dal 20/8, la seconda no. (a) Il bug #168 — ✅ SCIOLTO il 20/8. Non era la normalizzazione a funzionare in un verso solo: per un fabric.Path larghezza e altezza sono solo il riquadro delle maniglie, e al rilascio la sagoma tornava alla misura naturale del tracciato. Corretto incorporando la scala nei comandi del tracciato, e coperto da e2e/test-cornice-inchiostro.mjs (21 verifiche sui pixel dipinti, 5/21 sul codice vecchio). ⚠️ Due conseguenze dirette per questa voce. La prima: ogni forma nuova sarà un fabric.Path e passerà per la stessa strada, quindi la prova sul rimpicciolimento va estesa alle forme nuove, non ripetuta a mano. La seconda: il criterio «si rimpicciolisce» qui sotto ora ha un modo di essere verificato che non mente — si contano i pixel, non il riquadro. (b) La licenza. Verificato il 19/8: github.com/lidojs/canva-clone non ha un file LICENSE; il README dice solo che *loro* non hanno debiti verso terzi. Un repository pubblico senza licenza è, per impostazione predefinita, *tutti i diritti riservati*. Copiarne i path va contro la regola 7 di CLAUDE.md, scritta da Marco. ⚠️ La deroga può darla solo Marco, e finché non la dà si segue la strada qui sotto — che ottiene lo stesso risultato. La strada: la tassonomia si guarda liberamente (quali famiglie servono è un'idea, non un'espressione protetta): geometriche, organiche, pennellate, strappi, etichette, cornici fotografiche, archi, cuori e gocce. Metà delle nostre otto forme è già generata da funzioni — starPath calcola le punte con seno e coseno, hexPath idem: nessuna è stata copiata da nessuno, e la stessa strada copre tutte le geometriche e, con Bézier parametriche, blob e gocce. Per pennellate e strappi si attinge solo a raccolte con licenza esplicita CC0 o MIT. Criteri di accettazione: almeno 40 forme non-lettera (da 8 a 48, oltre 84 in tutto); ogni forma dichiara la sua origine — generata da noi, oppure fonte e licenza, scritte accanto alla definizione; un controllo automatico rifiuta una forma senza provenienza (la regola senza cancello non è una regola); categorie nel pannello, non un elenco piatto da 84 voci; ogni forma passa quattro prove — path chiuso e valido, riempimento in cover, si rimpicciolisce (#168), export vettoriale; il tetto sul peso dell'editor (rel. 75) deve dirlo se non ci stanno, non scoprirlo dopo. Confini: non cambia il motore delle maschere, non tocca le 12.294 icone né i 100 sticker. Collegamenti: 187, #168 ⛔ *blocca questa*, #169, #172, #138. ⚠️ Due cose storte trovate misurando, e una correzione del 20/8. (1) Il 19/8 avevo scritto che *il* commento in frame-shapes.ts rimanda alla voce «#76», che in ROADMAP.md non esiste. Rimisurato il 20/8: non e' un commento, sono undici, in otto file (frame-shapes.ts, editor-shape-factories.ts, shapes.ts, text-presets.ts, builtin-templates.ts, use-editor.ts, qr-sidebar.tsx, text-sidebar.tsx), che rimandano alle voci #75, #76, #77, #78, #79. Le prime tre non esistono; #78 e #79 esistono ma parlano d'altro (la 79 e' «il cestino si svuota da solo dopo 60 giorni»): un rimando che porta alla scheda sbagliata e' peggio di uno rotto, perche' sembra funzionare. ⚠️ Non sono stati corretti il 20/8: sistemarli dentro la correzione di un bug avrebbe mescolato otto file estranei a una riga di cura. Vanno fatti in un passaggio loro. (2) Scrivevo anche che «LidoJS» compare zero volte in ROADMAP.md: oggi ne compare 6, tutte in questa scheda — cioe' il buco si e' chiuso scrivendola. Resta vero il punto: era il posto esatto in cui una questione di licenza passava inosservata, dichiarata nei commenti del codice e in nessun documento. Bellezza: quaranta path importati e buttati in un elenco piatto sono tecnicamente completi e restano PARZIALE. Il limite non è quante ne abbiamo: è che una persona apra il pannello e in due gesti trovi la forma che aveva in testa.

---

### 139 · 190 · «Salvataggio non riuscito» deve lasciare una traccia leggibile — *chiesta da Marco il 20/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Parole di Marco: «quando scrive salvataggio non riuscito deve scrivere in un log l'errore in modo che tu lo possa analizzare».

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: 🐛 correzione bug · 🔧 miglioramento tecnico. Parole di Marco: «quando scrive salvataggio non riuscito deve scrivere in un log l'errore in modo che tu lo possa analizzare». MISURATO NEL CODICE IL 20/8 — il difetto è che l'errore ce l'abbiamo IN MANO e lo buttiamo. In src/features/projects/api/use-update-project.ts:74 l'onError riceve errore, scarta i due casi che non sono guasti (eConflitto, eAnnullato) e poi fa soltanto toast.error(t("toast.saveFailed")): l'oggetto dell'errore non viene mai letto. Stessa cosa alla riga 878 di navbar.tsx, dove compare navbar.saveFailed. Chi vede il messaggio non ha niente da riferire e noi non abbiamo niente da guardare: è un guasto che sparisce nel momento in cui succede. ⚠️ LA STRADA C'È GIÀ, e va riusata invece di aprirne una nuova. Il canale dei guasti dal browser esiste: client_error è un evento dichiarato in src/lib/product-events-shared.ts, esce da un'unica porta — src/lib/product-analytics.ts:175, con il «cancellino» della voce 181 (tetto, antirimbalzo) messo lì apposta dopo un difetto di produzione del 18/8 — e finisce in un posto che si sa già interrogare (src/lib/server/product-kpis.ts:76 conta proprio WHERE "name" = 'client_error'). Quindi non serve un log nuovo: serve che il salvataggio fallito passi da quella porta. Criteri di accettazione: un salvataggio fallito registra stato HTTP, testo dell'errore, id del progetto e momento; passa dal cancellino della 181, quindi un browser che fallisce in continuazione non inonda il database; ⚠️ nessun dato personale e nessun contenuto del progetto nel messaggio — solo il guasto; il conflitto e l'annullamento volontario restano fuori, come oggi, perché non sono guasti; quello che è stato registrato si legge dal pannello Admin senza aprire il database; il messaggio a schermo dice anche cosa può fare la persona adesso (riprova, oppure «la copia locale è al sicuro»), non solo che è andata male. Prove: controprova rossa prima della cura — simulare un 500 sul salvataggio e verificare che oggi non resti traccia; poi la stessa prova verde; e una prova che il cancellino regge (N fallimenti di fila producono un numero limitato di righe). Collegamenti: #146 (salvataggio affidabile e «Salva ora»), #175 (l'icona che dice lo stato del salvataggio), #181 (il cancellino), #182 (stessa idea, per le pubblicazioni: un guasto che non lascia traccia sembra sempre il primo).

---

### 140 · 191 · Le miniature dei template: 28 su 35 sono rotte in produzione — *trovata misurando il 20/8, decisa da Marco lo stesso giorno*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Criteri di accettazione: tutte e 35 le miniature rispondono 200 sul vivo; il controllo in lettura resta stretto (niente SVG); le due copie della regola diventano una sola, o un controllo dichiara che dicono la stessa…

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: 🐛 correzione bug. MISURATO SUL SITO VIVO IL 20/8, non dedotto: scaricata la sitemap (114 indirizzi, 52 pagine di modelli), estratti i 35 id dalle 4 pagine di categoria e provata una per una ogni miniatura. 7 rispondono 200, 28 rispondono 422 invalid-thumbnail. La causa: 23 delle 28 sono i template di src/data/templates-seed.json, e la loro miniatura è data:image/svg+xml,%3Csvg… — SVG e non base64. Le due strade che servono la miniatura (src/app/api/img/template/[id]/route.ts e /template-previews/:id in projects.ts, due copie della stessa regola) accettano solo data:image/(png | jpeg | webp | gif);base64,. Il browser l'SVG lo disegna — per questo nel pannello admin si vedono tutte, lì l'immagine passa diretta senza il controllo — ma la galleria e le pagine pubbliche indicizzate mostrano il vuoto. Le 7 che funzionano sono tutte fatte nell'editor (Pizzeria, Milano si scioglie, Domostaff, Festa della Mamma, Shampoo, Verde piante, Progetto Immaginia 1): l'editor genera un JPEG a 420 px, 25–55 KB. La correlazione è perfetta: 0 delle 7 buone sta nel seed, 23 delle 28 rotte sì. ⚠️ 5 rotte NON sono nel codice (Slide · Pitch 16:9, Menù del giorno · A4, Copertina · Podcast, Storia · Saldi -40%, Volantino · Grande apertura): sono nate direttamente nel database. Stesso stile di nome e stesso errore, ma il loro valore non l'ho visto — dal Linux non si arriva al database di produzione. È un'ipotesi, non un fatto. LA STRADA SCELTA DA MARCO il 20/8: i 23 del file diventano PNG veri, come i 17 predefiniti che hanno /templates/*.png e funzionano tutti (misurato: 200, 37–55 KB). La strada esiste già: la rotta redirige quando il valore comincia con /. Le 5 fuori dal file si rifanno dall'editor o si tolgono, dopo aver guardato che cosa contengono. Criteri di accettazione: tutte e 35 le miniature rispondono 200 sul vivo; il controllo in lettura resta stretto (niente SVG); le due copie della regola diventano una sola, o un controllo dichiara che dicono la stessa cosa; nessun SVG resta nel database. Prove: ⚠️ controprova prima della cura — la stessa sonda che oggi conta 28 rotte deve contarne 28, non zero; poi la stessa a zero. Collegamenti: #192 (i 17 predefiniti), #193 (la porta in scrittura), voce 54 (pagine ingannevoli).

---

### 141 · 192 · I 17 template predefiniti vivono nel codice e non si possono modificare — *chiesta da Marco il 20/8*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Criteri di accettazione: i 17 compaiono in Gestione template e si modificano come gli altri; ⚠️ le pagine pubbliche che già esistono non si sdoppiano — gli indirizzi /modelli/<categoria>/<slug> devono restare quelli, o…

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione · 🔧 miglioramento tecnico. Da dove nasce: Marco in /admin → Gestione template ne vede 35 e sa che sono di più. Non è un limite del pannello: la domanda al database chiede fino a 300 righe e filtra isTemplate = true AND deletedAt IS NULL. 35 è il numero vero dei template del database. I «più» sono 52 = 35 + i 17 di src/features/editor/data/builtin-templates.ts, che non sono righe di database ma un file del programma. Misurato: la sitemap del sito vivo ha 52 pagine di modelli, e i primi 17 indirizzi corrispondono uno a uno agli id predefiniti (mega-sale … hero-studio-minimal-web). 52 − 17 = 35. La conseguenza vera: il pannello legge solo il database, quindi quei 17 non compaiono e non si possono rinominare, riassegnare né togliere. DECISO DA MARCO il 20/8: si portano nel database. Criteri di accettazione: i 17 compaiono in Gestione template e si modificano come gli altri; ⚠️ le pagine pubbliche che già esistono non si sdoppiano — gli indirizzi /modelli/<categoria>/<slug> devono restare quelli, o si perde quello che Google ha già indicizzato; le miniature restano i file /templates/*.png che già funzionano; il catalogo non conta due volte lo stesso modello. Prove: prima e dopo la migrazione la sitemap deve avere le stesse 52 pagine, con gli stessi indirizzi. Collegamenti: #191, #142 (template professionali).

---

### 142 · 195 · node muore dentro la raccolta rifiuti di V8 su questo computer — *misurata il 20/8 leggendo i due core dump*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** L'HARDWARE NON È ESCLUSO, e va detto: questo è un i5-1135G7 con memoria senza ECC, quindi un errore di memoria silenzioso non lascerebbe traccia.

**Confine completo:** Stato: 🔴 NON INIZIATA. Tipi: 🐛 correzione bug (non nostra) · 🔭 sorveglianza. IL FATTO, MISURATO: in /var/crash questo computer conserva due rapporti di crollo di node, del 17/8 alle 20:43 e del 19/8 alle 18:02. Muoiono nella stessa famiglia di posti: ScavengerCollector::JobTask::Run il primo, ConcurrentMarking::RunMajor il secondo, tutti e due chiamati da v8::platform::DefaultJobWorker::Run → node::PlatformWorkerThread. Cioè: muore il raccoglitore di rifiuti di V8 dentro un thread di sfondo, e nella pila non c'è una riga nostra. DA DOVE VENGONO: tutti e due da next build — cioè da un passo della pubblicazione, non dalle prove. PERCHÉ CONTA: lo stesso crollo il 20/8 ha fermato npm run check cinque volte su file di prova diversi e innocenti (voce 194, chiusa); dentro next build invece ferma la pubblicazione. COSA SI SA E COSA NO: si sa dove muore, non si sa perché. È un difetto noto e ancora aperto a monte (nodejs/node #37553, #37106, #25814) e in almeno un caso pubblico è risultato dipendente dal kernel. L'HARDWARE NON È ESCLUSO, e va detto: questo è un i5-1135G7 con memoria senza ECC, quindi un errore di memoria silenzioso non lascerebbe traccia. Misurato il 20/8: il driver EDAC è caricato ma non espone contatori, nel giornale del kernel nessun errore di memoria dal 10/8, oom_kill 0. ⚠️ NON SI RIPRODUCE A COMANDO: 24 corse consecutive il 20/8 pomeriggio — a quattro e a otto per volta, anche con un next build che girava insieme — zero segnali. LO STRUMENTO: dal 20/8 scripts/prove-unita.mjs scrive ogni crollo in ~/.local/state/immaginia/crolli.log con data, macchina, versione di node, quale file è morto e con quale segnale. Criteri di accettazione: il registro dei crolli si guarda prima di ogni pubblicazione; se si riempie si sa quando e con quale programma, e allora si sceglie fra le tre strade vere — aggiornare node, provare la memoria con un test al riavvio, spostare le corse su un'altra macchina. ⚠️ QUELLO CHE NON VA FATTO: allargare le tolleranze delle prove o rinominare file per far sparire il rosso. Collegamenti: #194 (chiusa: la guardia), #182 (il registro delle corse), #178 (l'altra fragilità delle prove).

---

### 143 · 198 · La gerarchia del testo appiattita su cinque pagine di marketing — *effetto collaterale del passaggio ai token, misurato il 22/8*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** Quello che NON va fatto: rimettere text-slate-300/200 scritti a mano — tornerebbero a essere colori fuori tema, e check:grafica li riconterebbe (62 → 82).

**Confine completo:** Stato: 🟡 REGISTRATA, NON RIPARATA — decisione di Marco il 22/8: si pubblica lo stesso. Tipi: 🎨 miglioramento UX · 🔧 miglioramento tecnico. IL FATTO, misurato due volte da due parti indipendenti (l'agente di riparazione e la sessione Cowork, tutte e due con i controlli positivi bianco-su-nero 21,00 e #767676 su bianco 4,54): il ramo grafica/editor-colori ha portato text-slate-300 e text-slate-200 a text-su-palcoscenico su /changelog, /genera-immagini, /attestato, /invito e la landing degli strumenti. Su quel fondo scuro scritto a mano (#0f1115) i contrasti passano così: secondario 12,73 → 7,37 e terziario 15,33 → 7,37. ⚠️ Non è un difetto di leggibilità: nessuno dei due è sotto il minimo. È che i due livelli sono diventati lo stesso identico grigio (#94A3B8): chi legge non distingue più cosa conta di più. La gerarchia è informazione, e questa è stata persa. PERCHÉ È SUCCESSO: globals.css scrive nero su bianco che --su-palcoscenico *«vale SOLO per l'area attorno al filmato»*, e qui è finito su cinque pagine di marketing. Quindi c'è anche un secondo danno, differito: chi domani ritocca il grigio dello Studio Video cambierà quelle cinque pagine senza saperlo. PERCHÉ SI PUBBLICA LO STESSO: Marco l'ha guardata e ha scelto — nel ramo ci sono riparazioni che la gente vera vede adesso (le quattro trame invisibili, la pastiglia illeggibile di notte, due carte col ruolo sbagliato), e questo è marketing che non è rotto. Registrata invece che dimenticata: è la differenza fra un debito e una svista. Criteri di accettazione: sulle cinque pagine secondario e terziario tornano due grigi diversi, con uno stacco che si vede; e il token che si usa lì dentro ha un nome che dice il suo ruolo, non preso in prestito dallo Studio Video. ⚠️ Quello che NON va fatto: rimettere text-slate-300/200 scritti a mano — tornerebbero a essere colori fuori tema, e check:grafica li riconterebbe (62 → 82). Serve il ruolo mancante, non il colore di prima. Collegamenti: il debito di nomi gemello sulle 39 righe bg-primary-foreground/NN usate come velo bianco (stessa famiglia: pixel giusti, nome in prestito), #132 (giorno/notte unica).

---

### 144 · 199 · La carta delle pagine pubbliche resta chiara anche di notte — *misurata il 22/8 dalla sonda del contrasto, appena le e' stato dato un occhio notturno*

**⛔ BLOCCATA** · **🤝 Io + Marco**

**Prossimo passo:** Misurato in un browser vero: in tema notte il token --background diventa 250 42% 11%, ma getComputedStyle(document.body).backgroundColor resta rgb(250, 248, 245).

**Confine completo:** Stato: ⛔ BLOCCATA — aspetta una scelta di Marco fra due strade opposte. Tipi: 🎨 miglioramento grafico/UX · 🔧 miglioramento tecnico. IL FATTO, MISURATO: src/app/(marketing)/immaginia-landing.css:58 dichiara body { background: var(--bg); color: var(--fg); } con --bg: #FAF8F5 su :root e nessun corrispettivo nel blocco scuro. La regola sta fuori da @layer, quindi batte il body { @apply bg-background } di globals.css. Misurato in un browser vero: in tema notte il token --background diventa 250 42% 11%, ma getComputedStyle(document.body).backgroundColor resta rgb(250, 248, 245). Sulle pagine di marketing il tema arriva ai TESTI e non al FONDO. QUANTE FIRME: delle 13 firme notturne trovate dalla sonda, 12 hanno sotto la carta chiara del giorno — tutte tranne /beta, che sta su una scheda scura; il rapporto delle sonde e il messaggio del commit 7ef3df88 ne attribuiscono 9 a questa causa. ⚠️ La differenza fra 12 e 9 e' dichiarata e non risolta: chi ripara la conta prima di toccare. Il caso piu' netto: le tre voci di /rimuovi-sfondo a 2,42 sono #94A3B8 (lo slate-400 della notte, cioe' --muted-foreground del blocco .dark) sopra #FAF8F5, cioe' la carta del giorno. LE DUE STRADE, e sono opposte: (a) dare a --bg/--fg/--surface di quel foglio un blocco scuro — le pagine pubbliche diventano davvero scure; (b) dichiarare che il marketing e' chiaro sempre e togliere ai suoi testi i token che seguono il tema. Cambiano l'aspetto del sito, quindi non si scelgono dentro un ticket. Criteri di accettazione: dopo la scelta, nessuna delle firme notturne di quella causa resta sotto 4,5, misurato dipingendo i pixel con i controlli positivi della sonda (bianco su nero 21,00 e #767676 su bianco 4,54); e la scelta viene scritta in testa al foglio, perche' la prossima persona non la deve indovinare. Collegamenti: #132 (tema unico), #198 (la gerarchia appiattita, stessa famiglia).

---

### 145 · 200 · Il pulsante «Continua» si cancella sotto il mouse — *misurata il 22/8 sul cruscotto, compositando l'alfa a mano*

**⛔ BLOCCATA** · **🤝 Io + Marco**

**Prossimo passo:** Criteri di accettazione: sull'hover la scritta resta sopra 4,5 in tutti e due i temi, misurata compositando l'alfa a mano e non con getComputedStyle; e l'hover scurisce invece di schiarire, come vuole la regola della…

**Confine completo:** Stato: ⛔ BLOCCATA — aspetta una scelta di colore di Marco. Tipi: 🐛 correzione bug · 🎨 miglioramento grafico/UX. IL FATTO, MISURATO: src/app/(dashboard)/cockpit/resume-card.tsx:266 e src/app/(dashboard)/quest-panel.tsx:238 hanno la stessa riga: bg-primary-foreground … text-marchio-testo … hover:bg-primary/10. A riposo e' una pastiglia bianca con la scritta viola sopra la carta viola. Sull'hover il fondo bianco sparisce e diventa un velo viola al 10% sopra la carta viola — cioe' viola su viola. Contrasto della scritta: riposo 6,11 di giorno e 2,56 di notte; hover 1,09 di giorno e 2,15 di notte. 1,09 vuol dire che passando il mouse la scritta del pulsante d'azione principale del cruscotto sparisce. PERCHE' NON E' STATA RIPARATA CON I TRE GEMELLI DEL 22/8: li' il ruolo sbagliato era del token della famiglia; qui e' dell'hover — una superficie semitrasparente dove serviva un bianco piu' caldo — e il colore di un pulsante d'azione lo decide Marco (regola 8). La riparazione naturale, da confermare: hover:bg-primary-foreground/90, oppure una pastiglia leggermente ombreggiata. Criteri di accettazione: sull'hover la scritta resta sopra 4,5 in tutti e due i temi, misurata compositando l'alfa a mano e non con getComputedStyle; e l'hover scurisce invece di schiarire, come vuole la regola della console. Collegamenti: #202 (la stessa carta viola a gradiente), il blocco del 22/8 in CONTINUA.md.

---

### 146 · 201 · L'intestazione del pannello d'aiuto non segue il tema — *misurata il 22/8, trovata per strada mentre si riparava il suo hover*

**⛔ BLOCCATA** · **🤝 Io + Marco**

**Prossimo passo:** E' anche il motivo per cui la riparazione dell'hover del 22/8 e' arrivata solo a 5,71 di notte: il difetto e' a monte dell'hover, e va detto invece di sembrare un lavoro fatto a meta'.

**Confine completo:** Stato: ⛔ BLOCCATA — aspetta una decisione sull'idioma, che vive in otto file. Tipi: 🐛 correzione bug · 🎨 miglioramento grafico/UX. IL FATTO, MISURATO: src/features/editor/help/help-assistant.tsx:121 e' bg-gradient-to-r from-violet-50 to-fuchsia-50 — due colori Tailwind fissi, senza variante scura — dentro un pannello bg-card che di notte e' scuro. Sopra ci stanno un text-foreground e due text-muted-foreground, che il tema lo seguono. A riposo, tema scuro: il titolo esce a 1,01 e il testo secondario a 2,34. 1,01 e' il titolo del pannello d'aiuto, di notte, praticamente invisibile. PERCHE' NON SI TOCCA DI SLANCIO: la coppia from-violet-50 to-fuchsia-50 compare in 8 file (error.tsx, design-detail-client, projects-view, design-grid, template-card, resume-card, planner-calendar-sources-panel e questo). In sette e' il riempimento di un'anteprima mancante — nessuno ci legge sopra niente, ed e' legittimo; qui e' una fascia con del testo sopra. Ripararlo vuol dire decidere il trattamento notturno di un idioma condiviso, non cambiare una riga. ⚠️ E' anche il motivo per cui la riparazione dell'hover del 22/8 e' arrivata solo a 5,71 di notte: il difetto e' a monte dell'hover, e va detto invece di sembrare un lavoro fatto a meta'. Criteri di accettazione: deciso l'idioma, il titolo e il testo secondario di quella fascia restano sopra 4,5 nei due temi; e la decisione vale per tutti e otto i punti o dice esplicitamente perche' no. Collegamenti: #132 (tema unico), #200 (l'altra decisione di colore aperta).

---

### 147 · 202 · Manca il ruolo «velo chiaro su superficie scura» — *censite il 22/8: 48 righe col nome in prestito, i pixel giusti*

**🟡 PARZIALE** · **🤖 Io**

**Prossimo passo:** I pixel sono giusti; manca il nome.

**Confine completo:** Stato: 🟡 PARZIALE — 42 righe su 48 convertite il 23/8 (9e373cb7 → 084353df → 3e94ba81); il ruolo --su-scuro esiste. Tipi: 🔧 miglioramento tecnico. NON E' UN DIFETTO A SCHERMO, ed e' importante dirlo: sono 48 righe che usano un token di testo (--primary-foreground, bianco puro nei due temi) come velo chiaro sopra fondi scuri e fissi. I pixel sono giusti; manca il nome. Tre gruppi, censiti riga per riga nel rapporto dei gemelli, §4a: le pagine pubbliche su bg-[#0f1115] (attestato, invito, changelog, genera-immagini, tool-landing), le due carte a gradiente viola del cruscotto (resume-card, quest-panel, editor-onboarding) dove il gradiente e' scritto in chiaro e il commento del codice dice che resta identico nei due temi apposta, e il pomello dei sette interruttori. ⚠️ Il ruolo «giusto» di oggi sarebbe un peggioramento: mettere bg-background al pomello lo farebbe diventare un dischetto scuro su una pista grigia, perche' di notte --background e' inchiostro. Quindi non si tocca finche' il ruolo nuovo non esiste. Criteri di accettazione: un token dichiarato in globals.css per «velo chiaro su superficie scura», con il suo valore nei due temi; le 48 righe passate a quel nome; check:grafica fermo o migliore. Collegamenti: i tre gemelli riparati il 22/8, la revisione grafica. ⚠️ AGGIORNATA IL 23/8: il ruolo esiste. --su-scuro è in src/app/globals.css:151 (terna HSL, fuori dai due temi apposta) ed è esposto in tailwind.config.ts:82; 42 classi in 10 file sono migrate. ⚠️ La forma non è un dettaglio: dichiararlo come colore intero e consumarlo con var(...) gli farebbe perdere tutte le classi con l'alfa, in silenzio — misurato con Tailwind 3.4.19. Residuo misurato il 23/8: due soli usi di primary-foreground come fondo, anteprima-grande.tsx:310 e wordmark.tsx:34, da censire contro la premessa «fondo scuro fisso»; gli altri undici sono text-primary-foreground, cioè l'uso proprio del token.

---

### 148 · 213 · La trama del testo non torna riaprendo il progetto — *segnalato da Marco il 22/8 sul progetto 0f26ce72-297b-423e-b675-1b9dbfc00d29: «anche se viene registrato correttamente che ci deve essere l'opzione trame, chiudendo e riaprendo il progetto le modifiche non si vedono»*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** Criteri di accettazione: una prova che applica una trama, salva, ricarica e verifica che il fill sia ancora un Pattern e che il colore di base sia quello scelto; la stessa prova deve essere rossa oggi, o non prova nulla.

**Confine completo:** Stato: 🔴 REGISTRATA, non riprodotta. Tipi: 🐛 correzione bug. ⛔ Non è la #196 (le anteprime «Aa» dei riquadri del pannello, chiusa il 22/8) né la #204 (la lente dei pixel sulla tela vera): quelle due misurano il DISEGNO, questa riguarda il giro salva → chiudi → riapri, che nessuna prova percorre. QUELLO CHE HO LETTO, non supposto: textTexture è fra le chiavi salvate (src/features/editor/serialization-keys.ts:39), quindi il nome della trama entra davvero nel progetto — non è un difetto di salvataggio. Il sospetto sta nel ripristino, in tre passi: (a) text-effects.ts:77-82 — al salvataggio toObject sostituisce il fill col colore, voluto e corretto (evita di scrivere il motivo come PNG in chiaro dentro ogni salvataggio); (b) text-effects.ts:775-777 — al caricamento senzaTracciatiDelTesto cancella fill quando c'è textTexture; (c) text-effects.ts:592-596 — applyTextTexture legge poi baseFill(t) per ricordare il colore vero, ma quel colore è già stato cancellato al passo (b), quindi ricorda il ripiego. E soprattutto text-effects.ts:795: void applyTextTexture(o, texture) — la funzione è asincrona e nessuno l'aspetta, come il codice stesso dichiara nei suoi commenti (text-texture-motivi.ts:15-19: prezzo accettato per non sforare i 1.676.000 byte). L'IPOTESI DA PROVARE: se il salvataggio automatico scatta prima che la promessa si risolva, si salva il testo a tinta unita e la trama è persa per sempre. Criteri di accettazione: una prova che applica una trama, salva, ricarica e verifica che il fill sia ancora un Pattern e che il colore di base sia quello scelto; la stessa prova deve essere rossa oggi, o non prova nulla. ⛔ Regola 8: si riproduce e si misura, la correzione la autorizza Marco. Collegamenti: #196, #204, #214.

---

### 149 · 214 · Il testo con la trama «Punti» non si riesce a selezionare — *segnalato da Marco il 22/8 sullo stesso progetto: «"punti" non prende il focus in nessun modo, mentre righe quadrati e grana li posso evidenziare, selezionare e prendere il focus per modificarli»*

**🔴 NON INIZIATA** · **🤖 Io**

**Prossimo passo:** QUELLO CHE MI MANCA PER MISURARE: il JSON del progetto, per leggere coordinate, selectable, evented e ordine dei quattro oggetti.

**Confine completo:** Stato: 🔴 REGISTRATA, causa non trovata. Tipi: 🐛 correzione bug. QUELLO CHE HO GIÀ ESCLUSO leggendo il codice: il bottone «Punti» del pannello non è diverso dagli altri tre (stesso map su TEXT_TEXTURES, property-sections.tsx:597); il valore è coerente ({ value: "puntini", label: "Punti" }, text-effects.ts:512); il motivo non gira a vuoto (parametriMotivo dà passo: 7, mai zero, text-effects.ts:533). LE DUE PISTE APERTE, in ordine: (a) nella schermata di Marco la barra contestuale fluttuante dell'oggetto selezionato cade esattamente sopra la scritta PUNTI e può intercettare il clic; (b) i quattro riquadri di testo si sovrappongono e il clic prende sempre quello più in alto nello z-order. ⛔ QUELLO CHE MI MANCA PER MISURARE: il JSON del progetto, per leggere coordinate, selectable, evented e ordine dei quattro oggetti. Il database non è raggiungibile dal Linux — .env.local è vuoto, zero righe — quindi la misura è ferma finché non arriva una via d'accesso. Criteri di accettazione: i quattro testi si selezionano tutti con un clic, provato in browser; e il rapporto dice quale delle due piste era il motivo, non «è a posto». Collegamenti: #213 (stessa segnalazione), #196, #204.

---

</details>

## Completate — non tornano nella coda

Queste sono le attività che comparivano nell'ordine corrente e sono state
chiuse con una prova. Sono separate perché una cosa finita non deve rubare una
posizione a ciò che resta da fare.

| Stato | ID | Cosa | Prova sintetica |
|---|---:|---|---|
| ✅ **COMPLETATA** | **54** | **dominio breve alternativo** | Chiusa il 19/8. Marco ha deciso che si tiene il nome «Immaginia». Verificato: nessun'altra voce dipendeva dal nome (53 lavora sul nome esistente, pagine di marchio già allineate). |
| ✅ **COMPLETATA** | **105** | **105 Pubblicata con bebca8a7 e verificata sul VIVO il 18/8, anonima e black-box: l'editor della demo carica la tela (888×422 misurati), gli strumenti rispondono (pannello Testo aperto dalla barra), zero richieste verso /api/projects/demo in tutta la sessione, e la pagina dichiara la demo. Il seguito del testo storico resta come memoria: Quello che la voce chiedeva ora esiste e si misura: la demo resta interamente provabile, ma conservare o portare fuori il risultato apre la registrazione; nessuna richiesta parte verso /api/projects/demo; lo stato dice «Demo — non salvata». La prova anonima gira contro una build di produzione.** |  |
| ✅ **COMPLETATA** | **131** | **131 Controprove completate: 401/422/500 c'erano già (62 verifiche, 17/8); il 18/8 sono entrati il capolinea (con la conservazione in errore, Scarica e Apri nell'editor restano vivi: l'immagine non è ostaggio del registro) e l'idempotenza provata sui fatti (la riprova rispedisce ESATTAMENTE lo stesso corpo: stessa immagine, stessa chiave, niente rigenerato — il «409» della lista originale in questo flusso non esiste, il duplicato torna «conservata»). test-genera-immagini 66/66** |  |
| ✅ **COMPLETATA** | **158** | **158 Fatto il 17/8 (notte): MP3 (libmp3lame 192k) e WAV (pcm_s16le) ricodificati per davvero — niente più -acodec copy che cambiava solo contenitore — con i byte riconosciuti prima di dirlo, ripiego MP3→WAV dichiarato, video muto detto a parole, estrazione dal montaggio esportato e pagina pubblica /converti-video-audio in sitemap. Limite dichiarato come per la voce 6: nessuna prova automatica esegue ffmpeg.wasm davvero** |  |
| ✅ **COMPLETATA** | **180** | **180 I tre punti muti — il file trascinato, l'HTML incollato con data URL e il QR — passano da annunciaDopoInserimento: toast visibile solo al fallimento, e la mappa delle esenzioni del censimento resta vuota perché non servono più.** |  |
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
| ✅ **COMPLETATA** | **143** | **Rilevamento affidabile del browser per l'automazione** | CHIUSA il 23/8, e la riga diceva il falso da una settimana. Dichiarava «codice in un commit locale, non su main e non pubblicato»: il commit è facc038a, è del 16/8, ed è in main da allora — verificato con git merge-base --is-ancestor facc038a main. La prova:… |
| ✅ **COMPLETATA** | **147** | **«2 mesi gratis» solo sul pagamento annuale** | CHIUSA il 23/8, con la verifica sul sito VIVO che era l'unico residuo. Il codice è 732a8c66; il contrassegno vive in src/app/(marketing)/prezzi/badge-sconto-annuale.tsx, esiste solo se annuale è vero — sul mensile la funzione torna null, quindi non resta né… |
| ✅ **COMPLETATA** | **168** | **la cornice inserita non si rimpicciolisce** | CHIUSA il 20/8. La pista era sbagliata: la normalizzazione non funzionava in un verso solo, non funzionava in nessuno dei due. Per un fabric.Path larghezza e altezza sono solo il riquadro delle maniglie: al rilascio la sagoma tornava alla misura naturale del… |
| ✅ **COMPLETATA** | **196** | **nelle Trame l'anteprima «Aa» non si vede** | CHIUSA il 22/8, in tre commit: 26160621 le quattro trame, 1b1c2d7e il testo nero, a475f884 il cancello che impedisce il ritorno. I quattro riquadri dipingono di nuovo (righe 247, puntini 133, quadretti 250, grana 177 pixel su 7.200, di giorno) e npm run… |
| ✅ **COMPLETATA** | **197** | **la generazione fallisce sempre: il muro dei 60 secondi** | CHIUSA il 23/8, in due commit fusi con a6bcc931: 20c3706f — si molla a 50 s cronometrati invece di morire a 60 — e 787d4417, che spezza il lavoro in due tempi. La prova: src/app/api/[[...route]]/ai.ts:556 monta POST /generate-image/avvia, che accoda e torna… |
| ✅ **COMPLETATA** | **203** | **il contrasto notturno a 1,08 non era stato trovato** | CHIUSA il 23/8: il 1,08 È STATO TROVATO, ed era esattamente quello che la voce chiedeva. È #FFFFFF su #F5F6FA su /dev/dashboard-preview, su due elementi, di giorno e di notte allo stesso modo — e quel «allo stesso modo» è la firma della causa: non è un difetto… |
| ✅ **COMPLETATA** | **204** | **nessuno misurava la trama sulla tela vera** | CHIUSA il 22/8 sera, e nessuno l'aveva segnata: commit f8ddf09f, fuso con 5d0b6716. La prova: e2e/smoke-tela-effetti-pixel.ts (27.459 byte) esiste e si lancia con npm run test:e2e:tela-pixel. La lettera disegnata da Fabric con la trama addosso — l'oggetto che… |
| ✅ **COMPLETATA** | **205** | **nove voci di debito già corrette da togliere** | CHIUSA il 23/8, commit 9a12178f fuso con 66b9f4ed. La prova: e2e/test-contrasto-marketing.mjs:179-191 — dove c'erano le nove righe ora c'è il commento «Tolte il 23/8, dopo averle verificate una per una nel browser», e il DEBITO_NOTO passa da 31 voci a 22, con… |
| ✅ **COMPLETATA** | **206** | **/video era bianco su bianco di notte** | APERTA E CHIUSA il 23/8 — ramo grafica/pagine-utente, commit a3c7c2b9 fuso con aaefc5f7. Trovata dalla sonda del contrasto interno della voce 203, ed è il peggiore contrasto misurato in tutto il prodotto: 1,02. Il guscio di /video era un viola chiarissimo… |
| ✅ **COMPLETATA** | **207** | **la caccia ai gemelli dei ruoli diventa un cancello** | APERTA E CHIUSA il 23/8 — ramo grafica/cancello-ruoli, commit a5f24304 fuso con 006551d4. Fino a ieri «un token che nomina un TESTO messo a fare da fondo» si trovava a mano, una caccia per volta, e tornava. Adesso è una regola permanente:… |
| ✅ **COMPLETATA** | **208** | **le sonde cieche di notte erano nove, non due** | APERTA E CHIUSA il 23/8 — ramo sonde/censimento-notte, commit 44961120 fuso con ca961205. Il 22/8 se n'erano trovate due; il censimento le ha contate tutte: nove, e insieme misuravano 1.747 elementi in meno a ogni corsa. Adesso zero in meno. ⚠️ Due di quelle… |
| ✅ **COMPLETATA** | **209** | **la lente dei pixel sul resto dei cataloghi** | APERTA E CHIUSA il 23/8 — ramo prove/cataloghi-pixel, commit 095584bc fuso con cc82e7f0. Censite le cinque famiglie di src/features/editor/catalogs/ e portata la misura in pixel alle tre che si vedono e non l'avevano: 155 caratteri, 26 filtri, 19 pastiglie.… |
| ✅ **COMPLETATA** | **210** | **la terza lente, sul FILE che l'utente scarica** | APERTA E CHIUSA il 23/8 — ramo prove/file-esportato, commit db3747b3 fuso con 96a6e85c. Le due lenti esistenti guardavano i riquadri del pannello e la tela; nessuna guardava il posto dove un difetto costa di più, cioè il file che esce di casa.… |
| ✅ **COMPLETATA** | **211** | **le cifre di docs/STATO.html si derivano, nessuno le ricopia più** | APERTA E CHIUSA il 23/8 — ramo qualita/numeri-derivati, commit 38acef86 fuso con 0fac51a7. Nove numeri di docs/STATO.html erano ricopiati a mano da chi passava, e invecchiavano in silenzio: un documento che dichiara una misura e la porta vecchia mente con… |
| ✅ **COMPLETATA** | **212** | **la chiave personale non regala più i poteri da amministratore** | APERTA E CHIUSA il 23/8 — ramo sicurezza/ambiti-chiave, commit eb845f93 fuso con 813ccc89. La chiave personale riceveva tutti e nove gli ambiti a chiunque avesse fatto il login, e in src/app/api/[[...route]]/mcp.ts non esisteva nessun controllo che li… |
| ✅ **COMPLETATA** | **X01** | **Migrazione v53 per recesso e rimborso applicata** | Marco ha eseguito la migrazione dal pannello il 12/8. Il risultato è rimasto 74 voci applicate, ed è corretto: non sono 74 sole tabelle, ma l'inventario misto di tabelle, colonne e marcatori dello schema; recesso_richiesta era già compresa nelle 74. La salute… |
| ✅ **COMPLETATA** | **X04** | **Collegamento Google e GitHub provato su un account reale** | Il 12/8 ho eseguito uscita e rientro prima con Google e poi con GitHub nella sessione autorizzata. Entrambi hanno ricondotto allo stesso account marco.delia@gmail.com, con lo stesso profilo, piano Pro, stato dei due provider e progetto «Progetto senza titolo»… |
| ✅ **COMPLETATA** | **X13** | **Colore distruttivo più leggibile — applicato** | Approvato da Marco il 19/8 («SÌ, e subito: un colore d'avviso che non si legge è un difetto di sicurezza»). Token chiaro 45%→40%: misurato dipingendo la superficie vera, il testo d'avviso sulla tinta passa da 4,32 a 5,16; il riquadro auth torna al token… |
| ✅ **COMPLETATA** | **X90** | **Stripe live: otto prezzi e webhook completo** | Verificato il 10/8 in produzione: presenti: 8, attese: 8, nessun mancante/duplicato; endpoint con sette eventi, compresi rimborso e contestazione. |
| ✅ **COMPLETATA** | **X91** | **Search Console non segnala più pagine ingannevoli** | Il pannello Problemi di sicurezza mostra “Nessun problema rilevato”; la causa tecnica era già stata rimossa. |
| ✅ **COMPLETATA** | **X92** | **Credito OpenRouter disponibile** | Marco ha verificato 10,58 USD disponibili; le bozze ticket a pagamento possono funzionare e l'elenco dei ripieghi gratuiti è stato aggiornato. |
| ✅ **COMPLETATA** | **X93** | **CRON_SECRET protegge il cestino notturno** | La rotta pubblica passa dal vecchio 503 al 401 senza credenziali: la chiave esiste e il cron può autenticarsi. |
| ✅ **COMPLETATA** | **X94** | **Storage di produzione configurato e provato** | /api/storage-status dichiara 6/6 variabili e la prova reale ha scritto, riletto identico e cancellato l'oggetto. |
| ✅ **COMPLETATA** | **X95** | **Dominio principale attivo** | www.immaginia.com è il dominio vivo e canonico. |
| ✅ **COMPLETATA** | **X96** | **n8n self-hosted disponibile** | Istanza nostra attiva su n8n.primisugoogle.com; l'hosting non è più un blocco per le automazioni. |

<details>
<summary><strong>Apri lo storico completo delle 125 consegne e release</strong></summary>

Lo storico non è una seconda coda: documenta le consegne precedenti, dalla più
recente alla più antica. Il dettaglio e le prove restano in `ROADMAP.md`.

- ✅ 20 AGOSTO — voce 168 chiusa: la cornice si rimpicciolisce davvero
- ✅ 20 AGOSTO — voce 193 chiusa: la miniatura si controlla anche dove si scrive
- ✅ 20 AGOSTO — voce 194 chiusa: il crollo non era delle prove, era di node
- ✅ 20 AGOSTO — voce 189 chiusa: gli effetti del testo si tolgono davvero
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
