# ROADMAP Immaginia — audit integrale e piano di crescita (v18)

> **Il pannello Admin vede le immagini generate che Immaginia conserva — 12
> agosto 2026.** La verifica del codice ha dato una risposta precisa: oggi il
> server conserva nello storage e nella tabella `immagine_generata` soltanto le
> ultime **100 immagini degli abbonati reali**, insieme al prompt ricevuto dal
> modello, misure e data. Per gli utenti gratuiti l'immagine resta nella memoria
> della pagina e il solo testo della richiesta vive nel browser: chiudendo la
> pagina, l'immagine non è recuperabile. Inoltre l'Admin non ha né una rotta né
> una galleria globale. La nuova voce **117**, richiesta direttamente da Marco,
> aggiunge una sezione riservata agli amministratori autorizzati per vedere le
> immagini realmente conservate con prompt, proprietario, data e misure. Se si
> vorrà estenderla letteralmente a **tutte** le generazioni future, comprese
> quelle gratuite, prima andranno decisi informativa, consenso, durata,
> cancellazione e costo dello spazio: la roadmap non finge che quei file
> esistano già. Questo intervento è soltanto documentale.
>
> **La pagina di accesso parla con una voce propria, e due ipotesi AI tornano
> «da studiare» — 12 agosto 2026.** Marco ha approvato per `/sign-in` il titolo
> «Il tuo studio creativo. Intelligente, collaborativo, davvero tuo.» e il
> sottotitolo «Crea, collabora e automatizza con un’AI che comprende davvero il
> tuo progetto.». La superficie non va rifatta: il vecchio titolo e il resto
> dell'accesso passano già dal sistema i18n e sono presenti nei **32 dizionari**.
> La nuova voce **116** chiede quindi di sostituire il confronto diretto con
> Canva, aggiungere il sottotitolo e tradurre entrambi in tutte le lingue
> supportate, senza lasciare l'italiano scritto nel componente. La stessa
> rilettura corregge due promesse premature: PaddleOCR-VL è stato misurato a
> circa **1,9 GB** e non è una funzione browser; resta soltanto un possibile
> pilot Pro server asincrono da studiare. Per la voce **112**, i 18/21 MB dei
> due checkpoint indicano soltanto che il download sarebbe piccolo: non
> autorizzano l'uso commerciale finché codice, singoli pesi e dati di
> addestramento non sono verificati modello per modello. Questo blocco aggiorna
> soltanto la roadmap: **nessuna delle tre funzioni è stata implementata**.
>
> **Sette richieste sulla generazione entrano nella coda — 11 agosto 2026.**
> Verificati sul checkout Linux /genera-immagini, l'editor, la demo,
> l'autenticazione Google e le prove esistenti. Le nuove voci sono **105–111**:
> demo provabile ma non salvabile/condivisibile/esportabile; proporzioni native
> misurate dal file fino all'editor; clic e zoom del risultato; ottimizzazione
> trasparente dei prompt italiani; Home esplicita con uscita sicura; copia
> visibile su Google Drive; benchmark del preset Render 3D. La prova live
> precedente aveva restituito un 16:9 reale da **1216 × 688**: il limite
> generale al quadrato non esiste, mentre è confermato il ritaglio quadrato
> delle anteprime conservate e manca il controllo delle dimensioni ricevute.
> Il risultato generato non è cliccabile, ma il visore comune
> AnteprimaGrande esiste già e va riusato. Google oggi serve per l'accesso,
> non per salvare nel Drive personale. Il logo porta alla dashboard, ma non
> sostituisce un comando Home riconoscibile. Il prompt italiano arriva a FLUX
> senza traduzione o preparazione. Il Render 3D provato non è guasto: entra
> come controllo qualitativo ripetibile. Questo blocco registra soltanto la
> roadmap: **nessuna delle sette funzioni è stata implementata**.
>
> **Controlli locali isolati prima del deploy — 10 agosto 2026.** Il clone
> corrente di `origin/main` gira sotto l'utente non privilegiato `immaginia` in
> Podman rootless, con staging limitato a `127.0.0.1:3100`. Il flusso separa
> commit locali, verifica completa, backup e un solo push giornaliero; esiste un
> comando emergenza distinto, ma nessuno dei due pubblica senza conferma
> testuale. Il primo ciclo ha corretto la roadmap admin irraggiungibile quando
> era ancora privata, ha dato al dizionario OAuth estratto una superficie E2E e
> ha reso affidabile la chiusura del server staging su Linux. `npm run check`
> verde con **2527 test** e build; tutte le **15 suite browser** verdi, smoke
> **76/76**, editoriale **70/70**, zero flaky e zero rossi. In questa fase non
> e' stato eseguito alcun push o deploy.
>
> **Il cliente può chiudere l'assistenza — 10 agosto 2026.** Proposta di
> Federico, politica definita con Marco e consegnata: **Ho risolto** chiude
> subito il ticket; voto a tre livelli e commento arrivano dopo e restano
> facoltativi. Il pannello distingue stato, archivio e cestino: gli ultimi due
> accettano solo ticket chiusi, quindi nessun lavoro aperto sparisce dalla coda.
> Per i suggerimenti, **Roadmap e chiudi** scrive insieme titolo pubblico,
> stato, messaggio conclusivo e motivo: chiude la conversazione senza dichiarare
> finito il lavoro. Il premio Pro/Ultra è rinviato finché non può interferire
> con la beta. Build verde, browser **17/17**, ciclo puro **4/4**, 32 lingue e
> budget verdi.
>
> **La pagina prezzi segue il concept approvato - 10 agosto 2026.** La prima
> consegna aveva aggiunto contenuti senza tradurre la gerarchia visiva: il prezzo
> restava troppo in basso e le schede erano ancora muri di testo. Ora apertura,
> avviso beta, selettore e tre piani formano un blocco unico; a 375 px si vede
> gia' **Gratis 0 euro** nella prima schermata. Le schede mostrano le differenze
> decisive, il confronto e' raggruppato e la colonna Pro si legge a colpo
> d'occhio. Nessuna scorciatoia commerciale: rinnovo, mensile, beta e funzioni
> in arrivo restano espliciti e tutti i numeri arrivano dal listino. Build e
> percorso prezzi completi verdi, accessibilita' senza errori seri o critici,
> contrasto globale senza regressioni e debito preesistente sceso da 20 a 19.
>
> **Confronto, codici, FAQ e invito sulla stessa colonna - 10 agosto 2026.**
> La correzione precedente aveva allineato titolo e schede dei codici fra loro,
> ma aveva lasciato l'intera sezione 200px piu' stretta del blocco superiore;
> nelle FAQ titolo e domande partivano addirittura da due assi diversi. Misura
> pubblica: x=92,5 per confronto e invito, x=192,5 per i codici, x=40 e 152,5
> nelle FAQ. Ora le quattro superfici occupano la stessa colonna utile da
> **1.240px**, con scarto renderizzato **0px** sui due bordi; a 375px coincidono
> tutte fra x=20 e x=340. La prova automatica confronta l'intera pagina, non
> piu' soltanto titolo e schede dentro una singola sezione.
>
> **Il blocco codici e' di nuovo una sezione, non due assi diversi - 10 agosto
> 2026.** Marco ha trovato nella pagina intera uno scarto misurato di 159,5px:
> titolo a 40px, schede a 199,5px; inoltre le card avevano padding zero. Ora il
> contenitore da 1.120px appartiene alla sezione intera, titolo e griglia hanno
> **0px di scarto** e le schede hanno spazio interno esplicito anche sul
> telefono. Una prova nel browser misura posizione e padding renderizzati.
> La corsa completa ha inoltre impedito che il redesign cancellasse il percorso
> SEO: **Home / Prezzi** e il relativo `BreadcrumbList` sono di nuovo la stessa
> fonte, in forma centrata e compatta.
>
> **La voce attiva della navigazione si SENTE, non solo si vede — 5 agosto
> 2026.** Senza numero di release. La sezione corrente era marcata unicamente da
> `text-violet-700` / `bg-violet-100`: chi usa un lettore di schermo non aveva
> **nessun** modo di sapere dove si trovava. Ora `sidebar-item.tsx` rende
> `aria-current` (`page` sulle destinazioni, `true` sulle altre due forme), e
> `test-mobile-recovery` legge l'attributo invece della classe di colore.
> **Costo misurato su due build pulite: 35 byte** — da 423.325 a **423.360 su
> 423.500**, margine residuo **140**. Il tetto non è stato toccato.
> ⚠️ **Quei tre numeri sono del 5/8 e non sono più lo stato di oggi**: il 7/8 la
> voce 32 ha portato il pacchetto a **408.163** e il tetto a **410.500**, quindi
> il margine è **2.337**, non 140. La riga resta com'era perché racconta quanto
> è costata *quella* consegna, e riscriverla sarebbe riscrivere una misura. Che il
> legame vecchio fosse pericoloso non è un'opinione: misurato in browser,
> `/genera-immagini` è **viola senza essere attivo** (il badge «NOVITÀ» usa
> quelle stesse classi), quindi la prova era a un badge di distanza dal
> diventare verde per il motivo sbagliato. ⚠️ Questa nota arriva **dopo** il
> commit che descrive: quando è stata scritta, `ROADMAP.md` era occupato dal
> lavoro non committato di un'altra sessione, e prendere quel file avrebbe
> spinto a metà il lavoro di qualcun altro.
>
> **Barcode artistico — 3 agosto 2026.** Richiesta di Marco, consegnata: dentro
> «Codice a barre» c'è il selettore **Standard / Artistico**, ventinove sagome
> originali in sei categorie, e il **caricamento di un logo** SVG o PNG che
> diventa la sagoma delle barre. La geometria del codice non si tocca — x,
> larghezza, spazi, quiet zone e checksum restano quelli del generatore — e la
> fascia inferiore resta sempre regolare. **72 prove unitarie e 32 in browser**,
> fra cui la **decodifica**: l'SVG esportato si rilegge e la sequenza di moduli
> è identica a quella prescritta dallo standard, su tutti e sei i formati.
>
> **Il menu non promette piu' testi PSD modificabili — 3 agosto 2026.**
> Commit `b4991ff`, senza numero di release. La descrizione dell'import PSD
> diceva «oggetto separato e **modificabile**» in tutte e 32 le lingue: vera come
> oggetto, falsa come testo. Ora dice «Ogni livello diventa un oggetto separato.
> Le scritte sono immagini, non testo.» ⚠️ **Non** indirizza all'SVG: la riga
> dell'SVG parla di export da Canva, e da Photoshop non e' garantito — un
> consiglio che non si sa mantenere e' peggio del silenzio. Tenuta corta per una
> misura, non per gusto: la versione lunga pesava +2.177 B su 32 dizionari
> contro **356 B di margine** nel budget del peso editor; stretta, +759 B.
> La prova non guarda la frase (sarebbe agganciata a un testo tradotto) ma il
> **fatto**: il PSD di prova ha ora un livello di testo vero e si pretende che
> arrivi come immagine. **La voce 29 resta aperta**: corretta la frase, non la
> funzione.
>
> **Quattro voci della coda chiuse — 2 agosto 2026.** Dopo l'audit, Marco:
> «procedi fino al completamento con i punti da 1 a 5». Consegnati: gli avvisi
> SEO che **fermano** la consegna sulle pagine scritte a mano, i **diagrammi di
> flusso dal testo** (voce 5) e tre voci **hero** — zone sicure e punto focale
> (13), anteprima su quattro schermi (14), esportazione WebP/ZIP coi campi SEO
> (16). 54 prove unitarie nuove, due suite in browser nuove (13/13 e 19/19).
> **Senza numero di release**, come le due sezioni datate qui sotto: prendere un
> numero lega nove superfici a una versione, e con due sessioni sullo stesso
> clone è il modo più rapido per collidere. Le funzioni sono nell'elenco
> pubblico «Disponibile adesso», che è la superficie che le persone leggono.
>
> **Audit integrale — 2 agosto 2026.** Rilettura completa su richiesta di
> Marco, con verifica eseguita: typecheck pulito, i 21 gate di `npm run check`
> verdi, **13 suite del browser su 13 verdi**, e OAuth e MCP provati **in
> produzione** con `curl`. Cinque incoerenze trovate e corrette — fra cui una
> promessa già consegnata che era **viva su www.immaginia.com** e un gate che
> guardava un terzo della pagina che credeva di sorvegliare. La sezione è
> **✅ 2 AGOSTO — audit integrale**, più in basso. Nessuna funzione nuova: la
> versione non cambia.

> **Brief MCP minimo — 2 agosto 2026.** Con Immaginia selezionata, anche una
> frase nominale è una richiesta creativa: `create_complete_project` richiede
> soltanto `brief`; formato, nome, palette, testi e sei livelli modificabili
> vengono derivati lato server. La prova reale di routing in ChatGPT resta il
> criterio finale dopo la pubblicazione.

> Aggiornata: **12 agosto 2026** · ⚠️ **il numero di versione è fermo al 3 agosto e non è una svista**: dal 3/8 le consegne escono **senza numero di release** — con due sessioni sullo stesso clone un numero lega nove superfici e le fa collidere — quindi la versione qui sotto dice qual è stata l'ultima release **numerata**, non quanto è aggiornato questo file. Per quello c'è la data, e dal 9/8 un controllo la lega al blocco più recente di `CONTINUA.md`. Ultima numerata: (roadmap `2026.08.03-103`, **la pagina dei prezzi dice che non si può ancora comprare**) · precedente `2026.08.03-102`, **un conflitto adesso lascia una traccia, col ritardo dentro**) · precedente `2026.08.03-101`, **il salvataggio smette di cancellare chi ha scritto prima**) · precedente `2026.08.03-100`, **nove home editoriali, con RTL e CJK provati**) · precedente `2026.08.02-99`. · precedente `2026.08.02-98`, **il pulsante «collega» in ChatGPT: la seconda metà**) · precedente `2026.08.02-97`, **il server MCP si collega a ChatGPT, con OAuth 2.1**) · precedente `2026.08.02-96`, **il pannello di controllo diventa un indice, e sul telefono si usa**) · precedente `2026.08.02-95`, **il voto sulla roadmap: le regole, non il pulsante**) · precedente `2026.08.02-94`, **i warning del build sono dichiarati**) · precedente `2026.08.02-93`, **la pagina dei traguardi: un registro tenuto e mai aperto**) · precedente `2026.08.01-92`, **le briciole di pane su tutte le pagine, non su due**) · precedente `2026.08.01-91`, **il caricamento passa alla versione nuova**) · precedente `2026.08.01-90`, **una correzione che non correggeva**) · precedente `2026.08.01-89`, **un caricamento che falliva senza spiegare**) · precedente `2026.08.01-88`, **MUSA V2 calibrata: e la calibrazione dice di non toccare niente**) · precedente `2026.08.01-87`, **l'assistente propone, Marco conferma: moderazione e utenti**) · precedente `2026.08.01-86`, **un account limitato adesso sa di esserlo — e tre numeri dichiarati che non erano quelli veri**) · precedente `2026.07.31-85`, **le azioni di moderazione vere: la console smette di guardare**) · precedente `2026.07.31-84`, **il QR e i grafici a torta e a linea: la voce 18 chiusa**) · precedente `2026.07.31-83`, **le bozze ai ticket, e il codice che passa da una PR**) · precedente `2026.07.31-82`, **icone, adesivi, cornici e grafici**) · precedente `2026.07.31-81`, **bottoni veri, tabelle e caroselli**) · precedente `2026.07.31-80`, **un post completo in una chiamata sola**) · precedente `2026.07.31-79`, **l'MCP sa creare**) · precedente `2026.07.31-78`, **la matitina di «Da spuntare»**) · precedente `2026.07.31-77`, **una prova instabile che non sono riuscito a riprodurre**) · precedente `2026.07.31-76`, **il formato HERO c'è, e la coppia responsive ha un ostacolo con un nome**) · precedente `2026.07.31-75`, **il tetto sul peso dell'editor guarda dove il peso cresce**) · precedente `2026.07.31-74`, **la selezione a rettangolo come nei CAD**) · precedente `2026.07.31-73`, **la coda torna in cima, e smette di promettere il fatto**) · precedente `2026.07.31-72`, **lo spazio ha un limite, e la compressione lo fa bastare**) · precedente `2026.07.31-71`, **il flusso di revisione compare quando serve**) · precedente `2026.07.31-70`, **la bacheca: nome, contrasto, progetti, allegati e copertina**) · precedente `2026.07.30-69`, **pronti ad accendere gli annunci**) · precedente `2026.07.30-68`, **i premi arrivano in cassa, e «Immaginia o Canva?»**) · precedente `2026.07.30-67`, **il giro dei premi si chiude, e il prezzo esiste**) · precedente `2026.07.30-66`, **calendario, «Pubblicato», filtri della bacheca e programma premi**) · precedente `2026.07.30-65`, **chi si occupa della scheda e l'avviso per email**) · precedente `2026.07.30-64`, **la scheda della bacheca si apre**: descrizione, etichette, scadenza, checklist, commenti, colori e sfondo) · precedente `2026.07.30-63`, **le presentazioni AI col tuo brand** e **le clip video a velocita' variabile**) · precedente `2026.07.30-62`, **bacheche condivise** e **attestati sul profilo pubblico**) · precedente `2026.07.30-61`, **la bacheca completata**: le schede si aggiungono scegliendo un progetto, le colonne si trascinano e si rinominano, e una scheda si lascia cadere fra due schede) · precedente `2026.07.30-60`, **le bacheche che crei tu**: piu' bacheche col loro nome, colonne rinominabili, trascinamento col motore di Trello e la copertina del progetto sulla scheda — e il flusso di revisione non si perde) · precedente `2026.07.30-59`, **l'accesso segue il pagamento**: chi non paga non tiene piu' il Pro, tre giorni di tolleranza e blocco morbido, con l'avviso per mail e dentro l'app) · precedente `2026.07.30-58`, **altri tre**: un articolo si **toglie** dal sito dal pannello · il **#418 sotto carico** trovato e chiuso — era una data assoluta scritta dal server · l'**attestato si condivide come immagine**) · precedente `2026.07.30-57`, **altri tre**: template aperti **col tuo brand** · **blog scrivibile dal pannello**, con la porta vera — il sito lo legge · **barra delle aree** nell'admin, con l'indirizzo che la ricorda) · precedente `2026.07.30-56`, **altri tre della coda**: multi-brand (più kit a testa, con la chiave primaria spostata) · **avatar fuori dal database** (D4) · **CI in job paralleli** — sedici minuti di attesa diventano otto, e l'elenco delle suite adesso è scritto in UN posto solo) · precedente `2026.07.30-55`, **i primi tre della coda autonoma, chiusi**: il pulsante che CORREGGE nel Controllo qualità · indicare l'oggetto col dito (ultimo passo della 2i) · **export animato in GIF**, con codificatore LZW scritto da zero e una prova che rilegge il file) · precedente `2026.07.29-54`, 🔴 **SICUREZZA — «pagine ingannevoli» in Search Console**: un file caricato da un utente era una pagina del nostro dominio, e fra i tipi accettati c'era l'SVG. Chiuso su due strati) · precedente `2026.07.29-53`, **il ramo era rosso da cinque commit, e il blog non aveva una porta**: tre prove riparate, `/blog` collegato dalla home, ultimo accesso degli utenti nel pannello, e due controlli che si derivano dai file invece di essere frasi scritte a mano) · precedente `2026.07.29-52`, **Cestino raggiungibile e logo singolo**) · precedente `2026.07.29-51`, **«Post social» chiede dove pubblichi**: Instagram, TikTok, YouTube, Facebook… e poi la forma — prima creava sempre un quadrato) · precedente `2026.07.29-50`, **le cinque viste della Dashboard filtravano zero**: erano decorative dal 27/7 e la roadmap le dava per fatte — adesso filtrano, e sotto ci sono le sezioni) · versione precedente `2026.07.29-49`, **le code dicono la verità**: la roadmap pubblica prometteva come future sei cose già consegnate, e la coda locale ne teneva aperte otto; riallineate, con un gate che impedisce alla deriva di tornare in silenzio) · Prodotto: **www.immaginia.com** (revisione esposta nella roadmap pubblica) · anche immaginia.vercel.app

> **«Immaginia o Canva?» riscritta — 2 agosto 2026.** Senza numero di release:
> la 97 era già presa dall'OAuth, e questa non ha bisogno di un numero per
> esistere. Marco: «sembra una grafica fatta da un bambino». Il motivo non era
> il gusto — la pagina era in **Tailwind grezzo** mentre home, `/modelli` e
> `/rimuovi-sfondo` vivono su `immaginia-landing.css`: non era brutta, **era un
> altro sito**. Ora importa il foglio condiviso e il telaio comune, salito da
> `modelli/_chrome.tsx` a `features/marketing/site-chrome.tsx`. Aggiunti il
> **terzo piano (Ultra, 14,99 €/mese · 149 €/anno)** e il marchio «in arrivo»
> su Pro e Ultra, che oggi **non si possono comprare**: la fonte è
> `PIANI_A_PAGAMENTO_ATTIVI`, una riga sola. I modelli passano da «Centinaia»
> (falso: ne abbiamo **decine**) a «Decine, e ne nascono ogni giorno» — su una
> pagina il cui unico argomento è l'onestà, un numero gonfiato si verifica in un
> clic e porta giù anche le righe vere. `COSA_RESTA_GRATIS` allungata da 4 a 9
> voci: taceva **le tre funzioni per cui la gente compra Canva Pro**, che da noi
> sono gratis, e smentiva la tabella due sezioni più sotto.
>
> **Correzione immagini MCP — 1 agosto 2026.** La prova visiva col gelato ha
> mostrato il caso che `asset: 1` non copriva: riquadro 900×900, bitmap 256×256
> fermo nell'angolo. L'upload ora misura i pixel intrinseci e il JSON Fabric
> conserva quella misura applicando `scaleX`/`scaleY` fino al riquadro chiesto.
> La prova automatica pretende che un 1254×1254 occupi davvero 900×900.
>
> **Modelli AI fuori dalla build — 1 agosto 2026.** `npm run build` non
> scarica più BiRefNet e Whisper. I file arrivano alla prima richiesta da URL
> CDN legati a revisioni immutabili, passano dimensione + SHA-256 e soltanto
> dopo entrano nella cache del browser. Un download mancante o alterato
> fallisce in chiaro. Misura Vercel omogenea (entrambe le corse senza cache per
> il cambio Node): build **190,3 s → 162,8 s**; build cache **664,33 MB →
> 664,21 MB**. La cache resta uguale perché Vercel conserva `node_modules` e
> `.next/cache`, non i modelli generati in `public`; l'862 MB dell'audit era la
> vecchia chiave Node 24 e non è confrontabile. Output del deploy:
> **-142.235.304 byte** fra pesi e configurazioni.
>
> **Allineamento runtime — 1 agosto 2026.** CI e produzione usano Node 22:
> `package.json` lo vincola, i due job GitHub lo provano e Vercel lo usa. Una
> build verde in CI su una major diversa da quella di produzione non dice
> niente sulla produzione.
>
> Bussola: `docs/ANALISI-CANVA-2026.md` (studio Canva + princìpi UX).
> Obiettivo: tutto quello che Canva ti fa pagare, gratis — con un'esperienza
> utente ALTISSIMA. Regola d'oro: il contenuto È l'interfaccia (anteprime
> vere ovunque, mai icone generiche).
> **🎯 IDENTITÀ (Marco 21/7):** Immaginia = **studio creativo europeo, privacy-first,
> con automazione, collaborazione semplice e AI davvero consapevole del canvas**. Non
> solo dove crei: dove **impari, vieni scoperto, collabori e riusi liberamente ciò
> che è pubblico**, trasformando il lavoro in reputazione e opportunità. Provenienza
> e C2PA restano backstage facoltativo, non un messaggio morale né un vincolo al
> remix. (Correzione Marco 22/7; dettaglio in CONTINUA → "Visione / Identità".)
>
> **LEGENDA STATI** (solo queste 5 icone indicano lo stato):
> ✅ fatto e **live** · 🔶 fatto, da **validare** sul live · 🟡 **da finire** (iniziato) ·
> ⬜ **da fare** · 🔑 **serve Marco** (chiavi/account).
> 🔴 **In ROSSO = da fare / non finito / non online** → cioè ⬜ + 🟡 + 🔑 + tutto ciò
> che è gated dietro le chiavi. Vista colorata a colpo d'occhio: **`docs/STATO.html`**.
>
> ⚠️ **NON sono stati** le icone-decorative dei titoli di sezione (🔷 diagrammi,
> 🎬 video, 🎨 vistacreate, 🔍 feature-mining, 🛠️ skill, 📋 kanban, 🏢 business…):
> sono solo icone tematiche. Lo stato vero è nel testo (es. "FEATURE DA FARE").
>
> 🆕 **Correzione 24/7:** **n8n è NOSTRO**, ma vive su una macchina Linux
> separata in casa ed è raggiungibile da `https://n8n.primisugoogle.com/`.
> Non è sul VPS ServerPlan e non consuma le sue risorse.
>
> **Fonte di verità degli stati:** release e coda corrente in cima a questo
> file — vedi **🧭 CODA CORRENTE** qui sotto. Le sezioni chiamate **STORICO**
> conservano decisioni e fotografie del momento, ma i loro vecchi simboli non
> riaprono un lavoro chiuso. Il controllo automatico `test:roadmap-consistency`
> verifica versione e task canonici.
>
> 🆕 **Dal 31/7 (rel. 73) la coda esiste in UN posto solo**: `CODA_CANONICA` in
> `scripts/check-roadmap-consistency.mjs`. Le due code visibili — `docs/STATO.html`
> e la roadmap pubblica — sono **derivate** da lì e controllate nelle due
> direzioni: una voce aperta che manca è rossa, una voce chiusa che ricompare
> è rossa. Per chiudere un lavoro si sposta **una riga** in quell'elenco. Il
> motivo è scritto nella release 73: per sedici release questa regola ha
> indicato un posto vuoto, e ogni coda ha derivato per conto suo.

---

> **Decisione Planner del 12 agosto 2026.** La voce 86 descrive soltanto il
> motore e il sistema temi già conclusi. Le evoluzioni non vengono nascoste
> dentro una voce segnata come completa: sono le voci autonome **118–128**, in
> ordine di prodotto. Il Planner entra dalla Dashboard. Gratis resta uno
> strumento vero e bello, con «Made with Immaginia» soltanto sulla prima e
> ultima pagina; Pro e Ultra rimuovono la firma e monetizzano capacità, cloud,
> stampa professionale e lavoro commerciale, non un prodotto gratuito brutto.

## 🧭 CODA CORRENTE — 31/7, dopo la release 73 · **l'unico elenco valido**

> **Perché nasce adesso.** La riga 29 di questo file dice da sempre: «Fonte di
> verità degli stati: release e **coda corrente in cima a questo file**». In
> cima non c'era nessuna coda. L'unico elenco vivo stava **duemilaottocento
> righe più in basso**, dentro le note della release 49, e prometteva ancora
> «blog scrivibile dal pannello» e «barra delle aree nell'admin» — consegnati
> dalla release 57, **sedici release fa**. Una regola che nessuno può seguire
> perché il posto che nomina è vuoto non è una regola: è un permesso a
> improvvisare. Da qui in avanti la coda sta dove il file ha sempre detto.

### 🔢 L'ORDINE DI PRIORITÀ (3/8, chiesto da Marco)

> **Perché un ordine, e perché adesso.** La coda ha sempre detto *che cosa* c'è
> da fare, mai *in che ordine*. Con **80 voci aperte**, «scegli tu» vuol
> dire che l'ordine lo decide l'ultima cosa letta. Qui sotto c'è l'ordine, col
> criterio scritto accanto — **la tabella qui sotto resta il dettaglio**, questo
> è l'indice.
>
> ⚠️ **Il numero qui sopra è controllato**: dal 4/8 un gate lo confronta con le
> voci vere della coda canonica. Era «diciassette» quando erano quattordici.
>
> Il criterio non è la difficoltà: è **il costo di lasciarla aperta un mese**.
> Una bugia viva su una pagina pubblica costa più di una funzione che manca,
> perché la funzione che manca non la vede nessuno e la bugia sì.
>
> **🔄 Rivisto poche ore dopo, e non per ripensamento.** Fra la prima stesura e
> questa, l'altra sessione ha consegnato **undici commit** (fino alla release
> 102): tre voci di questo elenco erano già chiuse mentre lo scrivevo. Sono
> segnate ✅ qui sotto invece di essere cancellate — un ordine che nasconde ciò
> che è stato tolto non si può controllare.
>
> **🔄 Riscritto il 4 agosto, e stavolta il motivo è questo elenco stesso.**
> Marco ha chiesto una rilettura integrale. L'ordine scritto ieri mentiva in
> **quattro punti** dopo neanche un giorno di vita: dava per aperta la voce 31
> (Google Analytics), **consegnata ieri sera**; non conteneva affatto la voce
> 32, benché la sezione di GA scriva che sta «in cima allo scaglione 3» e
> benché sia nella coda canonica; saltava la posizione 4; e diceva
> «diciassette voci aperte» quando erano quattordici.
>
> ⚠️ **La causa non è la distrazione: è che questo elenco era la QUARTA coda,
> e l'unica non sorvegliata.** La voce 0a ha legato `CODA_CANONICA`,
> `docs/STATO.html` e la roadmap pubblica nelle due direzioni — poi l'ordine è
> nato lo stesso giorno, dentro lo stesso commit, e nessuno l'ha agganciato.
> Un elenco scritto a mano sopra tre elenchi controllati deriva più in fretta
> di quelli che sorveglia, perché chi chiude una voce tocca la tabella e non
> pensa all'indice. **Dal 4/8 non è più a mano**: quattro controlli nuovi in
> `check-roadmap-consistency.mjs` pretendono che le posizioni contengano
> esattamente le voci aperte, senza salti di numerazione e senza voci chiuse.
> Il conteggio scritto in questa riga è controllato anch'esso.

#### ⚠️ Prima di leggere l'ordine: che cosa c'è in corso (verificato il 3/8)

Marco: «verifica che non ci siano altri lavori in corso». Ce n'erano, e non
tutti erano visibili da qui.

| Dove | Che cosa | Stato reale (**rimisurato il 4/8**) |
|---|---|---|
| `main` | Le consegne di ieri fino a `614f002` | ✅ **CI verde, misurata**: `gh run list` dà `success` sull'ultimo commit, e la produzione serve proprio quella revisione (`/api/health` → `revision: 614f002`). Chiuse editoriale+RTL+CJK, la frase del PSD, il salvataggio concorrente, il listino e **Google Analytics** |
| Clone locale | ✅ **Pulito.** Il lavoro sui **tre livelli di abbonamento** — fermo non committato dal 3/8 alle 16:56 — è stato **chiuso il 4/8 su richiesta di Marco**: mancava una riga sola (`STRIPE_PRICE_ID_ULTRA` letta dal codice e non dichiarata), ed è per quella che `test:env` teneva rossa l'intera catena di `npm run check` |
| Rami `agent/*` | **quattro**, tutti con un commit solo e nessuno mai unito | ⚠️ `fix-styled-line-color` (7 file, 224 righe) e `stabilize-beta-security` (21 file, 2.451 righe) sono del **20 luglio** e stanno **444 e 445 commit indietro**: non si uniscono più, si rifanno. `immaginia-operating-system` (un solo documento, 462 righe) e `pomerania-shampoo-template` (un template + 117 righe) sono del 31/7, **88-92 indietro** |
| Pull request | **#7** (il documento) e **#8** (il template Pomerania) | ⚠️ Entrambe **bozze ferme dal 31 luglio**. La #8 è la più recuperabile: tocca solo file di template, e sarebbe l'**undicesimo** modello — vedi la voce 33 |
| Issue aperte | **#3** MCP remoto · **#4** Template Factory · **#5** sorveglianza giornaliera · **#6** otto template pilota · **#9** Creators | ⚠️ Nessuna citata in ROADMAP.md. **La #3 È CONSEGNATA — rimisurata l'8/8, e questa riga è rimasta indietro di 73 minuti.** ⚠️ La storia va letta con l'orologio, perché è la parte istruttiva: alle **21:05** del 7/8 il commit `f98155c` scrisse qui «quattro criteri non sono soddisfatti», ed **era vero in quel momento**; alle **22:18**, settantatré minuti dopo, il commit `47af58b` («voci 80 e 81 chiuse, e la issue #3 completata») fece il lavoro. Nessuno tornò a correggere questa riga. Non è stata una svista di giudizio: è un documento che descrive **un'ora prima**. Rimisurati l'8/8 i **sei** criteri di accettazione della issue (erano sei, non nove — il numero scritto qui era sbagliato pure lui): `assets:write` c'è (`mcp.ts`, `oauth/protocollo.ts`, `api-token.ts`), la rotta `/projects/:id/duplica` c'è e porta il commento «issue #3, 7/8», l'idempotenza c'è (`lib/idempotenza.ts`, `idem.prenota`, migrazione `v40`), il registro delle scritture c'è (**11** chiamate a `logActivity`), gli accessi senza ambito ricevono `insufficient_scope` con il challenge che dice quale mancava, e nessun token finisce nei log (verificato dalle 38 prove di `test-mcp-server`). ⚠️ **L'unico scarto vero, e va detto invece che nascosto**: il criterio dice «riceve `projectId` ed `editorUrl`», mentre la risposta porta `id` e `url: /editor/<id>` — **soddisfatto nella sostanza, non alla lettera**, ed è esattamente il tipo di differenza che ha prodotto due letture opposte di questa issue. ⛔ **Chiuderla su GitHub resta un gesto di Marco**, come per tutte le altre. La **#4** e la **#5** sono aperte davvero: `immaginia_create_template` non esiste, e l'unico workflow è `quality.yml`. Se la #5 fosse stata viva, `main` non sarebbe rimasto rosso dodici ore **e i 2.000 minuti non sarebbero finiti senza che nessuno lo nominasse** |
| `origin/staging` | 1 commit avanti, **56 indietro** *(erano 43 ieri)* | ⚠️ L'anteprima Vercel **esiste e risponde 200**; il codice del gemello è consegnato dal 2/8. Quello che resta vero è che **il gemello è fermo al 2 agosto** e il divario cresce da solo: +13 commit in un giorno. Nessuno spinge `main` su `staging`, e non c'è automatismo che lo faccia |

⛔ **Rami, PR e issue non li chiudo io**: sono sul profilo di Marco e chiuderli è
un gesto pubblico. Decidere che farne è nella lista «serve Marco».

#### 0 · Debiti di coerenza — ✅ **CHIUSI TUTTI E SEI il 3 agosto**

Non erano lavori nuovi: erano i motivi per cui i difetti degli ultimi giorni
passavano. Chiusi in due tempi — la **0a** da sola perché chiudeva una
categoria, le altre cinque in blocco su richiesta di Marco («prendile in
blocco»), con la **release 103**.

> **Che cosa è cambiato davvero.** Prima, una voce poteva sparire da una coda
> senza che niente diventasse rosso — è successo alla 30. Adesso l'elenco che
> sorveglia le code è a sua volta sorvegliato dalla tabella che tu leggi, in
> tutte e due le direzioni. E le tre lezioni che questi difetti hanno insegnato
> — un ramo rosso è già in produzione, un commento non è un collegamento, una
> frase-chiave non attraversa un a capo — non sono in un diario: sono in
> `CLAUDE.md` e in controlli che diventano rossi se qualcuno le toglie.
>
> ⚠️ **Quello che questi controlli NON possono fare**: nessuno di loro verifica
> che il *testo* di una voce sia ancora vero. La 0f l'ha dimostrato — la voce 25
> descriveva quattro home quando erano nove, e il gate era verde perché la voce
> **esisteva**. Contro quello serve rileggere, e non c'è automatismo che
> sostituisca la rilettura.

| | Che cosa | Perché prima |
|---|---|---|
| ✅ **0a** | ~~`CODA_CANONICA` va derivata da ROADMAP.md~~ | **Chiusa il 3/8.** Ogni riga porta il numero della sua voce, e sei controlli nuovi legano l'elenco alla tabella **nelle due direzioni**: una voce aggiunta alla tabella e dimenticata nell'elenco è rossa (era il caso della 30), e una riga rimasta nell'elenco dopo che la voce è sparita dalla tabella pure (era il caso della 7). Dettaglio e collaudo nella sezione **«3 AGOSTO — l'elenco che sorvegliava tutti»** più sotto |
| ✅ **0b** | ~~`PIANI_A_PAGAMENTO_ATTIVI` è codice morto~~ | **Chiusa dalla release 103.** La leggono davvero `/prezzi` e `/immaginia-vs-canva`; su `/prezzi` compaiono il contrassegno «in arrivo», l'avviso che oggi non si compra nulla e un pulsante che non promette un acquisto. Il contrassegno della promozione sparisce quando i piani non sono attivi. Un controllo verifica che la costante sia letta nel **codice**, non in un commento — che è dove si nascondeva |
| ✅ **0c** | ~~La sezione Creators non ha una prova in browser~~ | **Chiusa dalla release 103.** `e2e/smoke-creators.mjs`, nove controlli, quasi tutti in direzione **negativa**: che non torni a promettere denaro. Collaudata rimettendo nel DOM le frasi vecchie — quattro asserzioni su sette diventano rosse |
| ✅ **0d** | ~~Il changelog salta due funzioni del 3/8~~ | **Chiusa dalla release 103**, che le racconta: barcode artistico e transizioni video, uscite senza numero e mai annunciate |
| ✅ **0e** | ~~Un ramo rosso non ferma il deploy, e nessuno lo dice~~ | **Chiusa dalla release 103.** Scritto nella **regola 6** di `CLAUDE.md`, accanto alla riga sul deploy, con due controlli che gli impediscono di uscire in silenzio |
| ✅ **0f** | ~~La voce 25 descrive un mondo che non esiste più~~ | **Chiusa dalla release 103.** Riscritta in tutte e tre le code su ciò che resta vero: `page_content` senza dimensione lingua, cresciuto da quattro superfici a nove |

#### 1 · Bugie vive — piccole tutte, e su pagine che la gente legge

| | Voce | Perché in questa posizione |
|---|---|---|
| **1** | 🔴 **105** — demo senza salvataggio, condivisione o esportazione *(Marco, 11/8)* | /demo mostra «Salvato», Condividi ed Esporta. La demo deve restare interamente provabile, ma conservare o portare fuori il risultato richiede la registrazione e non produce effetti prima di essa. Nessuna richiesta di salvataggio per il progetto demo; stato esplicito «Demo — non salvata»; prova anonima dei divieti e dell'editing che continua. |
| **2** | 🔴 **106** — proporzioni native dalla generazione all'editor *(Marco, 11/8)* | La prova viva 16:9 ha restituito **1216 × 688**: il generatore non ha un limite generale 1:1. È confermato il riquadro quadrato con ritaglio nelle immagini conservate. Il server deve misurare il file ricevuto, rifiutare una proporzione diversa da quella richiesta e passare all'editor larghezza e altezza vere, senza tagliare o stirare in silenzio. |
| **3** | 🔴 **111** — clic e zoom sull'immagine generata *(Marco, 11/8)* | Oggi il clic sul risultato non fa nulla. Si riusa il visore comune AnteprimaGrande: clic o Invio apre, pulsanti/rotella/gesto a due dita ingrandiscono, il trascinamento sposta, il 100% ripristina, Esc/pulsante/tocco esterno chiudono. Su telefono il gesto non scorre la pagina; misure reali e proporzioni native restano visibili. |
| **4** | 🟠 **107** — prompt italiani ottimizzati prima della generazione *(Marco, 11/8)* | Il testo italiano arriva oggi direttamente a FLUX con la sola coda inglese dello stile. Serve una preparazione sul server che conserva l'originale, produce un inglese visivo conciso senza cambiare nomi, numeri, colori o negazioni e mostra il prompt interpretato perché l'utente possa correggerlo. Se il passaggio linguistico non risponde, si usa l'originale. |
| **5** | 🟠 **108** — Home esplicita e uscita sicura dall'editor *(Marco, 11/8)* | Il logo porta a /dashboard, ma non esiste un comando Home riconoscibile. L'uscita deve inviare le modifiche in attesa, aspettare la conferma e, se fallisce, offrire Riprova, Scarica una copia o Esci senza salvare. Il logo può restare un collegamento, ma non l'unica porta. |
| **6** | 🟡 **109** — salvataggio visibile su Google Drive *(Marco, 11/8)* | Non c'è già: Google serve per l'accesso, mentre il Drive documentato è un backup tecnico cifrato. Prima versione: consenso Drive separato, cartella scelta, permesso limitato ai file creati o scelti, progetto modificabile più anteprima, stesso file aggiornato tramite il suo id, token cifrato e revocabile. Immaginia resta la fonte principale; Drive è una copia unidirezionale. |
| **7** | 🟡 **110** — qualità verificabile del preset Render 3D *(Marco, 11/8)* | Il guasto non è riprodotto: la prova live era coerente e nel formato orizzontale richiesto. Serve una raccolta fissa di scene e un controllo su geometria, materiali, luce, fedeltà e proporzioni, così un cambio di modello o fornitore non peggiora il preset senza essere visto. |
| ✅ | ~~**104** — le icone tecniche per i diagrammi~~ | ⛔ **CHIUSA IL 10/8 COME DOPPIONE, ed era nata da un'analisi mia sbagliata — aperta e chiusa in poche ore.** Avevo letto **un solo array** in `shape-sidebar.tsx`, contato **48 icone**, e concluso che il pannello ne avesse 48, proponendo di portarne 375 da Tabler. ⚠️ **Tabler è già dentro dal 18 luglio**, insieme a Bootstrap e Material, con un `import()` dinamico che parte alle prime due lettere: **12.294 icone** contate dai pacchetti (5.237 + 2.716 + 4.341). Se l'avessi presa, avrei duplicato una libreria esistente e — peggio — rischiato di portarla nel caricamento iniziale, che il 21/7 fece passare l'editor da 465 a 752 kB. **Il difetto l'ha trovato Marco**, non un controllo. ✅ **Ma tre cose vere sono uscite lo stesso, misurate in browser il 10/8**: (a) `/diagrammi` dichiarava ai visitatori «non c'è una libreria di icone tecniche» ed **era falso da mesi** — «server» 7, «database» 41, «cloud» 130, «network» 23, «router» 7, «device» 239: riga corretta; (b) la libreria era **invisibile** finché non scrivevi due lettere in inglese, e «nuvola», «stampante», «telefono» trovavano zero — la prima cura fu una fila di sette parole cliccabili, e **i controlli l'hanno bocciata**: 151 byte compressi sul peso iniziale dell'editor contro un margine di 64. La regola 18 dice che il tetto non si alza, e pagando è uscita la cura migliore — una **mappa di sinonimi italiani applicata alla ricerca** (`SINONIMI` in `shape-sidebar.tsx`): «nuvola» → `cloud`, «rete» → `network`, «stampante» → `printer`, «dispositivi» → `device`, «telefono» → `mobile`, «cartella» → `folder`, «lucchetto»/«scudo» → `lock`/`shield`. Costa una frazione e non aiuta sette casi: fa funzionare **la ricerca**, dove una persona scrive quello che vuole. Misurato: «nuvola» 48 disegnate su 130 totali, «rete» 23, «stampante» 5, «dispositivi» 48 su 239 — dove prima erano zero, col controllo negativo che una parola inventata dà ancora 0; (c) la frase diceva «48 risultati» anche quando erano **130**, e adesso dice «primi 48 di 130». ⚠️ **`firewall` trova ZERO** su 12.294 etichette e per questo **non è nella mappa**: mandare a un termine che non trova niente è peggio che non mappare. Resta il solo residuo vero della voce. E finalmente c'è la prova che mancava da luglio, `e2e/smoke-icone-libreria.mjs`, 18 controlli nel gruppo `smoke` |
| ✅ | ~~**30** — la pagina dei prezzi promette due cose che il codice non fa~~ | **Chiusa il 5/8.** Le due righe false sono uscite da `/prezzi` — e con loro «rimozione dello sfondo», che era gratis e la stessa pagina lo diceva trenta righe più sotto. È entrata la cosa che mancava: **i modelli riservati**, l'unica che il codice riserva davvero. ⚠️ **E cercando le frasi ne è saltata fuori una seconda superficie**: la finestra del pagamento ripeteva quattro delle stesse bugie, in un posto peggiore — compare nel momento in cui uno decide se pagare. Allineata anche quella, con le due frasi false **cancellate** da tutti e 32 i dizionari invece che lasciate come chiavi morte |
| ✅ | ~~**83** — il testo bianco torna nero da solo~~ | **CHIUSA l'8/8, e la causa era una sola riga.** ⚠️ **Riprodotto in browser prima di correggere**, con la sequenza esatta: testo nero → si applica un'ombra (`effectBaseFill` = #000000) → si cambia il colore in **bianco** (schermo #ffffff, ricordato #000000) → si cambia effetto e **il testo torna #000000**. `baseFill()` leggeva il colore **ricordato PRIMA di quello attuale**: quel campo nasce per ricordare il colore quando il riempimento smette di essere un colore (con «contorno» diventa trasparente, con una texture un motivo), ma una volta scritto vinceva per sempre. Adesso il colore **attuale** vince, e il ricordo serve solo quando il riempimento non è leggibile. ⚠️ **«Senza che nessuno lo tocchi» si spiega**: non serve toccare il testo, basta una qualunque azione che riapplichi l'effetto — e il valore **salvato** era già quello vecchio. ⚠️ **Quello che NON è spiegato, e resta scritto**: il ritardo di mezz'ora. Nel codice non esiste nessun lavoro programmato, quindi questo meccanismo non lo produce; produce però esattamente il sintomo che si vede. Se dovesse ripresentarsi **con** questa correzione dentro, il colpevole è un altro e va cercato in `/admin` → attività, azione `project.save.conflitto`. Prova permanente in `smoke-forme-testo.mjs`, collaudata: col difetto dentro è rossa |
| ✅ | ~~**103** — chi compra Ultra riceve 5 GB invece di 100~~ *(era la **84**, rinumerata il 9/8: portava lo stesso numero della voce dello sfondo del 7/8, e il diario dell'8/8 se n'era accorto — «due sessioni hanno chiuso la voce 84 nella stessa ora» — senza che nessuno rinumerasse)* | **Chiusa l'8/8, da due sessioni insieme e con quattro correzioni.** `spazioDelPiano` prendeva un **booleano**: due soli livelli, quindi il terzo era *inesprimibile* — non un errore di calcolo, un livello che nel codice non c'era. Adesso sono **500 MB · 25 GB · 100 GB**, e i 25 GB del Pro hanno un conto sotto (R2 a 0,015 $/GB, il 5% del ricavo netto; il vincolo vero è l'AI, che costa dieci volte lo spazio). ⚠️ **E la prima chiusura ne aveva aperto uno peggiore**: lo spazio veniva risolto con `pianoDi`, che a beta aperta risponde «ultra» a chiunque — **100 GB a ogni iscritto**, cioè la bolletta che il commento del file vietava di regalare. Corretto con `pianoPerLeQuote`, che toglie **solo** la beta e non le decisioni prese da una persona. ⚠️ **E il listino canonico era rimasto indietro**: `prezzi.ts` diceva 25 GB, `listino.ts` 5.000 MB — due verità sullo stesso numero, che è la forma esatta del difetto che questa voce era. Allineato, e adesso lo tiene fermo una prova che pretende l'**uguaglianza**, non «almeno tanto» — la prima stesura chiedeva il minimo e sarebbe stata verde proprio sul caso che l'ha resa necessaria |
| **8** | 🔶 **33** — «e ne nascono ogni giorno» *(la frase resta: decisione di Marco)* | **La più piccola di tutta la coda, e la prima.** Tre righe di `/immaginia-vs-canva` dicono «Decine, e ne **nascono ogni giorno**» e «ne **aggiungiamo ogni giorno**». ⛔ **La frase NON si tocca: lo ha deciso Marco il 4/8** — «quando attiveremo n8n saranno decine al giorno». Quindi questa voce non è «correggi un testo», è **«fai quello che il testo promette»**, e il lavoro è la fabbrica dei modelli — cioè la **voce 9** (workflow n8n), che gira sulla sua macchina. ⚠️ **Chi riprende non riapra la discussione sul testo: è già stata fatta.** *(Questa riga diceva il contrario fino al 9/8 — «si chiude in due minuti riscrivendo la coda della frase» — mentre il dettaglio della voce, quattrocento righe più sotto, riportava correttamente il divieto. L'indice è quello che si legge per primo, quindi vinceva la versione sbagliata.)* **I numeri, al 9/8**: i modelli incorporati sono **14**, non 10, e l'ultimo è dell'**8 agosto**, non del 17 luglio — quattro ne sono nati l'8/8, costruiti dentro l'editor vero. Restano un debito dichiarato finché non nascono da soli: quattro in un giorno non sono «ogni giorno». La PR **#8** ne ha un altro pronto e mai unito |

#### 2 · Le tue richieste del 5 agosto

| | Voce | Perché in questa posizione |
|---|---|---|
| **9** | **53** — dossier sul marchio | ⚠️ È una **ricerca**, non un lavoro. Fuori dalla pagina pubblica: in UE vale il primo che deposita |
| **10** | **54** — dominio breve alternativo | ⚠️ **Già misurata: il TLD chiesto non esiste** (NXDOMAIN alla radice). Resta la decisione su `.ai`, che è tua |
| ✅ | ~~**51** — «Impostazioni» nel menu sotto l'avatar~~ | **Chiusa il 5/8.** Fuori da `DEST` in `sidebar-routes.tsx`, dentro `user-menu-analytics.tsx` come **collegamento vero** (`asChild` + `<Link>`). ⚠️ **Ha sfondato il budget e il tetto NON è stato alzato**: l'icona `Gift` è costata 335 byte in un chunk condiviso che l'editor scarica (423.695 su 423.500). Pagata estraendo le 29 chiavi di `support.*` — un pezzo della voce 32 — e il margine è **salito da 140 a 1.042 byte**. *(Quei due numeri sono del 5/8: il 7/8 la voce 32 ha portato il pacchetto a 408.163 e il tetto a 410.500, quindi il margine è 2.337. Restano scritti perché misurano quella consegna.)* Prova nelle due direzioni: a menu chiuso non compaiono da nessuna parte, a menu aperto sono `<a href>` |
| ✅ | ~~**52** — «Premi» nel menu sotto l'avatar~~ | **Chiusa il 5/8.** Fuori da `DEST` in `sidebar-routes.tsx`, dentro `user-menu-analytics.tsx` come **collegamento vero** (`asChild` + `<Link>`). ⚠️ **Ha sfondato il budget e il tetto NON è stato alzato**: l'icona `Gift` è costata 335 byte in un chunk condiviso che l'editor scarica (423.695 su 423.500). Pagata estraendo le 29 chiavi di `support.*` — un pezzo della voce 32 — e il margine è **salito da 140 a 1.042 byte**. *(Quei due numeri sono del 5/8: il 7/8 la voce 32 ha portato il pacchetto a 408.163 e il tetto a 410.500, quindi il margine è 2.337. Restano scritti perché misurano quella consegna.)* Prova nelle due direzioni: a menu chiuso non compaiono da nessuna parte, a menu aperto sono `<a href>` |

#### 2b · Le tue richieste del 7 agosto

> ⚠️ **Questa sezione nasce da un rimprovero, e va letto prima delle righe.**
> Marco, 7/8: «*è una cosa di cui abbiamo parlato in passato e avevi detto che
> l'avresti sistemata, e non l'hai fatto. Ecco un'altra dimostrazione di cose
> che dovevano essere inserite nella roadmap e anche dopo vari tentativi, vari
> controlli, non è stata più ritrovata: quindi una richiesta andata persa*».
> Ho cercato in tutte le conversazioni su disco — 64 file dal 18 giugno, i suoi
> messaggi e i miei — e **la richiesta non c'è**: le chat di Cowork, dove il
> progetto è nato, su questa macchina non ci sono. Quello che invece è certo e
> misurabile è l'altra metà: **in questo file non c'era**. «Sfondo» compariva 57
> volte, sempre per *togliere* lo sfondo o per il colore. Aveva ragione lui.

| | Voce | Perché in questa posizione |
|---|---|---|
| ✅ | ~~**84** — l'immagine di sfondo non si può spostare~~ | **Chiusa il 7/8, ed era fatta a metà, non mancante.** Mettere una foto come sfondo funzionava già (pannello «Sfondo» → Foto); quello che ne usciva però era un oggetto qualunque. Misurato in browser **prima** di correggere: `selectable: true`, `evented: true`, `hasControls: true`, e un `set({left})` la spostava. In tutto il progetto `isPageBackground` compariva in **tre punti** e non lo bloccava nessuno. ⚠️ **La scelta meno ovvia**: non è stato usato `applyLockProps` (il blocco «alla Canva» della voce #60), che lascia l'oggetto **cliccabile** apposta per poterlo sbloccare. Su un oggetto che copre tutto il foglio quello sarebbe il difetto: diventerebbe il bersaglio di ogni clic a vuoto. Serve `evented: false` — la stessa scelta del livello di ritocco del timbro clone (26/7). ⚠️ **E va riapplicato al caricamento**: `selectable`/`evented` non viaggiano nel JSON, quindi senza normalizzazione il blocco varrebbe *solo nella sessione in cui hai messo la foto* — difetto invisibile a chi lo prova subito. ⚠️ **Conseguenza obbligatoria**: siccome il clic ora le passa attraverso, il pannello ha «**Togli la foto di sfondo**». Un blocco senza via d'uscita è una trappola. ⚠️ **Ha sfondato un budget e il tetto NON è stato alzato**: `use-editor.ts` è arrivato a **2269 righe su 2245**. Pagato spostando `setBackgroundImage` in `utils/page-background.ts`, che è anche la sua casa giusta — il file scende a **2233**, cioè **12 righe più corto di prima** di questo lavoro. 9 unitarie + 14 controlli in browser, collaudati **due volte** — e la prima volta ha rivelato che due di loro passavano per il motivo sbagliato: misuravano il clic al centro del foglio, dove c'e' il rettangolo di prova |

#### 2c · Le tue richieste dell'8 agosto

| | Voce | Perché in questa posizione |
|---|---|---|
| ✅ | ~~**`/rimuovi-sfondo` smette di fingere, e il diario smette di contarsi male**~~ | **Chiuse il 9/8**, chieste da Marco dopo la rilettura («*procedi anche con il punto 1 e 2 dei tuoi*»). **(1)** La pagina pubblica era un **prototipo**: dettaglio e misure nel blocco «Due blocchi esterni» qui sopra, alla voce (b). **(2)** Il diario aveva **otto coppie di blocchi con lo stesso numero** — sette l'8/8 e una il 7/8 — perché due sessioni numeravano in parallelo, e la riga «Aggiornato» in cima a `CONTINUA.md` e a questo file diceva **3 agosto** sopra venti blocchi più recenti; la stessa data era stampata sulla **roadmap pubblica**, dove la leggeva chiunque. ⚠️ **Rinumerare ha rivelato una cosa che vale più della rinumerazione**: la posizione nel file **non è** l'ordine vero, perché ogni sessione inserisce sopra il *proprio* blocco precedente, non in cima — misurato, «la schermata di consenso» (commit delle 23:15) sta più in basso di un blocco delle 23:07. I numeri sono stati rifatti sull'**ora del commit letta da git**, l'unica misura disponibile. Tre cancelli nuovi: nessun giorno con due numeri uguali, la data legata al blocco più recente (non più alla versione, che dal 3/8 non si muove più di proposito), e la roadmap pubblica che deve dichiarare la stessa data |
| ✅ | ~~**la lista «Dove siamo» torna derivata, e stavolta qualcuno la sorveglia**~~ | **Chiusa l'8/8 sera**, chiesta da Marco dopo una rilettura integrale («*procedi con i punti 1 e 2*»). ⚠️ **Il difetto**: `docs/DOVE-SIAMO.md` dichiara in cima di essere generato — «*se dice una cosa diversa dalla roadmap, ha ragione la roadmap*» — e veniva **ritoccato a mano**. Misurato: diceva **62 voci aperte** quando erano 61, e dava alla voce 99 la posizione **62** invece della 61. La prova che fosse una mano e non il generatore sta nel generatore stesso: il suo ciclo stampa **sempre un numero** nella prima colonna, quindi la riga `\| ✅ \| 98 \|` che c'era dentro non poteva averla scritta lui. ⚠️ **E non era un caso isolato**: mentre scrivevo questa riga l'altra sessione stava chiudendo la voce 88 **con la stessa mossa**, lasciando indietro undici posizioni. Il difetto non è la distrazione di qualcuno, è che **la mossa a mano era possibile e nessuno la vedeva**. ⚠️ **Perché era invisibile**: «DOVE-SIAMO» compariva in **zero** script di verifica. Era la **quinta coda, e l'unica non sorvegliata** — la stessa identica forma del difetto che il 4/8 aveva colpito l'indice di priorità, che era la quarta. **La cura non è rigenerare il file**: è che `genera-lista.mjs` espone adesso `costruisciLista(roadmap, oggi)` e scrive **solo** quando lo si esegue, così il controllo può **rigenerare in memoria e confrontare**. Quindi non è sorvegliato il conteggio: è sorvegliato **il file intero**, e qualunque ritocco a mano diventa rosso. L'unica cosa esclusa dal confronto è la data, che cambia a ogni rigenerazione. ⚠️ **I fine riga si normalizzano prima di confrontare**: qui git riscrive i file in CRLF e il generatore produce LF — senza, il controllo sarebbe rosso su Windows e verde in CI, cioè peggio che assente. **Collaudato rompendolo in tre modi** (conteggio a mano, titolo cambiato, riga tolta): rosso tutte e tre le volte, e verde appena rigenerato. ✅ **E per strada sono uscite due righe che chiedevano a Marco `CRON_SECRET`**, fatto l'8/8: misurato, `/api/cron/cestino` risponde **401** dove il 7/8 rispondeva 503. Era il difetto che `LANCIO.md` dichiara il peggiore possibile — far rifare a Marco una cosa già fatta |
| ✅ | ~~**la console `/admin` prende la grafica nuova**~~ | **Chiusa l'8/8, in quattro fasi e un push solo.** Sorgente di verità: `design/immaginia-admin.html`, il prototipo approvato, entrato nel repo. Token in oklch nei due temi con l'interruttore che ricorda la scelta · rotaia da 264px che sotto i 920px diventa un cassetto · dieci componenti riusabili più `/dev/admin-ui`, che li rende in **tutti** i loro stati, e `smoke-admin-ui` con 29 controlli che li misura · contatori, grafici e contenitori collegati ai dati veri. ⚠️ **Tre differenze consapevoli dal prototipo, tutte misurate**: i token portano il prefisso `--adm-` perché `--border`, `--muted` e `--accent` esistono già in `globals.css` come terne HSL e ridefinirli in oklch darebbe `hsl(oklch(...))`; l'ambra del tema chiaro scende da L 0,68 a 0,56 perché su pannello bianco dava **2,99:1**, sotto il minimo — ed è il colore dei contrassegni di allerta; e la testata mostra il nome dell'area sotto i 920px, che nel prototipo non serve perché ogni sua schermata ha un titolo grande. ✅ **E i colori fissi sono spariti anche dal SORGENTE**, su richiesta di Marco: **594 occorrenze di 90 classi** convertite in 22 file — i token sono esposti a Tailwind, quindi il JSX nomina il ruolo (`bg-adm-surface`) e non il colore (`bg-white`). Il ponte di compatibilità è stato **tolto**, ed è la prova che la conversione è completa: se ne fosse rimasto un pezzo, il tema scuro avrebbe rimesso fuori i riquadri bianchi. Restano a mano **17 valori e apposta** — i veli bianchi e neri sopra le foto dell'anteprima di un progetto, che non dipendono dal tema. ⚠️ **E la conversione ha fatto emergere due colori sotto la soglia**: sopra i fondi tenui nati con questa fase, l'ambra dava **4,02:1** e il verde **3,82** nel tema chiaro. Scesi a L 0,52 e L 0,48, misurati contro il fondo peggiore dei cinque. A tenerli fermi c'è adesso `smoke-admin-aree`, che misura **ogni testo della console nei due temi** con un controllo positivo sulla sonda ⚠️ **E tre difetti li ha trovati una FOTOGRAFIA, non una prova** — l'8/8 sera, su richiesta di Marco «fammi vedere com'è venuta». Il cassetto stava **dietro la sua stessa tendina** (`z-index` 40 contro 50: sul telefono il menu era sfocato dal velo che apre lui) e **il prototipo ha gli stessi due numeri**, quindi il difetto era ereditato; nel tema chiaro il `<main>` si dipingeva un fondo dentro un guscio che ce l'aveva già, e si vedeva una **lastra grigia** che nello scuro non staccava; le card dei contatori tenevano **26px di vuoto** sotto il numero. ⚠️ **Le 17 suite erano verdi prima e dopo**: una prova dice che una cosa funziona, che sia guardabile lo dice solo un occhio — le due verifiche non si sostituiscono |
| ✅ | ~~**87** — «Community» esce dalla barra e va sotto l'avatar~~ | **Chiusa l'8/8**, chiesta da Marco guardando `/reputazione`. Terza applicazione dello stesso criterio, dopo Analytics (3/8) e Premi+Impostazioni (5/8): **la barra laterale serve a CREARE, il menu dell'avatar alle cose TUE** — e `/reputazione` è portfolio, critiche ricevute, disponibilità e richieste aperte, cioè la tua reputazione, non uno strumento con cui si fa una grafica. ⚠️ **Verificato PRIMA di spostarla che da telefono non si perdesse**: uscendo da `DEST` la voce esce anche dal pannello «Altro», che era la sua unica casa sul telefono — regge perché `navbar.tsx`, la testata mobile, monta lo stesso `UserButton extra={<VociMenuDashboard />}` di quella desktop. ⚠️ **Nessuna chiave nuova in trentadue dizionari**: `dash.nav.community` esisteva già in `en-dash.ts`, che quel file registra già. ⚠️ **E una bugia scritta trovata per strada**: `test-sidebar.mjs` aveva un controllo il cui messaggio diceva «Video Studio, **Community** e Template presenti» mentre gli indirizzi guardati erano `/video`, `/gallery` e `/modelli` — `/gallery` è «Pubblica». Era impreciso già prima; con Community fuori dalla barra sarebbe diventato un verde che afferma il contrario del vero. Rinominato senza toccare il controllo. Prove nelle **due direzioni**, scritte nello stesso momento: `test-sidebar` pretende che `/reputazione` NON sia più nella barra, `test-analytics-mie` apre il menu e pretende che sia un `<a href>` vero |
| ✅ | ~~**86** — Motore Planner e sistema temi — completato~~ | **Prima versione chiusa l'8/8, anteprima navigabile l'11/8, Atelier e libreria temi il 12/8.** Planner Studio conserva profili digitale/stampa/KDP, 7 formati, 4 sistemi, pagine anno/mese/settimana/giorno, tracker, note, link, segnalibri e il link per creare un singolo evento in Google Calendar, oltre a margini e abbondanza KDP. Il PDF vettoriale nasce nel worker e l'anteprima usa lo stesso renderer: frecce, selettore, miniature PDF reali, tastiera, 91/456 pagine e mobile. **Il sistema grafico non è più quattro palette su un solo layout:** Studio originale resta ufficiale e protetto, con le capsule ovali tagliate dai bordi della grafica approvata; otto famiglie cambiano realmente copertina, caratteri, fondi, header/footer, linguette, bordi, ritmo e pagine interne; Classico originale conserva palette e copertina storiche ed è visibile direttamente tra i Temi Immaginia. «Crea il mio stile» personalizza e salva snapshot completi. I temi account nascono privati; Pubblica/Aggiorna/Ritira gestiscono snapshot Community separati, e «Usa e salva copia» crea un tema personale indipendente. Revisioni e ownership impediscono sovrascritture e accessi incrociati; fallback locale 24 temi/256 KiB. Il Planner entra dalla Dashboard; il PDF Gratis mostra «Made with Immaginia» sulla prima e ultima pagina, mentre Pro e Ultra esportano senza firma. **Il motore resta chiuso senza fingere chiuse le evoluzioni:** i lavori successivi sono ora le voci autonome 118–128. |
| ✅ | ~~**85** — chi scrive le bozze di risposta ai ticket~~ | **Chiusa l'8/8.** Il meccanismo delle bozze c'era dal 31/7 (voce 19: l'assistente deposita, Marco approva); mancava **chi le scrive**. Marco: «mettiamo una llm che legge tutto il ticket e con delle regole che dare propone una risposta», sul modello del suo **OpenWA AI Bridge**, da cui è preso l'impianto: modello a pagamento predefinito, catena di gratuiti come ripiego, regole in un file. ⚠️ **Le regole non sono un'idea di come dovrebbe essere l'assistenza: sono la lettura degli otto ticket veri.** Sei su otto non contengono niente a cui rispondere — «non funziona», «qwerty», «Test 123456», un titolo senza testo — quindi l'impostazione si è capovolta: **di norma NON si scrive niente**, e la bozza è l'eccezione. La soglia dei 60 caratteri sta fra «la grafica delle icone» (21) e il report di Federico (383): misurata, non scelta a occhio. Tre strati: le esclusioni meccaniche in una funzione **pura** (`decidiSeProporre`), il giudizio nelle regole date al modello, e Marco che approva. ⚠️ **La scelta che conta di più**: la modalità **a pagamento** (predefinita) **non ripiega da sola sui gratuiti** se il fornitore tace. Sembra un servizio in meno ed è il motivo per cui la scelta esiste — i gratuiti sono gratis *perché* possono conservare quello che ricevono, e nei ticket ci sono email, indirizzi e password scritte per sbaglio. Si accende a mano con `ASSISTENTE_RIPIEGO_GRATUITO=1`. Terza posizione: **Ollama in locale**, che non manda niente fuori. 20 unitarie, collaudate rompendo le quattro protezioni una per una. ⛔ **Resta a Marco**: il credito OpenRouter — la chiave c'è da 24 giorni ma serviva solo i modelli gratuiti, quindi potrebbe essere a zero. Senza, nessuna bozza esce, e il log dice `402` invece di tacere |
| ✅ | ~~**118** — Planner nella Dashboard e firma del piano Gratis~~ | **Chiusa il 12/8.** Planner Studio non è più un comando dell'editor né una voce impropria del menu Esporta: è il quarto percorso della Dashboard e apre il configuratore senza creare un falso progetto quadrato. La policy arriva dal piano realmente pagante, non dall'accesso Ultra temporaneo della beta: solo Gratis riceve «Made with Immaginia», in una pill discreta dentro l'area sicura della prima e dell'ultima pagina; Pro e Ultra non la ricevono. La policy resta fuori da `PlannerSpec` e dagli snapshot dei temi, attraversa worker, export, anteprima principale, miniature e cache, così la pagina mostrata e quella scaricata non divergono. Prove: piano Gratis/Pro/Ultra, testo su prima/ultima e mai nel mezzo, anteprima dell'ultima pagina, launcher Dashboard desktop/mobile e assenza del vecchio ingresso nell'editor. |

#### 2d · Il lancio commerciale — mandato dell'8 agosto

> Marco: «*porta Immaginia online nel minor tempo possibile come prodotto
> pubblico realmente utilizzabile per utenti Gratis, clienti Pro e clienti
> Ultra*». Dieci blocchi, in quest'ordine perché ognuno dipende dal precedente.
> ⚠️ **Pro e Ultra non si dichiarano online prima delle transazioni vere.**

| | Blocco | Stato |
|---|---|---|
| ✅ | ~~**L1** — la sorgente canonica di prezzi, piani e quote~~ | **Chiusa l'8/8.** `listino.ts`: **zero import** (importare qui costò 1.245 byte sul pacchetto dell'editor, misurato) e **soldi in centesimi interi** — in virgola mobile `7.9 × 12` fa `94.80000000000001`, e su una fattura diventa il centesimo di differenza fra quello che il sito dice e quello che Stripe addebita. Dentro: le **tre fasce del Pro** (primi 500 · primo anno · rinnovo), che prima erano inesprimibili, le quote dei tre piani e gli **otto** nomi dei prezzi Stripe. `prezzi.ts` è diventato una resa. ⚠️ **Due firme cambiate di proposito**, e il compilatore ha trovato tre punti sbagliati: il peggiore è il **paywall**, che mostrava «5,90 al mese» e nella riga sotto offriva l'annuale a **79** — venti euro di troppo a chi aveva appena letto la promozione, e nessun test se ne accorgeva perché `mesiRegalati()` aveva valori predefiniti. E `statoPromo` aveva un solo prezzo mensile: i **59 €/anno dei primi 500 non avevano nessun posto dove stare**. `listino-server.ts` con `server-only`: il browser manda «pro»+«annuale», mai un identificativo di prezzo — senza, chiunque potrebbe comprare 149 € di Ultra per 5,90 sostituendolo negli strumenti di sviluppo. 14 unitarie, collaudate |
| ✅ | ~~**L2** — `/prezzi` rifatta: chrome, selettore mensile/annuale, tre schede, confronto, FAQ~~ | **Chiusa l'8/8.** Telaio condiviso, tre schede, tabella a undici righe che **su telefono smette di essere una tabella**, sette domande (anche `FAQPage`, da **lo stesso array** che rende i `<details>`), zero cifre nel JSX. ⚠️ **Il selettore non ha JavaScript**: due link a `?periodo=`, il server sceglie il prezzo — la scelta sopravvive alla registrazione perché sta nell'indirizzo, tastiera e lettori di schermo funzionano da soli, e **nessun listino passa dal browser**. ⚠️ **Tre difetti trovati misurando, non ragionando**: (a) a 320px la pagina sporgeva di 9px — `.btn` è `nowrap` e «Entra nella beta — è gratis» chiede 257px non spezzabili, e dentro una griglia il minimo di UN elemento detta la colonna di TUTTI, quindi sporgevano tutte e tre le schede; (b) **`/prezzi` non era nell'elenco del controllo axe** — la pagina su cui si decide di pagare, mai guardata: aggiunta, ha bocciato subito un contrasto a **4,06:1** sotto il minimo di 4,5; (c) la prova esistente pretendeva «7,90» scritto a mano, cioè conteneva **la mina che il suo stesso commento descriveva** venti righe sotto — sarebbe diventata rossa il giorno dell'accensione dei pagamenti. Adesso verifica l'invariante, collaudata su sei casi compreso il difetto vero del paywall. Misurata a 320/375/414/768/1280: nessuno scorrimento orizzontale, comandi ≥44px, 0 violazioni serie |
| ✅ | ~~**L3** — entitlement unico lato server~~ | **Chiusa l'8/8.** Le risposte a «chi ha diritto a cosa» erano **quattro**, non tre: `puoUsareIlPro`, `pianoDi`, `haPro` in `spazio.ts` e `usePaywall`. Due divergevano davvero, e nello stesso modo — leggevano solo la riga `subscription`, quindi **ignoravano un piano assegnato dal pannello** (una decisione umana, scritta nel registro) e l'**allowlist del proprietario**: Marco aveva 500 MB sul suo prodotto, e chi avesse ricevuto il Pro a mano si vedeva rifiutare i modelli riservati senza un errore da nessuna parte. Adesso la fonte è **una**, `pianoDi`, e la differenza fra «cosa può aprire» e «quanti gigabyte gli spettano» non è più una funzione separata: è una **regola dichiarata**, `pianoPagante()` in `piani.ts`, che toglie solo la beta. È pura, quindi ha i suoi unitari senza database. `haPro` non esiste più, e un cancello impedisce che torni. ⚠️ **Cosa NON è chiuso**: il client non sa ancora *quale* dei tre piani ha — `usePaywall` legge i permessi dal server e non li ricalcola (giusto così), ma conosce solo «attivo / non attivo». Serve al blocco L4 per la schermata di passaggio a un piano superiore |
| ✅ | ~~**L4** — Stripe: otto Price ID, Subscription Schedule, webhook idempotenti~~ | **Prima parte fatta l'8/8: il checkout sceglie fra gli otto.** Il browser manda `piano`+`periodicita`, mai un prezzo e mai la fascia — quella la conta il server dai posti rimasti. Se il prezzo di quella fascia non è configurato **rifiuta**, invece di far pagare altro. Riusa il cliente Stripe già esistente (senza, al secondo acquisto nascevano due clienti con la stessa email e il portale poteva aprire quello sbagliato). ⚠️ **La cosa che rendeva inutile tutto il resto**: la colonna `priceId` conteneva l'identificativo del **PRODOTTO** (`prod_…`), in tutti e due i punti che la scrivono — quindi la fascia non si sarebbe riconosciuta **mai** e chi comprava l'Ultra risultava Pro, in silenzio. ⚠️ **Tolto il «primo mese a 1 €»** per ordine di Marco, ed era già rotto: calcolava lo sconto su una sola delle tre fasce, e sulla promozione dei primi 500 lo sconto era **più grande del prezzo** — Stripe avrebbe rifiutato la sessione. ⚠️ **Un premio in mesi non si applica più all'annuale**: al 100% sulla prima fattura sarebbe stato un anno regalato per un invito. Le regole dei prezzi sono uscite in un modulo puro perché `server-only` impediva a qualunque test di importarle: 12 prove nuove, 5 cancelli nuovi, tutti collaudati. **Resta**: il passaggio di fascia dopo 12 mesi, **Seconda parte fatta l'8/8: il webhook non si ripete.** Stripe ritenta, e fino a oggi non c'era **nessuna** protezione: un `checkout.session.completed` riconsegnato faceva un secondo `INSERT` — una seconda riga nella tabella **contata** per i 500 posti, cioè un posto a 5,90 rubato a qualcuno. Adesso c'è un registro (`stripe_evento`, migrazione v41) e la deduplica è **una istruzione sola**, con la chiave primaria a fare da serratura: fra un SELECT e un INSERT ci starebbe un'altra consegna, e leggerebbero entrambe «non c'è». ⚠️ **L'ordine delle operazioni è tutto**: si prenota, si lavora, e se il lavoro fallisce si **libera**. Segnare «fatto» a monte avrebbe fatto scartare il ritentativo di Stripe, passando da «una riga doppia» a «un abbonamento pagato che da noi non esiste». Database irraggiungibile = **503**, cioè si rifiuta: è il verso **opposto** a `mcp-idempotenza.ts`, e va detto perché copiare quella scelta sembrerebbe naturale. ⚠️ **E la deduplica non basta**: `customer.subscription.deleted` porta la scadenza un giorno nel passato, e un `invoice.payment_succeeded` consegnato **dopo** la riscrive nel futuro — chi ha disdetto torna dentro. Sono eventi **diversi**, quindi la deduplica li lascia passare tutti e due e fa bene: serve una guardia sull'ordine, ed è la ragione per cui il registro salva anche il soggetto e la data dell'evento. 🔑 **Da fare dopo il deploy**: `/admin` → pulsante «Esegui la migrazione», dieci secondi. Finché non gira, il webhook risponde 503 a ogni evento. **Terza parte fatta l'8/8: i 500 posti, uno per uno.** Prima c'era solo un **conteggio in cache**, cioè una previsione — e per giunta sbagliato: contava `SELECT COUNT(*) FROM "subscription"`, quindi **chi comprava l'Ultra bruciava un posto della promozione del Pro**, e così chi entrava a prezzo pieno. Adesso i posti hanno una tabella loro (`posto_promo`, migrazione v42) e il numero **lo dà Postgres** con una sequenza: calcolarlo con un `MAX + 1` sarebbe una corsa fra due pagamenti simultanei. Unicità sull'**utente** (un posto a testa, qualunque periodicità) e `ON CONFLICT DO NOTHING`, perché il webhook può arrivare più volte. Il contatore legge il **massimo**, non il conteggio: col conteggio, cancellare una riga farebbe **risalire** il numero e si rientrerebbe a 5,90 dopo essere usciti. Si assegna nel webhook, e la fascia si legge dal **prezzo davvero pagato**, non dai metadati. ⚠️ **Si può sforare di poco, ed è voluto**: fra checkout e pagamento il prezzo è già fissato, quindi due persone sull'ultimo posto pagano entrambe 5,90 e lo prendono entrambe — l'alternativa sarebbe negare il prezzo a chi l'ha già pagato. 🔑 **Dopo il deploy**: `/admin` → «Esegui la migrazione»; in `tables` devono comparire `stripe_evento` e `posto_promo`. Il contatore riparte da zero, ed è corretto: la tariffa promozionale non è mai stata acquistabile. **Quarta parte fatta l'8/8: il rincaro dopo dodici mesi.** Stripe **non** passa dal prezzo del primo anno a quello di rinnovo da solo: senza, i due prezzi di rinnovo non li userebbe mai nessuno e il rincaro scritto sulla pagina non avverrebbe. La decisione — chi cambia, quando, verso quale — sta in un file puro con otto prove; la telefonata a Stripe è a parte. Le tre regole sono tutte «non fare niente», ed è il tipo di regola che rompendola non dà un errore: dà un rincaro a chi non doveva riceverlo. ⚠️ **Due trappole**: la durata si conta in **giri di fatturazione**, non in mesi (scrivere 12 su entrambi darebbe a chi paga l'annuale dodici ANNI scontati — lo stesso errore del premio in mesi, due volte nello stesso blocco); e `end_behavior: "release"`, perché il valore predefinito di Stripe a fine programma è **cancellare l'abbonamento**. ⚠️ **Questa parte non è provata contro Stripe vero**, ed è scritto nel codice: qui non ci sono chiavi e i prezzi non esistono ancora. La procedura di verifica col **test clock** è nel file e nel prompt per CoWork, e va fatta **prima** di accendere i pagamenti. **Il blocco L4 è chiuso lato codice**: resta solo la creazione dei prezzi veri su Stripe |
| ✅ | ~~**L4b** — il paywall vende solo il mensile~~ | **Chiusa l'8/8 sera.** Aveva **un pulsante solo**, cablato sul mensile, sotto un testo che diceva «con l'annuale 2 mesi sono in regalo»: **nominava un'offerta e poi non la vendeva**. Adesso la scelta è dentro la finestra, con l'**annuale preselezionato** — stessa decisione già presa su `/prezzi`, e per la stessa ragione: è il prezzo più basso al mese, aprire sul mensile vuol dire mostrare per primo il numero più alto. Nove chiavi nuove in **tutti e 32 i dizionari**. ⚠️ **DUE DIFETTI TROVATI COSTRUENDOLA, ED ERANO VIVI**: (1) il pulsante portava a un **vicolo cieco** — con `PIANI_A_PAGAMENTO_ATTIVI = false` gli otto prezzi su Stripe non esistono, il checkout risponde `400 «Prezzo non configurato»` e chi premeva riceveva un avviso rosso generico. `/prezzi` la distinzione la faceva già da giorni, ma era applicata a **una superficie sola**; (2) il riquadro del prezzo era **scritto a mano in italiano** dentro un prodotto in trentadue lingue — «Prezzo di lancio invece di… e chi entra adesso lo tiene per sempre» lo leggeva anche chi ha l'interfaccia in tedesco. ⚠️ **E la promozione dei primi 500 qui NON si annuncia**, di proposito: è un conto alla rovescia, e il numero dei posti lo sa solo il server. Una finestra che lo indovinasse mostrerebbe un contatore fermo — il modo più rapido di perdere chi torna. Il prezzo mostrato è quello del **primo anno**, vero sempre; chi è fra i primi 500 paga **meno** di quanto ha letto, mai di più |
| 🟡 | **L5-L6** — codici sconto · codice di segnalazione col registro append-only | **Fatti l'8/8 sera, e restano due cose.** **L5, il campo che mancava**: `/prezzi` prometteva da giorni «hai un codice sconto? si inserisce alla cassa», e **alla cassa non c'era dove scriverlo** — la sessione non lo chiedeva. ⚠️ Stripe non accetta `discounts` e `allow_promotion_codes` **insieme**: o il buono o il campo, altrimenti rifiuta la sessione, cioè un pagamento che non si apre. L'esclusione è scritta come un `if/else` su una cosa sola, quindi non si può sbagliare aggiungendo un campo più in basso. Vince il premio già maturato quando c'è (un mese di Pro vale 7,90 €, più di qualunque codice), e chi sceglie l'annuale il campo ce l'ha comunque — perché sull'annuale il premio in mesi non si applica mai. **La regola è uscita dalla rotta**: stava dentro un file `server-only`, quindi la cosa che decide se qualcuno riceve un anno di Pro gratis **non era coperta da nessuna prova**. Ora è `features/premi/sconti.ts`, 7 unitarie. **L6, il registro in coda** (migrazione v43): `premio_uso` aveva una colonna `pagato` riscritta in posto — quindi un pagamento **rimborsato o contestato** si poteva togliere solo cancellando il fatto che c'era stato, e nessuno poteva più dire *quando* una segnalazione era diventata pagante. Adesso una riga per fatto, mai modificata: `usato · pagato · annullato`. ⚠️ **L'ordine lo dà una sequenza, non l'orologio**: due fatti nello stesso millisecondo esistono (il webhook consegna in parallelo) e ordinandoli per data lo stato di un premio diventerebbe non deterministico. 8 unitarie. ⚠️ **NON PROVATO CONTRO STRIPE VERO**, come il blocco 4 e per lo stesso motivo: qui non ci sono chiavi e i prezzi non esistono. **RESTA**: (a) 🔑 iscrivere il webhook a `charge.refunded` e `charge.dispute.created` sul cruscotto Stripe — senza, il ramo del rimborso è muto; (b) ~~🔑 **«chi lo usa parte con uno sconto»** è ancora **mezza promessa**~~ — **la frase è uscita dalla pagina il 9/8**: chi usa un codice invito non riceve niente alla cassa, e finché non c'è quel numero `/prezzi` dice quello che succede davvero (un mese a chi invita, alla prima mensilità incassata). Quanto dare a chi lo usa resta **una decisione di Marco**, non un lavoro — ma non è più una bugia viva su una pagina che vende. ⚠️ **E il 9/8 sotto c'era di peggio**: lo stesso premio si poteva incassare **a ogni cassa aperta**, vedi la riga «i premi si spendono una volta sola» qui sotto |
| ✅ | ~~**L7-L9**~~ — persistenza immagini · quote AI e tetto di spesa · telemetria, pannello, interruttori | ⚠️ **PRIMA DI RIPARTIRE DA QUI, LEGGERE QUESTA RIGA.** L'8/8 sera Marco ha fermato una sessione che stava per cominciare L7: «attenzione potrei aver già fatto questo lavoro». Aveva ragione, e guardando il disco invece della roadmap è venuto fuori che le cartelle di lavoro sullo stesso repo sono **tre**, non due: `C:\immaginia` (main), `C:\immaginia-lancio` (ramo `lancio-commerciale`) e **`C:\immaginia-storage` (ramo `storage-tetto`)**. Quest'ultimo contiene **6 commit e 3.657 righe** — `storage-guard.ts` (632), `prenotazione-logica.ts` (328), `storage-raccoglitore.ts` (329), transazioni vere con neon-serverless, migrazioni e quattro file di prove fra cui `storage-tetto.test.ts` — cioè **L7 e la metà «storage» del tetto di spesa**, su ordine esecutivo di Marco. ⛔ **Quel ramo non è su GitHub**: esiste solo su quel computer. **Fatto l'8/8 sera su main**: la voce **88**, cioè la quota AI per piano, che è l'unica parte di L8 che il ramo `storage-tetto` non tocca — il tetto dello **storage** e il tetto dell'**AI** sono due cose diverse. **RESTA**: fondere `storage-tetto`, e L9 (pannello e interruttori), che va scritto **dopo** quella fusione perché deve mostrare tutti e due i tetti  **✅ CHIUSO IL 9/8.** `storage-tetto` è stato fuso e spinto (le tabelle `storage_*` sono fra le 65 verificate in produzione), quindi L7 c'è. **L9 fatto il 9/8**: «quanto stiamo spendendo» era una domanda **senza risposta** — il consumo si contava dall'8/8 e non lo guardava nessuno, e un numero che nessuno vede si scopre dalla fattura. Adesso `/admin → Sistema → Consumi AI` dice quanto è stato consumato questo mese contro il tetto, **da dove viene** (per tipo di operazione e per persona: la domanda subito dopo «quanto» è «è una persona sola?») e porta **due leve**: il tetto, e l'interruttore che spegne l'AI per tutti. ⚠️ **Perché servono tutte e due**: la quota per piano (voce 88) protegge da UNA persona che consuma troppo, non da noi — un difetto che rilancia in ciclo, una campagna che porta mille iscritti in un'ora, un modello che cambia prezzo. In quei casi ogni singola quota è rispettata e il conto totale è comunque fuori controllo. ⚠️ **L'interruttore vince sul tetto**, e l'ordine non è estetico: se il conto del consumo smettesse di funzionare e tornasse zero, il tetto direbbe «acceso», e l'unica cosa che deve continuare a valere è la decisione di una persona. ⚠️ **Spento non vuol dire rotto**: le rotte rispondono con un motivo, non con un errore generico. **⛔ E IL TETTO DELLO STORAGE È ANCORA CHIUSO, il 9/8 sera.** `scritture_bloccate` nasce a `true` — giusto: un contatore a zero con le scritture aperte direbbe «vuoto» di un bucket che vuoto non è — ma finché lo è **il caricamento di un file risponde 507**. Salvare un progetto funziona lo stesso: miniatura e immagini restano dentro il database, che è il ripiego previsto. ⚠️ **L'errore peggiore della giornata**: il tetto era stato spinto **senza nessun modo di aprirlo** — nessuna rotta, nessun pulsante, nessuno script, l'unica via era una riga di SQL a mano sul database di produzione. Una porta che si chiude e non si riapre non è prudenza, è un guasto. **Corretto il 9/8 sera**: `/admin → Manutenzione → «Spazio su R2: apri o chiudi le scritture»`, messo **subito dopo la migrazione e prima del cestino**, perché chi ha appena migrato deve trovare lì il modo di aprire senza cercarlo. ⚠️ **Aprire pretende un numero, chiudere no**: per aprire si dichiara quanto spazio è **già** occupato, perché il contatore parte da lì e partire da zero su un bucket pieno costruisce il tetto su un totale falso; chiudere si può sempre, senza argomenti, perché quando qualcosa va storto il gesto giusto dev'essere anche il più facile. ⚠️ **E il numero è quello dell'ACCOUNT, non del bucket**: i 10 GB gratuiti di R2 si contano per account e i bucket sono **due** (`immaginia` e `knowledge-os-raw-dev`, verificato sul pannello Cloudflare) — il tetto di 8 GiB dava per scontato che la franchigia fosse tutta nostra. **⛔ RESTA A MARCO**: leggere quel numero e premere «Apri le scritture». Finché non lo fa, i caricamenti sono fermi. **RESTA A ME**: le **otto prove di concorrenza**, scritte e mai eseguite perché su quel computer non c'è nessuna `DATABASE_URL` — sono le uniche che dimostrano la correttezza sotto carico, e servono il ramo di prova su Neon. **✅ LA RICONCILIAZIONE È FATTA IL 9/8**, in sola osservazione: il pulsante «Conta quello che c'è davvero su R2» elenca il bucket, lo confronta col registro e dice quanti oggetti sono **orfani** (su R2 e non registrati: si pagano e nessuno li conta) e quanti **fantasmi** (registrati e inesistenti: occupano quota senza esistere). ⚠️ **Non scrive niente** — né su R2, né sul registro, né sui contatori — e una prova lo verifica, collaudata infilandoci dentro una cancellazione di nascosto. E **il campo si riempie da solo** col numero misurato: era l'unico passo che chiedeva di leggere un pannello esterno e trascrivere una cifra, cioè il punto in cui si sbaglia. ⚠️ **E DALLE SCHERMATE DI MARCO È USCITO UN DIFETTO CHE NESSUNO CERCAVA**: il pannello Cloudflare dichiara «July 16 – August 16», cioè il ciclo di fatturazione si rinnova il **16**, non il primo del mese — e `periodoDi()` usava il mese di calendario. Non è estetica: il nostro contatore si azzerava il 1º agosto e Cloudflare no, quindi dal 16 luglio al 1º agosto 900.000 operazioni più altre 900.000 dal 1º al 16 facevano **1,8 milioni dentro un ciclo da un milione**. Il tetto permetteva quasi il doppio di quello che dichiarava, e la differenza sarebbe finita in fattura. Corretto con `GIORNO_RINNOVO = 16`. **Misurato il 9/8 dalle sue schermate**: 238,24 MB occupati in tutto l'account (`immaginia` 21,59 MB su 82 oggetti, `knowledge-os-raw-dev` 216,65 MB), cioè il **2,4%** dei 10 GB gratuiti, e utilizzo fatturabile **$0.00**. **✅ TETTO APERTO IL 9/8** dal pannello, con 20,5 MB dichiarati su misura. ⚠️ **E aprirlo ha fatto uscire due difetti che solo il sistema vivo poteva mostrare.** (a) Il contatore delle letture segnava **700** con il registro ancora vuoto: non erano 700 letture, erano **sette istanze che si erano prese cento letture a testa** — su Vercel le istanze sono tante e brevi, e il blocco da cento le faceva sprecare quasi tutte. Il verso dell'errore è comodo per i soldi e **pessimo per il prodotto**: il contatore sarebbe arrivato a sette milioni senza che nessuno avesse letto niente, e da lì **ogni immagine del sito avrebbe risposto 503 fino al 16**. Adesso il blocco parte da 5 e cresce solo se l'istanza serve davvero. (b) **«Elimina definitivamente» non eliminava niente**: la rotta faceva `DELETE FROM project` e basta, lasciando gli oggetti su R2 pagati per sempre, le righe di `user_file` che toglievano quota, e nessun modo di ritrovarli — la corsa notturna parte da `project`, e quella riga era appena sparita. **Chiuso il 9/8**: il corpo distruttivo è uscito in `distruggiProgetto()` e lo usano tutte e due le porte; la proprietà si accerta **prima**; e `cancellaFile` guarda **anche il bucket**, non solo il registro — che il 9/8 aveva zero righe contro 82 oggetti, quindi da solo il primo pezzo non avrebbe cancellato niente. **✅ E IL RITENTATIVO BLOCCATO, chiuso il 9/8**: se un caricamento si rompeva dopo la prenotazione, riprovare con la **stessa** foto produceva la stessa chiave — sono derivate dal contenuto — e l'indice unico faceva fallire l'INSERT con un errore che la rotta non sapeva leggere: **502 muto, per ventiquattro ore**, perché a sbloccarlo era solo il raccoglitore che gira una volta al giorno. Adesso la prenotazione viva si **riusa** invece di sbatterci contro. ⚠️ È sicuro e non è una scorciatoia: la chiave è immutabile e derivata dal contenuto, quindi riscrivere gli stessi byte non ha effetti collaterali, e i byte restano contati **una volta sola** perché la prenotazione è la stessa. Vale anche per una prenotazione **ambigua** — lì il dubbio è «il PUT è atterrato?», e riprovarlo lo scioglie invece di lasciarlo per otto controlli e poi la quarantena. Non si riusa quella **di un altro** né una con un **contenuto diverso**, e la corsa che resta produce «riprova fra qualche secondo» invece dell'errore grezzo di Postgres. **✅ E IL MOLTIPLICATORE NASCOSTO, chiuso il 9/8**: il client S3 non impostava `maxAttempts`, quindi valeva il predefinito dell'SDK — **3** (verificato leggendo `@smithy/core`: `DEFAULT_MAX_ATTEMPTS = 3`, condizione `attempts < maxAttempts`). Su un 429 o un 503, cioè **proprio quando R2 è sotto carico**, una chiamata diventava fino a **tre richieste fatturate** mentre il contatore ne segnava una. ⚠️ Il difetto non era la lentezza: **il tetto non limitava la bolletta**, e tutta l'aritmetica su cui poggia questo lavoro («900.000 sotto il milione») aveva dentro un moltiplicatore fino a 3 — quindi «zero addebiti dimostrabile nel caso peggiore» **era falso**, e una promessa falsa sui soldi è peggio di un limite più basso. Corretto con `maxAttempts: 1`: **una operazione contata è una operazione fatturata**. ⚠️ Il prezzo, detto: un guasto passeggero non viene più assorbito in silenzio — per le scritture non è grave (riprovare riusa la prenotazione), per le letture si vede un'immagine rotta che un ricaricamento sistema. **✅ E I CONTATORI ADESSO SI POSSONO FAR SCENDERE, dal 9/8**: prima c'erano solo «apri» e «chiudi», e se i byte impegnati o le operazioni si gonfiavano l'unica uscita era **una riga di SQL a mano sul database di produzione** — il pannello mostrava il numero e non offriva niente accanto. Adesso: **«Libera le prenotazioni mai partite»** più vecchie di N ore (il permesso non è l'età, è `inviata_il IS NULL`, cioè la prova scritta che nessuna richiesta è mai uscita — e la ricontrolla `annulla()` sotto lock, riga per riga), e **«Riscrivi i contatori delle operazioni»** coi numeri letti su Cloudflare, che è la fonte autorevole mentre il nostro conteggio è una previsione. ⚠️ Tutti e due **pretendono un'affermazione, non un clic**. ⚠️ È servito anche allargare `annulla`: c'era un percorso che rendeva certe prenotazioni **irraggiungibili per sempre** — se l'istruzione che scrive `inviata_il` falliva, la riga finiva `ambiguo` con `inviata_il` vuoto, e `annulla` accettava solo `prenotato`. Ciò che autorizza l'annullamento non è l'etichetta dello stato: è la prova che nessuna richiesta è uscita. **✅ E LE MINIATURE VECCHIE, chiuse il 9/8**: la chiave è derivata dal contenuto, quindi ogni salvataggio che cambia qualcosa ne produceva una nuova — e **nessuno toglieva la precedente**. L'editor salva con mezzo secondo di ritardo e la rigenera ogni volta: cento salvataggi in un'ora sono ~3 MB per progetto, **per sempre**. ⚠️ E non dava **nessun allarme di divergenza**, che è ciò che lo rendeva insidioso: sono byte veri, scritti da noi e contati da noi, quindi la scansione avrebbe detto «registro e bucket coincidono» — il primo segnale sarebbe stato il tetto che rifiuta tutto a spazio finito. Adesso salvare toglie le precedenti dello stesso progetto. ⚠️ **E non costa niente**: l'elenco lo dà Postgres e non R2 (elencarle su R2 sarebbe **una operazione Class A per salvataggio**, sulla classe scarsa), e su R2 la cancellazione non è fatturata. Prima l'oggetto poi la riga, e la pulizia **non può far fallire il salvataggio**. **✅ E «ADATTA IL RIQUADRO», chiuso il 9/8**: la chiave veniva da un identificativo a caso, e accanto c'era scritto «il contenuto ritagliato è sempre diverso, quindi un hash non deduplicherebbe niente». ⚠️ **Era falso**: il ritaglio è deterministico — stessa immagine, stessa cornice, stessi byte — e in quel percorso non c'era nessuna sorgente di casualità a parte l'identificativo stesso. Due clic sullo stesso ritaglio producevano **due oggetti da mezzo megabyte** dentro la quota di quella persona, per sempre. Adesso la chiave viene dal contenuto e il secondo clic **salta la scrittura**. ⚠️ La parte istruttiva è **come il difetto si è difeso**: un commento che spiega perché una cosa non si può fare impedisce a chi passa dopo di provarci — e quel commento l'avevo scritto io il giorno prima. ⚠️ **Non corretto, perché non esiste**: il rilievo chiedeva anche di cancellare `fit-box/` quando sparisce un utente, ma **la cancellazione dell'account non esiste nel prodotto** — nessuna rotta, nessuna funzione. E gli oggetti già accumulati restano: un ritaglio è referenziato dal JSON del progetto, quindi cancellarlo romperebbe il disegno. **⛔ RESTANO 9 RILIEVI** dalla revisione fatta a tetto aperto — e l'elenco qui sotto è stato **riscritto il 9/8 sera**, perché continuava a citare due cose già chiuse (i tentativi del client S3 e le miniature vecchie): una coda che non si aggiorna fa lavorare due volte sulla stessa cosa. **✅ (a) IL CHECKSUM TRONCATO, chiuso il 9/8**: la bonifica teneva i primi 32 caratteri dello sha256 mentre il salvataggio ne usa 64, quindi gli stessi byte producevano **due chiavi e due copie** — e le copie erano **invisibili agli strumenti**, perché stanno entrambe nel registro e la scansione dice «tutto coincide»: un difetto che raddoppia lo spazio **e supera il controllo che dovrebbe trovarlo**. ⚠️ Il commit che l'aveva lasciato lì è quello con cui l'8/8 la bonifica è stata ricablata sul tetto: ci si è passati sopra senza vederlo. La correzione non è «allungare la fetta» ma **usare la stessa funzione**, così i due percorsi non possono più divergere; e una scansione dell'albero intero verifica che nessuno tronchi un checksum prima di costruire una chiave. ⚠️ Le copie già create **restano**. **✅ (b) LE QUATTRO CHIAMATE NON CONTATE, chiuse il 9/8**: due elenchi della manutenzione — su R2 sono **Class A**, la classe scarsa: un milione al mese contro dieci — e due riletture delle sonde. ⚠️ Le rotte degli elenchi hanno `no-store`, quindi **ogni ricarica del pannello ne spendeva un'altra**, invisibile: il tetto dichiarava di sorvegliare la Class A e ne vedeva solo le scritture. ⚠️ E le sonde erano contate **a metà** — la scrittura sì, la rilettura no — che è peggio di zero, perché il numero sembra completo. Adesso c'è `prenotaElenco` accanto a `prenotaLettura`, con lo stesso rifiuto quando il tetto è pieno. **✅ (c) I DUE «SPAZIO USATO» DIVERGENTI, chiusi il 9/8**: la rotta sommava solo i file confermati mentre il tetto decide su confermati **più impegnati**, quindi si poteva leggere «0 MB usati su 500» e vedersi rifiutare il caricamento con «hai finito lo spazio» — **senza niente da cancellare**, perché ciò che occupava non era un file ma una prenotazione. ⚠️ Due numeri diversi per la stessa domanda sono peggio di un numero sbagliato: quello sbagliato lo si corregge, questi si danno ragione a vicenda. Adesso la somma è la stessa, e il riquadro dell'account **spiega** la parte impegnata invece di nasconderla. **✅ E IL ROSSO QUANDO SI CHIUDONO LE SCRITTURE, chiuso il 9/8**: la sonda di salute chiama la porticina, che con le scritture chiuse lancia, e l'eccezione finiva nel catch generico — il bollino diceva «storage guasto» mentre lo storage stava benissimo ed era chiuso apposta. ⚠️ Chiudere è il gesto prudente che il pannello presenta come sempre permesso: farlo diventare rosso **insegna a ignorare i rossi**, ed è il modo in cui muore un controllo di salute. Adesso un rifiuto del tetto torna «sospesa» col motivo, non «guasto». **✅ E RIAPRIRE CON PRENOTAZIONI VIVE, chiuso il 9/8**: la misura del bucket comprende gli oggetti che ci sono **adesso**, compresi quelli di una prenotazione già atterrata — ma quella occupa anche i byte impegnati, che il comando non toccava: **gli stessi byte contati due volte**. ⚠️ E il doppione **si sedimentava**: alla conferma successiva finiva dentro i confermati, dove solo un'altra dichiarazione può toglierlo. Un errore che si consolida è peggio di uno che si vede. Adesso non si apre con prenotazioni vive, e il rifiuto dice quante sono e come uscirne. ⛔ **E VA DETTO CHE TUTTE E UNDICI LE CORREZIONI DI OGGI SONO PROVATE A SECCO**: 2.411 prove verdi e build a 0, ma **nessuna riga ha mai girato contro un database o un bucket veri**. Dieci verdi su un comportamento mai osservato danno la stessa sensazione di dieci verdi su un comportamento misurato, e non valgono lo stesso. ⚠️ E le due voci che questa riga elencava qui come «i più gravi che restano» — «spazio usato» divergente e la riapertura in assoluto — **erano già chiuse più su nella stessa cella**: una coda che non si aggiorna fa lavorare due volte sulla stessa cosa. **✅ E DAL 10/8 QUELLA FRASE NON VALE PIÙ: LE PROVE DI CONCORRENZA HANNO GIRATO DAVVERO.** Marco ha creato su Neon il ramo `storage-verifica-reale` (copia di `production`) e ne ha messo la stringa di connessione in `.env.local`: **11 prove su 11 verdi contro un database vero** — la quota personale che non si sfonda con dieci richieste insieme, il tetto globale sotto dodici, una sola prenotazione sopravvissuta quando in dieci puntano alla stessa chiave, conferma e annullamento in corsa che non si contraddicono, il doppio annullamento che non porta i contatori sotto zero, trenta richieste mescolate senza nessuno stallo, e la corsa notturna che ne fa partire **una sola**. ⚠️ **E la guardia ha fatto il suo mestiere**: la prima corsa si è **rifiutata di partire** perché il ramo conteneva 116 progetti, cioè non era una copia vuota — è servito dirlo esplicitamente (`--anche-con-dati-veri`) per proseguire. Un rifiuto che si toglie solo a voce alta è la differenza fra una prova e un incidente. ⚠️ **Il limite resta, e va detto**: quelle prove girano contro il **database** vero, non contro il **bucket** vero — R2 lì è finto, quindi il comportamento di Cloudflare non è ancora stato osservato da nessuno. **✅ E IL PULSANTE PER MISURARE IL BUCKET ADESSO SI VEDE (10/8)**: «Conta quello che c'è davvero su R2» stava dentro il riquadro mostrato **solo a scritture chiuse**, quindi per fare una lettura che **non scrive niente** bisognava prima fermare i caricamenti di tutti. L'ha trovato Marco provando: «*il comando non compare*». Uno strumento innocuo nascosto dietro un gesto pericoloso non è prudenza, è un difetto di disegno — e siccome nessuno chiude le scritture in produzione per curiosità, quel pulsante di fatto **non esisteva**. Adesso la scansione si vede sempre; il campo da dichiarare e «Apri le scritture» restano legati alle scritture chiuse, che è l'unico momento in cui vogliono dire qualcosa. **✅ E I QUATTRO RILIEVI CHE RESTAVANO SONO CHIUSI (10/8)** — verificati uno per uno leggendo il codice **prima** di scrivere una riga, come Marco pretende da due giorni: nessuno era già stato corretto, e tre erano peggio di come li avevo descritti. **(a) Il raccoglitore si spegneva da solo.** Risolve le prenotazioni appese in due modi: guardando R2 (una operazione a pagamento) oppure **senza toccare R2**, quando la prova che la richiesta non è mai partita sta in una colonna nostra. ⚠️ Stavano tutte dietro lo **stesso cancello**: col contatore delle letture pieno il raccoglitore usciva subito e non faceva niente, **nemmeno il lavoro gratis** — che è l'unico che libera spazio in automatico. Contatore gonfio → i byte restano prenotati → lo spazio non torna → e l'unica cosa che potrebbe rimetterlo a posto è spenta dai conti stessi, fino al 16. Uno stallo che si alimenta da solo, e non è teoria: il 9/8 quel contatore segnava **700 con il registro vuoto**. Adesso le due code sono separate e la gratuita gira sempre. **(b) Ogni immagine dipendeva da una scrittura riuscita su Neon**: contare una lettura vuol dire scriverla, quindi con Postgres lento o giù ogni immagine non in cache smetteva di uscire — e il `catch` cieco rispondeva «il tetto di lettura è stato raggiunto», cioè **un guasto del database raccontato come un problema di budget**, che manda a cercarlo dalla parte sbagliata. Corretto in tre punti: i due motivi si distinguono e portano attese diverse (un tetto pieno dura fino al 16, un singhiozzo di Neon dura secondi); una **scorta d'emergenza prepagata** tiene su le immagini mentre il database tace — ed è ammissibile proprio perché **non genera un solo addebito**: quelle operazioni vengono contate su Postgres *prima* di essere spese, quindi tenerne da parte una fetta sposta solo il momento in cui si spendono; e la sonda di salute non dichiara più «sospesa, tutto bene» quando il database è giù. ⚠️ **Il prezzo, detto chiaro**: se la scorta finisce e Neon continua a tacere, si **rifiuta** — servire senza poter contare vorrebbe dire spendere operazioni che nessuno sorveglia. Un guasto lungo di Neon lascia irraggiungibili le immagini non in cache, ed è una scelta, non un incidente. **(c) La potatura poteva cancellare il progetto lasciando i file su R2**: cerca i file nel registro e nel bucket, e se l'elenco del bucket falliva scriveva una riga di log e **proseguiva** — «tanto cancello quello che il registro conosce». ⚠️ Ma il 9/8 il registro aveva **zero righe contro 82 oggetti**: con l'elenco fallito e il registro muto la riga del progetto spariva lo stesso e i suoi oggetti restavano su R2 **pagati per sempre e irraggiungibili**, perché il modo di ritrovarli era proprio quella riga. Adesso, se non si è sicuri di aver tolto tutto, il progetto **non si cancella**: resta scaduto e la corsa dopo riprova. Un rinvio si vede, un orfano no. ⚠️ E lì dentro c'era un secondo difetto: quei due elenchi per progetto — fino a **cinquanta per corsa** — su R2 sono **Class A**, la classe scarsa, e **non li contava nessuno**; il commento diceva «su R2 la cancellazione è gratis, quindi il resto non aggiunge niente», vero sulla cancellazione e **falso sull'elenco**, che è la parte cara. **(d) La scansione buttava via il proprio conteggio vicino al tetto**: la riga che registrava le pagine spese aggiornava «solo se il totale resta sotto il tetto», quindi vicino al tetto non aggiornava niente e le pagine **già fatturate** sparivano dal registro — il conteggio si buttava via **esattamente quando serviva**, e il tetto smetteva di proteggere nel momento in cui doveva. Più una perdita silenziosa: le due uscite d'errore tornavano prima di arrivarci, quindi un bucket che smette di rispondere alla decima pagina lasciava dieci operazioni spese e zero contate. Adesso si registra **sempre**, da un `finally` che vede tutte le uscite: scrivere un numero che supera il tetto è la direzione **sicura**, perché il tetto morde di più, non di meno. **Verifiche del 10/8**: typecheck pulito · 2.446 unitari verdi (15 nuovi, ognuno col suo controllo positivo) · lint 0 · build 0 · cancello roadmap 722/722 · **e le 11 prove di concorrenza rifatte contro il ramo Neon vero dopo le correzioni: 11 su 11**. ⚠️ Il limite resta: girano contro il **database** vero, non contro il **bucket** vero. **⛔ E IL 10/8 MARCO HA RILETTO TUTTO E HA RIMANDATO INDIETRO IL LAVORO, CON RAGIONE SU CINQUE PUNTI.** **(1) Il resoconto era incompleto**: il commit `92685cf` aveva i controlli statici e tre gruppi di prove del browser verdi, ma **`browser (smoke)` ROSSO** — una rotta delle preferenze che rispondeva 401 su una pagina pubblica, e al secondo tentativo un **429** sulle foto senza account. Non era nostro (lo stesso gruppo era gia' rosso sul commit genitore `3cbaefc`, ed e' stato risolto da un commit successivo), ma il resoconto elencava solo le misure **locali** e faceva concludere «tutto verde». La regola era gia' scritta in `CLAUDE.md` — «`gh run list` come prima cosa» — e non era stata applicata. **(2) La procedura pericolosa era ancora scritta in quattro posti**: `docs/COSE-DI-MARCO.md`, `docs/STATO.html`, la tabella delle priorita' della roadmap e `docs/DOVE-SIAMO.md` che si genera da li'. Una procedura pericolosa con accanto una nota che dice «attenzione» resta una procedura: chi la trova la esegue. **Tolta ovunque**, e sostituita con la regola esplicita — nessuna prova distruttiva senza un bucket o un prefisso R2 isolato. **(3) LA CORSA FRA POTATURA E RIPRISTINO, chiusa il 10/8**: la potatura sceglie un progetto scaduto e toglie i suoi file da R2 — chiamate di rete, ci vuole tempo — e in quel tempo la persona puo' premere «Ripristina». Le due cose non si vedevano: restava **un progetto vivo nella dashboard e senza piu' i suoi file**, senza nessun errore. Adesso c'e' una **presa atomica** (colonna `in_distruzione_dal`, migrazione v52) scritta con un aggiornamento condizionato **prima che venga toccato un solo file**; da quel momento il ripristino risponde «questo progetto si sta cancellando». ⚠️ La presa **non si libera da sola** — se una corsa muore dopo aver tolto i file, ridare indietro il progetto vuoto sarebbe una bugia peggiore — **ma se non e' stato tolto niente si restituisce**, o un guasto che non ha sfiorato il progetto lo bloccherebbe per sempre. ⚠️ E un progetto ripristinato **non finisce fra i falliti**: non e' un guasto, e' una persona che ha cambiato idea. **Provato contro il database vero**: quattro scenari di concorrenza nuovi, fra cui venti tentativi simultanei di presa e ripristino sullo stesso progetto. **(4) LA SCANSIONE, due difetti sul contatore**: il **periodo non veniva allineato** prima di sommare, quindi la prima operazione dopo il giorno 16 finiva nel contatore del ciclo **vecchio** e veniva azzerata pochi istanti dopo — spese davvero, contate mai; e **una richiesta finita in errore non veniva contata**, mentre un timeout o una connessione caduta a meta' sono operazioni che Cloudflare ha comunque **fatturato**. Adesso si conta **prima** di chiedere e si allinea prima di sommare. ⚠️ E le prove **eseguono** invece di leggere il sorgente, come chiesto: la scansione prende le dipendenze in ingresso e le prove la guidano con un bucket finto che si rompe alla terza pagina, verificando con quale numero e in che ordine viene chiamato il contatore. **(5) CANCELLARE UN'IMMAGINE GENERATA poteva rispondere «fatto» a vuoto**: il `delete()` del magazzino finto non fa niente **e riesce**, e sopra c'era un `catch` cieco che appiattiva ogni guasto — la rotta poteva rispondere `{ok: true}` mentre il file era ancora nel bucket. Adesso gli esiti sono **tre** (fatto / non e' tua / lo spazio non ha cancellato) e la rotta risponde 200, 404 o **503**. **Verifiche del 10/8 sera**: typecheck pulito · 2.474 unitari verdi · lint 0 · **15 su 15 prove di concorrenza contro il ramo Neon vero** · pipeline Quality intera sul commit finale. ⚠️ **La scansione del bucket di produzione resta un controllo separato: R2 non e' verificato finche' Marco non manda i numeri del pannello** |
| ✅ | ~~**L10** — motore musicale~~ | **Chiuso il 9/8, e con questo il mandato del lancio è completo lato codice.** Il piano Ultra vendeva «30 canzoni con voce al mese, più 10 di bonus» con il motore **nemmeno scelto**: si vendeva una cosa che non esiste. **Il modello è ACE-Step**, primo nella classifica che Marco aveva consegnato il 31/7 — lavoro suo che era andato perso e che questa voce ha recuperato invece di rifare. ⚠️ **I tre numeri che autorizzano la riga del listino**, verificati alla fonte: licenza **codice MIT** (`github.com/ace-step/ACE-Step-1.5`) e **pesi Apache-2.0** (`huggingface.co/ACE-Step/ACE-Step-v1-3.5B`, campo `license`), quindi uso commerciale consentito (regola 7); **costo misurato 0,021 $ a canzone** su Replicate (`lucataco/ace-step`, L40S, ~22 s); **40 canzoni = 0,84 $ al mese**, cioè il **5%** di un Ultra da 14,99 €. Il confine scritto nella voce era «un modello scelto, con licenza verificata e costo per canzone misurato — o la riga sparisce dal listino»: la riga resta, e adesso ha sotto un motore. **Dove sta**: nello Studio Video, accanto a «carica un file» — la canzone generata diventa **lo stesso oggetto** di una caricata, quindi traccia, volume e mescolata in esportazione funzionano senza sapere da dove arriva. Il bonus è un **traguardo** e non dieci in più a tutti, come dice il listino. ⚠️ **Due difetti trovati costruendolo**: la CSP del sito **rifiuta `fetch()` su un `data:` URL** (sarebbe fallito anche a una persona vera, con un «Failed to fetch» che non spiega niente) — adesso i byte si decodificano senza rete; e il finto della prova era base64 non valido, cioè la prova cadeva per colpa sua mentre il codice era giusto. ✅ **E il 9/8 stesso è diventato GRATIS, quindi non resta niente a Marco.** Il costo misurato su Replicate era corretto, ma non è più la strada: lo stesso modello gira sullo **Space ufficiale su Hugging Face**, e una canzone vera è stata generata **senza nessuna chiave** — 783 KB in 16,1 s, 6,12 s di GPU, **zero centesimi**. Il gratuito prova **sempre** per primo e il fornitore a pagamento non si accende nemmeno avendo la sua chiave: serve `MUSICA_PAGA` scritta a mano. «Non spendi un centesimo» smette di essere una promessa e diventa una cosa che fa il codice |

> 📌 **Due cose trovate di passaggio rifacendo `/prezzi` (8/8), registrate qui per non perderle.**
> **(i) Il pulsante «Inizia gratis» dell'intestazione è alto 40px**, sotto i 44 che rendono affidabile un tocco col dito. È `btn-sm` nel telaio condiviso, quindi sta su **ogni** pagina di marketing: si corregge guardando tutte le pagine insieme, non dentro il lavoro di una sola. Non è una violazione WCAG AA (il minimo di 44px è AAA), quindi il controllo axe non lo segnala: l'ha trovato una misura fatta a mano.
> **(ii) ~~La tabella di `/prezzi` promette 100 GB all'Ultra e `quota.ts` conosce due soli livelli~~ — chiusa in giornata** (voce 84, vedi sopra).

> ⛔ **Due blocchi esterni trovati l'8/8 mappando il codice, e il primo non è tecnico.**
> **(a) ~~I termini di servizio non permettono di incassare~~ — RISCRITTI l'8/8, ma NON basta ancora.** Il testo vecchio diceva «durante la beta il servizio e' gratuito» e le parole recesso, rimborso, rinnovo e disdetta comparivano **zero volte**. Adesso sono **23 sezioni** in italiano e inglese, con recesso, rimborsi, rinnovo, disdetta, aumenti di prezzo, conformita' del servizio digitale, prezzo bloccato dei primi 500, fine della beta e foro del consumatore. Il contratto **non contiene cifre**: si aggancia al listino pubblicato e alla conferma d'ordine, cosi' non puo' divergere. Una revisione avversariale a cinque agenti ha trovato **tre errori gravi nella mia prima stesura**, tutti corretti: la limitazione di responsabilita' estendeva al consumatore un tetto **nullo** ex art. 36 c.2 lett. b); il recesso dava per presupposta la richiesta di attivazione immediata, che l'art. 51 c.8 pretende come **atto separato** (senza, l'art. 57 c.3 dice che il consumatore non deve nulla — la clausola prometteva un pro-rata da restituire); e la gerarchia dei rimedi per il servizio non conforme era **invertita**. ⚠️ **Tre cose restano prima del primo incasso, e non sono di testo**: ~~**(1)** la spunta non prespuntata per l'attivazione immediata~~ **FATTA l'8/8**: c'e' `/acquista`, una nostra schermata fra il clic e Stripe, con le quattro informazioni dell'art. 51 comma 2 attaccate al pulsante, **due** caselle separate e mai prespuntate, e il pulsante che dice «Ordine con obbligo di pagare» — formula di legge, non copywriting: se non dice che si paga, il consumatore non e' vincolato dal contratto. Il consenso si **scrive a database prima** di aprire Stripe (migrazione v43), con piano, periodicita', fascia, prezzo in centesimi congelato e versione dei Termini: fra un anno la domanda sara' «cosa aveva davanti», e «ci fidiamo» non e' una risposta. ⚠️ Il giurista aveva citato il comma 3: e' il **comma 2**, e la differenza conta perche' e' li' che sta la sanzione. ⚠️ E il punto d'innesto non e' il paywall ma `use-checkout.ts`: i pulsanti che portano all'acquisto sono **quattro**, passano tutti da li', e cosi' il modale riscritto dall'altra sessione non si tocca. ~~**(1-bis)** la conferma d'ordine non esisteva~~ **FATTA il 9/8**: l'art. 51 comma 7 pretende che dopo l'acquisto il cliente riceva la conferma del contratto **su un mezzo durevole**, prima che il servizio parta — e `send-email.ts` aveva nove funzioni, nessuna delle quali parlava di un ordine. Adesso parte dal webhook, con **undici sezioni** che coprono le voci dell'art. 49 comma 1, il **modulo tipo di recesso riprodotto** (descriverlo soltanto fa scattare l'art. 53, cioe' dodici mesi e quattordici giorni di recesso su tutta la base clienti) e i **Termini allegati** come file di testo con la versione nel nome. ⚠️ **Allegati e non collegati**: un collegamento non e' un supporto durevole — Corte di giustizia, caso Content Services C-49/11 — e per poterli allegare il testo dei documenti e' uscito da `legal-content.tsx` (che vive nel browser) in `legal-testi.ts`, con i cinque cancelli dei Termini ripuntati: senza, sarebbero rimasti verdi guardando un file rimasto senza contratto. ⚠️ **Quattro voci obbligatorie non erano nella mia lista** e sono uscite dalla ricerca: garanzia legale di conformita' dei servizi digitali e periodo degli aggiornamenti, data d'inizio del servizio e trattamento dei reclami, funzionalita' e misure tecniche, compatibilita'. ⚠️ **Una frase e' vietata da una prova**: «hai perso il recesso perche' hai chiesto l'attivazione immediata» e' falsa per un servizio digitale, e le due varianti della mail dicono cose **opposte** — con la spunta si trattiene la quota dei giorni usati, senza si rimborsa tutto. ⚠️ **Senza un `try` suo un errore di posta non perde il pagamento, lo DUPLICA**: il `catch` grande del webhook risponde 503 dopo aver liberato la prenotazione, e il ritentativo di Stripe rifarebbe l'`INSERT` nella tabella contata per i 500 posti. Nuova colonna `confermaInviata` (v44): prima non esisteva **nessun** registro degli invii, quindi «a chi non e' arrivata» non era una domanda che si potesse fare. 15 unitarie (una apre un server SMTP vero e legge l'allegato dal socket), 5 cancelli collaudati, 7 verifiche in browser. ⚠️ **Resta da provare col primo acquisto vero**: qui non ci sono chiavi Stripe; ~~**(1-quater)** il pannello della migrazione non sapeva dire se il rilascio era arrivato~~ **CORRETTO il 9/8, da una schermata di Marco.** Ha mandato «ho eseguito la migrazione» con la foto, e guardandola sono usciti **tre** difetti, nessuno dei quali era la sua domanda. (a) Il conto restava **65** perche' le colonne aggiunte a una tabella esistente entravano in silenzio dentro la v44: adesso sono **dichiarate** (`consenso_ordine.confermaInviata`, `consenso_ordine.lingua`, convenzione col punto gia' in uso) e il numero passa a 67, con una riga che spiega che viene dal codice **pubblicato adesso**. (b) ⚠️ Diceva «**tabelle verificate**» e non verificava niente: l'elenco e' un array scritto a mano che la rotta restituisce tale e quale. Adesso dice «voci applicate», che e' l'unica cosa vera (`runAdminMigrations()` non ha lanciato), e un cancello vieta il ritorno della parola. (c) ⚠️ **IL RIQUADRO VERDE ERA ROSA**, ed era vivo online: `--adm-ok-soft` mescolava `in oklch`, che interpola la **tinta**, e la superficie chiara e' bianca — una tinta non ce l'ha e vale 0, quindi verde (158) + 0 dava **tinta 22, rosa**. Misurato sul colore reso: `oklch(0.9272 0.0196 22.12)`. Corretto con `in oklab`. Nessuno l'aveva visto perche' il colore si legge come stringa e la stringa sembrava giusta. ⚠️ E la sonda nuova mi ha smentito due volte: avevo **calcolato** che il grigio secondario fosse sotto contrasto (e' 5,35 e 4,73), e la sua prima stesura misurava i token su una pagina che il pannello **non conteneva** — sarebbe rimasta verde con qualunque classe. Adesso legge l'elemento vero, in tutti e due i temi, coi due controlli positivi; ~~**(1-ter)** la conferma d'ordine era in italiano per tutti~~ **RISOLTA il 9/8, e Marco ha respinto la mia scelta precedente**: «*la tua scelta non mi piace… deve essere tradotta in tutte le lingue*». Avevo chiuso il blocco prima dichiarando l'italiano fisso come una scelta ragionata, con tre motivi veri e una conclusione sbagliata: «non c'e' da dove prendere la lingua del cliente» descrive un limite del codice, e un limite si toglie. ⚠️ **E cercandola e' venuto fuori che il difetto era piu' grande**: non era solo la mail — **venticinque dizionari su trentadue mostravano la SCHERMATA D'ORDINE in inglese**, comprese le due formule di legge, perche' `i18n-add.mjs` da' testo proprio solo a sette lingue e ripiega sull'inglese per le altre. Adesso parlano la lingua del cliente **tutto il flusso d'acquisto**: la schermata di consenso (21 stringhe × 25 dizionari, con le formule ufficiali di ogni Paese — «Zahlungspflichtig bestellen», «Commande avec obligation de paiement»), la **cassa di Stripe** (lista di permessi: sette delle nostre lingue Stripe non le conosce, e passargliene una ignota sarebbe un pagamento che non si apre) e la **conferma d'ordine** (56 stringhe × 32 lingue, in `features/legal/conferma-testi/`, fuori dai dizionari del browser perche' le legge solo il server). La lingua si registra **col consenso**, colonna `lingua` nella v44: e' parte di quello che il cliente aveva davanti. E la conferma cita il testo **vero** delle due caselle, letto dal dizionario che le ha mostrate, non da una copia tradotta a parte. ⚠️ **I Termini allegati restano in italiano e inglese**: tradurre ventitre' sezioni di contratto in trentadue lingue senza un avvocato e' piu' pericoloso del problema che risolve, e la conferma — nella sua lingua — lo dice. Trentun traduttori piu' trentun revisori giuristi indipendenti; 20 unitarie di cui 5 su tutte e trentadue le lingue (la piu' utile: **nessun segnaposto rimasto a vista**), 4 cancelli collaudati, 16 verifiche in browser su tre alfabeti a 360px; ~~**(2)** i dati societari sono incompleti~~ **CHIUSA il 9/8: Marco ha mandato la visura.** Dal documento n. T 424459126 del Registro Imprese di Roma: **REA RM-1629213** e **capitale sociale 1.000,00 € interamente versato**. ⚠️ **E un terzo dato che non avevo chiesto perche' non sapevo che ci fosse**: la societa' e' **unipersonale**, e l'art. 2250 **comma 4** pretende che «negli atti e nella corrispondenza» si dica che il socio e' unico — non lo diceva nessuna nostra superficie. E' la ragione per cui una visura si legge invece di chiedere due campi: il dato che manca e' quello che non sai di cercare. Tutti e tre sono nella riga unica che firma i Termini e la conferma d'ordine, in italiano e in inglese, con un cancello che li pretende **in tutte e due le frasi separatamente** — la prima stesura concatenava le lingue e restava verde togliendo il REA dall'italiano, trovato col collaudo. ⚠️ **Resta una scelta di Marco**: il numero di partita IVA **non e' nel pie' di pagina del sito**, sta solo su `/termini` e `/privacy`. Per l'art. 7 del decreto sul commercio elettronico il collegamento nel pie' di pagina di solito basta, ma la prassi italiana e' scriverlo in chiaro — e toccare il telaio di tutte le pagine pubbliche non lo decido io. ⚠️ E il capitale viene da un documento del **2021**: per una S.r.l.s. cambiarlo richiede un atto e comparirebbe in una visura nuova, ma sta scritto accanto al dato invece che nascosto; ~~**(3)** il contratto non nomina messaggi diretti, team, attestati e premi~~ **SCRITTE il 9/8, quattro sezioni nuove** (20-23, con la coda rinumerata 24-27 e la data dei Termini spostata al 9/8). ⚠️ **Meta' delle clausole ovvie sarebbe stata FALSA**, e si e' visto solo leggendo il codice prima di scriverle: «il redattore puo' modificare il progetto» (no — i ruoli governano la bacheca, non l'accesso al file), «l'invito si revoca quando vuoi» (no — il gettone vale 7 giorni anche dopo la rimozione), «puoi segnalare un messaggio» (oggi non c'e' nessun pulsante: si scrive a info@), «chi usa un codice parte con uno sconto» (e' su `/prezzi` ma il codice non lo applica — non l'ho ripetuto, perche' ripeterlo lo renderebbe vincolante). ⚠️ **Il lessico degli sconti non e' cosmetica**: un beneficio chiamato «premio» dato «a insindacabile giudizio» somiglia a un concorso a premi (DPR 430/2001 — comunicazione al Ministero, regolamento, cauzione). Qui e' una riduzione del canone, e le tre condizioni delle segnalazioni sono adesso **oggettive** (riproducibile · non gia' nota · su funzione pubblicata): e' una regola che Marco adotta, non una descrizione del codice. ⚠️ **E leggendo il programma sconti e' saltato fuori un difetto che costa soldi**: i mesi maturati non vengono mai segnati come spesi, quindi lo stesso saldo si puo' incassare piu' volte disdicendo e riabbonandosi. Oggi non perde niente nessuno (i pagamenti sono spenti), ma **va chiuso prima di accenderli**. 3 cancelli nuovi collaudati, fra cui quello che lega la versione dei Termini alla loro data E resta la lettura di un avvocato in carne e ossa: cinque cancelli nuovi difendono il testo dalle regressioni, non lo rendono legale.
> **(b) ~~`/rimuovi-sfondo` è una finta~~ — RIFATTA IL 9/8, adesso lo strumento è vero.** Era un **prototipo spedito in produzione**: `toResult()` aspettava 1,7 secondi e scopriva un risultato **disegnato in CSS** (un busto fatto di tre `div`), il pulsante di download cambiava etichetta in «✓ Scaricato» senza scaricare niente, e la zona di rilascio prometteva «fino a 40 MB» contro un limite vero di 16. Pubblica, nella sitemap, e trovabile cercando «rimuovere sfondo online». ⚠️ **Il motore però c'era già e funziona**: `lib/remove-bg.ts` (BiRefNet Lite 512, MIT) gira **nel browser** ed è lo stesso che usa l'editor — non mancava la funzione, mancava il filo. Adesso la pagina è JSX con un componente client che lo chiama davvero, l'`import()` è dinamico (statico avrebbe messo transformers.js nel pacchetto di una pagina di marketing), il download è un `<a download>` vero, e i due numeri sono **derivati**: il limite da `MAX_UPLOAD_MB`, il peso del modello dalla somma dei file di `VERIFIED_MODELS`. ⚠️ **E due frasi erano false al contrario**: dicevano «le tue immagini restano private e vengono cancellate dopo un'ora», cioè promettevano una cancellazione da un server dove non arriva niente. La verità è più forte della promessa — la foto **non lascia il browser** — ed è quello che c'è scritto adesso, insieme alla cosa che prima non si diceva: la prima volta il browser scarica **~98 MB** di modello, e chi è sotto rete mobile deve saperlo *prima*. Prova in browser nuova (`smoke-rimuovi-sfondo`) e cinque cancelli statici. ⛔ **Confine dichiarato**: «Apri l'editor» non porta con sé l'immagine appena scontornata — il PNG si scarica e si ricarica. Farla viaggiare è lavoro dell'editor, e non è stato fatto.

#### 2e · Le tue richieste del 9 agosto

| | Voce | Perché in questa posizione |
|---|---|---|
| ✅ | ~~**un'immagine già sul foglio va nello sfondo**~~ | **Chiusa il 9/8.** Le parole di Marco, per intero, perché la volta scorsa la sua richiesta non si è ritrovata cercandola con le sue: «*Io voglio che l'immagine vada nello sfondo. Ho provato e questa cosa ancora non è stata fatta… puoi vedere che l'immagine del gelato colorato non è andata nello sfondo*». ⚠️ **E prima di tutto un errore mio**: gli avevo indicato la **voce 84** del 7/8 come se fosse questa. Non lo è — quella riguarda le foto scelte dal **pannello «Sfondo»**, e le rende non spostabili; questa è la strada opposta, un'immagine **già sul foglio** che deve *diventare* sfondo. Due cose diverse con lo stesso nome, e la mia risposta gli ha fatto credere chiusa una cosa mai aperta. ⚠️ **Due difetti, non uno.** **(1) Il comando c'era e non si trovava**: «Imposta immagine come sfondo» viveva in **un posto solo**, il menu del tasto destro — niente nel pannello Livelli, niente nella barra dell'immagine, e il pannello «Sfondo» sa cercare foto su Unsplash ma non usare quella che è già lì. Accanto, per giunta, c'è «Rimuovi sfondo», che fa l'**opposto**. **(2) E premendolo non diventava sfondo**: `setImageAsBackground` ingrandiva e mandava in fondo, ma **non marcava `isPageBackground`** — quindi restava trascinabile (il blocco del 7/8 **non la toccava**), restava nell'elenco dei livelli, e la riga «Sfondo» continuava a mostrare il colore. Erano **due strade per la stessa cosa, e divergevano**. ⚠️ **La correzione non è una toppa**: il lavoro comune è uscito in `sistemaComeSfondo` (`utils/page-background.ts`) e adesso lo chiamano tutte e due — due strade non possono più divergere se il lavoro lo fa una. Il comando è **anche nella barra dell'immagine**, attaccato a «Rimuovi sfondo»: due comandi che si somigliano nel nome si distinguono stando vicini. Zero chiavi nuove nei 32 dizionari. ⚠️⚠️ **E il collaudo ha trovato un difetto NELLA PROVA, che vale più della correzione**: le sei asserzioni nuove passavano, ma rimettendo dentro il codice vecchio ne cadevano **solo due**. Leggevo «*lo sfondo che c'è*» (`objs.find(o => o.isPageBackground)`) e sul foglio uno sfondo c'era già, messo dal pannello nella prima metà della stessa prova: quattro asserzioni misuravano **un altro oggetto** e restavano verdi col difetto dentro. Adesso la prova tiene il riferimento all'immagine che promuove e misura quella; ricollaudata, cadono **quattro** asserzioni, ed è il sintomo fotografato da Marco. **`test-background` 22/22**, da 16 |
| ✅ | ~~**lo sfondo si aggiusta, e poi torna intoccabile**~~ | **Chiusa il 9/8, ed è la seconda metà della riga qui sopra.** Marco, guardando la consegna: «*nei livelli non si vede che l'immagine è stata impostata come sfondo. Soprattutto quando è impostata come sfondo, voglio poterla aggiustare, spostare, modificare, allargare, e poi… non si può toccare come a un altro tipo di livello*». ⚠️ **Due cose, e la seconda è la più grossa.** **(1)** La riga dei Livelli scriveva «Sfondo · Immagine» e il quadratino restava **del colore di sotto**: su un prodotto la cui regola d'oro è «il contenuto È l'interfaccia, anteprime vere ovunque», è la violazione esatta — adesso mostra la foto, riusando `thumbFor`, che sa già ripiegare sull'indirizzo quando il browser vieta di leggere i pixel del foglio. **(2)** Il blocco del 7/8 **era senza porta d'ingresso**: aveva una via d'uscita («Togli la foto») e nessun modo di correggere l'inquadratura, quindi una foto entrata storta si poteva solo buttare e rimettere. ⚠️ **Il blocco resta il comportamento normale** — è quello che Marco aveva chiesto il 7/8 — e si apre a richiesta con **«Modifica lo sfondo»**, dalla riga dei Livelli e dal pannello. Da lì maniglie vere: si sposta, si allarga, si ritaglia. Si richiude con **«Fatto»**, che sta anche **sopra l'immagine** (dove la persona ha gli occhi mentre la sposta), e lì «Imposta come sfondo» sparisce perché sarebbe un comando già eseguito. ⚠️ **E si richiude da sola appena la selezione se ne va**: una modalità che si chiude solo col pulsante resterebbe aperta a chi clicca altrove, e da lì lo sfondo sarebbe di nuovo trascinabile per sbaglio — il difetto per cui il blocco esiste. Sta negli eventi del foglio con connettori, timbro e selezione CAD: è il **gesto**. ⚠️ **Lo stato in una `WeakMap` legata al canvas**, non in una chiusura: `buildEditor` si ricostruisce a ogni `save()` e la modalità si sarebbe chiusa da sola nel fotogramma dopo (trappola del timbro clone, 26/7). ⚠️ **Chiudere non raddrizza l'inquadratura**: quello che la persona ha appena aggiustato è il punto della modalità. ⚠️⚠️ **E per la seconda volta in un giorno il collaudo ha trovato una prova che passava senza provare niente**: quella sull'inquadratura confrontava «prima di Fatto» con «dopo Fatto» e stampava `16 → 16` — identici anche se lo spostamento non fosse mai partito. Adesso verifica prima che sia avvenuto (`-121 → 16`). ⚠️ **E un pericolo che stavo per pagare senza misurarlo**: il margine gzip dell'editor è sceso a 64 byte e stavo per estrarre codice, perché `CLAUDE.md` parla di «±130 byte di variazione fra build». Misurato: **due build pulite danno 507.936 e 507.935, un byte** — quel ±130 era del budget **grezzo**. Nessun tetto alzato, nessuna estrazione affrettata. **`test-background` 33/33**, gruppo `editor-color` 32/32, collaudata con tre difetti rimessi dentro (quattro asserzioni rosse). Tre chiavi nuove in tutti e 32 i dizionari |
| ✅ | ~~**una foto non si deforma più per sbaglio**~~ | **Chiusa il 9/8.** Marco, con lo scatto dell'editor: «*se vado sui pallini bianchi centrali, l'immagine si deforma. Verifica come funziona Photoshop o Illustrator, cerchiamo di adattarci a questo standard*». ⚠️ **Verificato, e i due programmi non dicono la stessa cosa**: Illustrator è rimasto alla convenzione vecchia (trascini e deformi, lo Shift vincola), **Photoshop dal 2019 fa l'opposto** — una foto resta in proporzione da qualunque maniglia e lo Shift la libera, forme e tracciati restano liberi. Adobe ha fatto quel cambio nel programma più usato dopo anni di segnalazioni sulle deformazioni involontarie. Marco ha scelto quella direzione: «*il programma non lo conosce nessuno, siamo ancora liberi*». ⚠️ **Cosa facevamo**: nessuno aveva mai configurato niente, eravamo sui predefiniti di Fabric — angoli già come Photoshop 2019, pallini centrali che scalano un asse solo **sempre**, e lì lo Shift non fa niente. ⚠️ **Non si poteva riusare la funzione degli angoli**: il calcolo uniforme di Fabric parte dalla **diagonale**, e su una maniglia laterale il mouse resta a metà altezza — il rapporto verrebbe fuori sbagliato e l'immagine si rimpicciolirebbe invece di seguire il dito. ⚠️ **E il lucchetto fra L e A**, che era la domanda di partenza («c'è un modo senza toccare i pallini?»): i due campi c'erano già e **non erano legati**, quindi scrivere solo la larghezza schiacciava l'immagine come i pallini centrali. Il suo predefinito segue la regola delle maniglie, detta dalla **stessa funzione**. ⚠️⚠️ **IL BUDGET HA BLOCCATO LA CONSEGNA, E HA FATTO BENE**: il pacchetto dell'editor era a **864 byte** dal tetto (64 sul compresso) **prima** che toccassi qualcosa — misurato rimettendo i file alla versione di `origin`, per non attribuirmi byte delle altre sessioni — e la consegna costa **+2.201 grezzi**. Pagato prima tutto il pagabile (campi estratti in `size-fields.tsx` perché il pannello era a 1.108 su 1.108, un'icona sola già nel pacchetto, la regola in un modulo suo: −156 compressi misurati); restavano 1.337. ⛔ **Il tetto NON è stato alzato**: la decisione è di Marco e gliel'ho portata coi numeri, e ha scelto di **pagare** con la voce 32 — le **78 chiavi di `quest.*`** fuori da `en.ts`, 3.921 byte che ogni pagina scaricava e l'editor non mostra mai. Verificato prima di muoverle che nessun file dell'editor ne nominasse una. **raw 1.678.136 → 1.676.724 · gzip 507.936 → 507.410, e i due tetti SCENDONO** (1.679.000 → 1.677.500 · 508.000 → 507.500). **`smoke-scala-foto` 12/12**, i quattro gruppi del browser verdi (21+32+70+social), 2.366 unitarie, collaudata con due difetti rimessi dentro: sei asserzioni rosse. ⚠️ **Confine dichiarato**: sulle maniglie laterali sparisce il ribaltamento per trascinamento — specchiare per sbaglio è un difetto, e per farlo apposta c'è «Specchia» |
| ✅ | ~~**la cifra di Canva ha una fonte, e il criterio delle segnalazioni è quello del contratto**~~ | **Chiusa il 10/8** (Marco: «*fai anche le altre due voci*»). Prima di toccare niente: quattro indagini in parallelo più una critica di completezza, che ha **smontato due misure** dei rapporti stessi e trovato due difetti che nessuno aveva visto. **(1) «Altrove 12 €/mese» era VERA** — Canva Pro mensile in Italia costa esattamente 12,00 €, verificato sulla pagina italiana che si autodichiara mercato IT: quindi euro all'origine, non una conversione da dollari. Il difetto erano **altre due cose**: era una **cifra orfana** (scritta a mano dal 14 luglio, e la costante `CANVA` conosceva solo gli annuali — nel repository non c'era una riga da cui potesse venire), e **non diceva di chi fosse** («Altrove», su una scheda dello scontorno, si legge come «lo scontorno altrove costa 12 al mese», mentre 12 € è l'intero Canva Pro). Adesso: «Su Canva serve il Pro: 12 €/mese», la costante porta i mensili con fonte e data, e un cancello **deriva** dalla costante la stringa che l'HTML deve contenere — in **tutti e tre** i file dov'era, landing e i due prototipi in `design/`. Di conseguenza: `/prova` confronta mese con mese (34%, non il 28% annuale appiccicato a un prezzo mensile), e su `/prezzi` la percentuale segue il prezzo che la tabella mostra — con la promo accesa sarebbero usciti «59 €» e «28% in meno» a un centimetro di distanza, quando il vero è 46: **dormiva solo perché i pagamenti sono spenti**. ⚠️ **Resta di Marco: l'IVA.** Il nostro listino è dichiarato IVA inclusa, la pagina di Canva non la nomina; se il loro fosse IVA esclusa il nostro «28% in meno» sarebbe **41%** — staremmo sottovendendo, ma un confronto pubblicitario si fa su basi omogenee (D.Lgs 145/2007). **(2) Il criterio delle segnalazioni**: i Termini (sez. 23) chiedono tre condizioni **verificabili** — riproducibile coi passi indicati, non già nota, su funzione pubblicata — e promettono «ti diciamo quale delle tre manca»; `/beta` e `/premi` dicevano invece «ha prodotto una correzione o è entrata nella roadmap», che decidiamo **noi**; e il codice non applicava né l'uno né l'altro (`UPDATE feedback SET accettato = true`, un clic senza motivo). Si escludevano su un caso scritto: `/beta` metteva fra le cose che **contano** una richiesta di funzione, che la terza condizione esclude. Vince il contratto. Adesso un file solo (`features/premi/segnalazioni.ts`) letto da /beta, /premi e dal pannello; migrazione **v51** (`esito`, `condizioneMancante`, `decisoIl`); nel pannello «Non accolgo» con la condizione, e **la rotta respinge con 400 un rifiuto in bianco**; su /premi ognuno vede le proprie con l'esito e il motivo. ⚠️ `in-attesa` esiste apposta: prima `false` voleva dire tanto «valutata e non accolta» quanto «nessuno l'ha ancora guardata». **(3)** Tolte da `/roadmap` le due promesse morte ancora al presente (l'euro il primo mese e «dodici l'anno»): è un diario di rilasci, quindi coniugate al passato invece che cancellate. **(4)** L'estrazione di `admin-feedback-rotte.ts`, imposta dal budget (1077 righe contro 1040, **tetto non alzato**). 9 unitarie nuove, **7 cancelli collaudati** (uno rimasto verde al primo giro: cercava il nome della costante, che sopravvive nell'import), **4 sonde in browser collaudate** — fra cui la prima che preme mai `feedback-toggle-accetta`, il gesto che vale tre o dodici mesi di Pro, scoperto **senza nessuna copertura dal 30 luglio**. ⛔ **Serve Marco**: «Esegui la migrazione» deve mostrare **71 voci applicate** |
| ✅ | ~~**i premi si spendono una volta sola, e tre promesse smettono di essere false**~~ | **Chiusa il 9/8** (Marco: «*fai le prime tre voci*»). **(1) Il doppio incasso.** Chi maturava tre mesi di Pro li trasformava in un buono Stripe alla prima cassa, e **il conto non calava**: `statoPremi` ricalcolava il saldo dal maturato a ogni lettura e nessuno scriveva da nessuna parte che quei mesi erano già stati incassati. Disdetta e nuovo abbonamento ⇒ **un secondo buono dello stesso valore**, a ogni giro: un abbonamento gratis a tempo indeterminato, senza fare niente di irregolare. Il tetto di 12 mesi non lo fermava — è un tetto sul **saldo**, non sul **totale incassato**. Non stava perdendo soldi solo perché nessuno può ancora comprare: diventava vivo il giorno degli otto prezzi su Stripe. **La cura**: `premio_speso` (migrazione **v50**), append-only come l'altro registro — chi, quanti mesi, su quale abbonamento, quando — e alla cassa arriva `mesiDisponibili` = maturato meno speso. ⚠️ **Non un quarto fatto in `premio_evento`**: lì ogni riga appartiene a un invito e lo stato è l'ultimo fatto, quindi uno `speso` avrebbe fatto rispondere «no» a `ePagante` — spendere un mese ne avrebbe cancellato un altro. ⚠️ **E si scrive nel webhook, non alla cassa**: fra le due c'è un carrello che si può abbandonare, e segnarla lì brucerebbe i mesi di chi ci ripensa (è la stessa scelta già fatta per il posto fra i primi 500). ⚠️ **L'indice unico su `riferimento` è la parte che vale soldi**: senza, `ON CONFLICT` alza, `segnaSpeso` inghiotte l'errore e il difetto torna vivo **in silenzio**. **(2) «Chi lo usa parte con uno sconto»** su `/prezzi`: mezza falsa, tolta. **(3) «Fino a 12 mesi l'anno»** sulla pagina Premi: nel codice `min(12, invitiPaganti)` non ha nessuna finestra temporale — il tetto è sul totale di sempre, e la frase prometteva il doppio. Sulla stessa riga c'era anche «lui paga 1 € il primo mese», promozione **tolta dal listino l'8/8**. E il numero grande della pagina Premi era il maturato: chi aveva incassato i suoi mesi leggeva «3» per sempre — ora è il saldo, con la storia sotto. **6 unitarie nuove, 5 cancelli collaudati** (difetto rimesso ⇒ rosso ⇒ ripristino), **due sonde in browser**: `smoke-filtri-premi.mjs` dichiarava nel titolo di guardare la pagina dei premi e **non la apriva mai** — adesso passa da `/dev/premi-preview` e con un saldo speso a metà pretende **1**, non 3. ⛔ **Serve Marco**: il pulsante «Esegui la migrazione» deve mostrare **69 voci applicate** |
| ✅ | ~~**le foto si vedono anche senza account**~~ | **Chiusa il 9/8.** Trovato misurando la produzione: `/api/images` e `/api/images/search` rispondevano **401** a chi non ha un account, quindi su `/demo` — l'unica superficie dell'editor senza account, dove mandano tutte le pagine-strumento e la pagina degli annunci `/prova` — il pannello «Immagini» e la scheda Foto degli «Sfondi» erano vuoti. La prima cosa che uno prova sembrava rotta. ⚠️ **E non era una nostra decisione**: quel `verifyAuth()` arriva dal commit `8d35886`, «Nascita di Immaginia: fondazione dal fork canva-clone». Nessuno l'aveva mai rivisto. La beffa e' che nella rotta c'e' gia' una galleria di riserva libera per quando nessun fornitore risponde, e col lucchetto davanti non si vedeva mai. ⚠️ **Aprire e basta sarebbe stato peggio**: quelle rotte spendono la nostra quota di Unsplash/Pexels/Pixabay e su `images.ts` non c'era **nessun limitatore**, mentre ce l'hanno `ai.ts`, `feedback.ts`, `collaboration.ts`, `mcp.ts`. Al posto del lucchetto c'e' un limite per indirizzo: 60 richieste ogni 5 minuti sulle letture, 120 su `/track`. ⚠️ **Anche `/track` si apre**, e non e' una svista: le linee guida di Unsplash pretendono che l'uso di una foto sia segnalato sempre, e con il lucchetto la segnalazione di chi usa la demo falliva in silenzio — segnalavamo meno usi di quelli veri proprio sulla superficie che ne fa di piu'. ⚠️⚠️ **E un difetto che avevo riferito NON ESISTEVA**: avevo scritto che il pannello «da' la colpa alla parola cercata» invece di dire che non riesce a caricare, e Marco aveva autorizzato anche quella correzione. Misurato: il ramo d'errore c'e' e si accende — intercettando la chiamata con un 500, dopo ~8 secondi (i tre tentativi di React Query) compare «Immagini non disponibili», e resta a 20 secondi. **Come ci ero cascato**: `images.none` e `bg.photos.none` in italiano sono la STESSA frase, i due pannelli sono montati insieme, e leggendo il testo della pagina avevo attribuito al pannello Immagini la frase del pannello Sfondi. Leggere il testo di una pagina non dice CHI l'ha scritto: adesso i due stati e le foto hanno un'etichetta, ed e' la ragione per cui adesso lo so. La prova e' rimasta come guardia di regressione. **`smoke-foto-senza-account` 8/8**, smoke 70/70, editor-color 32/32, core 21/21, social 30/30; collaudo in due tempi — tolto il freno cade la sua asserzione, rimesso il lucchetto ne cadono tre  ✅ **ACCETTATA da Marco il 10/8**, e la prova su cui: commit `fdfafd4a90be0d388fb714fa7c67917dd6fd691f`, corsa `31374794765`, **tutti e cinque i job verdi** (static-checks · browser core, smoke, editor, social). Quel commit contiene `274e54e` (il cancello), `3cbaefc` (l'etichetta tradotta) e `fdfafd4` (il controllo positivo), verificato con `git merge-base --is-ancestor`. ⚠️ E il cancello ha girato **nelle condizioni vere della CI, dove `DATABASE_URL` non esiste**: 10/10. |
| ✅ | ~~**il cancello sulle rotte pubbliche**~~ | **Chiuso il 9/8**, chiesto da Marco dopo l'ispezione delle rotte. ⚠️ **Perche' mancava, ed e' la parte istruttiva**: il difetto delle foto e' vissuto dal commit di fondazione fino a ieri non perche' nessuno guardasse, ma perche' **nessun cancello poteva vederlo** — tutte le prove del browser **mockano** le API con `page.route`, e una prova che finge la risposta non puo' accorgersi che quella vera e' un rifiuto. 182 prove giravano sopra un server finto, e sotto c'era una porta chiusa. **Cosa fa**: `smoke-demo-senza-account.mjs` non mocka niente e non finge nessuna sessione — apre `/demo`, `/gallery` e `/roadmap` come le apre un visitatore, sulla demo passa in rassegna i quindici pannelli uno per uno (le loro chiamate partono al primo montaggio: senza quel giro si vedrebbe meta' del traffico) e registra il codice di ogni chiamata alle nostre API. Diventa rossa se una rotta rifiuta chi non ha l'account e non e' nell'elenco dei rifiuti previsti — tre voci oggi, **ognuna col suo perche' scritto accanto**: modelli per abbonati (decisione di Marco del 2/8), abbonamento, Brand Kit. E' il posto dove quelle decisioni stanno scritte invece che nella memoria di chi c'era. ⚠️ **Tre difese, tutte collaudate**: (1) rimesso `verifyAuth()` sulle foto → rossa, col messaggio che nomina la rotta e dice cosa fare; (2) **l'elenco delle eccezioni non puo' marcire** — ogni voce dev'essere ancora esercitata, e con un'eccezione finta la prova e' rossa: senza questa meta' diventerebbe una lista di permessi che nessuno rilegge; (3) **controllo positivo** — se le pagine non chiamassero nessuna API, «nessun rifiuto» sarebbe vero e non direbbe niente, quindi si pretende che le chiamate ci siano e che almeno due siano riuscite. ✅ **E il database di prova collegato da Marco NON e' la produzione**, verificato prima di qualunque cosa e senza toccare niente: impronta `12d676bd` contro `f00e0e51`. ⚠️ Conseguenza da sapere: `.env.local` ha solo `DATABASE_URL`, quindi manca `AUTH_SECRET` e `test-invito` e' rosso **in locale** — non e' una regressione, in CI il segreto c'e' e con quello la suite torna 13/13, misurato. **`smoke-demo-senza-account` 9/9**, smoke 70/70, core 21/21, editor-color 32/32, social 30/30, 2.374 unitarie  ✅ **ACCETTATA da Marco il 10/8**, e la prova su cui: commit `fdfafd4a90be0d388fb714fa7c67917dd6fd691f`, corsa `31374794765`, **tutti e cinque i job verdi** (static-checks · browser core, smoke, editor, social). Quel commit contiene `274e54e` (il cancello), `3cbaefc` (l'etichetta tradotta) e `fdfafd4` (il controllo positivo), verificato con `git merge-base --is-ancestor`. ⚠️ E il cancello ha girato **nelle condizioni vere della CI, dove `DATABASE_URL` non esiste**: 10/10. |

#### 3 · Il tappo — tolto per un quinto il 7/8 — e la richiesta che ci sta dietro

| | Voce | Perché in questa posizione |
|---|---|---|
| **11** | **78** — collocamento sul mercato: come ci facciamo conoscere *(Marco, 6/8)* | ⚠️ **Misurato il 7/8: abbiamo 77 pagine pubbliche, Canva ne ha 103.797 (3.926 solo in italiano) e Kittl 683.** Sul volume non si vince. Ma nessuno dei concorrenti e' partito dalla SEO — Canva parti' da blogger identificati, Kittl dai clienti di un negozio di font, Photopea da commenti scritti a mano per cinque anni. La domanda giusta non e' «quali pagine scriviamo», e' **chi in Italia deve fare grafiche ogni settimana e oggi non ha uno strumento** |
| ✅ | ~~**65** — il motore musicale si sceglie fra le repository gia' date~~ | **Chiusa il 9/8 col blocco L10, e il 9/8 e' diventata GRATIS.** Il modello e' **ACE-Step**, primo nella classifica che Marco aveva dato il 31/7: licenza codice MIT e pesi Apache-2.0 verificati alla fonte. ⚠️ **Non passa piu' da un fornitore a pagamento**: lo stesso modello gira sullo **Space ufficiale su Hugging Face**, e una canzone vera e' stata generata **senza nessuna chiave** — 783 KB di MP3 in 16 secondi, 6,1 secondi di GPU, **zero centesimi**. Replicate (0,021 $ a canzone) resta come secondo tentativo e **si accende a mano** con `MUSICA_PAGA`: avere la chiave non basta, perche' una giornata storta dello Space non deve poter aprire una spesa che nessuno ha deciso. Il generatore vive nello Studio Video accanto al caricamento di un file |
| **12** | 🟡 **32** — spezzare `src/lib/i18n/en.ts` | **Non è più il tappo, ma non è chiusa.** Il 7/8 sono usciti sei gruppi — accesso, account, social, dashboard, collaborazione, bacheche: **295 chiavi**. `en.ts` da 99.608 a **79.342 byte**, e lo scarica *ogni* pagina, non solo l'editor: è il fallback sincrono, quindi il risparmio lo incassano anche home, prezzi e blog. Il pacchetto iniziale dell'editor da 418.996 a **408.163**, e **il tetto è sceso due volte senza essere mai alzato**: da 423.500 a 410.500. Era il criterio scritto qui: «la prova non è compila, è che il numero scenda e che il tetto scenda con lui». Restano **37.891 byte** in gruppi che l'editor non usa, ma è una coda lunga: il più grosso è `quest` (3.921 B, intrecciato con gli attestati pubblici), gli altri ~70 sono piccoli. Tutto il resto (`bc`, `props`, `hero`, `navbar`, `ai`, `diagram`) è **roba dell'editor** e non si sposta. ⚠️ **Qui c'era una pista, ed era FALSA: ritirata il 7/8 sera** (dettaglio nella riga lunga). L'editor non si porta dietro la dashboard. Inseguendola però è saltato fuori che **il budget saltava il chunk della pagina editor** e che **la dashboard pesa 365 KB più dell'editor**: voce **82** |
| **13** | 🟡 **82** — la dashboard pesa il doppio dell'editor *(trovata e avviata il 7/8)* | **Primo colpo dato, e vale per tutto il sito.** Misurato: `en.ts` — il dizionario che l'editor **non** scarica e le altre pagine sì — conteneva 860 chiavi che **solo l'editor** cita (barcode, maschere, timbro, diagrammi, filigrana, penna, livelli…). Uscite in `en-editor.ts`, registrate dalla radice dell'editor che arriva già differita. Risultato dal browser: **`/dashboard` da 837 a 798 kB, la home da 709 a 670, `/gallery` da 744 a 705** — ~39 kB in meno su **ogni** pagina; l'editor paga 3 kB. **✅ 8/8 sera — altri 40.025 byte, e un difetto vero trovato per strada.** 747.545 → **707.520**, tre mosse pesate una per una: (1) **`date-fns` fuori** (−16.135) — e portava con sé un difetto che nessuno aveva segnalato: caricava **una lingua sola**, quindi **trentuno lingue su trentadue leggevano le date in inglese** in mezzo a un'interfaccia tradotta. Adesso lo fa `Intl.RelativeTimeFormat`, che sta già nel browser e le conosce tutte; (2) **Quest e Controllo qualità caricati dopo** (−15.773) — sono l'ultima riga della pagina, dove Marco stesso li ha messi. ⚠️ **La nota di ieri qui sotto era sbagliata**: diceva `+1.745 byte`. Rimisurata con `ssr:false`: −15.773; (3) **il menu dei formati social caricato al clic** (−8.168) — la sua prima riga è `if (!open) return null`. **Costo dichiarato**: gli import differiti allargano il runtime di webpack di ~122 byte su **ogni** rotta, editor compreso, e il tetto dell'editor non è stato alzato. Il codice **proprio** della Dashboard (351.944) è ora più leggero del pavimento condiviso (355.576) |

#### 4 · I lavori grossi — prima quelli che hai chiesto tu

> **Riordinato il 5/8, e il criterio è quello dichiarato in cima** — «il costo di
> lasciarla aperta un mese» — applicato anche dove non lo era. Due cambi valgono
> da soli tutto il riordino: la **39**, che Marco aveva chiesto il **18 luglio** e
> che era in posizione 19, cioè sotto undici lavori che nessuno aveva chiesto; e
> la **6**, che la sua stessa intestazione dichiara «proposta nostra, non l'ha
> chiesta Marco», che era in posizione 5. Fra due lavori di valore simile vince
> quello che qualcuno ha davvero chiesto.

| | Voce | Perché in questa posizione |
|---|---|---|
| ✅ | ~~**62** — effetti veri sul testo~~ | **CHIUSA l'8/8.** Quattro forme su tracciato (arco, onda, bandiera, cerchio) più **Rise**; ombre **Block** e **3D**; **texture** dentro le lettere, quattro motivi generati da codice; **mesh** che deforma il disegno della lettera. ⚠️ E per strada **tre difetti vivi dal #57**: un testo curvo **non si riapriva**, su tracciato era **illeggibile** se andava a capo, e togliendo la texture **si perdeva il colore**. ⚠️ **Confine dichiarato**: la mesh deforma il RENDERING, non i contorni del font — ai forti ingrandimenti si vede, e leggere i contorni vorrebbe una libreria di font da centinaia di kilobyte. ⚠️ Due tetti alzati, **decisi da Marco sui numeri**: peso totale raw +5.000 e gzip +1.000, scritti per esteso accanto al gate |
| **14** | 🔶 **79** — il cestino si svuota da solo dopo 60 giorni *(Marco, 7/8 · **codice completo, prova a fuoco no**)* | ⚠️ **Il codice c'e' tutto e l'automatismo e' acceso**: anteprima, cancellazione, corsa notturna, pulizia opportunistica. Quello che manca e' l'unica cosa che non posso procurarmi da solo — **vederlo cancellare una riga vera**. La regola stessa lo impedisce fino al **6 ottobre 2026**. ⛔ **E LA PROCEDURA CHE STAVA SCRITTA QUI E' STATA RITIRATA IL 10/8**: diceva di provare col ramo `prova-cestino` del database e **senza** le variabili `STORAGE_*`, «tanto senza, il magazzino e' finto e il suo `delete()` non fa niente». Non faceva niente ma **riusciva**, quindi la potatura concludeva che il file era stato tolto e cancellava lo stesso righe, contatori e progetto — lasciando l'oggetto nel bucket, pagato e senza piu' traccia. ⛔ **Nessuna prova distruttiva senza un bucket o un prefisso R2 davvero isolato**: togliere una variabile d'ambiente non e' isolamento, e' una scommessa su come si comporta il codice quando quella variabile manca. Quindi o si costruisce quell'isolamento — **lavoro nuovo, non ancora fatto** — o si aspetta il 6 ottobre. ✅ **`CRON_SECRET` su Vercel c'e' dall'8/8, e questa riga ha continuato a chiederlo**: misurato l'8/8 alle 23:48, `/api/cron/cestino` risponde **401** (chiave presente, chiamata senza chiave rifiutata) dove prima rispondeva 503 |
| ✅ | ~~**77** — la pagina d'ingresso e' spoglia~~ | **Chiusa il 9/8.** Pannello diviso: il valore accanto al modulo invece che da nessuna parte. ⛔ **La repository indicata NON e' stata usata** — `Nazia-99/Premium-Sign-Up-Login-UI` non ha licenza, quindi per difetto tutti i diritti riservati: stessa idea, rifatta col nostro sistema visivo, zero righe prese. ⚠️ **Le tre righe del pannello non sono scritte a mano**: vengono da `COSA_RESTA_GRATIS`, l'elenco gia' approvato che ha gia' pagato due correzioni (la voce 88 ne ha tolte due FALSE), e passano dal dizionario perche' la pagina e' tradotta in 32 lingue — a legarli c'e' `tests/ingresso-verita.test.ts`, **che ha subito trovato un mio errore di indice**. ⚠️ `sign-in-card` non e' stata toccata: i tre modi d'ingresso, il messaggio che distingue i casi d'errore e il rimbalzo su `/account?erroreCollegamento=` sono dove erano. Misurata a 375/768/1280: zero sbordo, contrasto sopra 4,5 nel caso peggiore (testo bianco sul velo sopra una foto BIANCA), e a 375 il modulo comincia dentro la prima schermata. 7 suite dell'area verdi. ⚠️ **Due cose gia' presenti e non mie, riportate e non corrette**: i campi email e password sono alti **43px** (uno sotto i 44) e «Password dimenticata?» **26px** — stanno in `components/ui/input.tsx`, che e' di tutta l'applicazione |
| **15** | **63** — Core Web Vitals veri del sito vivo *(chiesta da Marco il 25/7, **ritrovata il 6/8***) | ⚠️ **Chiesta il 25 luglio e mai entrata in coda: l'ho ritrovata rileggendo due mesi di conversazioni.** Quel giorno Marco chiese cinque cose; quattro sono state consegnate e questa e' sparita. E' l'unica metrica SEO che Google usa come fattore di posizionamento dichiarato, ed e' **l'unica che nessun cancello attuale puo' vedere**: `test:budgets` misura il peso del pacchetto, non l'esperienza su una macchina vera. Il sito e' online, quindi il dato si misura oggi |
| **16** | **39** — upscale V2 (Real-ESRGAN) | ⚠️ **Chiesta da Marco il 18/7**, mai entrata in coda: è la più vecchia di tutte |
| **17** | **67** — le dieci schermate autenticate si verificano da telefono *(ritrovata il 6/8)* | ⚠️ **Marco ha rifiutato due volte una dichiarazione di «fatto» su questo, e il residuo e' scritto dove lui non guardera' mai** — un commento in `dev/dashboard-vera`. Delle undici schermate autenticate ne monta il contenuto vero **una sola** |
| **18** | **68** — il gemello si verifica senza aprire il browser *(ritrovata il 6/8)* | ⚠️ **La voce del sito gemello dichiara insormontabile un ostacolo che era gia' stato risolto**: dice che il confronto delle impronte «lo puo' fare solo Marco, aprendo la pagina dal browser», mentre il 2/8 era stato confermato che *Protection Bypass for Automation* e' disponibile e gratuito sul piano Hobby |
| **19** | **64** — l'ocr riconosce anche il font originale *(ritrovata il 6/8)* | ⚠️ **Chiesta il 29/7 con una domanda diretta — «dimmi se hai capito, puoi farlo?» — e mai risposta per iscritto.** Riguarda una funzione **gia' in produzione** che oggi consegna meta' del valore: un testo riestratto col carattere sbagliato va rifatto a mano |
| **20** | **69** — il bilancio previsionale copre i primi dodici mesi *(ritrovata il 6/8)* | ⚠️ **Chiesto il 30/7 e mai scritto: il rimando nella roadmap punta a «*la pagina condivisa con Marco il 30/7*», che non esiste su disco.** E' la parte dei numeri che serve per decidere il lancio |
| **21** | **71** — il video si pubblica direttamente sulle reti *(ritrovata il 6/8)* | ⚠️ **Esiste solo dentro un commento nel codice**, quindi per la roadmap e per Marco non esiste: l'elenco di cio' che manca allo Studio Video non la nomina. E regge il caso d'uso che Marco ha dichiarato («ragazzini che fanno piccoli video»); il ponte consegnato funziona **solo da telefono** |
| **22** | **56** — carta e griglie stampabili *(Marco, 5/8)* | ⚡ **Il rapporto fra ciò che costa e ciò che rende è il migliore della coda, e non è un'impressione: è la forma del sorgente.** I 77 generatori non producono un PDF — producono una **display list** di sole sette primitive (`L` linea, `P` polilinea, `D` disco, `C` cerchio, `T` testo, `R` rettangolo, `S` stile), e **una sola funzione** (`dlToPdfOps`, 3.180 caratteri) la trasforma in PDF. Scritta la funzione gemella verso Fabric arrivano **tutti e 77 insieme**. Licenza **CC0**, pubblico dominio: sopra la soglia della regola 7. ⛔ **Non tocca il budget dell'editor**: i ~238 KB si caricano con `import()` alla prima apertura, come il motore della penna Bézier |
| **23** | **60** — vettoriale AI, e da immagine a vettoriale *(dal confronto con Kittl, 6/8)* | ⚠️ **E' l'unica differenza che si vede in TRE SECONDI.** Da loro scrivi una frase ed esce un logo modificabile — tracciati, colori, testo; da noi esce un PNG. E chi arriva da Illustrator prova subito «trasformo questo PNG in vettoriale» e non trova il pulsante. Nessuna quantita' di modelli lo compensa: e' la differenza fra «strumento da designer» e «filtro per immagini». Due lavori distinti: la generazione vettoriale (serve un modello) e il **vectorizer** raster→SVG, che si fa in casa |
| **24** | **61** — un ingresso solo per l'AI, dentro l'editor *(dal confronto con Kittl, 6/8)* | ⚠️ **Il pezzo difficile ce l'abbiamo gia', e non ce ne stiamo accorgendo.** Abbiamo otto rotte AI che pero' sono otto pulsanti da trovare e comporre; Kittl ha un ingresso solo — dici cosa vuoi, esce il lavoro. Ma il motore vero (schema dei comandi, coda, **proposte che una persona conferma**) esiste gia' in `api/mcp.ts`: oggi parla solo agli assistenti ESTERNI. Manca la superficie: un campo di testo nell'editor che parli a quel motore |
| **25** | **9** — SDK plugin e workflow n8n | ⬆️ **Salita il 4/8**: è ciò che rende vera la promessa sui modelli (voce 33), che Marco ha deciso di non correggere. Da lavoro isolato a sblocco |
| **26** | **15** — Hero: modelli professionali | Viene **prima** della 12: i modelli a livelli veri sono anche il termine di paragone con cui giudicare quello che genererà l'AI. ⚠️ E tocca la voce 33: oggi i modelli sono dieci |
| **27** | **4** — Reel automatici | Il motore c'è tutto; il lavoro è **decidere il ritmo**. È la funzione con più richiamo per chi arriva dai social |
| **28** | **12** — Hero: generazione AI con i livelli separati | Dopo la 15, per il motivo qui sopra |
| **29** | **57** — «Scollega» un provider, col divieto sull'ultimo *(aperta oggi)* | ⚠️ **Sta qui perché oggi il collegamento è una porta a senso unico.** Dal 5/8 si collega e non si scollega: chi sbaglia account resta com'è. Non è un'emergenza — nessuno perde dati — ma è un vincolo che cresce col numero di persone, ed è più caro da togliere dopo. Il lavoro non è il pulsante: è il **divieto di togliere l'ultimo metodo**, calcolato sul server |
| **30** | **35** — ricompense che si sentono | Promessa pubblica. Gli XP ci sono, il premio no: è la più visibile delle sei |
| **31** | **36** — contatti fra chi crea e chi cerca | Promessa pubblica, ed è il motivo per cui uno costruisce un portfolio |
| **32** | **41** — confronto fra due versioni | La cronologia c'è dal 24/7 e nessuno la può leggere |
| **33** | **43** — rifiniture dei diagrammi | Due cose che si vedono subito, e sono piccole |
| **34** | **45** — «chiedo una critica» in pubblico | La critica esiste, si può chiedere solo da dentro |
| **35** | **6** — Studio Video: ritaglio e keyframe *(proposta nostra)* | Erano quattro, ne restano **due**. ⚠️ Ma le due che restano **non le ha chieste Marco**: le ha aggiunte una nostra revisione del codice il 31/7 (`ddca996`), che aveva trovato incompleta la lista dei mancanti. Le altre due — animazione dei testi e transizioni — erano lavoro dovuto, e sono chiuse. Queste due sono una **proposta**, e vanno lette così: restano in coda perché ci sembrano giuste, non perché siano state promesse |
| **36** | **29b** — PSD coi testi che restano testo, e DXF | Il lavoro vero della voce 29, adesso che la frase è stata corretta |
| **37** | **25b** — `page_content` non ha una dimensione lingua | ⚠️ **È la metà della voce 25 che è rimasta vera** dopo la release 100. I testi modificabili dal pannello sono **condivisi fra tutte e nove le home**: cambiarli in italiano li cambia anche in arabo. Adesso pesa più di prima, perché le home sono passate da quattro a nove. Il confine resta **editoriale e tuo**: una lingua senza redazione propria eredita l'italiano o non mostra niente? |
| **38** | **11** — Hero: coppia desktop+mobile | Ultima fra le mie **non** per importanza: pretende un cambio al modello dati che tocca editor, miniature, export e i progetti esistenti. Farla prima significa rifarla |
| **39** | **38** — feed per qualità e diversità | Confina con MUSA: le regole vanno versionate |
| **40** | **10** — adapter distribuito del rate-limit | La giuntura è pronta dal 24/7. Diventa urgente solo con più istanze, che oggi non ci sono |
| **41** | **37** — font gratuiti in crescita | Lavoro continuo, non un traguardo |
| **42** | **44** — sezioni storiche della homepage | Dal pannello si aggiunge, non si modifica |
| **43** | **46** — valutare WebCodecs | ⚠️ È una **valutazione**, e può finire con «restiamo dove siamo» |
| **44** | **42** — sesto split e i 260 `as any` | Igiene. Ultima non per importanza: non la vede nessuno finché non rompe |
| **45** | 🔶 **40** — le lingue che la home promette e l'app non parla | ⚠️ **Non e' «mancano lingue»: e' che le promettiamo gia'.** Le home esistono in arabo, cinese, giapponese e coreano; i 32 dizionari dell'app sono **tutti europei**. 🟡 **La dipendenza dalla 32 si è allentata il 7/8**, e vale la pena dirlo perché era il motivo del blocco: quel che rendeva cara una lingua era `en.ts` dentro il pacchetto iniziale, ed è sceso di un quinto. Un dizionario tradotto però **non** si è alleggerito — deve avere tutte le chiavi, misurato: `it.ts` 118 KB, 2.118 chiavi — ma è **caricato pigramente**, quindi non pesa all'apertura. Resta vero il costo dell'arabo, che è il **verso destra-sinistra** e tocca l'impaginazione, non le parole |

#### 5 · Le costruisco spente — l'interruttore è tuo

| | Voce | Perché in questa posizione |
|---|---|---|
| **46** | **26** — prezzi per mercato | I price id per valuta si creano su Stripe. E **prima** va chiuso il difetto che c'è già con una valuta sola: un solo `STRIPE_PRICE_ID` contro quattro prezzi promessi. ⚠️ Con nove home invece di quattro, questa voce è cresciuta insieme a loro. ⚠️ **E c'è del lavoro già scritto che aspetta**: i tre livelli di abbonamento sono fermi non committati sul clone — vedi la tabella dei lavori in corso |
| **47** | **22** — anima una foto | Scegliere il modello e **aprire la spesa**: qui ogni clic costa soldi veri |
| **48** | **72** — la fustella 3d si progetta e si stampa *(ritrovata il 6/8)* | Chiesta il 31/7 con istruzione condizionale esplicita — «*se non l'abbiamo fatto aggiungiamolo alle cose da fare*» — e tutte le altre voci di quella stessa lista sono state raccolte, questa no |
| **49** | **73** — le pagine modello prendono il prefisso di lingua *(ritrovata il 6/8)* | Domanda posta il 31/7 e rimasta senza risposta, ne' come decisione ne' come rifiuto. Oggi le nove home hanno il segmento di lingua e le pagine modello no, e non dichiarano `alternates.languages` |
| **50** | **74** — il primo articolo con la copertina va pubblicato *(ritrovata il 6/8)* | ⚠️ **La voce 24 risulta chiusa, ma Marco non puo' ancora verificare niente**: il campo copertina e' stato costruito e non esiste **nessun articolo vivo che lo usi** |
| **51** | **75** — progetti smette di duplicare il link di home *(ritrovata il 6/8)* | Il 4/8 Marco ha chiesto una destinazione vera **o** l'uscita dalle voci principali. E' stata fatta solo la seconda meta', e il «finche'» non ha nessun posto dove scadere: vive in un commento |
| ✅ | ~~**76** — i prezzi vecchi escono da _landing.html~~ *(ritrovata il 6/8)* | **CHIUSA il 9/8, su richiesta di Marco.** La diagnosi del 6/8 era giusta in pieno: una mina, non un difetto vivo. Rimisurato sul sito vivo — di quelle cifre non ne arriva **nessuna**, perche' `localizeLandingHtml` sostituisce l'intera sezione con l'invito alla beta a ogni resa. Ed e' proprio per questo che erano pericolose: una bugia con la sicura tirata, pronta a diventare pubblica il giorno in cui quella sostituzione avesse smesso di agganciare per una virgola cambiata. ⚠️ **Non si potevano cancellare e basta**: il localizzatore cerca la sezione per `id="prezzi"`, quindi togliendola sarebbe sparito **l'invito alla beta da tutte le lingue**. La sezione resta, e dentro ci va la cosa vera. Due cancelli collaudati: uno vieta le cifre del listino in quel file — che essendo HTML statico non puo' derivarle da nessuna parte — e l'altro prende **l'espressione vera** dal localizzatore e le chiede di agganciare il file vero. ⚠️ **Una cifra viva l'ho lasciata, e serve Marco**: «Altrove 12€/mese» nello scontorno — una claim su un concorrente scritta a mano, mentre `CANVA` nel listino dice un'altra cosa |
| **52** | **100** — i prezzi salgono dal secondo anno *(ritrovata l'8/8 rileggendo 638 messaggi)* | ⚠️ **Mai registrata da nessuna parte** prima dell'8/8: il dettaglio, con la citazione di Marco e la data, sta nella tabella qui sotto |
| **53** | **101** — i primi 500 valgono anche in annuale *(ritrovata l'8/8 rileggendo 638 messaggi)* | ⚠️ **Mai registrata da nessuna parte** prima dell'8/8: il dettaglio, con la citazione di Marco e la data, sta nella tabella qui sotto |
| **54** | **102** — avviso 30 giorni prima di ogni aumento *(ritrovata l'8/8 rileggendo 638 messaggi)* | ⚠️ **Mai registrata da nessuna parte** prima dell'8/8: il dettaglio, con la citazione di Marco e la data, sta nella tabella qui sotto |
| ✅ | ~~**88** — la quota AI cambia col piano~~ | **Chiusa l'8/8 sera.** Fino a quel giorno **non esisteva nessun tetto per piano**: chi paga e chi non paga avevano lo stesso trattamento, quindi il Pro non offriva la cosa che la pagina dei prezzi gli attribuisce. Adesso `aiMese` sta nel listino canonico (gratis 40 · Pro 400 · Ultra 1.500), le tre operazioni care lo rispettano, e il riquadro nell'account lo mostra **prima** che qualcuno lo incontri. ⚠️ **E la pagina dei prezzi diceva due cose false**, trovate misurando: «fino a 8 al minuto» quando il codice ne dava 8 ogni **quindici** minuti, e «rimuovere lo sfondo quante volte vuoi» — che sarebbe diventata falsa proprio l'8/8 |
| **55** | **89** — misurare la pubblicità prima di pagarla *(ritrovata l'8/8 rileggendo 638 messaggi)* | ⚠️ **Mai registrata da nessuna parte** prima dell'8/8: il dettaglio, con la citazione di Marco e la data, sta nella tabella qui sotto |
| **56** | **90** — l'editor delle pagine funziona solo per la home *(ritrovata l'8/8 rileggendo 638 messaggi)* | ⚠️ **Mai registrata da nessuna parte** prima dell'8/8: il dettaglio, con la citazione di Marco e la data, sta nella tabella qui sotto |
| **57** | **91** — la timeline video a più tracce *(ritrovata l'8/8 rileggendo 638 messaggi)* | ⚠️ **Mai registrata da nessuna parte** prima dell'8/8: il dettaglio, con la citazione di Marco e la data, sta nella tabella qui sotto |
| **58** | **92** — chi c'è durante la beta resta gratis *(ritrovata l'8/8 rileggendo 638 messaggi)* | ⚠️ **Mai registrata da nessuna parte** prima dell'8/8: il dettaglio, con la citazione di Marco e la data, sta nella tabella qui sotto |
| **59** | **93** — l'AI a pagamento dentro il Pro *(ritrovata l'8/8 rileggendo 638 messaggi)* | ⚠️ **Mai registrata da nessuna parte** prima dell'8/8: il dettaglio, con la citazione di Marco e la data, sta nella tabella qui sotto |
| **60** | **94** — un agente che pubblica sui social ogni giorno *(ritrovata l'8/8 rileggendo 638 messaggi)* | ⚠️ **Mai registrata da nessuna parte** prima dell'8/8: il dettaglio, con la citazione di Marco e la data, sta nella tabella qui sotto |
| **61** | **95** — lo stato di elaborazione su tutte le operazioni *(ritrovata l'8/8 rileggendo 638 messaggi)* | ⚠️ **Mai registrata da nessuna parte** prima dell'8/8: il dettaglio, con la citazione di Marco e la data, sta nella tabella qui sotto |
| **62** | **96** — i limiti veri sulla pagina di confronto *(ritrovata l'8/8 rileggendo 638 messaggi)* | ⚠️ **Mai registrata da nessuna parte** prima dell'8/8: il dettaglio, con la citazione di Marco e la data, sta nella tabella qui sotto |
| **63** | **97** — i poster che dicono qualcosa *(ritrovata l'8/8 rileggendo 638 messaggi)* | ⚠️ **Mai registrata da nessuna parte** prima dell'8/8: il dettaglio, con la citazione di Marco e la data, sta nella tabella qui sotto |
| **64** | 🟠 **116** — `/sign-in` parla con la voce di Immaginia *(Marco, 12/8)* | La pagina usa già il sistema di traduzione: si sostituisce il vecchio confronto con Canva col titolo approvato, si aggiunge il sottotitolo e si traducono entrambi in tutte le lingue supportate, senza cambiare modulo o flussi di accesso. |
| **65** | 🟠 **117** — registro completo delle generazioni e console Admin *(Marco, 12/8)* | Ogni generazione autenticata futura conserva immagine, prompt originale/interpretato/finale, lingua, stile, rapporto, dimensioni richieste e reali, snapshot di tutte le opzioni, modello, fornitore, esito, tempi e costi; l'Admin cerca e apre con permessi e accessi tracciati. Storico gratuito già perso e demo anonima non si inventano. |
| **66** | 🟠 **129** — Gallery dei prompt migliori, privata all'origine *(Marco, 12/8)* | La persona propone volontariamente immagine, prompt e ricetta; l'Admin cura, accetta o ritira. Pubblicazione, attribuzione, remix, addestramento e marketing non sono una sola spunta. |
| **67** | 🟠 **130** — patto legale e conservazione delle generazioni AI *(Marco, 12/8)* | Archivio lungo ma con uno scopo, licenze a strati, proprietà nei limiti di legge, moderazione graduata, ricorso e procedura per le autorità. Prima di attivare: Privacy, Condizioni, AUP e Gallery riviste da un legale italiano. |
| **68** | ⛔ **119** — pubblicare account/Community e applicare la migrazione Admin *(Marco, 12/8)* | Il codice è pronto ma non basta: finché la migrazione non è applicata e la revisione non viene pubblicata, online resta soltanto il fallback locale. È la prima cosa da chiudere perché rende verificabile il lavoro già fatto. |
| **69** | ⛔ **120** — attivare e collaudare il salvataggio Planner sul cloud *(Marco, 12/8)* | Il codice salva, riapre, corregge, rinomina, duplica, cestina e recupera il Planner; restano la migrazione Admin v56 e la prova privata con due account, revisione concorrente e recupero. |
| **70** | 🟡 **121** — collaudare font/preflight sul runtime di anteprima *(Marco, 12/8)* | Sette Noto TTF/OFL e preflight KDP sono incorporati e provati; restano misura Vercel dei 52 MiB statici e del picco memoria Unicode/456. PDF/X, CMYK e crocini non sono promessi. |
| **71** | 🟡 **122** — chiudere test lunghi e Community autenticata *(Marco, 12/8)* | 91/456, export server, Unicode, KDP, mobile, build e budget sono gate ripetibili; mancano raster permanente e due account/database reali dopo le migrazioni. |
| **72** | 🟡 **123** — completare calendario internazionale e fonti Pro *(Marco, 12/8)* | Paese, primo giorno, durata 1–24 e festività funzionano. Il codice collega Google Calendar in sola lettura e importa file/feed ICS per Pro; restano attivazione v58/OAuth, prova privata con due account, selezione regionale e copertura linguistica completa. |
| ✅ | ~~**124** — completare il compositore fino alla singola occorrenza~~ *(Marco, 12/8)* | **Chiusa il 12/8.** Il documento conserva un `pageOrder` leggero: si seleziona qualunque pagina fisica — anche una settimana o giornata specifica — e la si porta prima, su, giù o ultima senza materializzare 456 tele. Anteprima, miniature, navigazione, PDF e firma Gratis seguono lo stesso ordine; ID mancanti vengono ignorati e le nuove pagine si accodano in modo deterministico. 193 prove Planner verdi nel banco integrato. |
| **73** | 🟡 **125** — Community con ricerca, autori e moderazione *(Marco, 12/8)* | La prima pagina da 24 temi non è una Community scalabile: servono attribuzione, ricerca, paginazione e strumenti di fiducia. |
| **74** | 🟡 **126** — import/export temi e riconciliazione offline *(Marco, 12/8)* | La libreria deve poter viaggiare e riconciliare copie locali/cloud senza sovrascrivere il lavoro più recente. |
| **75** | 🟡 **127** — far crescere il catalogo Planner *(Marco, 12/8)* | Il seed reale contiene planner, tracker, carte, pattern e temi premium; restano gestione Admin/versionata, traduzioni, ricerca e nuove collezioni licenziate. |
| **76** | 🟡 **128** — chiudere livello commerciale e prodotto futuro *(Marco, 12/8)* | Pagina viva, QR, proposta AI e pacchetto Etsy in bozza esistono. Restano licenza commerciale, termini/diritti, seller kit definitivo e un prodotto separato vero con nome, listino, SKU, checkout e accesso/sconto verificati. |
| **77** | **112** — ritocco del ritratto ed effetti «cartone» *(proposta mia, 12/8 · da studiare)* | I 18/21 MB misurano il peso, non il diritto d'uso: nessun modello entra finché licenze di codice, singoli pesi e dati non risultano commercialmente compatibili. Il ritocco del volto non entra nel browser. |
| **78** | **113** — il pennello dice cosa vuole, non solo dove *(proposta mia, 12/8)* | La Gomma Magica oggi cancella e basta: tre pennelli (aggiungi, togli, ricolora) tolgono di mezzo il campo di testo |
| **79** | **114** — il confronto prima e dopo dentro l'operazione *(proposta mia, 12/8)* | E' il gesto che rende visibile il valore di ogni funzione AI, e non esiste |
| **80** | **115** — una diapositiva-immagine torna modificabile *(proposta mia, 12/8)* | Esportiamo in PowerPoint e non importiamo: chi arriva da un altro strumento porta i suoi file |
| ✅ | ~~**98** — ogni consegna dice cosa posso fare da solo~~ | **Chiusa l'8/8 sera, ed è stata Marco a chiuderla chiedendola per la sesta volta.** Era «una riga in `CLAUDE.md`, non un lavoro» — e non essendo scritta veniva rispettata a intermittenza. Adesso è la **regola 21**, e pretende tre cose che prima si perdevano: due elenchi separati in ordine di priorità, ogni riga «serve Marco» con **URL, etichetta esatta del pulsante e tempo**, e l'**origine** di ogni voce che propongo io — perché molte voci di coda le hanno scritte sessioni Claude, non lui, e spacciarle per lavoro dovuto gli fa scegliere su premesse false |

---

### Miei — li posso fare da solo, non aspettano nessuno

*(Il dettaglio di ogni voce. L'ordine in cui affrontarle è l'indice qui sopra.)*

| # | Voce | Il confine da non fingere completato |
|---|---|---|
| 4 | **Reel automatici** — *aggiunta il 30/7 e mai entrata in nessuna coda* | Il difficile non è montare (`ffmpeg.wasm`, montaggio e cottura ci sono): è **decidere il ritmo** — quanto dura una scena, dove cade il testo |
| 6 | **Studio Video: transizioni, ritaglio e keyframe** — *la pausa è stata tolta da Marco il 2/8* | ⚠️ **Erano quattro, adesso sono tre.** Chiusa il 2/8: **l'animazione dei testi esce nel file**. Fino a ieri l'esportazione cuoceva un PNG per testo a metà della sua vita, cioè a regime, e il limite era scritto in `page.tsx` — onesto, ma restava il difetto peggiore possibile: *l'anteprima prometteva una cosa e il file ne consegnava un'altra*. Adesso il tempo si taglia in **segmenti** (`overlay-segments.ts`): dentro le rampe si campiona, fuori si cuoce una volta sola, e ogni fotogramma porta tutti i testi visibili insieme — così il numero di immagini dipende da quanta **animazione** c'è, non da quanti testi ci sono. **Chiusa anche la seconda il 3/8: le transizioni sono COLLEGATE.** Il 2/8 il modello del tempo era fatto e provato ma non agganciato a niente — le unitarie verdi e nessun pulsante. Adesso: quattro tipi (dissolvenza, dal nero, dal bianco, scorrimento), la durata col cursore e **il numero VERO** accanto (fra clip corte si stringe da sola), l'anteprima che compone **due** clip sovrapposte, la timeline che accavalla le barre, il montaggio che si accorcia e l'export con `xfade`/`acrossfade`. **Cinque punti collegati, un solo calcolo**: nessuno rifà il conto, così anteprima, timeline e file non possono divergere. Senza transizioni resta il `concat` **senza ricodifica** di sempre; se l'unione con le transizioni fallisce **lo dice** invece di consegnare tagli netti in silenzio. 47 unitarie, **13 in browser** (a metà dissolvenza il pixel è r=127 b=128, a metà «dal nero» è (0,0,0)), cinque suite video esistenti senza regressioni. ⚠️ Nessuna prova automatica esegue davvero ffmpeg.wasm: è il motivo dell'avviso. **Restano due**, e sono di natura diversa dalle prime: · **ritaglio** dell'inquadratura · **keyframe**. ⚠️ **Non le ha chieste Marco.** Le ha aggiunte una nostra revisione del codice il 31/7 (`ddca996`), che aveva verificato la voce e trovato la lista dei mancanti incompleta rispetto a quello che il codice fa davvero. Sono quindi una **proposta nostra**, non un debito: restano in coda perché ci sembrano giuste, non perché siano state promesse |
| 9 | **SDK plugin interno** (permessi e sandbox) e **workflow n8n esportabili** | 🔶 **META' CHIUSA il 4/8: il workflow n8n c'e'.** `n8n/template-factory.json` si importa in n8n e sforna modelli passando da `POST /api/templates/ingest` — la porta esisteva **dal 22 luglio** e in dodici giorni non ci era passato niente. ⚠️ **Il nodo che costruisce il corpo e' GENERATO** da `scripts/build-n8n-workflow.mjs` a partire da `features/templates/n8n-payload.ts`, che ha 14 prove: scriverlo a mano dentro il JSON sarebbe stato codice che nessuno puo' provare, e una copia del modulo — il difetto dei due cataloghi di icone. Un gate (`test:n8n-workflow`, dentro `npm run check`) si fa rosso se i due divergono, **collaudato**. E fra le prove ce n'e' una che **esegue il codice del workflow** come lo esegue n8n: se la trasformazione producesse JavaScript rotto, tutti gli altri unitari resterebbero verdi e la fabbrica non sfornerebbe niente in silenzio. Guida in `docs/N8N.md`. ⚠️ **Il confine, detto**: e' una **giuntura**, non una fabbrica di grafica bella — fondo colorato e due scritte. La qualita' dei modelli e' la **voce 15**. **Resta aperta la meta' SDK plugin**: permessi e sandbox non sono stati toccati |
| 10 | **Adapter distribuito del rate-limit** | La giuntura `setRateLimitStore` è pronta dal 24/7 e il controllo di resilienza verifica che il sistema **dichiari** se è condiviso o per istanza. L'adapter lo scrivo io; **accenderlo** vuol dire scegliere dove tenere il conteggio → lì serve Marco |
| 11 | **Hero: la coppia desktop+mobile collegata** | ⛔ **Bloccata da un fatto del modello dati, non dal tempo**: `PageState` non ha misure per pagina e `projects` ha UNA sola coppia `width`/`height`. Due tavole di misure diverse nello stesso progetto vogliono prima quella modifica — e tocca l'editor, le miniature, l'export e i progetti già esistenti |
| 12 | **Hero: generazione AI con i livelli separati** | Il divieto è più importante della funzione: titolo, sottotitolo, pulsante e logo **non si cuociono nell'immagine**. Se escono rasterizzati la funzione è da buttare, non da correggere |
| 15 | **Hero: modelli professionali** | «Completamente modificabile» vuol dire livelli veri: un modello che è un'immagine sola è un placeholder col vestito buono |
| 22 | **Anima una foto: da immagine ferma a video** — *segnalata da Marco il 2/8 con la repo [LongCat-Video](https://github.com/meituan-longcat/LongCat-Video)* | ⚠️ **Il modello NON si ospita: si compra a secondi.** LongCat-Video è MIT e fa esattamente questo, ma sono **13,6 miliardi di parametri**: il paper dichiara 116,5 s per 93 fotogrammi 720p **su una singola H800**, e la VRAM non la dichiara nessuno — né il paper né la scheda su Hugging Face. Nel browser non entra per un ordine di grandezza, non per una mancata ottimizzazione (BiRefNet Lite, che gira davvero da noi, pesa 98 MB). Quindi si passa da **Replicate**, che è già collegato per FLUX. Sei confini: **(1)** il modello si sceglie sul **prezzo per secondo di video** e sulla qualità, non su questa repo — la repo è la prova che la cosa si può fare, non la strada; **(2)** un video richiede **minuti**, quindi serve una **coda**, non un'attesa: chiudere la scheda non deve perdere il lavoro; **(3)** il costo si vede **prima**, e c'è un tetto per persona — senza, una persona sola brucia il budget di tutti; **(4)** se il fornitore fallisce a metà **non si consuma la quota**: un video che non arriva non si paga; **(5)** solo **Pro**, perché a differenza della rimozione sfondo qui ogni clic costa soldi veri a Marco; **(6)** **nessuna anteprima che poi esce diversa** — o si mostra il risultato vero o non si mostra niente. ⛔ **Accenderla è di Marco**: scegliere il modello e aprire la spesa non sono decisioni mie. Il resto lo scrivo io, spento.
| 25 | **Home davvero per lingua** — *Marco: «lo facciamo già?»* · **riscritta il 3/8** | ⚠️ **Questa voce descriveva un mondo che non esiste più, ed è il difetto che ha motivato la 0a.** Diceva «Ci sono **quattro** URL» e «le sezioni `gratis` e `how` **restano in italiano**»: dalla release 100 le home sono **nove** (arabo con RTL al primo caricamento, cinese semplificato e tradizionale, giapponese, coreano) e quel difetto **è corretto** — benefici, strumenti e footer hanno contenuti editoriali propri. Il gate non poteva accorgersene: sorveglia che la voce **esista** nelle tre code, non che il suo **testo** sia ancora vero. **Che cosa resta aperto, verificato il 3/8**: `page_content` **non ha una dimensione lingua** (zero occorrenze di `locale` in `lib/server/page-content-store.ts`), quindi i testi modificabili dal pannello sono **condivisi fra tutte e nove** le home — cambiarli in italiano li cambia anche in arabo. La voce è cresciuta con loro: prima erano quattro superfici a divergere, adesso nove. Il confine **non è tecnico, è editoriale** e resta di Marco: una lingua senza redazione propria **eredita** l'italiano o **non mostra niente**? La mia proposta: ereditare i **blocchi** (una promozione deve raggiungere tutti) e **non** gli **override di sezione** — riscrivere l'`h1` in italiano dentro una pagina dichiarata `lang="ar"` con hreflang è una bugia ai motori e ai lettori di schermo. |
| 26 | **Prezzi per mercato** — *Marco: «in America 9,99 invece di 7,99»* | ⚠️ **Prima va chiuso un difetto che esiste già oggi, in una valuta sola.** C'è **un solo** `STRIPE_PRICE_ID`, e la pagina prezzi ne promette **quattro**: 7,90 al mese, 5,90 promo per i primi 500 («lo tieni per sempre»), 79 all'anno, e l'Ultra. Gli unici coupon che il checkout crea sono quelli di **invito** e **premi** — della promo di lancio non esiste nessun coupon. Aggiungere i mercati prima di chiudere questo vuol dire moltiplicare per N un problema che c'è già. Il confine vero: **chi decide il paese, e quando.** Le due risposte ovvie sono entrambe sbagliate da sole — se lo decide la **pagina**, il valore attraversa il client ed è manipolabile (chiunque chiede il mercato più economico); se lo decide il **checkout**, il prezzo è sicuro ma la pagina in cache può averne mostrato un altro, e stavolta la colpa è nostra. La sola forma che regge: **il paese è una decisione del server, presa una volta, e la cache è segmentata su quella decisione.** ⛔ **Accenderla è di Marco**: i price id per valuta si creano su Stripe. ✅ **E il 10/8 Marco ha chiesto di misurare cosa fa Canva: fatto, e il suo sospetto era giusto.** ⚠️ **Misurato da me, dall'Italia**: `canva.com/it_it/prezzi/` dà **Pro 110 €/anno** e Business 170 €/anno. Poi ho aperto `canva.com/en_us/pricing/` e ha risposto **ancora 110 €, con lingua `it-IT`**: Canva **decide il paese dall'indirizzo di rete, non dall'indirizzo web**, e non ha nessun selettore di paese. È la conferma sul campo del vincolo già scritto in questa voce — il paese è una decisione del **server**. Conseguenza pratica: dall'Italia posso misurare solo l'Italia. 📖 **Letto e non misurato** (fonte terza: `geopriced.com`, 46 paesi, aggiornata a luglio 2026): mensile Pro da **1,90 $ in Turchia** a **18,68 $ in Norvegia**, novanta per cento di scarto — India ₹499 (5,19 $), Brasile R$44,90 (8,83 $), Polonia 10,53 $, Italia 11,99 €, **Stati Uniti 15,00 $**, Regno Unito £13,00 (17,33 $). ⚠️ **Quella fonte va presa con le pinze e lo dico invece di nasconderlo**: campa di affiliazioni VPN, quindi ha interesse a gonfiare lo scarto, e mi ha geolocalizzato in Germania mentre Canva mi vedeva in Italia. **Il controllo che regge**: il suo prezzo italiano 11,99 €/mese × 12 = 143,88 € contro i **110 € annuali che ho misurato io** fa uno sconto annuale del 24%, coerente con il «16% di risparmio minimo» dichiarato da Canva. 👉 **La premessa di Marco è verificata**: gli Stati Uniti pagano **più** dell'Italia (15,00 $ contro ~13,66 $), non meno |
| 29 | **PSD: i testi restano testo**, e **DXF invece di DWG** — *verifica chiesta da Marco il 2/8* | **Il PSD funziona già, e bene**: livelli separati, nome col percorso del gruppo, ordine, visibilità, opacità cumulata gruppo×livello, fusioni mappate, tutto **nel browser** senza upload, con un solo Undo per l'intero import e una prova e2e che **scrive un PSD vero** con ag-psd e lo rilegge. Quindi la voce non è «importare i PSD»: è **cosa si perde**. ⚠️ **Le scritte diventano immagini**: `psd-import.ts` non legge mai il testo del livello e non crea nessun `Textbox` — zero occorrenze, verificato. Si spostano e si scalano, non si riscrivono. E la stringa che l'utente legge oggi («ogni livello diventa un oggetto separato e **modificabile**») è ottimistica: vale come oggetto, non come testo — **quella frase va corretta subito**, indipendentemente dal resto. Si perdono anche maschere, effetti e smart object, questi ultimi scartati di proposito. **DWG e DXF non esistono**: zero righe nel codice, zero dipendenze — la parola «CAD» che si trova in giro è soltanto il verso di trascinamento del rettangolo di selezione (rel. 74), niente a che vedere. Il confine: **il DWG è fuori portata per licenza, non per tempo.** È un binario proprietario e l'unico lettore libero maturo è GPL-3, che la regola 7 vieta anche in WASM; le alternative sono un SDK commerciale o una conversione in cloud, che contraddice il «il file resta nel browser» scritto nell'editor. La strada onesta è il **DXF**, che ha parser MIT e può passare da SVG riusando `importSvgAsLayers`, dicendo all'utente di esportare in DXF da AutoCAD. Un import DXF «leggibile» è medio; uno **fedele** (blocchi, quote, tratteggi, spline, unità) è un progetto a sé, e prometterlo intero sarebbe una bugia. |

| 32 | **🟡 Spezzare `src/lib/i18n/en.ts`** — *aperta il 3/8, avanzata molto il 7/8, **non chiusa*** | **Il confine**: `TranslationKey = keyof typeof en` lega i tipi al file intero, e ogni chiave deve esistere in tutti e 32 i dizionari o `tsc` si rompe — quindi non si tolgono chiavi, si **divide il caricamento** per superficie. Le chiavi estratte vivono in un `en-<gruppo>.ts` che la superficie **registra all'import**; il tipo si compone in `chiavi.ts`, un file di soli tipi che a runtime non esiste — se `en.ts` toccasse il modulo estratto anche solo con `import type`, webpack li terrebbe insieme e il risparmio sparirebbe (misurato due volte il 4/8). ⚠️ **Fatto il 7/8, e i numeri sono questi**: fuori sei gruppi (accesso, account, social, dashboard, collaborazione, bacheche) per **295 chiavi**; `en.ts` **99.608 → 79.342 byte**; pacchetto iniziale dell'editor **418.996 → 408.163**; **tetto 423.500 → 410.500**, sceso due volte e mai alzato; peso totale per aprire l'editor **1.680.859 → 1.670.144** (tetto 1.694.000 → 1.673.000). Due cose andate storte e corrette: il cancello delle registrazioni **leggeva i commenti** (settima volta che quella trappola costa) e ragionava per **prefisso**, cosa che rendeva impossibile estrarre `social` e `dash` — di cui l'editor usa 2 chiavi su 93 e 3 su 139; ora guarda le chiavi esatte. Nuova prova permanente `e2e/smoke-i18n-estratti.mjs`: l'elenco dei gruppi si **deriva** da `src/lib/i18n/en-*.ts`, quindi un'estrazione futura senza una pagina dove guardarla diventa rossa. **Cosa resta**: 37.891 byte in gruppi che l'editor non usa, ma è una coda lunga — `quest` 3.921 B (intrecciato con `lib/quest.ts`, che costruisce le chiavi a runtime ed è importato da tre moduli server, compresi gli attestati pubblici), poi ~70 gruppi piccoli. Il peso restante (`bc` 4.508, `props` 4.415, `hero` 3.561, `navbar` 3.529, `ai`, `diagram`, `stamp`, `settings`) è **dell'editor**: non si sposta, si può solo caricare pigramente. ⚠️ **QUI C'ERA UNA PISTA, ED ERA FALSA — ritirata il 7/8 sera, sei ore dopo averla scritta.** Diceva che la rotta dell'editor si porta dietro `dashboard-client` e la testata della dashboard. **Non è vero**, e smentirlo è costato tre misure indipendenti: nessun percorso di import fra i due (499 file raggiungibili dall'albero della rotta, zero sotto `app/(dashboard)/`); zero occorrenze cercando 50 stringhe uniche di quelle superfici dentro i 17 chunk iniziali dell'editor; e `dashboard-client` sì compare nel manifesto dell'editor, ma con `chunks: []`, cioè **zero byte**. L'errore di lettura era mio: `clientModules` elenca **tutte** le frontiere client dell'app, identiche su tutte e 77 le rotte — vederci dentro un nome non dice niente sulla rotta. **Il seguito sta nella voce 82**, che è quello che la pista falsa ha fatto trovare per davvero.

✅ **⚠️ QUESTO PARAGRAFO È SUPERATO — LEGGERLO COME STORIA, NON COME VERDETTO (7/8).** Diceva che dividere il caricamento «non produce il risparmio» e che l'unica strada rimasta era `import()` dinamico, col suo istante di chiavi grezze. **È falso, e la causa vera è scritta due righe più in basso senza essere stata riconosciuta**: `en.ts` TOCCAVA il modulo estratto — anche solo con `import type` — e finché lo tocca webpack li tiene nello stesso chunk. Spostando il tipo in `chiavi.ts` (un file di soli tipi, che a runtime non esiste) la stessa strada funziona: il 4/8 sera ha tolto 6.250 byte e il 7/8 altri sei gruppi. **Nessun `import()` dinamico, quindi nessun istante senza testo.** Resta scritto perché le due strade misurate qui sotto sono vere e non vanno rifatte così — ma la conclusione che ne era stata tratta era sbagliata. ⛔ **Il testo del 4/8, invariato: PROVATA IL 4/8, E NON HA FUNZIONATO. Due strade misurate, tutte e due negative — chi riprende non le rifaccia.** La premessa della voce è vera: il chunk che contiene `en.ts` è **101 KB** ed è fra i 23 dell'editor, verificato leggendo il suo manifesto. Ma la cura scritta qui — «dividere il caricamento per superficie» — **non produce il risparmio**, e il motivo è che i chunk non li decidiamo noi. Che cosa ho fatto: misurato quali gruppi di chiavi l'editor non usa **mai** (26 su 92, ≈667 chiavi), estratto le 138 di `video.*` — una superficie isolata, 7,0 KB — in un modulo suo, con il tipo composto via `import type` (che sparisce in compilazione, quindi il vincolo dei 32 dizionari resta intatto) e un registro che il modulo popola all'import. **Esito: 428.894 byte, cioè +185 invece di −7.000.** Seconda strada, per escludere che il legame fosse il registro: modulo dati puro, registrazione fatta dalla pagina. **Stesso identico numero.** La causa, misurata: webpack rimette `en-video` **nello stesso chunk condiviso** di `en.ts` — l'ho verificato cercando le stringhe nei file costruiti. È lo stesso fenomeno già scritto nella sezione di GA («un layout nuovo ribilancia i chunk condivisi senza che una riga entri nell'editor»). **Che cosa resta da provare, e il suo prezzo**: l'unica strada che sposta davvero un modulo fuori da un chunk è `import()` **dinamico** — che però reintroduce ciò per cui `en` è sincrono: fra il montaggio della superficie e l'arrivo del pezzo si vedrebbero le **chiavi grezze**. Chi ci mette mano deve partire da lì: non «come divido il dizionario», ma «come tollero un istante senza testo, o come lo evito». Tutto ripristinato: il budget è tornato verde, e non è stato alzato.

🔬 **TERZA MISURA, 4/8 sera — e stavolta la strada c'è.** Le due strade
precedenti fallivano per una causa che non avevo indagato: **`en.ts` importava
il modulo estratto**, sia pure con `import type`. Esperimento decisivo — le 138
chiavi di `video.*` estratte in un modulo che **nessuno importa, nemmeno come
tipo** — e il numero cambia davvero: il pacchetto dell'editor passa da
**428.709 a 422.317 byte**, cioè **−6.392**, e le stringhe spariscono da tutti
e 23 i suoi chunk. ⚠️ Quella build **non compila** (i 31 dizionari tradotti
hanno chiavi che `TranslationKey` non conosce più): è un esperimento, non una
consegna, ed è stato ripristinato subito. Ma dimostra due cose. **(1)** Il
risparmio è reale e vale ~6,4 KB per il solo gruppo `video`, su 26 gruppi
estranei all'editor: l'ordine di grandezza dell'intero lavoro è **decine di
KB**, non i 765 byte che avevano fatto alzare il tetto. **(2)** Il vincolo vero
non è «come divido il dizionario» ma **«come compongo il tipo senza che `en.ts`
tocchi il modulo»** — perché è quel tocco, e non la strategia di webpack, a
rimettere tutto nello stesso chunk. Chi riprende parta da lì: serve che
`TranslationKey` includa le chiavi estratte **senza** che il file nel pacchetto
iniziale le importi, e un controllo che impedisca ai due di divergere.
| 33 | **🟡 «E ne nascono ogni giorno»: la frase resta, e diventa vera con n8n** — *trovata il 4/8 · **decisa da Marco lo stesso giorno** · **avanzata l'8/8*** | ✅ **AVANZATA l'8/8, e la misura è cambiata**: i modelli incorporati sono passati da **10 a 14**, e l'ultimo non è più del 17 luglio — erano **ventidue giorni** che non ne nasceva nessuno. I quattro nuovi (Saldi, Festival, Citazione, Menu ristorante) sono stati costruiti **dentro l'editor vero**, come i dieci di prima e non scrivendo il JSON a mano: un JSON scritto a mano ha coordinate che nessuno ha mai visto rendere. Usano gli effetti della voce 62 — ombra a blocco, testo ad arco, texture dentro le lettere, estrusione 3D — quindi il catalogo mostra anche che cosa sa fare l'editor invece di limitarsi a riempirsi. ⚠️ **Verificato che si aprano**: tutti e quattro caricati col percorso vero (`loadJson`), effetti conservati, zero errori di pagina — un modello che non si apre è peggio di un modello che non c'è, perché la scheda promette e il clic rompe. ⚠️ **E una trappola della miniatura, misurata guardando il primo PNG**: il ritaglio va fatto con lo zoom azzerato, o `toDataURL` taglia altrove e la miniatura esce con mezzo foglio. ⚠️ **La voce NON si chiude**: quattro modelli in un giorno non sono «ogni giorno». Ciò che la chiude resta la **fabbrica n8n** (voce 9), che gira sulla macchina di Marco. | ⚠️ **La frase NON si tocca, ed è una decisione di Marco**: «quando attiveremo n8n saranno decine al giorno». Cambia quindi la natura della voce: non è più «correggi un testo», è **«fai quello che il testo promette»** — e diventa un pezzo della **voce 9** (workflow n8n), non un lavoro suo. Fino ad allora resta un debito dichiarato: la misura del 4/8 è che i modelli incorporati sono **10** e l'ultimo è del **17 luglio**. ⚠️ Chi riprende non riapra la discussione sul testo: è già stata fatta. Il lavoro è la fabbrica dei modelli, e la PR **#8** ne ha uno pronto e mai unito. *(Il testo che segue è la descrizione originale del difetto, tenuta perché la misura serve.)* |


| 35 | **Ricompense che si sentono** — *entrata in coda il 4/8* | **Promessa pubblica viva, e non era in nessuna coda.** XP, livelli e attestati verificabili ci sono dal 24/7; manca il **premio concreto** — pacchetti di modelli sbloccati, elementi nuovi, un contrassegno pubblico. Il confine: senza una ricompensa che si senta, gli XP restano decorativi, e la pagina lo dice già. |
| 36 | **Contatti fra chi crea e chi cerca** — *entrata in coda il 4/8* | **Promessa pubblica viva.** Portfolio, reputazione su fatti verificati e critica strutturata sono attivi; manca il pezzo del **contatto** — cioè il motivo per cui uno costruisce un portfolio. Il confine è il rumore: un modo di farsi contattare che non diventi una casella di spam. |
| 37 | **Font gratuiti in crescita** — *entrata in coda il 4/8, **misurata il 6/8 dal confronto con Kittl*** | **Promessa pubblica viva.** ⚠️ **I numeri veri, misurati sul clone, ribaltano la premessa in nostro favore**: Kittl non ha «migliaia di font» — dichiara **1.400 STILI**, che a 4-6 pesi per famiglia fanno 200-350 famiglie, contro le nostre **155**. Il divario e' **2×, non 20×**. E **non li mette dietro il piano a pagamento**: i 130+ Monotype sono in tutti i piani, quello che fanno pagare e' **l'uso commerciale dell'export**. **Il tetto raggiungibile e' 2.096 famiglie**, cioe' l'intero catalogo `@fontsource` che gia' usiamo: **zero euro di licenze**, storage ~0,10 €/mese, banda irrilevante (il browser scarica solo i font usati). ⛔ **Il costo vero e' altrove**: oggi `fonts-design.css` ha 231 `@import` statici (389 KB grezzi / 16 KB gzip) caricati all'apertura dell'editor; a 2.096 famiglie diventerebbero **~450 KB gzip che bloccano il primo disegno**. Serve iniezione `@font-face` a richiesta + elenco virtualizzato + anteprime: ~10-15 giornate, di cui la voce dominante e' la **curatela** — 2.000 font non curati sono peggio di 155 curati. 🔴 **E c'e' una non conformita' da chiudere subito, mezza giornata**: la licenza OFL pretende che copyright e testo di licenza accompagnino la distribuzione, e **non abbiamo una pagina di attribuzioni dei font**. Si genera dai file `LICENSE` dentro ogni pacchetto @fontsource. ⛔ **Un catalogo con font a pagamento va SCARTATO, non prezzato**: Adobe Fonts vieta per nome il nostro caso («where your customers select and apply fonts to their own text»), e la Server license di MyFonts esclude il «SaaS where the service is the product». |
| 38 | **Feed con qualit&agrave; e diversit&agrave;** — *entrata in coda il 4/8* | Il feed ordina per popolarità, e la popolarità si autoalimenta: chi è già visto viene visto ancora. Manca la dimensione **qualità** e un vincolo di **diversità**. ⚠️ Confina con MUSA: le regole vanno versionate e confrontabili, o non si sa se hanno migliorato qualcosa. |
| 39 | **Upscale V2** — *entrata in coda il 4/8* | *Richiesta di Marco del 18/7, mai entrata in coda.* L'ingrandimento V1 esiste (`src/lib/upscale.ts`). Il V2 è **Real-ESRGAN**, che ricostruisce il dettaglio invece di interpolarlo. Il confine è il peso: gira nel browser solo se il modello sta in pochi decine di MB, come BiRefNet. |
| 40 | **Le lingue che la home promette e l'applicazione non parla** — *entrata in coda il 4/8, **riscritta il 7/8 perche' non nominava le lingue chieste da Marco*** | ⚠️ **Il difetto non e' «mancano delle lingue»: e' che le PROMETTIAMO GIA'.** Le nove home di marketing (`lib/landing-locales.ts`) esistono in **`ar_sa` arabo, `zh_cn` e `zh_tw` cinese, `ja_jp` giapponese, `ko_kr` coreano**, piu' inglese, italiano, portoghese e russo: chi arriva da una ricerca in arabo trova una pagina in arabo, entra — e **l'applicazione gli parla in inglese**. I 32 dizionari in `src/lib/i18n/` sono **tutti europei**, misurato: nessun file `ar`, `ja`, `ko`, `zh`. Marco le ha chieste per nome il **6/8** («*non vedo la traduzione in coreano, cinese, giapponese, arabo*»), e prima ancora il 29/7. ⛔ **Dipende dalla voce 32**: ogni lingua nuova e' un file da 110 KB, e finche' il dizionario pesa sul pacchetto iniziale aggiungerne e' piu' caro di quanto sembri — l'arabo aggiunge anche il verso destra-sinistra, che tocca l'impaginazione, non solo le parole. Mancano anche serbo, bosniaco, macedone e montenegrino, ma quelle nessuno le sta promettendo. **Il confine**: aprire l'applicazione con la lingua del browser impostata su arabo e **non vedere una parola d'inglese**. ⚠️ **META' CHIUSA IL 12/8, e una riga qui sopra era FALSA.** Questa voce diceva che «ogni lingua nuova e' un file da 110 KB e finche' il dizionario pesa sul pacchetto iniziale aggiungerne e' piu' caro di quanto sembri», e ci legava la dipendenza dalla voce 32: **misurato, non e' vero**. I dizionari si caricano con `import()` dinamico, un pezzo separato per lingua (`i18n/index.ts` riga 6), quindi una lingua nuova non pesa sul caricamento iniziale. Il tappo dichiarato non c'era. **Fatto il 12/8**: arabo, cinese, giapponese e coreano sono nel prodotto — `CODICI_LINGUA` da 32 a 36, i caricatori, il selettore, le due mappe legali, il locale Stripe (`ja`/`ko`/`zh` mappati, l'arabo dichiarato senza), e i **testi legali della conferma d'ordine TRADOTTI** (70 chiavi per lingua, segnaposto verificati uno per uno). Il verso destra-sinistra non e' stato scritto perche' **c'era gia'**: `htmlDirFromPath` legge la lingua scelta. ⚠️ **SONO QUATTRO, NON CINQUE**: `zh_cn` e `zh_tw` sono due home ma una lingua sola d'interfaccia (i codici sono a due lettere), quindi chi arriva da `/zh_tw` trova l'interfaccia in semplificato — decisione aperta. ⛔ **QUELLO CHE RESTA, ed e' la parte grossa**: i **2176 messaggi dell'interfaccia** sono ancora in inglese in tutte e quattro. Si riscrivono con `scripts/i18n-traduci.mjs`, che tocca solo cio' che e' identico all'inglese e quindi non puo' calpestare lavoro fatto; quanto manca lo dice `scripts/i18n-controlla.mjs`, che e' la misura. ⛔ E i testi legali **vanno fatti rileggere a un legale** prima di aprire le vendite in quei mercati: non e' urgente, `PIANI_A_PAGAMENTO_ATTIVI` e' falso. |
| 41 | **Confronto visuale fra versioni** — *entrata in coda il 4/8* | La cronologia V1 c'è dal 24/7: snapshot, autore, orario, ripristino. Mancano il **confronto visuale** fra due versioni e gli **snapshot con un nome** dato a mano — che è ciò che rende una cronologia usabile invece che solo presente. |
| 42 | **Sesto split** — *entrata in coda il 4/8* | Circa 260 `as any` e alcuni moduli ancora grandi. È igiene, non funzione: sta in coda perché ogni `as any` è un punto dove il tipo non protegge, e si scopre in produzione. **Fuori dalla pagina pubblica per scelta**: a chi usa Immaginia non dice niente. |
| 43 | **Diagrammi: il testo dentro la forma** — *entrata in coda il 4/8* | Lo strumento diagrammi ha connettori e disposizione automatica, e dal 2/8 nasce anche **dal testo**. Restano due rifiniture che si vedono subito: il testo che **si adatta** dentro la casella invece di uscirne, e le **etichette sui connettori**. |
| 44 | **Le sezioni storiche della homepage** — *entrata in coda il 4/8* | Dal pannello si **aggiungono** blocchi nuovi alla home, ma le sezioni storiche non si **modificano**: sono nel codice. Il confine è quello di sempre — niente markup libero dal database. **Fuori dalla pagina pubblica per scelta**: è una funzione del pannello, non del prodotto. |
| 45 | **&laquo;Chiedo una critica&raquo; sulla pagina pubblica** — *entrata in coda il 4/8* | La critica strutturata a cinque assi esiste e funziona; si può chiedere solo da dentro. Portarla sulla **pagina pubblica del lavoro**, con notifica a chi risponde, è ciò che la rende un motivo per pubblicare. |
| 53 | **Dossier sul marchio «Immaginia»** — *chiesta da Marco il 5/8* | ⚠️ **Questa voce è la RICERCA, non il deposito**: depositare è una spesa e una firma, e sta nella lista «serve Marco». Che cosa consegno: **(a)** l'elenco dei marchi identici e simili — la sonda giusta è il nome **e** la radice «immagin-», perché la somiglianza si valuta anche foneticamente e in italiano «immagine» è una parola comune, il che è **il rischio principale**: un marchio troppo descrittivo del prodotto è debole o rifiutato proprio nelle classi che servono; **(b)** le **classi di Nizza** con il perché di ognuna — la 9 (software), la 42 (SaaS), la 35 (pubblicità e servizi commerciali) e la 41 se conta la parte formativa; **(c)** i **territori** — UE (EUIPO, un deposito per ventisette paesi) contro il solo IT, con costo indicativo e differenza pratica; **(d)** le date che contano, cioè il **periodo di opposizione** e i cinque anni entro cui il marchio va usato o decade. ⛔ **Quello che NON faccio, e non è una formalità**: una ricerca di anteriorità fatta da me non è un parere di libertà d'uso. Una banca dati dice se un marchio *esiste*, non se il nostro *confliggerebbe* — quel giudizio è di un consulente in proprietà industriale. Il dossier serve a farlo costare poco e a farlo bene, non a sostituirlo. **Fuori dalla pagina pubblica**: dire che si sta valutando equivale a dire che oggi non è registrato, e in UE vale il primo che deposita. |
| 54 | **Dominio breve alternativo** — *chiesta da Marco il 5/8* · ⚠️ **misurato: la richiesta letterale è impossibile** | ⛔ **Il dominio di primo livello chiesto da Marco NON ESISTE.** Misurato e non dedotto: una richiesta NS per quel TLD ai server radice (via `8.8.8.8`) torna **NXDOMAIN**, mentre la stessa richiesta per `ai.` restituisce i server di `nic.ai`. Non è un codice di paese ISO 3166-1 assegnato e non è delegato nella radice, quindi **non esiste nessun registro a cui chiederlo**: non c'è niente da verificare né da comprare. Chiederlo a un rivenditore darebbe «non disponibile», che è la risposta giusta per il motivo sbagliato. **Che cosa resta da decidere, e questo è tuo**: se prendere l'unica cosa vicina che esiste davvero, cioè lo stesso nome sotto `.ai` (Anguilla), il TLD che il settore usa come gioco di parole. ⚠️ Due cose prima di spendere: il `.ai` costa **molto** più di un `.com` (decine di euro l'anno, registrazione minima biennale) e **non** ha valore SEO — servirebbe come **redirect** verso `www.immaginia.com` e come difesa del nome, non come casa del prodotto. ⚠️ **L'assenza di DNS non è la prova che un dominio sia libero**: uno registrato e mai configurato si presenta identico. La verifica vera è un whois sul registro. **Fuori dalla pagina pubblica, e il nome non si scrive in nessun file**: sta nella richiesta di Marco del 5/8. |
| 56 | **Carta e griglie stampabili** — *segnalata da Marco il 5/8 con [incompetech.com/graphpaper](https://incompetech.com/graphpaper/)* | **Che cos'è**: 77 generatori di carta stampabile in sette famiglie — quadretti, puntinata, isometrica, esagonale, triangolare, polare, logaritmica, pentagrammi musicali, Cornell, storyboard, prospettiva a uno e due punti, goban, mappe esagonali numerate, ternaria, punto croce, spirali, calligrafia. ⚡ **La ragione per cui è poco lavoro non è ottimismo: è la forma del sorgente, misurata il 5/8 leggendo la pagina in browser.** I generatori **non scrivono un PDF**: ognuno è un oggetto `{id, name, blurb, spacing, weight, extras[], draw(p)}` e `draw` restituisce una **display list** di sole sette primitive — `L` linea, `P` polilinea (con flag «chiusa»), `D` disco pieno, `C` cerchio, `T` testo, `R` rettangolo, `S` stile. Il PDF nasce **dopo**, in `dlToPdfOps(p, dl)`, **3.180 caratteri, l'unico punto dell'intero file che conosce il formato d'uscita**. Quindi il lavoro non è «portare 77 generatori»: è **scrivere la funzione gemella** — `dlToFabric(dl)` o `dlToSvg(dl)` — e i 77 arrivano insieme. Gli `extras` sono a loro volta dichiarativi (undici tipi: `chk`, `num`, `sel`, `col`, `txt`, `pct`, `wt`, `gridleft/right/top/bottom`), quindi **anche il pannello dei parametri si genera**, invece di scriverne 77. **Licenza: CC0 1.0, pubblico dominio** — letterale sulla pagina: «This file and the PDFs it produces are released under CC0 1.0 (public domain). Based on the original Perl graph paper generators by Kevin MacLeod.» È **sopra** la soglia della regola 7 (MIT/Apache/BSD): CC0 non chiede nemmeno l'attribuzione. ⚠️ **La citeremo lo stesso**, in `THIRD-PARTY-NOTICES.md` e nella pagina: non è un obbligo, è il motivo per cui esistono cose come questa. **Le due superfici, e sono lavori diversi.** **(a)** *Strumento nell'editor*: la carta diventa un **livello vero** del progetto, quindi ci disegni sopra, ci metti il logo e la esporti in PNG/PDF come qualsiasi altra cosa. ⛔ **Non va confusa con `grid-guides.ts`**, che disegna su `contextTop` ed è **esclusa da export e salvataggio** per costruzione: quella è un aiuto al disegno, questa è il contenuto. **(b)** *Pagina pubblica* costruita con `features/marketing/tool-landing.tsx` (che pretende `limits`), sul modello di `/collage` e `/rimuovi-sfondo`, col pulsante verso `/demo?strumento=…` e la riga in `src/app/sitemap.ts` **nello stesso commit** — un gate vede solo dove lo si punta, e l'audit SEO legge la sitemap. «Carta quadrettata da stampare» è una ricerca costante, e la concorrenza è fatta di siti pieni di pubblicità. **I confini da non fingere completati.** **(1)** ⛔ **Il peso non entra nell'editor**: ~238 KB di JavaScript contro **140 byte** liberi nel pacchetto iniziale. Si carica con `import()` alla prima apertura dello strumento — la strada già presa per la penna Bézier (`editor-pen-bridge.ts`), e qui più giusta ancora: nessuno apre l'editor *per caso* volendo carta millimetrata. **(2)** **Il PDF si esporta dal nostro motore, non dal loro**: `editor-exporters.ts` fa già PDF e PDF da stampa, e due generatori di PDF vuol dire due comportamenti sullo stesso pulsante Scarica. Del loro si prende la **geometria**, non l'uscita. **(3)** **Le misure in millimetri devono restare vere sulla carta**: un quadretto da 5 mm che esce da 4,7 rende lo strumento inutile proprio a chi lo cerca — la prova è **misurare il PDF esportato**, non guardare l'anteprima. **(4)** **I 77 non entrano in un pannello solo**: servono le sette famiglie come gruppi, con **anteprima vera** di ognuna — «il contenuto È l'interfaccia, mai icone generiche», e qui l'anteprima si genera dalla display list a costo quasi zero. **(5)** ⚠️ **Non è su GitHub, e non serve che lo sia**: cercato il 5/8, l'unico repository col nome giusto (`epswartz/graphpaper`) è un altro progetto. L'applicazione **è** il sorgente — un file HTML solo, **447 KB, zero risorse esterne** (misurate: nessuna richiesta di rete oltre al documento) — e il sito la offre sotto il titolo «Copy, Remix, Reuse». |
| 57 | **«Scollega» un provider, col divieto di togliere l'ultimo** — *aperta il 5/8 dal lavoro sul collegamento* | ⚠️ **Non è una voce che ho trovato: è quella che ho lasciato aperta di proposito, e Marco l'ha decisa sapendolo.** Dal 5/8 si può **collegare** Google e GitHub da `/account`; **scollegare** no, e questo rende il collegamento una **porta a senso unico**: chi collega l'account Google sbagliato non ha modo di tornare indietro dall'interfaccia, e quel `providerAccountId` non è riusabile altrove perché è chiave primaria. **Il motivo del rinvio, che resta valido**: scollegare può **chiudere fuori di casa**. Chi collega Google e poi toglie la password — o chi arriva da un invito e non ne ha mai avuta una — il giorno in cui Google gli nega l'accesso non ha più nessuna porta. Quindi il lavoro **non è il pulsante**: è il **divieto di togliere l'ultimo metodo rimasto**, che va calcolato sul server (password presente + provider collegati) e non nell'interfaccia, dove chiunque può aggirarlo. `unlinkAccount` esiste già nell'adapter Drizzle: la parte facile è quella. Il confine da non fingere completato: **una prova che tenta di togliere l'ultimo metodo e riceve un rifiuto**, non una prova che il pulsante compare. |
| 46 | **Valutare WebCodecs** — *entrata in coda il 4/8* | *Dal blocco B dell'analisi concorrenza, approvata da Marco il 26/7: «da decidere INSIEME alle animazioni, non dopo».* L'export video passa da `ffmpeg.wasm`; WebCodecs usa l'accelerazione hardware. ⚠️ È una **valutazione**, non un lavoro: il risultato può benissimo essere «restiamo dove siamo». **Fuori dalla pagina pubblica**: è una scelta di motore. |
| 60 | **Vettoriale AI, e da immagine a vettoriale** — *aperta il 6/8 dal confronto con Kittl* | Sono DUE lavori, e conviene tenerli separati. **(a) Il vectorizer** raster→SVG si fa in casa e non dipende da nessuno: nel repo non c'e' nulla del genere (nessun `potrace`/`imagetracer`), mentre l'export SVG vero esiste gia' (`editor-exporters.ts`). E' la meta' che possiamo consegnare da soli. **(b) La generazione vettoriale** da una frase pretende un modello che produca tracciati, non pixel: va scelto, e va misurato quanto costa per immagine. ⚠️ **Perche' e' la piu' visibile**: chi arriva da Illustrator prova subito «trasformo questo PNG in vettoriale», non trova il pulsante, e archivia Immaginia come «filtro per immagini». Il confine da non fingere consegnato: **un SVG che si riapre nell'editor con i tracciati modificabili**, non un PNG dentro un `<image>`. |
| 61 | **Un ingresso solo per l'AI, dentro l'editor** — *aperta il 6/8 dal confronto con Kittl* | Abbiamo otto rotte AI (`remove-bg`, `generate-image`, `write-text`, `translate`, `magic-design`, `deck-outline`, `diagramma`, `magic-eraser`): piu' di quanto la gente creda, ma **otto pulsanti che l'utente deve trovare e comporre**. ⚠️ **La parte difficile e' gia' scritta e non ce ne stiamo accorgendo**: `api/mcp.ts` ha lo schema dei comandi, i token con ambito, la coda e — cosa che Kittl non ha — **proposte che una persona conferma prima che tocchino il progetto**. Oggi quel motore parla solo agli assistenti ESTERNI. Il lavoro e' la superficie: un campo di testo nell'editor che parli allo stesso motore, col freno umano che gia' esiste. Il confine: **una frase digitata cambia davvero il foglio**, dopo una conferma. |
| 63 | **Core Web Vitals veri del sito vivo** — *chiesta da Marco il 25/7 insieme all'audit SEO, **ritrovata il 6/8** rileggendo due mesi di conversazioni* | ⚠️ **E' una voce che non avrebbe dovuto servire.** Il 25/7 Marco chiese «audit SEO completo del sito live — title e description unici, JSON-LD, OpenGraph, gerarchia dei titoli, **Core Web Vitals reali**». Le prime quattro sono state consegnate; questa non e' stata ne' fatta ne' messa in coda. In tutto il repo l'unica occorrenza e' `"extends": "next/core-web-vitals"` in `.eslintrc.json`, che e' un preset di lint e **non misura niente**: nessuna dipendenza `web-vitals`, nessun aggancio a CrUX o PageSpeed, e `scripts/seo-audit.mjs` non tocca le prestazioni. **Perche' conta**: LCP, INP e CLS sono l'unico fattore di posizionamento che Google dichiara apertamente, e sono ciò che nessun cancello nostro puo' vedere — `test:budgets` pesa il pacchetto, non l'esperienza di chi apre il sito con un telefono su rete lenta. Il confine da non fingere consegnato: **tre numeri misurati sulle pagine vere in produzione**, con una soglia che diventa rossa quando peggiorano — non un punteggio Lighthouse preso una volta e incollato in un documento. |
| 67 | **Le dieci schermate autenticate si verificano da telefono** — *ritrovata il 6/8 rileggendo due mesi di conversazioni* | Il 4/8, cinque volte: «*non dichiarare completato il lavoro finche' la Dashboard reale da autenticati non e' stata verificata visivamente e funzionalmente su piu' larghezze mobile*», con l'elenco: Home, Progetti, Template, AI Studio, Brand Kit, Pubblica, Comunita', Account, Bacheca, Analytics, Attivita'. Oggi `dev/dashboard-vera/[schermata]/page.tsx` monta il contenuto reale di **una sola** schermata (`home`), e lo dice in un commento: nessuna voce di roadmap, nessuna riga in STATO.html. ⚠️ Il lavoro risulta chiuso e il residuo e' invisibile. Il confine: **dieci schermate montate col contenuto vero e guardate a 320, 375 e 414 px**. |
| 68 | **Il gemello si verifica senza aprire il browser** — *ritrovata il 6/8 rileggendo due mesi di conversazioni* | Il 2/8 Marco ha chiesto e ottenuto conferma del meccanismo che fa passare `curl` e le suite automatiche attraverso la protezione del sito di prova: `VERCEL_AUTOMATION_BYPASS_SECRET` con l'intestazione `x-vercel-protection-bypass`, **gratuito sul piano Hobby**. Di quello scambio non e' rimasto niente: zero occorrenze in tutto il repository. Persi con lui anche il branch Neon **Schema-only** (invece di una copia dei dati veri), l'indirizzo stabile legato al ramo, e la tabella delle credenziali da tenere **assenti** su Preview. ⚠️ Il danno non e' teorico: la voce del gemello **afferma il falso** su cosa si puo' automatizzare. Il confine: **la prova d'isolamento del database gira da sola**, senza che Marco apra niente. |
| 64 | **L'OCR riconosce anche il font originale** — *ritrovata il 6/8 rileggendo due mesi di conversazioni* | Il 29/7: «*Nei livelli magici quando l'OCR riconosce i testi, deve trovare anche il font corretto. dimmi se hai capito, puoi farlo?*». Oggi `magic-layers-sidebar.tsx` porta la scritta a testo modificabile e si ferma li': nessuna logica di riconoscimento del carattere, nessun ripiego ragionato. L'OCR compare dodici volte in ROADMAP.md, **mai accostato al font**. ⚠️ E' il pezzo che rende utile «scritte → testo modificabile»: senza, l'utente deve indovinare il carattere e riscriverlo. Il confine: **il testo riestratto nasce col font piu' vicino fra quelli che abbiamo**, e se non c'e' una corrispondenza credibile lo dice invece di scegliere a caso. ⛔ **PaddleOCR-VL e' stato misurato e non entra nel browser**: circa **1,9 GB** di pesi utilizzabili contro circa **15,6 MB** dell'OCR attuale e contro il tetto pratico di **98 MB** di BiRefNet, che a 1024 px arriva gia' all'esaurimento della memoria WASM. Non e' quindi l'evoluzione gratuita di PP-OCRv4 e non va promesso come soluzione della voce. Resta soltanto un possibile **pilot Pro server asincrono, da studiare**: coda e tempi per pagina, costo per documento e tetto per piano, consenso prima dell'invio, regione del fornitore, cifratura, tempi di conservazione e cancellazione devono essere definiti prima di qualunque prova. Anche sul server il riconoscimento del font va misurato su un campione reale: il nome della tecnologia non dimostra il risultato. |
| 69 | **Il bilancio previsionale copre i primi dodici mesi** — *ritrovata il 6/8 rileggendo due mesi di conversazioni* | Il 30/7: «*mi serve un piano economico-finanziario, un bilancio previsionale… il primo mese sono 1.000 €, il secondo 3.000, dal quarto inizierei a incassare, massima esposizione al sesto mese con 6.000. Capito? Io ho bisogno di questo*», piu' «*in quanto tempo riusciremo ad avere questi 25.000 utenti? (Dammi una stima realistica.)*». La roadmap ha registrato benissimo il pareggio, le tasse, l'Irlanda e il tetto pubblicitario — **ma nessuna riga mese per mese**, e cita due volte una pagina di conti che non e' nel repository. Il confine: **una tabella dei dodici mesi con uscite, entrate e cassa**, dentro `docs/`, non in una chat. |
| 71 | **Il video si pubblica direttamente sulle reti** — *ritrovata il 6/8 rileggendo due mesi di conversazioni* | Il 28/7: «*manca la possibilita' di pubblicare su Instagram, Facebook, Youtube*». Il rinvio e' motivato bene — OAuth, revisione Meta e Google, verifica dell'azienda — ma quella motivazione vive **solo in `features/video/share.ts`**, che nessuno apre leggendo la roadmap. L'elenco dei mancanti dello Studio Video dice «restano sottotitoli automatici, transizioni, velocita', titoli animati» e **non la nomina**. Oggi c'e' `navigator.share`, che il commento stesso dichiara «*non sostituisce i connettori veri*» e che **funziona solo da telefono**. Il confine: o i connettori veri, o la riga scritta in chiaro fra i mancanti — non un commento. |
| 72 | **La fustella 3D si progetta e si stampa** — *ritrovata il 6/8 rileggendo due mesi di conversazioni* | Il 31/7: «*progetta e stampa Fustella 3d (lo abbiamo implementato?) (se non lo abbiamo fatto aggiungiamolo alle cose da fare)*». La parola «fustella» compare in tutto il repository **solo nel dizionario ortografico italiano**. La cosa piu' vicina, `product-mockups.ts`, e' un'anteprima fotografica: non un tracciato stampabile con pieghe, alette e crocini. Le categorie dei modelli sono quattro, nessuna di packaging. ⚠️ Si lega alla voce 56 (carta e griglie stampabili) e a una lacuna gia' nota: non abbiamo abbondanza ne' crocini di taglio. Il confine: **un PDF che una tipografia accetta**, con linee di taglio e di piega distinte. |
| 73 | **Le pagine modello prendono il prefisso di lingua** — *ritrovata il 6/8 rileggendo due mesi di conversazioni* | Il 31/7: «*se questo e' IT lo slug dovrebbe essere /it/modelli/… dimmi tu se ho pensato male*». Non ha avuto risposta in nessun documento. Oggi `(marketing)/[locale]/page.tsx` esiste **solo** per le nove home editoriali, mentre `modelli/[slug]/[template]/page.tsx` non ha nessun segmento di lingua e **non dichiara `alternates.languages`**. Le pagine modello sono le foglie SEO, cioe' quelle che dovrebbero intercettare le ricerche: sono monolingua per indirizzo mentre il resto del sito e' in nove. ⚠️ Non serve per forza il prefisso — serve **una decisione scritta**, e se la risposta e' no, il perche'. |
| 74 | **Il primo articolo con la copertina va pubblicato** — *ritrovata il 6/8 rileggendo due mesi di conversazioni* | Il 2/8: «*aggiungi un articolo di blog, questa volta con immagine nella hero (devo verificare se funziona)*». Il campo e' stato fatto — voce 24, chiusa il 4/8 — ma `lib/blog.ts` contiene **un solo** articolo e **nessuna occorrenza di `copertina:`**. L'unico posto in tutto il progetto dove e' registrato che l'articolo va ancora scritto e' un commento dentro `blog.ts`. ⚠️ E' il caso peggiore: la roadmap dice «fatto», il codice e' pronto, e la cosa che Marco aveva chiesto — **vederlo funzionare** — non e' successa. Il confine: un articolo pubblicato con la copertina visibile in produzione. |
| 75 | **Progetti smette di duplicare il link di Home** — *ritrovata il 6/8 rileggendo due mesi di conversazioni* | Il 4/8: «*Home e Progetti puntano entrambi a `/dashboard`, mentre Progetti non risulta mai attivo. Non utilizzare due dei quattro posti principali per due collegamenti equivalenti… non limitarti a cambiare l'etichetta mantenendo due link identici*». Il 5/8 il rinvio e' stato **concordato**, non ritirato: «*Progetti resta nel pannello secondario finche' punta allo stesso /dashboard di Home*». Quel «finche'» sta solo in un commento di `sidebar-routes.tsx`. ⚠️ Non fa male oggi: e' una voce di menu che non porta da nessuna parte, con una scadenza che nessuno puo' vedere. Il confine: o `/progetti` esiste con uno stato attivo suo, o la voce sparisce. |
| 78 | **Collocamento sul mercato: come ci facciamo conoscere** — *chiesta da Marco il 6/8, misurata il 7/8* | **I numeri, misurati:** 77 pagine pubbliche nostre (9 home per lingua, 50 di `/modelli`, 6 pagine-strumento, 1 articolo di blog, 1 confronto) contro **103.797 di Canva** — di cui **3.926 solo in italiano** — e **683 di Kittl**. Le nostre sei pagine-strumento hanno **223-444 parole e nessuna `FAQPage`**; quella equivalente di Kittl ne ha 1.313 con FAQ. E `/immaginia-vs-canva`, che ne ha 1.567 con FAQ e briciole, **e' il formato che funziona e ce l'abbiamo gia' scritto**: va replicato, non inventato.
⚠️ **La lezione dei concorrenti, verificata alla fonte e scomoda: NESSUNO e' partito dalla SEO.** Canva parti' da *blogger outreach* su un pubblico identificato — «*bloggers and social media marketers, because they have a very regular need to design and they didn't have any tools*» — e `canva.com/create/*` **non esiste su Wayback prima del marzo 2015**, due anni dopo il lancio. Kittl converti' i clienti di Heritage Type, un negozio di font. Photopea: directory di Google, poi **commenti scritti a mano sotto ogni articolo sulle alternative a Photoshop**, per anni («*it took me years to get to the first place in Google*»). Excalidraw: il pubblico Twitter di vjeux, non il prodotto. remove.bg: Show HN 640 punti **col fondatore nel thread**, ma quello funziona per un pubblico TECNICO — Kittl su Hacker News fece **1 punto**.
**Le tre strade nostre, in ordine di resa su costo:** (a) **aprire all'indice il livello social** — canonical proprio [fatto il 7/8], le due rotte in sitemap, una lista resa dal server in `/gallery` (oggi l'HTML contiene **zero** `href="/d/"`), e le pagine per **tema** (`public_design.tags` esiste e **non ha nessun URL**: e' l'asse su cui Canva ha 675 pagine italiane); (b) **la matrice strumento x tema x lingua** — riparare le 6 pagine sottili prima di aggiungerne una settima, e le pagine di confronto: ne abbiamo 1, Kittl 5; (c) **pubblicare il server MCP** nel registro ufficiale (`registry.modelcontextprotocol.io` risponde `count: 0` per «immaginia»), con le `annotations` sui 13 strumenti e una pagina `/integrazioni` (oggi **404**).
⛔ **Cosa NON fare, con la prova:** pubblicita' (regola 7, e con 15 contenuti pubblici si comprerebbero clic su un prodotto che non ha niente da mostrare); store (99 $/anno Apple, e la configurazione scelta e' quella che Apple rifiuta per *minimum functionality* — la PWA c'e' gia'); Show HN per l'editor (Kittl: 1 punto); aprire il codice (Excalidraw crebbe per il pubblico di vjeux, non perche' open source); il «porta un amico» com'e' — paga «1 mese di Pro» **quando l'amico paga**, e nessuno puo' pagare.
🔴 **Il primo passo non e' costruire: e' guardare.** Search Console e GA4 sono installati e nessuno li ha aperti. Sappiamo cosa il sito **offre** ai motori, non cosa hanno **indicizzato**. |
| 79 | **Il cestino si svuota da solo dopo 60 giorni** 🔶 — *chiesta da Marco il 7/8 · **codice completo il 7/8. Mai visto cancellare una riga vera.*** | ✅ **Fatto**: la regola pura in `lib/cestino.ts` (9 unitarie, collaudate), il **conto alla rovescia** sulla scheda dentro il cestino, la riga nei **termini**, l'**anteprima** che conta senza toccare (`cestino-analisi.ts` + pannello in `/admin`), la **cancellazione vera** (`cestino-pota.ts`, rotta POST `/api/admin/cestino-pota`, pulsante «Elimina definitivamente») e l'**automatismo**: corsa notturna `vercel.json` → `/api/cron/cestino`, piu' una pulizia dei propri scaduti quando qualcuno butta qualcosa. 13 unitarie sulle invarianti + 7 controlli in browser, tutti collaudati rompendo il codice. ⚠️ **La cosa meno ovvia, ed e' quella che conta**: il conto NON parte da quando hai buttato il progetto, parte da **quando l'avviso e' andato online** — altrimenti il giorno dell'accensione sparirebbe di colpo tutto cio' che sta in cestino da oltre due mesi, cioe' la punizione piu' dura proprio per chi ha buttato le cose prima che la regola esistesse. Conseguenza dichiarata: **nessun progetto puo' sparire prima del 6 ottobre 2026**. ⛔ **Perche' resta aperta, e adesso e' UNA COSA SOLA**: questo codice **non ha mai cancellato una riga vera**. Non per pigrizia — **per costruzione**: la condizione di scadenza rende impossibile trovare un progetto scaduto prima del 6 ottobre, quindi la prova a fuoco non e' rimandabile a domani, e' rimandata *dalla regola stessa*. Le 13 unitarie guardano il **testo** del sorgente (ordine delle `DELETE`, liste di tabelle che coincidono, chiave della corsa notturna): prendono il riordino distratto, non un errore di SQL. ⚠️ Il confine che resta: **far sparire un progetto scaduto per intero su dati veri, e guardarlo succedere**. **8/8 — il blocco NON era quello che questa riga diceva da giorni.** Diceva «serve il ramo di prova su Neon, aiuto esterno: Marco»: aprendo la console si scopre che un ramo `staging` **c'era gia'**, fatto da lui il 6/8. Ne ho creato uno dedicato e usa-e-getta, `prova-cestino` (copia di `production`, si autodistrugge il **15/8**), per non disturbare `staging`. Quello che manca davvero e' **una riga in `.env.local`**: quel file contiene solo `AUTH_SECRET`, `AUTH_TRUST_HOST` e `NEXTAUTH_URL`, **nessun `DATABASE_URL`** — ecco perche' da questa macchina non gira nessuna verifica su dati veri. E' una password, quindi la mette Marco: istruzioni in [`docs/COSE-DI-MARCO.md`](docs/COSE-DI-MARCO.md). ⛔ **E c'e' un pericolo trovato lo stesso giorno, che vale piu' del ramo**: il **database si ramifica, il magazzino dei file no**. Il bucket e' uno solo, condiviso con la produzione, e la cancellazione toglie anche i file — quindi una prova col database finto **e** lo storage vero **cancellerebbe file veri di persone vere, per sempre**. ⛔ **LA VECCHIA PROCEDURA E' STATA TOLTA DA QUI IL 10/8, E NON VA RIMESSA.** Diceva: «la prova si fa **senza** nessuna variabile `STORAGE_*`, perche' senza, il codice usa un magazzino finto il cui `delete()` non fa niente». **Era pericolosa**, ed e' scritta qui solo perche' chi la ritrova in una conversazione vecchia sappia che e' stata ritirata. ⛔ **NESSUNA PROVA DISTRUTTIVA SENZA UN BUCKET O UN PREFISSO R2 DAVVERO ISOLATO.** ⛔ **E IL MOTIVO E' UN DIFETTO CHE QUELLA PROCEDURA SFRUTTAVA.** Quel `delete()` che «non fa niente» **riusciva**, e la potatura ne concludeva che il file era stato tolto: cancellava le righe di `user_file`, faceva scendere i contatori e portava via la riga del progetto — mentre gli oggetti erano ancora su R2, adesso pagati e senza piu' nessuna traccia. Cioe' la prova avrebbe toccato `user_file` sul serio, al contrario di quanto questa riga dichiarava. E non serviva una prova per innescarlo: basta che **una** delle cinque variabili `STORAGE_*` si svuoti su Vercel (rotazione delle chiavi, un refuso), ed e' gia' successo il 28/7 con `STORAGE_PUBLIC_URL`. Dal 10/8 un magazzino non configurato **ferma** le operazioni distruttive invece di lasciarle passare in silenzio: il progetto resta scaduto e la corsa dopo riprova. **Quindi la prova a fuoco va ripensata**, ed e' un lavoro nuovo, non questo: serve un bucket di prova vero (o un prefisso separato), non l'assenza di configurazione. ✅ **E il gesto che questa riga dava per mancante — `CRON_SECRET` su Vercel — e' stato fatto l'8/8.** La corsa notturna sceglie di fallire chiusa (la rotta e' raggiungibile da Internet e distrugge dati), quindi la si misura dal codice di rifiuto e non dal pannello: l'8/8 alle 23:48 `/api/cron/cestino` risponde **401**, cioe' «chiave presente, e la chiamata senza chiave rifiutata», dove il 7/8 rispondeva **503**, cioe' «nessuna chiave configurata». ⚠️ Fino al 6 ottobre 2026 quella corsa trovera' **zero** progetti scaduti per costruzione, e lo registrera' comunque ogni notte: un registro vuoto qui non e' un guasto. |

*(La voce 24 — la copertina dell'articolo — è stata **chiusa il 4/8**. Campo
dell'articolo e non blocco del corpo, perché deve fare tre mestieri con un dato
solo: immagine in cima, miniatura nell'indice, anteprima social. L'`alt` è
obbligatorio, gli indirizzi sono un elenco chiuso, e `og-image` garantisce
1200×630 invece di sperarlo. 5 prove unitarie, 11 in browser.)*

*(La voce 34 — il changelog che saltava le consegne senza numero di release — è
stata **chiusa il 4/8**, il giorno dopo essere stata aperta. Il campo `version`
è diventato facoltativo, e quattro controlli derivano le consegne dalle sezioni
datate di questo file: ognuna deve dichiarare se viene annunciata, e un «sì»
senza la voce corrispondente è rosso.)*

*(Le voci 5, 13, 14 e 16 sono state **chiuse il 2/8**, dopo l'audit: i
diagrammi dal testo e le tre voci hero — zone sicure e punto focale, anteprima
su quattro schermi, esportazione coi campi SEO. La sezione è **✅ 2 AGOSTO —
quattro voci della coda**, più in basso. Restano aperte le due hero che
aspettano qualcosa di vero: la **11** un cambio al modello dati, la **12** e la
**15** il lavoro che sono.)*

*(La voce 8 — voto e moderazione della roadmap — è stata **chiusa dalla
release 95**, il 2/8. Il lavoro erano le regole, non il pulsante: sono
scritte in `lib/roadmap-voti.ts`.)*

*(La voce 3 — la pagina dei traguardi — è stata **chiusa dalla release 93**,
il 2/8. Non è il pannello Quest in una pagina: è la **cronologia**, che il
database registrava dal 30/7 e che nessuna superficie aveva mai aperto.)*

*(La voce 17 — le briciole di pane — è stata **chiusa dalla release 92**, il
1/8. Erano su **2 URL su 37**; adesso ci sono su tutte, tranne due dove non
averle è una decisione scritta.)*

*(La voce 1 — la calibrazione di MUSA V2 — è stata **chiusa dalla release
88**, il 1/8. La calibrazione c'è ed è riproducibile; la conclusione è che
**il tetto non va toccato finché non si misura una cosa sui dati veri**, ed
è scritta nella sua sezione.)*

*(Le voci 20 e 21 — moderare i contenuti e gli utenti dall'MCP — sono state
**chiuse dalla release 87**, il 1/8. Con loro finiscono le cinque richieste
MCP che Marco aveva scritto il 31/7.)*

*(La voce 2 — le azioni di moderazione vere — è stata **chiusa dalla release
85**, il 31/7. Con lei si sblocca la voce 20, che aspettava proprio quella.)*

*(La voce 18 — il QR e i grafici a torta e a linea — è stata **chiusa dalla
release 84**, il 31/7. La ragione che la teneva ferma era sbagliata, e la
correzione è scritta nella sua sezione.)*

*(La voce che era la 18 — la matitina di «Da spuntare» — e' stata **chiusa dalla
release 78**, il 31/7.)*

*(La voce che era la 11 — il tetto sul peso dell'editor — è stata **chiusa dalla
release 75**, il 31/7. La sua sezione è più sotto.)*

| 82 | **🟡 La dashboard pesa il doppio dell'editor** — *trovata il 7/8 inseguendo una pista falsa, primo colpo dato la sera stessa* | **Come è saltata fuori**: cercavo la conferma che «l'editor si porta dietro la dashboard», frase mia e **falsa** (nessun import fra i due, zero occorrenze cercando 50 stringhe uniche nei chunk dell'editor, `dashboard-client` nel manifesto dell'editor pesa `chunks: []`). ⚠️ **La ricerca ha trovato tre cose vere**: il budget saltava in silenzio il chunk della pagina editor (12.476 byte, manifesto percent-encoded — corretto, e ora un file dichiarato e non trovato è rosso); nessun controllo guardava il CSS (365.628 byte, 852 regole `@font-face` — ora c'è un tetto, sul compresso perché fa 10:1); e la dashboard pesava 798.770 byte contro i 433.814 dell'editor. **✅ COSA È STATO FATTO il 7/8 sera**: `en.ts` è il fallback SINCRONO di `t()` — l'editor **non lo scarica** (il suo guscio è differito), lo scaricano le ALTRE pagine. Dentro c'erano **860 chiavi in 50 gruppi citati solo da file dell'editor**. Estratte in `en-editor.ts`, registrate da `features/editor/components/editor.tsx` (la radice sempre montata, già differita). Misurato in browser con `npm run misura:editor`: **`/dashboard` 837→798 kB, home 709→670, `/gallery` 744→705** — ~39 kB in meno su ogni pagina, l'editor +3. ⚠️ `rail.*` (550 byte) è rimasto in `en.ts` di proposito: sono le etichette dentro `editor-plugin-manifest.ts`, che la **pagina** dell'editor importa staticamente — estraendole i 44 kB finivano nel pacchetto iniziale dell'editor (433.814 → 475.093 misurati). 550 byte per non pagarne 41.000 dall'altra parte. **✅ COSA È STATO FATTO L'8/8 SERA — 40.025 byte, misurati uno per uno**: 747.545 → **707.520**, ogni mossa pesata da sola su una build sua (`.next-peso`, così la sessione accanto non veniva sovrascritta). I tre deltà qui sotto fanno 40.076: i 51 byte di differenza sono il marcatore della data e l'aggancio dell'anteprima, cioè **il costo della prova**, e stanno scritti perché un totale che non torna è il modo più veloce per non essere creduti.
**(1) `date-fns` fuori, `Intl` dentro — −16.135 byte, e un difetto vero.** `formatDistanceToNow` e il suo vocabolario delle distanze viaggiavano nel pacchetto iniziale della pagina più pesante del sito. Ma la cosa grave non era il peso: caricava **una lingua sola** (`lang === "it" ? locale : {}`), quindi chi aveva l'interfaccia in tedesco, in polacco o in greco leggeva **«about 2 hours ago» in inglese** dentro una pagina tradotta — trentuno lingue su trentadue. Non l'aveva segnalato nessuno perché **chi lo vede non sa che dovrebbe essere diverso**. Adesso lo fa `Intl.RelativeTimeFormat`: costa zero byte (sta nel browser) e le conosce tutte e trentadue, con le forme irregolari giuste — «ieri», «gestern», «vorgestern». Il modulo è `src/lib/tempo-relativo.ts`, 14 unitarie di cui una è il **controllo positivo** (se l'inglese non dice «yesterday», le prove sulle lingue non stanno misurando il codice).
**(2) Quest e Controllo qualità caricati dopo — −15.773 byte.** Sono l'ultima riga della pagina, ed è Marco ad averceli messi («la gamification per ultima e compressa»): differirli segue la sua gerarchia invece di contraddirla. ⚠️ **LA NOTA DI IERI SU QUESTA STRADA ERA SBAGLIATA**: diceva `next/dynamic` = **+1.745 byte**, «l'involucro costa più del contenuto», e per quella riga la strada era chiusa. Rimisurata oggi con `ssr:false` sui due pannelli: **−15.773**. Non so quale forma avesse la prova di ieri; so che la build che produce il numero di oggi è ripetibile e che il gate lo ricontrolla a ogni corsa.
**(3) Il menu dei formati social caricato al clic — −8.168 byte.** La sua prima riga è `if (!open) return null`: stava nel primo caricamento di ogni visita **per non mostrarsi**.
**IL COSTO, dichiarato perché esiste**: gli import differiti allargano il runtime di webpack di **~122 byte su OGNI rotta**, editor compreso (434.105 → 434.227). Non è gratis, è conveniente — e il tetto dell'editor **non** è stato alzato per farcelo stare.
**UN BUCO CHIUSO PER STRADA**: `/dev/dashboard-preview` **ricostruiva a mano** la riga finale invece di montare `DashboardFooterRow`, quindi il componente che la Dashboard usa davvero non era provato da nessuna parte — e nel momento in cui i suoi pannelli sono passati al caricamento differito, l'unica cosa capace di accorgersi di un pezzo che non arriva sarebbe stato un utente. Con `?riga=1` l'anteprima monta quello vero; `e2e/smoke-peso-dashboard.mjs` (20 controlli) verifica che i due pannelli **non** siano nell'HTML del server e che arrivino comunque.
**E IL METRO DI RETE MENTIVA**: `npm run misura:editor` su `/dashboard` **finisce sull'accesso** — senza sessione la rotta rimanda a `/sign-in` — quindi i «837→798 kB» scritti qui sopra sommavano due pagine diverse. Adesso lo script stampa **dove si è fermato** e quel numero non si può più leggere per sbaglio.
**COSA RESTA**: 707.520 byte, di cui **355.576 sono il pavimento** che paga anche la pagina d'errore (React, motore di Next, librerie) e **351.944 l'interfaccia sua** — cockpit, griglia, modelli, filtri, dialoghi: diffuso, non un pezzo grosso da spostare. Il codice proprio della Dashboard è **per la prima volta più leggero del pavimento**, quindi il titolo di questa voce non descrive più il rapporto (707 contro 434, non il doppio). Restano fuori dalla misura le icone (**zero byte** nel pacchetto iniziale: Next 15 le ottimizza da sé). Il confine per chiuderla resta quello scritto — non «il numero scende», ma che **la pagina si apra prima** — e quello **non è misurabile da qui**: senza una sessione vera il browser non arriva mai sulla Dashboard. Serve il ramo di prova del database (la stessa cosa che aspetta la voce 79). |

| 100 | **I prezzi salgono dal secondo anno, e il primo vale una volta sola** — *dettata da Marco l'8/8, mai registrata* | Pro mensile: 12 cicli a 7,90 €, dal tredicesimo **8,90 €**. Annuale: primo periodo scontato, poi **89 €**. ⚠️ E la regola che rende tutto difficile: **il prezzo iniziale si applica una volta sola per persona** — cancellazione, riattivazione, cambio email o cambio di periodicità **non lo fanno ripartire**. Serve quindi ricordare, per cliente Stripe, che il primo anno è già stato usato. **Da Marco**: i Price ID (voce 99). **Mio**: il modello dei prezzi, il calendario dell'aumento e le prove. |
| 101 | **I primi 500 valgono anche in annuale, e il posto non si libera** — *dettata l'8/8, mai registrata* | 5,90 €/mese **oppure 59 €/anno**. Il posto si assegna **alla prima attivazione pagata** e in modo atomico (due checkout simultanei non possono prendere lo stesso numero); il contatore **non scende** quando qualcuno disdice; un cliente occupa **un posto solo** anche cambiando piano; la disponibilità la decide **il server**, mai il browser. Il prezzo resta bloccato ai rinnovi finché l'abbonamento non si interrompe. ⚠️ Oggi `_landing.html` promette ancora «Primi 500: 4,90 € a vita», che è un **terzo prezzo** ancora diverso (voce 76). |
| 102 | **Nessuno può essere aumentato senza preavviso** — *dettata l'8/8, mai registrata* | Almeno **30 giorni** prima del primo aumento e prima di **ogni** rinnovo annuale. E il prezzo va mostrato tre volte: al checkout (attuale, data e prezzo successivo), dentro `/account`, e nelle email. ⚠️ È la voce che protegge dalle contestazioni: un aumento silenzioso su un abbonamento ricorrente è il modo più rapido di prendersi una richiesta di rimborso. **Mio** per intero — sono email transazionali e testi — ma **dipende dalla voce 85**, che definisce quando l'aumento scatta. |
| 89 | **Misurare la pubblicità prima di spenderci** — *chiesta il 30/7, mai registrata* | Marco: «*dobbiamo fare della pubblicità, tanta, sui social, su TikTok… dobbiamo trovare un sistema che ci aiuti*». ⚠️ Il punto non è la campagna, è che **oggi non sapremmo dire da dove arriva chi arriva**: mancano i link tracciati (i parametri di campagna letti e conservati sull'iscrizione), una pagina d'atterraggio per campagna, e un riquadro nel pannello che dica **quanti arrivano, quanti creano un progetto e quanti tornano**. Spendere prima di avere questo vuol dire non sapere mai quale euro ha funzionato. Si intreccia con la voce 78. |
| 90 | **L'editor delle pagine statiche funziona solo per la home** — *chiesta il 24/7 e data per fatta il 25/7* | ⚠️ **Consegnata come «✅ Fatto», ma per un terzo.** Misurato: `src/lib/page-content.ts` dichiara `EDITABLE_PAGES = { home, modelli, gallery }`, e cercando chi legge il contenuto pubblicato si trova **una sola chiamata**, `localized-landing.tsx:133` per `home`. Modelli e Galleria **si modificano, si pubblicano, e nessuna pagina li legge**: è lo stesso difetto trovato e corretto il 26/7 per la sola home. E le landing che Marco aveva nominato sono ~12 (`/prezzi`, `/collage`, `/diagrammi`, `/immaginia-vs-canva`…): nessuna è nell'elenco. **O si servono davvero, o si tolgono dall'elenco finché non lo sono.** |
| 91 | **La timeline dello Studio Video a più tracce** — *chiesta il 28/7, mai risalita in roadmap* | Tracce separate per video, audio e testo, con trascinamento; e **le clip devono sopravvivere alla chiusura della pagina** (oggi si salvano i testi, non i filmati). ⚠️ Non è dimenticata per caso: sta scritta in `CONTINUA.md` (righe 7754-7761) dentro un elenco «Cosa NON è stato fatto» di una nota di rilascio del 27/7, insieme ad altre due. Nessuna delle tre è mai risalita nella coda — ed è il motivo per cui l'elenco della voce 6 dice «restano transizioni, ritaglio e keyframe» senza nominarle. |
| 92 | **Chi c'è durante la beta resta gratis dopo** — *detta il 28/7, mai registrata* | Marco: «*appena sarà uscita dalla fase alfa e andremo in beta, lo metteremo gratuito per tutti per un certo periodo. Poi chiederemo di farci pagare qualcosa ai **nuovi** utenti*». ⚠️ Il codice fa il contrario: `abbonamento.ts` legge solo `BETA_OPEN_ACCESS`, un **interruttore globale** senza data né campo per utente — il giorno in cui si spegne, **tutti** perdono il Pro insieme, compresi i primi che ci hanno creduto. Serve una data di taglio o un piano «beta storico». **Da Marco**: quanto dura il periodo e cosa esattamente conservano. |
| 93 | **I modelli AI commerciali dentro il Pro** — *chiesta il 30/7, mai registrata* | Marco: «*vorrei metterci delle intelligenze a pagamento per il PRO*», e aveva chiesto anche il costo. Lo studio dei costi è stato fatto (`docs/COSTI-MODELLI-AI-PRO.md`); **accenderli no**. Serve il tetto di uso equo per utente, il conteggio, e il ripiego sul modello gratuito quando il tetto è raggiunto — altrimenti un solo utente può costare più di quanto paga. **Da Marco**: aprire e pagare l'accesso al fornitore. |
| 94 | **Un agente che pubblica sui social ogni giorno, per Immaginia** — *chiesta il 27/7, mai registrata* | Marco: «*dobbiamo creare un agente che ogni giorno crei post per Immaginia… dobbiamo pubblicare dei post regolarmente sui social*». ⚠️ Da non confondere con la voce 78 (come ci facciamo conoscere), che è la **strategia**: questa è la **macchina**. Il pezzo vive fuori da questo clone, in `C:\content-os\` con n8n e Postiz. **Da Marco**: gli account social del marchio, che sono suoi. |
| 95 | **Lo stato di elaborazione su TUTTE le operazioni lente** — *criterio dettato da Marco il 5/8* | Il suo criterio di completamento, testuale: «*ogni operazione asincrona sull'immagine deve avere tre stati visibili e coerenti: elaborazione in corso, operazione completata, errore*», e aveva nominato le operazioni: «*Rimuovi sfondo, generazione AI, miglioramento qualità, filtri complessi o ritaglio intelligente*». La voce 55 ha consegnato il meccanismo e l'ha collegato a otto strumenti; **restano fuori i pannelli che lui aveva nominato per nome**. Il meccanismo c'è: va collegato, non riscritto. |
| 96 | **I limiti scritti sulla pagina di confronto non sono quelli veri** — *chiesta il 2/8* | Marco: «*generare immagini: scrivi gratis, lascia perdere. Scrivi i limiti **giornalieri**, alta risoluzione in arrivo*». ⚠️ Due cose, tutte e due in casa: (a) un limite **giornaliero** non esiste nel codice, quindi o si costruisce o si smette di scriverlo; (b) il numero che sta sulla pagina **non è quello che il codice applica** — cioè una riga falsa su una pagina che vive di onestà, la stessa famiglia della voce 33. |
| 97 | **La collezione «poster che dicono qualcosa»** — *idea di Marco del 29/7* | Le sue idee creative (la foca con la pelliccia, il post del cieco) diventano **modelli veri** dentro Immaginia, in una collezione riconoscibile; e ogni articolo del blog finisce con **il modello scaricabile** di cui parla. ⚠️ Si intreccia con la voce 33 e con la issue #6: i modelli incorporati sono dieci e fermi al 17 luglio, quindi questa è anche un modo di far nascere quelli che la pagina di confronto promette. |


| 105 | **Demo senza salvataggio, condivisione o esportazione** — *chiesta da Marco l'11/8, difetto verificato* | /demo mostra oggi «Salvato», Condividi ed Esporta e conserva la normale coda di salvataggio pur non avendo un progetto reale. Tutti gli strumenti creativi restano utilizzabili nella sessione, ma salvataggio, condivisione, pubblicazione ed esportazione non producono effetti e aprono la registrazione. Lo stato dice «Demo — non salvata»; nessuna richiesta parte verso /api/projects/demo; una prova anonima controlla i divieti e l'editing. |
| 106 | **Proporzioni native dalla generazione all'editor** — *chiesta da Marco l'11/8, causa verificata* | Il generatore non è limitato al quadrato: una prova viva 16:9 ha restituito 1216 × 688. Il difetto confermato è nell'elenco delle immagini conservate, dove il contenitore quadrato e il riempimento ritagliano l'anteprima. Inoltre l'API non restituisce larghezza e altezza misurate e l'editor si fida del formato selezionato. Il confine: preset esatti, dimensioni lette dal file, risultato errato rifiutato, anteprime e progetto costruiti sul rapporto reale, mai stirati o ritagliati in silenzio. |
| 107 | **Prompt italiani ottimizzati prima della generazione** — *chiesta da Marco l'11/8, assenza verificata* | buildImagePrompt pulisce gli spazi e aggiunge soltanto lo stile inglese; il testo italiano arriva invariato a FLUX. Serve un passaggio server che conserva l'originale e produce un inglese visivo conciso, preservando nomi, numeri, colori, termini culturali, testo fra virgolette e negazioni. Il prompt interpretato si vede e si modifica; l'ottimizzazione si disattiva; un timeout usa l'originale; la preparazione non consuma una seconda quota. |
| 108 | **Home esplicita e uscita sicura dall'editor** — *chiesta da Marco l'11/8, assenza verificata* | Il logo porta già a /dashboard, anche da telefono, ma non esiste un comando Home riconoscibile. Il normale avviso copre ricaricamento e chiusura della scheda, non garantisce la navigazione interna. Il confine: icona e testo «Home» o «I miei progetti», invio immediato delle modifiche in attesa, uscita dopo conferma; in caso di errore Riprova, Scarica una copia, Esci senza salvare. Nella demo nessun falso salvataggio. |
| 109 | **Salvataggio visibile su Google Drive** — *chiesto da Marco l'11/8, non esiste ancora* | L'accesso con Google è presente, il salvataggio nel Drive personale no. I documenti citano Drive soltanto come backup cifrato dell'infrastruttura. Prima versione: consenso separato dal login, permesso limitato ai file creati o scelti, cartella visibile scelta dall'utente, copia modificabile più anteprima, identificativo ricordato per aggiornare lo stesso file, token cifrato e revocabile. Immaginia resta la fonte principale e Drive una copia unidirezionale. |
| 110 | **Qualità verificabile del preset Render 3D** — *verifica chiesta da Marco l'11/8* | Il guasto non è riprodotto: la prova viva ha dato un render coerente, con geometria leggibile, materiali, luce morbida e profondità, in 1216 × 688. Il suggerimento corrente è generico e il modello veloce può variare. Il confine: raccolta fissa di oggetti, personaggi, prodotti, interni ed esterni; stile più preciso ma subordinato al prompt; controllo di geometria, materiali, luce, fedeltà e proporzioni; nessun cambio di modello se peggiora la raccolta. |
| 111 | **Clic e zoom sull'immagine generata** — *chiesto da Marco l'11/8, assenza verificata* | Su /genera-immagini i risultati sono immagini passive: il clic non apre niente. AnteprimaGrande esiste già negli strumenti dell'editor e va riusato. Il confine: clic, Invio o lente aprono l'immagine intera; zoom con pulsanti, rotella e gesto a due dita; trascinamento dell'immagine ingrandita; ripristino 100%; chiusura con Esc, pulsante o tocco esterno; scorrimento della pagina bloccato durante i gesti; misure reali e proporzioni native. Prove da computer e telefono senza avviare Scarica o Apri nell'editor. |
| 112 | **Ritocco del ritratto, e gli effetti «cartone»** — *proposta mia, dall'analisi di PaddleGAN chiesta da Marco il 12/8 · da studiare* | Sono **due ipotesi, non due modelli approvati**. AnimeGANv2 (**18 MB**) e photo2cartoon (**21 MB**) sono abbastanza piccoli da meritare una prova tecnica nel browser, ma il peso dice soltanto che il download e' sostenibile: **non concede diritti commerciali**. La licenza Apache-2.0 di PaddleGAN copre il codice del framework, non automaticamente ogni checkpoint ne' i dati con cui e' stato addestrato. Prima di esportare o incorporare qualunque modello vanno verificati, modello per modello, licenza del codice, licenza del singolo peso, provenienza e condizioni dei dati, uso commerciale e obblighi di attribuzione; in assenza di una risposta chiara si prende soltanto l'idea. GFPGAN (**293 MB**) non entra nel browser e non diventa per questo una funzione Pro certa: un eventuale servizio server si valuta soltanto con un modello o fornitore commercialmente autorizzato, costo e tempi misurati, consenso esplicito, regione, conservazione e cancellazione dichiarate. Un volto e' un dato personale. Il confine di prodotto resta il restauro, non il cambio d'identita'. |
| 113 | **Il pennello dice cosa vuole, non solo dove** — *proposta mia, dall'analisi di MagicQuill chiesta da Marco il 12/8* | Oggi la Gomma Magica e' muta: si pennella e si cancella, punto. L'idea e' che l'intenzione la dichiari **lo strumento** invece di un campo di testo — tre pennelli: **aggiungi**, **togli**, **ricolora**. ⚠️ **Di MagicQuill si prende l'idea e nient'altro**: e' **CC BY-NC 4.0**, letto nel file `LICENSE` e non nel README, e la regola 7 dice che da una CC-NC si prende solo ispirazione, mai codice ne' pesi. E comunque non entrerebbe: **25 GB** di pesi e una GPU da 8 GB. **Il confine**: si costruisce sul motore che abbiamo gia' (`src/lib/inpaint.ts`), **non** si apre un modello nuovo. «Togli» e' il motore di oggi, «ricolora» e' una regolazione locale, e solo «aggiungi» aspetta la V2 dell'inpainting. ⚠️ **E la V2 ha un problema che nessuno stava guardando**: la roadmap la stima 2-3 giorni su MI-GAN onnx, ma la repo di MI-GAN ha l'ultimo commit a novembre 2024, **nessuna release e nessun peso pubblicato**, e su Hugging Face una versione ONNX non l'ho trovata. Il lavoro vero e' l'esportazione, e non e' stimato. |
| 114 | **Il confronto prima e dopo, dentro l'operazione** — *proposta mia, dall'analisi di filerobot-image-editor chiesta da Marco il 12/8* | Un cursore che scopre l'originale sotto il risultato, per rimozione sfondo, ingrandimento, gomma magica e filtri. **Cercato nell'editor: non c'e'.** ⚠️ **Non e' la voce 41**: quella confronta due **versioni salvate**, questa vive dentro **una singola operazione** — e' il gesto che rende visibile il valore di una funzione AI nel momento esatto in cui finisce, che e' anche il momento in cui l'utente decide se fidarsi. Si fa in canvas, nessuna dipendenza nuova. ⚠️ **Di filerobot si prende l'idea, non il codice**: e' MIT ma gira su **Konva** e noi su **Fabric.js** — stessa situazione di `vue-fabric-editor` nel documento 05, si traducono i moduli. E il resto del suo elenco ce l'abbiamo gia': luminosita', contrasto, tinta, saturazione, nitidezza, sfocatura, vibranza, grana e vignettatura sono tutte nell'editor, misurate. |
| 115 | **Una diapositiva-immagine torna modificabile** — *proposta mia, dall'analisi di image-to-editable-ppt-skill chiesta da Marco il 12/8* | ⚠️ **C'e' un'asimmetria, e non era scritta da nessuna parte**: con `pptxgenjs` **esportiamo** in PowerPoint, ma un PPTX o una diapositiva-immagine di qualcun altro **non si importano**. Chi arriva da un altro strumento porta i suoi file: e' la stessa leva per cui l'import PSD era stato definito «un differenziatore enorme» nel documento 05. **La tassonomia da rubare** e' la parte che oggi manca ai Livelli Magici: il testo leggibile torna **casella di testo**, la geometria semplice torna **forma**, e cio' che non si smonta **resta un'immagine dichiarata** invece di essere indovinata. ⛔ **Il confine lo dettano gli autori stessi di quella skill**: la ricostruzione a colpi di agente costa **oltre dieci minuti a pagina**, dieci pagine bruciano una quota di cinque ore, e loro scrivono di non usarla senza un bisogno forte. Qui si fa **deterministico e istantaneo**, come i Livelli Magici di oggi — e se una pagina non si smonta, lo si dice invece di inventarla. |
| 116 | **La pagina `/sign-in` parla con la voce di Immaginia** — *chiesta e copy approvato da Marco il 12/8* | La pagina non e' da tradurre da zero: `SignInCard` e `PannelloValore` usano gia' `useI18n`, e il vecchio `auth.valore.titolo` esiste in **tutti i 32 dizionari**. Va sostituito, senza un confronto diretto col concorrente, con il titolo approvato: **«Il tuo studio creativo. Intelligente, collaborativo, davvero tuo.»** Va aggiunto sotto il nuovo sottotitolo: **«Crea, collabora e automatizza con un’AI che comprende davvero il tuo progetto.»** Entrambi diventano chiavi del gruppo i18n dell'accesso e ricevono una traduzione naturale in ogni lingua supportata, con fallback inglese e nessuna frase italiana hardcoded. Il resto non si rompe: immagine, tre righe di valore, email/password, Google/GitHub, errori OAuth, privacy e termini restano dove sono. Il confine: parita' delle chiavi fra 32 dizionari, nessuna chiave grezza, impaginazione leggibile a 375 px e nessun ritorno del vecchio slogan su `/sign-in`. |
| 117 | **Registro completo delle generazioni e console Admin** — *chiesta da Marco il 12/8; ampliata dopo la sua precisazione «oltre al prompt voglio anche le opzioni che l'utente ha selezionato»* | **Quello che esiste oggi e' parziale:** `salvaImmagineGenerata()` conserva soltanto le ultime **100** immagini di ogni abbonato reale; la riga porta chiave, `userId`, un solo prompt già ampliato e tagliato a 500 caratteri, larghezza, altezza e data. Le immagini gratuite vivono come `data:` URL nella pagina, lo storico locale ricorda solo la ricetta testuale e i file già persi non sono recuperabili. Il nuovo registro assegna un `generationId` a **ogni tentativo autenticato futuro** e salva: persona/piano/superficie/data; prompt originale integrale entro il limite dichiarato, lingua, eventuale ottimizzazione o traduzione e prompt finale; stile con ID ed etichetta (**nessuno, Fotografia, Illustrazione, Acquerello, Render 3D, Minimal, Disegno a matita**); rapporto con ID ed etichetta (**1:1, 16:9, 9:16, 3:4, 4:3**), misure richieste e misure reali; uno snapshot JSON versionato di **tutte le opzioni presenti e future**; modello/versione, fornitore effettivo, percorso principale o ripiego, passaggi, seme e request ID quando disponibili; stato in coda/riuscita/fallita/bloccata, motivo, durata, costo stimato, hash/chiave del file, Gallery, cancellazione e legal hold. Non si ricopia a mano l'elenco dei controlli: la pagina manda la scelta strutturata e lo snapshot conserva automaticamente quelli nuovi. La console Admin e' paginata, ricercabile per persona, testo, lingua, stile, rapporto, modello, esito e date; apre originale e ricetta, sfoca in anteprima i risultati sensibili, separa visualizzazione/esportazione/moderazione e registra chi, quando e perché. Nessun accesso si deduce dal percorso del file e nessuna cancellazione parte dalla griglia senza conferma forte. La demo anonima resta effimera e senza salvataggio, coerente con la voce 105. |
| 119 | **Pubblicare la versione account/Community e applicare la migrazione Admin** — *chiesta da Marco il 12/8* | **Il codice non equivale alla funzione online.** La versione con temi privati, snapshot Community, ownership, revisioni e conteggio copie è in commit locali; la produzione pubblicata in precedenza non la contiene e l'endpoint pubblico risulta assente. Il confine: dal pannello Admin applicare la migrazione additiva, eseguire i controlli sull'HEAD esatto, creare anteprima privata, provare con due account reali salvataggio/republish/ritiro/copia e soltanto dopo pubblicare. Prima della migrazione il fallback locale resta onesto; nessun push o deploy automatico da un task. |
| 120 | **Attivare e collaudare Salva, riapri e correggi** — *chiesta da Marco il 12/8* | **Il prodotto è implementato nel codice:** documento versionato, snapshot tema, locale/cloud, recupero, revisioni, Apri/Rinomina/Duplica/Cestino/Ripristina e PDF identico dopo riapertura. La riga resta aperta solo per un motivo verificabile: applicare v56 dal pannello Admin e provare due account reali, conflitto fra due schede, quote 3/50/250 e recupero. Non dichiarare cloud attivo prima di quel collaudo. |
| 121 | **Collaudare font Unicode e preflight KDP sul runtime finale** — *chiesta da Marco il 12/8* | **Core implementato:** sette famiglie Noto TTF/OFL verificate coprono latino, greco, cirillico, arabo, cinese SC/TC, giapponese e coreano; fallback di stile controllato, font incorporati, preflight su pagine, trim/bleed, safe area, gutter, link e glifi. I font statici pesano circa 52 MiB; un PDF Unicode da 456 pagine ha toccato circa 476 MiB nel banco locale. Restano benchmark nell'anteprima Vercel e prova di stampa. PDF/X, CMYK e crocini restano futuri e non sono una promessa corrente. |
| 122 | **Chiudere i test automatici lunghi e Community autenticata** — *chiesta da Marco il 12/8* | **Ripetibili adesso:** 91/456 pagine reali, export server, KDP senza link, Unicode, Planner salvato, mobile, accessibilità, build e budget. La suite Planner conta 193 prove e l'intera suite 2.769. Restano il confronto raster permanente nel gate e soprattutto l'E2E con database e due account reali per ownership, conflitto, pubblicazione, ritiro e copia dopo le migrazioni Admin. |
| 123 | **Completare calendario internazionale e fonti Pro** — *chiesta da Marco il 12/8; ampliata con Google, calendari lunari, sport e feste locali* | **Core consegnato nel codice:** paese distinto dalla lingua, primo giorno visibile, durata libera 1–24 mesi, festività OpenHolidays versionate/personalizzate e filtro che non spaccia le feste regionali o comunali per nazionali. Il pannello **Fonti calendario Pro** collega Google Calendar in sola lettura con consenso separato, importa file `.ics` e feed ICS, offre privacy «titoli»/«solo occupato» e incorpora nel Planner soltanto uno snapshot senza token o URL segreti. Pro ha 5 fonti e 2 account Google; Ultra 20 fonti e 5 account. Gli eventi compaiono davvero su mese, settimana e giorno nell'anteprima e nel PDF. **Confine onesto:** il calendario lunare o sportivo entra se Google lo espone come vero calendario selezionabile oppure tramite un feed ICS; una semplice modalità visiva di Google non è una fonte sincronizzabile. Restano applicare v58, configurare l'OAuth Google, collaudare due account reali, aggiungere la selezione delle suddivisioni regionali e completare le etichette PDF in tutte le lingue. |
| 125 | **Community con ricerca, autori e moderazione** — *chiesta da Marco il 12/8* | Il backend sa paginare e cercare, ma il client mostra soltanto i primi 24 e perde l'autore. Servono query e filtri, caricamento successivo, profilo autore, attribuzione, descrizione e licenza d'uso, preferiti, segnalazione, moderazione Admin, ritiro e audit. Copiare deve restare uno snapshot indipendente e i contatori idempotenti. Consultare e copiare per uso personale resta Gratis; pubblicazione autore avanzata, collezioni e strumenti editoriali possono essere Pro; vendita e licenza commerciale non entrano senza regole legali. |
| 126 | **Import/export temi e riconciliazione offline** — *chiesta da Marco il 12/8* | Le funzioni pure esistono ma non hanno interfaccia. Servono Esporta JSON, Importa con anteprima e conferma, backup prima di `replace`, migrazioni di schema, recupero delle voci sane, conflitti locale/cloud espliciti e scelta fra le due revisioni senza perdere la bozza. Il trasferimento manuale di un tema personale può restare Gratis; sync multi-dispositivo, cronologia e riconciliazione automatica sono capacità Pro. |
| 127 | **Far crescere il catalogo Planner senza perdere provenienza** — *chiesto da Marco il 12/8* | **Catalogo built-in consegnato:** 4 planner, 4 tracker, 5 carte, 3 pattern e 4 temi premium con anteprime PDF vere, compatibilità profilo/formato, piano minimo e provenienza; le dieci famiglie storiche restano Gratis. Restano catalogo dinamico/Admin, revisioni pubblicate, ricerca più ricca, traduzioni editoriali e nuove collezioni con licenza verificata. |
| 128 | **Chiudere livello commerciale e prodotto Planner futuro** — *chiesta da Marco il 12/8* | **Già funzionanti nel codice:** Pagina viva con URL/QR stabile, proposta AI con conferma, e ZIP Etsy dichiarato bozza. **Non ancora consegnati:** licenza commerciale e diritti sui file, listing/seller kit definitivo, varianti in serie, app Planner separata, nome/dominio, SKU, listino, checkout, SSO, percentuale di sconto Pro e accesso Ultra. Nessuna di queste condizioni va inventata nel codice. Il core deve restare condiviso, non un fork divergente. L'export account è autenticato e ricalcola firma/piano sul server; tuttavia la protezione premium non è DRM contro una quasi-copia ricostruita a mano, finché gli snapshot premium non restano opachi sul server. |
| 129 | **Gallery Immaginia dei prompt migliori, privata per impostazione predefinita** — *chiesta da Marco il 12/8* | Ogni generazione nasce **Privata**. Solo il comando esplicito e non preselezionato **«Proponi alla Gallery»** crea una candidatura e mostra prima della conferma esattamente immagine, prompt, stile, rapporto, modello e attribuzione che diventeranno pubblici. L'Admin ha una coda di curatela, può accettare, mettere in evidenza, rifiutare o ritirare per qualità, linea editoriale, rischio o reclamo **senza toccare il progetto privato né l'account**; candidare non garantisce pubblicazione. La persona può ritirare candidatura o opera pubblicata; nuove esposizioni cessano subito e la rimozione tecnica avviene entro la durata dichiarata. La scheda pubblica porta «Creato con AI», provenienza, data, ricetta approvata e segnalazione; attribuzione, permesso di remix, addestramento, vendita come stock e campagne esterne sono scelte **separate**, mai una licenza nascosta nel pulsante Genera. La licenza Gallery da far validare e' non esclusiva, mondiale, gratuita e sublicenziabile solo ai fornitori tecnici necessari per ospitare, ridimensionare, tradurre il prompt, mostrare e promuovere la Gallery/Immaginia per la durata dichiarata. Pubblicazione disponibile soltanto agli account registrati; nessun contenuto privato viene pescato dall'Admin per il marketing. |
| 130 | **Patto legale, conservazione e poteri sulle generazioni AI** — *chiesta da Marco il 12/8 dopo aver chiesto il confronto con le aziende del settore e il massimo vantaggio per Immaginia* | **Ricerca primaria completata** su Canva, Adobe, OpenAI, Microsoft, Freepik, Leonardo, Midjourney, Ideogram e Stability, insieme a GDPR, clausole abusive, servizi digitali, DSA, AI Act e diritto d'autore UE: rapporto e fonti in `docs/RAPPORTO-LEGALE-GENERAZIONI-AI.md`. Strategia: nei rapporti con Immaginia la persona mantiene gli input e riceve gli eventuali diritti di Immaginia sull'output **nella misura in cui esistono**; nessuna promessa di esclusività o assenza di diritti altrui. Sul privato, licenza stretta per servizio, sicurezza, regole e legge; sulla Gallery, licenza separata della voce 129; addestramento e marketing esterno hanno opt-in propri. **Conservazione massima con scopo:** generazioni riuscite e ricette per la vita dell'account attivo o finché la persona le elimina; gratuiti inattivi 24 mesi più preavviso 60 giorni; rimozione dal servizio entro 30 giorni e backup entro 90; fallimenti ordinari 90 giorni; evidenze di abuso/ricorso e log Admin 24 mesi; dati fiscali solo per il termine di legge; legal hold limitato a dati, persone, periodo e controversia, con revisione e sblocco. Storage freddo e deduplica contengono i costi; una quota visibile blocca nuovi salvataggi, non cancella in silenzio i vecchi. **Poteri:** AUP precisa, scala da rifiuto della generazione a chiusura; intervento immediato per illegalità grave, frode, sicurezza o rischio imminente, altrimenti motivo specifico, preavviso/cura, ricorso, esportazione sicura e rimborso quando dovuto. La Gallery resta editorialmente discrezionale; l'account non si chiude per antipatia. **Autorità:** canale dedicato, identità/competenza/base legale validate, minimo necessario, registro, avviso salvo divieto, emergenza solo per morte o grave danno fisico imminente e obblighi legali specifici; nessun pulsante informale «manda alla polizia». Prima dell'attivazione vanno revisionati da un legale italiano Privacy, Condizioni, AUP, condizioni Gallery, DSA, trasferimenti/fornitori, eventuale DPIA e trasparenza AI Act/C2PA, poi tradotti in tutte le lingue supportate. |

### Non miei — aspettano qualcosa che non ho

> **Questa è l'unica tabella operativa delle azioni di Marco e degli esterni.**
> L'ordine decimale le inserisce nella stessa graduatoria delle voci numerate;
> `npm run lista` rinumera tutto da 1 senza creare una seconda coda. `—` indica
> un'attività già completata, conservata soltanto come prova.

| Ordine | ID | Stato | Chi | Cosa | Prossimo passo | Dove / tempo |
|---:|---:|---|---|---|---|---|
| — | X01 | ✅ **COMPLETATA** | 🤝 **Marco + io** | **Migrazione `v53` per recesso e rimborso applicata** | Marco ha eseguito la migrazione dal pannello il 12/8. Il risultato è rimasto **74 voci applicate**, ed è corretto: non sono 74 sole tabelle, ma l'inventario misto di tabelle, colonne e marcatori dello schema; `recesso_richiesta` era già compresa nelle 74. La salute di produzione è rimasta verde. La precedente istruzione che prometteva un aumento del numero era sbagliata. | [www.immaginia.com/admin](https://www.immaginia.com/admin) · eseguita e verificata il **12/8/2026** |
| 10.5 | X02 | ⛔ **BLOCCATA** | 🌍 **Marco + legale italiano** | **Dati societari e revisione legale prima del primo incasso** | Completare nei Termini Registro Imprese, capitale sociale e dati obbligatori; far rivedere Termini, Privacy, recesso/rimborsi e funzioni sociali/premi da un professionista. Il codice e la ricerca li preparo io; identità e parere non posso inventarli. | Documenti societari di Marco + avvocato italiano · **2–5 giorni lavorativi esterni** |
| 11.5 | X03 | ⛔ **BLOCCATA** | 🤝 **Marco + io** | **Autorizzare e collaudare le vendite Pro, senza aprire Ultra** | Dopo X02 Marco autorizza un collaudo controllato. Oggi `/prezzi` dichiara correttamente **«non si può comprare nulla»** e mostra «Entra nella beta»: la migrazione non doveva cambiare quella pagina. Per il collaudo io abilito soltanto il percorso concordato; Marco autorizza un acquisto reale con carta e account di prova separato; io verifico Stripe, diritto Pro, fattura, rinnovo e recesso. Nessun acquisto è stato eseguito in questa verifica. L'apertura pubblica richiede un secondo sì esplicito. | Revisione legale X02 + decisione di Marco + [www.immaginia.com/prezzi](https://www.immaginia.com/prezzi) · **20 minuti insieme** |
| — | X04 | ✅ **COMPLETATA** | 🤝 **Marco + io** | **Collegamento Google e GitHub provato su un account reale** | Il 12/8 ho eseguito uscita e rientro prima con Google e poi con GitHub nella sessione autorizzata. Entrambi hanno ricondotto allo stesso account `marco.delia@gmail.com`, con lo stesso profilo, piano Pro, stato dei due provider e progetto «Progetto senza titolo» visibile in Dashboard. | [www.immaginia.com/account](https://www.immaginia.com/account) · verificato il **12/8/2026** |
| 15.5 | X05 | 🟡 **PARZIALE** | 🤝 **Marco + io** | **Ripulire GitHub usando lo stato vivo, non i numeri del 4 agosto** | Io preparo il verdetto finale; Marco decide i gesti pubblici. Stato misurato il 12/8: **6 rami di lavoro** oltre `main`/`staging`, PR bozze **#18** e **#7**, issue aperte **#4, #5, #6, #9**; la #3 è già chiusa. | [Rami](https://github.com/MarcoDeliaBot/immaginia/branches) · [PR](https://github.com/MarcoDeliaBot/immaginia/pulls) · [Issue](https://github.com/MarcoDeliaBot/immaginia/issues) · **15–30 minuti** |
| 24.5 | X11 | ⛔ **BLOCCATA** | 🤝 **Marco + io** | **Consegnare il PNG originale del mockup per il confronto pixel** | Marco allega o copia nel workspace il file originale; io eseguo il confronto visivo e sistemo gli scarti. Un'immagine vista soltanto in una vecchia conversazione non è un file riproducibile. | Allegato nella task o file nel workspace · **1 minuto di Marco** |
| 25.5 | X12 | ⛔ **BLOCCATA** | 🤝 **Marco + io** | **Decidere cosa fa il pulsante “+” nell'editor da telefono** | Marco sceglie il comportamento di prodotto; io lo implemento e verifico che non copra il canvas. Va definita una sola azione primaria, non un menu casuale diverso dal desktop. | Decisione in chat · **1 minuto** |
| 26.5 | X13 | ⛔ **BLOCCATA** | 🤝 **Marco + io** | **Approvare o rifiutare il colore distruttivo più leggibile** | Proposta pronta: scendere dal 45% al 40%, contrasto misurato da 4,32 a 5,22. È un colore di marchio: dopo il sì lo applico e verifico i due temi. | Decisione in chat · **30 secondi** |
| 35.5 | X08 | ⛔ **BLOCCATA** | 🌍 **Marco + hosting** | **Decidere il cutover dell'app da Vercel Hobby al VPS ServerPlan** | Scegliere se avviare il passaggio. Il database resta Neon; sul VPS vanno verificati accesso SSH, container, backup, osservabilità e Cloudflare Tunnel. Questa decisione sblocca collaborazione in tempo reale e lavagna. | Accesso VPS/Cloudflare di Marco · **decisione 10 minuti; lavoro tecnico successivo mio** |
| 50.5 | X07 | ⛔ **BLOCCATA** | 🌍 **Marco + Apple/Google** | **Aprire gli account sviluppatore per pubblicare le app** | Marco decide la spesa e crea gli account con la propria identità; io preparo build, schede, icone e controlli. Capacitor è già la base tecnica, ma senza account nessuno store accetta la pubblicazione. | [Apple Developer](https://developer.apple.com/programs/) e [Google Play Console](https://play.google.com/console/about/) · **30–60 minuti + verifica esterna** |
| 55.5 | X06 | ⛔ **BLOCCATA FINO AL 30/8** | 🤝 **Marco + io** | **Rivedere consumo e carta Neon il 30 agosto** | Il 30/8 confrontare consumo con la base dell'8/8 (37,89 CU-ore, 0,07 GB spazio, 0,05 GB trasferimento). Se rientra nel gratuito, Marco può togliere la carta; altrimenti non cambia nulla e io analizzo la voce che sfora. | [Neon Billing](https://console.neon.tech/app/org-restless-queen-65289255/billing) · **5 minuti il 30/8/2026** |
| 60.5 | X09 | ⛔ **BLOCCATA DAI DATI** | 🌍 **Utenti reali + io** | **Calibrare MUSA V2 solo dopo dati reali sufficienti** | Non alzare o abbassare soglie a intuito. Raccolgo le misure quando la beta ha volume sufficiente e propongo la taratura; fino ad allora la configurazione verificata resta ferma. | Nessuna azione di Marco ora · rivalutare dopo uso reale |
| 70.5 | X10 | ⛔ **BLOCCATA** | 🤝 **Marco + io** | **Decidere se esiste davvero il programma Immaginia Creators** | Marco decide sì/no e budget. La pagina oggi non promette compensi. Il piano stimato storico è 14–18 mila euro, escluso sviluppo: non si riapre finché non esistono ricavi o un budget esplicito. | Decisione commerciale di Marco · **5 minuti**, esecuzione futura |
| — | X90 | ✅ **COMPLETATA** | 🤝 **Marco + io** | **Stripe live: otto prezzi e webhook completo** | Verificato il 10/8 in produzione: `presenti: 8`, `attese: 8`, nessun mancante/duplicato; endpoint con sette eventi, compresi rimborso e contestazione. | Dashboard Admin + Stripe · prova già registrata |
| — | X91 | ✅ **COMPLETATA** | 🤝 **Marco + io** | **Search Console non segnala più pagine ingannevoli** | Il pannello Problemi di sicurezza mostra “Nessun problema rilevato”; la causa tecnica era già stata rimossa. | Google Search Console · verificato il 31/7 |
| — | X92 | ✅ **COMPLETATA** | 🤝 **Marco + io** | **Credito OpenRouter disponibile** | Marco ha verificato **10,58 USD** disponibili; le bozze ticket a pagamento possono funzionare e l'elenco dei ripieghi gratuiti è stato aggiornato. | OpenRouter · misurato l'8/8 |
| — | X93 | ✅ **COMPLETATA** | 🤝 **Marco + io** | **`CRON_SECRET` protegge il cestino notturno** | La rotta pubblica passa dal vecchio 503 al 401 senza credenziali: la chiave esiste e il cron può autenticarsi. | Vercel + `/api/cron/cestino` · verificato l'8/8 |
| — | X94 | ✅ **COMPLETATA** | 🤝 **Marco + io** | **Storage di produzione configurato e provato** | `/api/storage-status` dichiara 6/6 variabili e la prova reale ha scritto, riletto identico e cancellato l'oggetto. | Produzione · round trip verificato |
| — | X95 | ✅ **COMPLETATA** | 🤝 **Marco + io** | **Dominio principale attivo** | `www.immaginia.com` è il dominio vivo e canonico. | Produzione · dal 18/7 |
| — | X96 | ✅ **COMPLETATA** | 🤝 **Marco + io** | **n8n self-hosted disponibile** | Istanza nostra attiva su `n8n.primisugoogle.com`; l'hosting non è più un blocco per le automazioni. | Macchina Linux separata · dal 21/7 |

<details>
<summary><strong>Archivio del vecchio elenco “Non miei” — non usarlo come stato attuale</strong></summary>

> Conservato soltanto per ricostruire le decisioni. Contiene misure del 3–10
> agosto oggi superate — compresi vecchi Price ID mancanti e conteggi GitHub —
> quindi **non è una seconda lista** e non decide che cosa resta da fare.

| Voce | Che cosa manca, esattamente |
|---|---|
| ~~**🔑 `REPLICATE_API_TOKEN` su Vercel**~~ — *aperta il 9/8 col blocco L10, **chiusa lo stesso giorno senza di lui*** | ✅ **NON ASPETTA PIÙ NESSUNO, ed era aperta da tre ore.** Marco: «*io non devo spendere un centesimo di più*». Lo stesso modello gira sullo **Space ufficiale di ACE-Step su Hugging Face**, con un'API Gradio pubblica — la stessa forma che il progetto usa **da mesi** per le immagini (`fluxViaSpace` in `api/ai.ts`, il ripiego gratuito quando i crediti finiscono). Il motore gratuito era già in casa, applicato a un'altra cosa. ⚠️ **E la generazione vera è avvenuta**: chiamato senza nessuna chiave, **783 KB di MP3** (intestazione `ID3`) in **16,1 secondi**, **6,12 s di GPU**, **zero centesimi**; una canzone da 120 secondi ci mette 23 secondi, dentro il `maxDuration = 60` della rotta. Replicate resta come **secondo** tentativo e si accende a mano con `MUSICA_PAGA`: avere la chiave **non basta**, perché serve già ad altro e una giornata storta dello Space non deve poter aprire una fattura che nessuno ha deciso. ✅ **E l'`HF_TOKEN` c'è già: Marco l'aveva messo su Vercel** (token `Immaginia`, permesso Read, Production e Preview) — verificato da lui il 9/8. ⚠️ **E io l'avevo chiamato «facoltativo»: era sbagliato.** Misurato la sera del 9/8: la GPU gratuita legata all'**indirizzo di rete** finisce dopo **cinque canzoni** (~35 s di GPU), e da lì lo Space accetta la richiesta e poi risponde `event: error` senza spiegare — confermato con un controllo su un secondo Space, che cadeva nello stesso momento. Col token la quota è dell'**account**, non della rete condivisa con chiunque. Due difetti miei corretti la stessa sera: un token **rifiutato** faceva fallire dove l'anonimo riusciva (adesso si riprova senza), e «capacità finita» veniva raccontato come un guasto (adesso è uno stato suo: «al completo per oggi, riprende domani, e questa canzone non ti è stata contata») |
| **🔑 Il webhook deve sentire anche i rimborsi** — *aperta l'8/8 col blocco L6* | ⛔ Nel cruscotto Stripe, l'endpoint del nostro webhook va iscritto anche a **`charge.refunded`** e **`charge.dispute.created`**. Il codice che toglie il premio quando un pagamento torna indietro **c'è ed è provato**, ma Stripe quegli eventi non ce li manda finché nessuno glielo chiede: il ramo non è rotto, è **muto**. Perché conta: il premio matura al primo incasso proprio per rendere costoso l'imbroglio, e un rimborso azzera quel costo — con una carta rubata è il giro più semplice che ci sia. Sono le credenziali di Marco, quindi lo fa lui; due minuti |
| **🔑 Quanto sconto riceve chi USA un codice invito** — *aperta l'8/8 col blocco L6* | ⛔ **È una decisione di Marco, non un lavoro mio**: `/prezzi` dice «chi lo usa parte con uno sconto», e oggi **chi usa un codice non riceve niente alla cassa** — funziona solo la metà che premia chi invita. La cifra non è mai stata decisa da nessuna parte: cercata l'8/8 in tutti i documenti, non c'è. Il meccanismo per applicarla esiste già (è lo stesso buono dei premi), quindi appena il numero c'è è mezz'ora di lavoro. ⚠️ Finché non c'è, **quella frase su `/prezzi` è mezza falsa** e sta su una pagina che vende |
| **🔑 Gli otto Price ID su Stripe** — *dettata l'8/8; dal 9/8 aspetta solo lui* | ⛔ Servono **otto** prezzi distinti sul cruscotto Stripe: sei per il Pro (promo, primo anno e rinnovo, per mensile e annuale) e due per l'Ultra. Sono le credenziali di Marco, quindi li crea lui — il prompt pronto è in `docs/COSE-DI-MARCO.md`, sezione 4, mezz'ora quasi tutta di copia-incolla. ✅ **Il codice è finito, e questa riga è tutto ciò che resta.** Fino al 9/8 la voce stava anche fra le «Miei», e chiedeva due cose che erano già fatte: la mappa piano→prezzo l'ha consegnata il blocco L4 l'**8/8** — `VARIABILI_PREZZO` in `features/prezzi/listino.ts` porta solo i **nomi** delle otto variabili, e i valori li risolve il server — e la riconciliazione delle due variabili vecchie è del **9/8**: `STRIPE_PRICE_ID` è passata a `storica` perché non la leggeva più nessuno, `pianoDelPrezzo` è stata tolta, e adesso un cancello rende rossa qualunque variabile dichiarata necessaria e mai letta. ⚠️ **La regola tecnica resta scritta qui perché è quella che protegge la cassa**: nessun Price ID deve arrivare dal browser, e infatti il corpo accettato porta `piano`, `periodicita` e le due spunte — mai un prezzo, una cifra o la fascia, che regalerebbe la tariffa dei primi 500 a chiunque sappia scrivere una parola in una richiesta. Tre cancelli lo sorvegliano. ⚠️ Finché i prezzi non esistono il checkout **rifiuta** con «Prezzo non configurato» invece di far pagare altro: è la scelta giusta, ed è anche il motivo per cui oggi non incassa nessuno. Da questa dipendono le voci 100, 101 e 102 |
| 🔑 **Il giro vero con Google e GitHub, dopo il deploy** — *aperta il 5/8* | ⛔ **È l'unica prova che manca, e non la posso fare io**: richiede una sessione reale sul tuo account. Trenta secondi: entra con email e password, `/account` → **Collega Google** → devi tornare su `/account` con la conferma; poi esci e rientra **con Google**, e devi ritrovare i tuoi progetti. ⚠️ **In Preview non funziona e non è un difetto**: le callback OAuth puntano solo a `www.immaginia.com`, quindi un `redirect_uri_mismatch` lì è la risposta giusta. Rollback pronto: `git revert 3a25180` rimette tutto com'era, il blocco è in un commit solo |
| 🔑 **La collisione concorrente sul collegamento** — *limite dichiarato il 5/8, non un difetto trovato* | ⛔ **L'integrità è garantita, l'esperienza no.** `linkAccount` dell'adapter Drizzle è un `INSERT` nudo, e la chiave primaria composta `(provider, providerAccountId)` — letta nella DDL — impedisce due righe per lo stesso account: questo è **verificato**. Quello che **non** è verificato è che cosa vede una persona quando quella violazione risale: l'errore attraversa Auth.js e diventa una redirezione, con un codice che nessuno ha ancora misurato. Per misurarlo servono **due `linkAccount` in corsa contro un Postgres vero**, e qui non c'è un database di prova isolato: niente docker-compose, nessuna `TEST_DATABASE_URL`, 5432 chiusa. ⛔ **Serve un ramo di database su Neon**, che è sul tuo account. Finché non c'è, questo resta scritto come limite invece che spacciato per verificato |
| ~~🔴 Search Console: premere «Richiedi esame»~~ | ✅ **CHIUSA il 31/7, verificata sullo schermo di Marco.** Search Console → *Problemi di sicurezza* dice **«Nessun problema rilevato»**: è il pannello dove quel contrassegno vive, quindi la segnalazione «pagine ingannevoli» **non c'è più**. La causa tecnica era chiusa dal 29/7 (niente SVG fra i caricamenti, file serviti con `default-src 'none'; sandbox`); adesso è chiusa anche la conseguenza. **Non va più ripetuta a ogni consegna** |
| **1g · diff pixel col mockup** | Il PNG del mockup **su disco**. Esiste come immagine in conversazione, non come file |
| **2f · musica con l'AI** | ✅ **Non aspetta piu' Marco: le repository le ha date il 31/7**, con le licenze gia' verificate (ACE-Step 1.5 in testa, codice e modello MIT). Il lavoro e' passato a me ed e' la **voce 65**, chiusa il 9/8. ⚠️ Trovato il 6/8 rileggendo due mesi di conversazioni: questa riga ha aspettato Marco per sedici giorni per una cosa che aveva gia' fatto. ✅ **E il 9/8 non aspetta nemmeno la sua carta**: la generazione passa dallo Space gratuito di Hugging Face, provata dal vivo — 783 KB di MP3 in 16 secondi, zero centesimi |
| **2j · il «+» da telefono nell'editor vero** | Sapere **cosa deve succedere** quando lo si preme |
| **Sito di prova gemello** — *riverificata il 3/8, e la voce era sbagliata* | ⚠️ **Non era «da fare»: era già in piedi, e me l'ha fatto notare Marco.** Verificato interrogando Vercel: l'anteprima del ramo `staging` **esiste e risponde 200**, e il commit `14856fa` (2/8) è stato scritto per darle uno SHA proprio. Anche il **codice** del gemello è consegnato dal 2/8: cartello «sito di prova» (`components/cartello-prova.tsx`, e una prova che verifica che **non** compaia in produzione), riconoscimento dell'ambiente da `VERCEL_ENV`, e `/api/health` che dichiara `ambiente` più un'**impronta** del database — otto caratteri di SHA-256 del solo host, fatti per rispondere a «è lo stesso database della produzione?» confrontando invece di leggere. **Che cosa resta, per davvero, in tre righe:** **(a)** il gemello è **fermo al 2 agosto**, e il divario **cresce da solo**: erano 43 commit il 3/8, sono **56 il 4/8** — tredici in un giorno. Un gemello che non si aggiorna è una fotografia, e nessuno spinge `main` su `staging`; **(b)** l'anteprima è protetta da **Vercel Authentication**, quindi da fuori non si legge `/api/health`: il confronto delle due impronte — cioè l'unica prova che il database sia separato — **oggi lo può fare solo Marco**, aprendo `…vercel.app/api/health` dal browser dov'è collegato e confrontando l'impronta con quella di `www.immaginia.com/api/health` (produzione: `f00e0e51`). Se coincidono, l'anteprima sta scrivendo sui dati veri; **(c)** se sono diverse, la voce è chiusa e va tolta da qui |
| **`--destructive` dal 45% al 40%** | È un colore del **marchio**: misurato e pronto da una riga (contrasto 4,32 → 5,22), non è mio da decidere |
| 🔴🔴 **I minuti di GitHub Actions sono finiti, e da adesso si pagano** — *3/8 · **rimisurato il 4/8**, e il quadro è peggiore di come era scritto* | ⚠️ **I numeri veri, presi il 4/8 dai job di GitHub e non stimati.** Il 3 agosto ha avuto **29 corse**, non 23: il giorno in cui il problema è stato scoperto è anche il **picco assoluto** del progetto. Il costo per corsa misurato sulle ultime tre corse di codice è **25, 26 e 28 minuti** (somma dei cinque job, che si sommano e non si sovrappongono) — quindi il 3 agosto da solo vale **circa 725 minuti**, più di un terzo del piano mensile in ventiquattro ore. ⚠️ **E lo skip delle corse su documentazione, consegnato ieri sera, non è mai stato esercitato**: in tutte le corse successive al commit che l'ha introdotto i job saltati sono **zero**, perché ogni commit dopo di lui toccava codice, e i commit di sola documentazione avevano `[skip ci]`, che salta la corsa intera. I «112 minuti risparmiati» sono una stima retroattiva su commit passati, non una misura su una corsa vera: la prima prova sarà l'aggiornamento delle roadmap del 4/8, che tocca solo testo e **non** porta `[skip ci]` — perché `roadmap-consistency` legge proprio quei file e deve girare. ⛔ **Detto questo, nessuna delle vie d'uscita è mia.** 2.028 minuti su 2.000 in tre giorni: il repository è **privato**, quindi i minuti si fatturano, e una corsa ne costa 31. Ho portato il costo a ~22 facendo il build una volta sola (−30%), ma **al nostro ritmo — venti push al giorno — i 2.000 minuti bastano per tre**. Il divario è di un ordine di grandezza e non si chiude riscrivendo il workflow. Le quattro strade, con il loro prezzo vero: **(a) repository pubblico** → i minuti diventano **gratis e illimitati**, subito e per sempre; il codice diventa visibile, i segreti non sono nel repo (stanno su Vercel) e la licenza è già Apache/MIT — è la via più veloce e la più impegnativa da decidere; **(b) un runner self-hosted sulla macchina Linux di casa**, quella che fa già girare `n8n.primisugoogle.com`: costa **zero minuti**, resta tutto privato, ed è nello spirito della regola 7 «solo strumenti gratuiti» — richiede di tenere accesa quella macchina e di installarci un servizio; **(c) comprare minuti**: a questo ritmo servono ~11.000 minuti al mese oltre gli inclusi, cioè **dell'ordine di 80-90 $ al mese**; **(d) budget a 0 $**: ferma la spesa **e spegne la CI** — non è una soluzione, è un freno d'emergenza. ⚠️ **Finché non decidi, ogni push è a pagamento.** La mia raccomandazione: **(b)**, e (a) solo se ti sta bene che il codice sia pubblico |
| 🔴 **Quattro rami, due pull request e cinque issue lasciati aperti** — *trovati il 3/8 · **guardati uno per uno il 4/8**, così la decisione non parte da zero* | ⛔ **Sono sul profilo di Marco: chiuderli è un gesto pubblico, non un riordino.** Il 4/8 li ho aperti tutti e misurati, perché «decidi tu» senza dati è un compito, non una domanda. **La più importante: la issue #3 È CONSEGNATA, rimisurata l'8/8.** ⚠️ **E questa riga si contraddiceva da sola**: diceva «NON è consegnata» e nove righe più in là «si chiude, non si decide» — due letture opposte nella stessa casella di tabella, tenute insieme da nessuno. Chi la leggeva sceglieva quella che incontrava per prima. Il perché è cronologico, e vale più della correzione: alle **21:05** del 7/8 fu scritto qui «quattro criteri non soddisfatti», **ed era vero allora**; alle **22:18**, settantatré minuti dopo, il commit `47af58b` fece il lavoro e chiuse anche le voci 80 e 81. Nessuno tornò indietro a riscrivere questa riga, e da quel momento il documento descriveva un'ora prima. Rimisurati l'8/8 i **sei** criteri di accettazione (sei, non nove): `assets:write` c'è, `/projects/:id/duplica` c'è, l'idempotenza c'è (`lib/idempotenza.ts` + migrazione `v40`), il registro delle scritture c'è (11 `logActivity`), gli accessi senza ambito prendono `insufficient_scope`, i token non finiscono nei log. ⚠️ **Un solo scarto, dichiarato**: il criterio chiede «`projectId` ed `editorUrl`», la risposta porta `id` e `url: /editor/<id>` — soddisfatto nella sostanza, non alla lettera. ⛔ **Chiuderla su GitHub resta un gesto di Marco**, come per tutte le altre: qui si dice che il lavoro c'è, non si preme il pulsante. Le altre quattro sono aperte davvero: la **#4** (Template Factory) chiede `immaginia_create_template` e gli stati bozza→pubblicato, che **non esistono**; la **#5** (sorveglianza giornaliera) non ha nessun automatismo dietro — l'unico workflow è `quality.yml`, ed è la issue che avrebbe evitato **due** danni in un giorno solo (il ramo rosso online per dodici ore e i 2.000 minuti finiti in silenzio); la **#6** (otto template pilota) tocca la voce 33, perché i modelli sono dieci e fermi al 17 luglio; la **#9** (Creators) è la decisione di spesa qui sopra. **I rami**: `fix-styled-line-color` (7 file, 224 righe) e `stabilize-beta-security` (21 file, 2.451 righe) sono del **20 luglio** e stanno **444 e 445 commit indietro** — non si uniscono più; il secondo è di sicurezza, ed è quasi certamente superato dalle correzioni del 29/7 e del 3/8, ma prima di buttarlo vale un'occhiata. Le PR **#7** (un solo documento, 462 righe, nessun codice: unirla non rischia niente, decidere se il documento vale sì) e **#8** (un template + 117 righe, **88 commit indietro ma tocca solo file di template**: è la più recuperabile, e sarebbe l'undicesimo modello). Marco decide, per ognuna: **tenere, rifare o chiudere** — tranne la #3, che si chiude e basta |
| 🔶 **Il programma «Immaginia Creators»** — *comparso il 2/8 sera · **l'urgenza è rientrata il 3/8**, la decisione no* | ⛔ **Una decisione di spesa, non un lavoro.** ⚠️ **Questa voce è stata riscritta il 4/8 perché descriveva un pericolo già disinnescato** — e lo era dallo **stesso commit** (`b89cc68`) che ha scritto l'ordine di priorità: mano destra e mano sinistra, nello stesso gesto. **Che cosa è cambiato**: la sezione live su `/roadmap` prometteva «brief pagati» e «compensi reali, non royalty virtuali»; oggi si intitola «prima la reputazione», porta il cartello «una direzione, non un programma aperto» e dice a chiare lettere «**nessun compenso oggi, e questa pagina non ne promette nessuno**». **Verificato il 4/8 sulla pagina vera**, non nel sorgente: `curl` su `www.immaginia.com/roadmap`. Quindi la domanda «la sezione resta online nel frattempo?» **non è più urgente**: quello che è online adesso non è un'offerta. **Che cosa resta, e resta intero**: `docs/IMMAGINIA-CREATORS.md` quantifica 250 €/mese × 12 creator × 3 mesi = 9.000 €, più 1.200 € di bonus, 1.800–2.500 € di revisione editoriale e 2.000–5.000 € di impostazione legale e fiscale — **14.000–18.000 €** indicativi, escluso lo sviluppo, contro un incasso che oggi è **zero** (Stripe non configurato, beta aperta, Pro gratis per tutti). Per riferimento, il pareggio dichiarato in questo file è a **38 abbonati annuali**. Marco decide **due** cose, non più tre: se il programma s'ha da fare, e con che budget |
| 🔴 **Il cutover dell'app su VPS ServerPlan** — *entrata qui il 4/8, e ne sblocca due* | ⛔ **La decisione più grossa fra quelle aperte.** L'app sta su Vercel piano **Hobby**; il piano è portarla sul VPS ServerPlan con Cloudflare Tunnel davanti. ⚠️ Il **database resta su Neon**: quella migrazione è stata **scartata il 27/7** perché il Plesk del VPS ha solo MySQL. Da questo dipende la **modifica in tempo reale**, che è una **promessa pubblica viva** e su Hobby **non si può fare** — un websocket lì non si tiene — e a cascata la **lavagna collaborativa**. Finché non decidi, quelle due restano promesse che non possiamo mantenere |
| 🔑 **App negli store (iOS/Android)** — *promessa pubblica* | Capacitor è preparato; gli store no, e la pagina lo dice. Servono **account sviluppatore e i loro costi annuali**: è una spesa e un'identità, non codice |
| ⏳ **MUSA V2: gusto e qualità del canvas** — *promessa pubblica* | ⚠️ **Non aspetta lavoro, aspetta dati.** La release 88 l'ha calibrata e la conclusione è scritta: «non toccare il tetto finché non si misura una cosa sui dati veri». Servono abbastanza persone che usino la beta |
| 🔑 **Licenza di remix** — *aperta dal 24/7, mai in coda* | Nel database **non c'è nessun campo licenza** sui progetti: la libertà di copiare ciò che è pubblico è scritta nell'identità del prodotto e non è ancora un dato. Serve la tua decisione su **quale licenza**, più una validazione legale. Il codice viene dopo, ed è la parte facile |
| 🔑 **Controllo privacy e minori** — *aperto dal 24/7, mai in coda* | Nessun campo età, nessun trattamento differenziato. È una scelta **legale** prima che tecnica: sotto una certa età cambiano consensi, visibilità del profilo e trattamento dei dati |
| 🔑 **Generatore video e generatore suoni** — *«da valutare» dal 26/7* | Restano da valutare, e la valutazione è tua perché è una **decisione di spesa**: senza provider gratuiti seri, ogni generazione costa. Il confine è lo stesso della voce 22 |
| ⚠️ **Calendario editoriale e social** — *dal blocco D, approvato il 26/7* | Calendario ed esportazione sono lavoro mio; la **pubblicazione automatica no**: richiede approvazioni delle piattaforme e, in alcuni casi, una società verificata. Prometterla intera sarebbe una bugia |
| ✅ ~~**Due dubbi**~~ — *sciolti il 4/8 su richiesta di Marco* | **(a) Lo storage E' ACCESO.** `/api/storage-status` in produzione: `configured: true`, sei variabili su sei, e la prova reale scrive-rilegge-cancella in 456 ms. La riga di questo file che lo dava spento era una misura del **24/7** rimasta indietro; `docs/CUTOVER-SERVERPLAN.md` aveva ragione. **(b) La pipeline kanban E' COSTRUITA, dal 25 luglio** — `lib/project-workflow.ts`, cinque giorni prima della Bacheca: bozza → lavorazione → revisione → approvato → pubblicato, con ruoli separati perche' chi approva non sia chi esegue. «Controllo testi» è stata aggiunta il 4/8 su richiesta di Marco. Restava ⬜ perche' un controllo **imponeva** quello stato invece di verificarlo: un gate che pretende una parola non misura niente |
| **Chiavi OAuth, Stripe, certificato di posta, SSH del VPS, licenza dei contenuti** | Account personali. Guide pronte in `docs/CONFIGURAZIONE-SERVIZI-ESTERNI.md` e `LANCIO.md` |

</details>

---

## 📌 RICHIESTA DI MARCO (31/7) — la selezione a rettangolo come nei CAD

**Marco:** *«la convenzione di AutoCAD, ereditata da mezzo mondo CAD: da
sinistra a destra («finestra») seleziona solo ciò che sta interamente dentro il
rettangolo; da destra a sinistra («intersezione») seleziona tutto ciò che il
rettangolo tocca, anche solo sfiorato.»*

### Cosa fa Immaginia oggi

**Una regola sola, e non è quella che uno si aspetta.** Il canvas si costruisce
in `features/editor/components/editor.tsx` senza impostare
`selectionFullyContained`: vale quindi il valore predefinito di Fabric, cioè
**`false` = intersezione**. Tirando un rettangolo si prende tutto quello che
viene **sfiorato**, in tutte e due le direzioni — e chi voleva prendere solo il
gruppo interno si ritrova dentro anche lo sfondo.

Non c'è nessun modo, oggi, di chiedere l'altro comportamento.

### Perché la convenzione CAD è quella giusta

Non è una preferenza estetica: è **l'unico modo di avere due regole senza
aggiungere né un tasto né un menu**. Il verso del trascinamento è
un'informazione che la persona sta già producendo, e che oggi buttiamo via.

| Verso | Nome CAD | Regola | Quando serve |
|---|---|---|---|
| **→** sinistra→destra | **finestra** | solo ciò che è **interamente** dentro | prendere un gruppo **senza** lo sfondo che ci sta sotto |
| **←** destra→sinistra | **intersezione** | tutto ciò che il rettangolo **tocca** | prendere una fila lunga sfiorandola, senza racchiuderla tutta |

E la conoscono già in tanti: AutoCAD, Fusion, SolidWorks, Inkscape, QGIS,
Blender. Chi disegna per lavoro la cerca; chi non la conosce **non se ne
accorge**, perché il caso comune — trascinare verso destra intorno a delle
cose — continua a funzionare.

### Il pezzo difficile non è la regola: è dirla mentre succede

Impostare `selectionFullyContained` in base al segno di `Δx` è **una riga**.
Se ci si ferma lì, però, si è costruita una funzione che si comporta in due
modi diversi **senza dirlo**: la stessa gente che oggi si lamenta di prendere
troppo, domani si lamenterà che «a volte prende e a volte no». Un
comportamento che cambia in silenzio è peggio di un comportamento sbagliato ma
costante.

Quindi vanno insieme, nello stesso lavoro:
- il **rettangolo cambia aspetto** — continuo per la finestra, tratteggiato per
  l'intersezione — come fanno i CAD da trent'anni;
- **il verso si decide alla prima frazione di movimento e non cambia più**
  durante il trascinamento: se cambiasse a metà, chi torna indietro col mouse
  vedrebbe la selezione ribaltarsi sotto le dita;
- **una soglia morta di pochi pixel**, perché un trascinamento quasi verticale
  ha un `Δx` che oscilla fra positivo e negativo, e senza soglia il rettangolo
  sfarfallerebbe fra le due modalità;
- **da telefono resta l'intersezione**: col dito il verso non è un gesto
  deliberato, e regalare una regola invisibile a chi non può vederla è peggio
  del non averla.

### La prova che serve

Non «l'opzione è impostata», ma **l'effetto**: due oggetti, uno dentro e uno a
cavallo del rettangolo; trascinando verso destra si seleziona **uno**, verso
sinistra **due**. Contare gli oggetti selezionati, non leggere una proprietà —
un test che guardasse `selectionFullyContained` resterebbe verde anche se
Fabric smettesse di applicarlo.

---

## 📌 RICHIESTA DI MARCO (30/7) — cinque cose che non trovava, e tre non c'erano davvero

Marco ha elencato cinque lavori che non vedeva in roadmap. **Le ho cercate una
per una nel repository prima di rispondere**, perché la risposta comoda («c'è
tutto») è quella che ha già fatto ricomparire lavoro finito come da fare, e
sparire lavoro mai fatto.

| Cosa | Dov'era davvero |
|---|---|
| **Studio Video** | ✅ **In roadmap, e in dettaglio.** Blocco «Studio Video V2 → clone di CapCut», con l'elenco dei fatti e dei mancanti. Il problema non è la roadmap: è che sta a tremila righe da qui, quindi da fuori non esiste. Fatti: filtri per clip, split al playhead, musica, dissolvenza, testi, duplicazione, rotazione. **Restano**: sottotitoli automatici (Whisper), transizioni, velocità/rallentatore, titoli animati. **In pausa**, come dice Marco. |
| **Musica con l'AI** | ✅ **In roadmap dal 26/7**, voce **2f**, e ferma su di lui: servono le repository che aveva indicato. Oggi c'è solo la musica di sottofondo caricata a mano. |
| **Reel automatici** | ❌ **NON c'era.** Esistono il formato 1080×1920 e il montaggio a mano; non esiste il montaggio automatico. **Aggiunta il 30/7.** |
| **Diagrammi di flusso con l'AI** | ❌ **NON c'era.** Lo strumento diagrammi esiste con connettori e riordino automatico delle caselle. Manca il pezzo davanti: dal testo al diagramma. **Aggiunta il 30/7.** |
| **Presentazioni con l'AI** | 🟡 **A metà.** `/api/ai/deck-outline` scrive già la scaletta da un prompt, e l'export PowerPoint esiste. Manca il passo di mezzo: dalla scaletta alle diapositive impaginate. **La metà mancante aggiunta il 30/7.** |

### Le tre voci nuove, scritte per bene

**Reel automatici.** Da un testo o da un gruppo di foto a un verticale montato:
ritmo, testi a tempo, musica. Il pezzo difficile non è il montaggio — è
**decidere il ritmo**: quanto dura ogni scena, dove cade il testo. Il motore
video c'è (`ffmpeg.wasm`, timeline, baking), quindi il lavoro è di nuovo
**collegare**, non inventare.

**Diagrammi di flusso scritti dall'AI.** `connector-links.ts` sa già disporre le
caselle a livelli seguendo le frecce: è la parte che di solito costa. Manca il
davanti — una descrizione a parole che diventa caselle e collegamenti. Il
formato intermedio va scelto con cura: qualcosa di **strutturato e verificabile**
(nodi e archi), non testo libero da interpretare.

**Presentazioni complete.** Oggi l'AI dà la scaletta e la persona impagina. Il
passo mancante è generare le diapositive vere: titolo, corpo, immagine,
**col brand applicato** — e quello sappiamo già farlo, da `brand-apply.ts` (rel.
57). Anche questa è una giunzione fra tre pezzi che esistono.

### E due cose che Marco ha chiesto e non erano da nessuna parte

**Un sito di prova, gemello di quello vero.** Oggi `npm run staging` riproduce la
CI **sul mio computer**: è un'altra cosa. Un ambiente vero costa **zero** — un
ramo `staging` su Vercel (le anteprime sono incluse nel piano gratuito) più un
ramo del database su Neon, che è isolato e si butta via. Va fatto **prima** dei
beta tester: dal momento in cui qualcuno usa il sito davvero, provare in
produzione smette di essere accettabile.

**Beta tester.** Il meccanismo è codice — inviti, canale per i riscontri,
contrassegno pubblico che li ringrazia, e un pannello che dice chi usa cosa. Le
scelte no: quante persone, dove cercarle, e **cosa ricevono in cambio**.

---

## ✅ 7 AGOSTO — voci 80 e 81 chiuse, e la issue #3 completata

<!-- changelog: no · protezioni per gli assistenti collegati: niente che una persona veda -->

Marco: «procedi con la voce 80, voce 81 e Issue #3 fino al completamento».

### ⚠️ Prima: il numero della voce 80 era GONFIATO, e va corretto

La voce diceva «**dieci file, 15 occorrenze** verdi per fortuna». Rimisurato
riga per riga: **zero difetti veri.** Il rilevatore contava due cose che non
sono difetti —

- le stringhe dentro il **messaggio** del `check` («`check(x === 5, "«Togli i
  filtri» le rimette tutte")`»): quella frase la legge un umano nel registro,
  non il browser;
- le frasi su superfici **italiane scritte a mano**, dove la stessa stringa
  esiste per caso anche nel dizionario: `/roadmap` non chiama mai `t()`
  (verificato: zero occorrenze), e il pannello Admin ha la **sua** mappa
  (`admin-types.ts:225`, «1920x1080» → «Presentazione 16:9»).

Quindi il lavoro non era ripulire dieci file: era **costruire il cancello**, e
si poteva fare subito. L'ordine «prima si sganciano, poi il controllo» che
avevo scritto nella voce era una conseguenza del numero sbagliato.

### 1 · Il cancello che rende impossibile l'errore di stamattina

`scripts/check-prove-tradotte.mjs`, dentro `npm run check`. Prende i valori del
dizionario **italiano** — le stringhe che cambiano con la lingua — e ne cerca i
**prefissi** nei file di `e2e/`. Prefissi e non stringhe intere perché il
difetto del 7/8 stava dentro un'espressione regolare (`si cancella (fra \d+
giorni|…)`), che la stringa intera non avrebbe mai trovato.

**Due soglie, e la seconda conta più della prima**: almeno 14 caratteri **e
almeno tre parole**. Con la sola lunghezza pescava parole italiane comunissime
— «dimensione», «pubblicato», «ripristina» — diciassette segnalazioni e nessuna
vera. Tre parole tolgono il rumore e tengono il bersaglio: «Si cancella fra» ne
ha tre.

**Tre esclusioni, tutte dichiarate**: il messaggio del `check` (si toglie
l'ultima stringa della riga, virgolette **o apici inversi** — la prima versione
scordava i secondi e tre segnalazioni su cinque erano quelle); le suite che
**forzano la lingua**, che si difendono da sole; e un elenco `AMMESSE` in cui
ogni eccezione porta **il motivo verificato**, con un controllo che pretende
che il motivo ci sia.

⚠️ **La parte onesta**: un controllo testuale non può sapere se una schermata
usa `t()`. Invece di fingere una precisione che non ha, chiede che ogni
eccezione sia giustificata. Aggiungerne una senza motivo si può — ma si vede.

**Collaudato rimettendo il difetto vero di stamattina**: lo trova e lo nomina.

### 2 · L'idempotenza (voce 81)

`lib/idempotenza.ts` decide, e sta a parte perché il pezzo che può sbagliare
non è la query: sono i **tre** casi. Mai vista → si procede. Vista con
risultato → si **ripete** la risposta di prima. ⚠️ Vista **senza** risultato →
`409 in-corso`, e **non** «procedi»: due chiamate partite nello stesso istante
creerebbero due progetti, cioè il difetto che tutto questo esiste per impedire.
9 unitarie, **collaudate** trasformando quel terzo caso in «procedi»: 1 rossa.

Migrazione **v40** (`mcp_idempotenza`), prenotazione con `ON CONFLICT DO
NOTHING` — una sola istruzione, perché fra un `SELECT` e un `INSERT` ci sta
un'altra richiesta identica — e la prenotazione **si libera** se il lavoro
fallisce, o quella chiave resterebbe bloccata per sempre.

⚠️ **Se il database non risponde si procede lo stesso**, ed è deliberato: fra
«un doppione raro» e «l'assistente non può più creare niente», il primo è il
danno minore. Una protezione che rompe il servizio quando cade è peggio del
problema che risolve.

Agganciata a **tutte e tre** le rotte che creano. La prova la deriva dai nomi
(`_create_`, `_duplicate_`) invece di elencarli: uno strumento nuovo che crea
entra da solo nel controllo — e infatti ha subito trovato che
`create_complete_project` la chiave non ce l'aveva.

### 3 · La issue #3, completata

- **`immaginia_duplicate_project`**: la dashboard sapeva duplicare dal 24
  luglio, l'assistente no. Un id che non è tuo risponde **404 e non 403**:
  dire «non è tuo» confermerebbe che quell'id esiste.
- **`assets:write`**: si pretende **solo quando ci sono davvero delle
  immagini**. Non è una mezza misura — gli ambiti di un token si congelano alla
  creazione, quindi pretenderlo sempre avrebbe spento i token già emessi anche
  per creare progetti senza immagini. Chi ne carica riceve un `403` che dice
  esattamente cosa fare.
- **Il registro delle scritture**: ⚠️ **c'era già, e avevo detto il
  contrario.** Nove rotte su dodici chiamano `logActivity`, che scrive in
  `activity_log`. Il mio controllo cercava `activity_log|registraAzione|
  logAction` e non quel nome: una ricerca incompleta raccontata come una
  misura, per la sesta volta in un giorno.

### Che cosa NON è provato, e perché

Il giro completo *due chiamate vere → un progetto solo* **non è stato
eseguito**: la suite remota usa un token finto e non tocca il database. È
provato il **ragionamento** (9 unitarie) e la **superficie** (gli strumenti
dichiarano la chiave, con la descrizione giusta). Il resto è lo stesso blocco
della cancellazione del cestino: serve un ramo di prova su Neon.

---

## ✅ 7 AGOSTO — voce 70 chiusa: la home dice chi siamo, e c'è `llms.txt`

<!-- changelog: no · dati per i motori e per gli assistenti: niente che una persona veda o possa usare -->

Chiesta da Marco due volte — **29/7 e 31/7** — e mai entrata in coda fino al
6/8, quando è stata ritrovata rileggendo due mesi di conversazioni. Le sue
parole quel giorno: «*non ricordo la risposta che mi avevi dato*», che è il
sintomo esatto di una risposta data a voce e mai scritta.

### Che cosa c'era, misurato prima di toccare

**Zero.** Zero occorrenze di `llms.txt`, GPTBot, ClaudeBot o PerplexityBot in
tutto il repository; `robots.ts` non nominava nessun assistente; e la **home —
la pagina più visitata di tutte — non aveva nessun blocco di dati
strutturati**. Le altre pagine ne hanno uno (le briciole di pane), ma in tutto
il codice non esisteva nessuno schema `Organization`, `WebSite` o
`SoftwareApplication`: per una macchina, Immaginia era una pagina qualunque con
un titolo.

### 1 · La home dichiara chi siamo

Un grafo solo con le tre entità collegate fra loro da `@id` — tre blocchi
sciolti lascerebbero indovinare che chi pubblica il sito e chi sviluppa
l'applicazione sono lo stesso soggetto. Sta in `lib/dati-strutturati.ts`, una
funzione sola: scritto nella pagina, lo stesso oggetto verrebbe costruito
**nove volte** e divergerebbe alla prima modifica.

⚠️ **La regola che vale più di tutte: non si dichiara ciò che non si fa.** Un
dato strutturato è una promessa fatta a una macchina, e le macchine non
perdonano come le persone — un `SearchAction` verso una ricerca inesistente o
un prezzo per un piano che non si può comprare vengono penalizzati e restano
nell'indice per settimane. Quindi:

- il `SearchAction` c'è perché **la ricerca esiste davvero**: `/gallery` legge
  `?q=`, verificato nel codice prima di dichiararlo;
- il prezzo si **deriva** da `PIANI_A_PAGAMENTO_ATTIVI`, la stessa costante che
  governa `/prezzi`. Finché è `false` dichiara `price: "0"`, che oggi è la
  verità. Il giorno che si accende, cambia da solo invece di restare indietro.

### 2 · `llms.txt`, e non è un file scritto a mano

Una **rotta** (`app/llms.txt/route.ts`) che deriva l'elenco dalle stesse fonti
della sitemap. Un file statico avrebbe elencato le categorie e gli articoli *di
oggi*, diventando falso al primo modello nuovo — che è esattamente il difetto
della voce 33. ⚠️ E **non è una sitemap**: le pagine dei singoli modelli
restano fuori apposta, perché una guida con 77 URL torna a essere il muro che
doveva evitare.

### 3 · I crawler delle AI, nominati

⚠️ **Questo non cambia ciò che è permesso**, e va detto: la regola `*`
li ammetteva già tutti. Quello che cambia è che adesso la scelta è **scritta**
invece che subita — e una decisione che nessuno ha preso non si può nemmeno
rivedere. ⛔ Resta fuori una distinzione che è di Marco, non mia: alcuni di
questi crawler servono a **rispondere** (OAI-SearchBot, PerplexityBot,
ClaudeBot), altri anche ad **addestrare** (GPTBot, Google-Extended). Oggi
restano tutti come erano; il giorno che si vuole separare, si separa lì.

### Il cancello che era verde mentre il buco c'era

`test:seo` **dichiarava** di controllare i dati strutturati e in realtà
avvisava soltanto se erano zero **in tutto il sito**: bastavano le briciole di
`/modelli` a soddisfarlo, e la home poteva restare vuota — come infatti era.
È la famiglia del difetto del 27/7: un cancello vede solo dove lo si punta, e
questo era puntato sull'insieme invece che sul posto che conta.

Adesso la home è guardata **per nome** e deve contenere le tre entità (un
blocco vuoto passerebbe il controllo di prima), e `llms.txt` deve rispondere
**e contenere le sezioni** — non è in sitemap, quindi il giro dell'audit non lo
guarderebbe mai e potrebbe sparire in un rinominamento senza che nessuno se ne
accorga.

**Collaudo, e non è costato niente**: gli stessi controlli puntati sulla
**produzione**, che è lo stato «prima», danno **4 errori** — le tre entità
mancanti sulla home e `llms.txt` che risponde 404. Sul build nuovo, verdi.
Più 5 prove unitarie sulla forma del grafo, collaudate scollegando le entità.

---

## ✅ 7 AGOSTO — voce 58 chiusa: le immagini generate restano tue

<!-- changelog: si · 2026-08-07 -->

La promessa fatta il 5/8 su `/prezzi` e nella finestra del pagamento, col
contrassegno «in arrivo», è mantenuta. **Due decisioni erano di Marco e le ha
prese oggi**, prima che si scrivesse una riga di codice.

### Le due decisioni, e perché non le ho prese io

**Quante e per quanto: le ultime 100, senza scadenza.** Un tetto sul *numero* si
applica nell'istante in cui si scrive e non ha bisogno di nessun lavoro
notturno che passi a cancellare; una scadenza a tempo sì — e un processo
automatico che distrugge file di altri mentre nessuno guarda è l'ultima cosa da
scrivere per prima. Lo spazio è calcolabile in anticipo: 100 × ~1,5 MB × 38
abbonati (il pareggio) ≈ 6 GB.

**Chi le tiene: solo gli abbonati veri.** Nel codice «ha il Pro» ha **due**
definizioni, tenute separate apposta, e il motivo è scritto in
`abbonamento.ts`: «*regalare i modelli a chi prova la beta è marketing;
regalare lo storage è una bolletta*». Si usa `haPro()` di `spazio.ts`, che
legge l'abbonamento e **non** passa dalla scorciatoia della beta aperta.
⚠️ **Conseguenza, detta invece che scoperta dopo**: oggi gli abbonati sono
zero, quindi questa funzione **non conserva niente a nessuno**. È voluto. La
promessa diventa vera il giorno in cui qualcuno paga, senza altro sviluppo.

### Che cosa è stato costruito

Migrazione **v39** (`immagine_generata`), il modulo
`lib/server/immagini-generate.ts` per scrivere/elencare/distruggere, e la
regola del tetto in `lib/immagini-tenute.ts` — **pura**, così si prova con un
array invece che con un database.

⚠️ **Il salvataggio è agganciato a ENTRAMBE le strade di generazione**, non
solo alla principale. La seconda è il ripiego sullo Space quando i crediti sono
esauriti — cioè proprio quando si genera di più. Coprirne una sola avrebbe
prodotto il difetto peggiore possibile per questa voce: «a volte le ritrovo e a
volte no», senza che nessuno possa capire perché.

⚠️ **Ed è stata scritta una funzione che mancava**: `dimenticaFile()`. Fino a
oggi **nessuno cancellava righe da `user_file`**, quindi il totale dello spazio
poteva solo crescere. La potatura è la prima cosa nel progetto che distrugge
file per davvero: senza quella funzione, lo spazio di una persona si sarebbe
riempito di immagini **che non esistono più**, con il conteggio a rifiutare un
caricamento nuovo per fare posto a niente.

### I quattro confini della voce, uno per uno

1. **Chi non paga continua come oggi** — ✅ nessun limite nuovo, nessun cartello
   in faccia mentre lavora: la sezione compare solo se ci sono immagini.
2. **Quante e per quanto, decisi prima** — ✅ sopra.
3. **Una generazione fallita non lascia un file a metà** — ✅ la riga si scrive
   dopo l'oggetto, e se la riga fallisce l'oggetto si ritira. E nulla di tutto
   questo può far fallire una generazione riuscita: le funzioni non sollevano
   mai, l'immagine si consegna comunque.
4. **Riaprire la pagina il giorno dopo e ritrovarle** — ✅ è la prova qui sotto,
   e non «il file viene scritto».

### Le prove, e il loro collaudo

**9 unitarie** sulla regola che cancella (`tests/immagini-tenute.test.ts`),
scritte col peso giusto: non «torna un array lungo N», ma «tiene le più
recenti, e nei casi storti non ne butta nemmeno una in più» — data illeggibile,
due immagini nello stesso millisecondo, tetto a zero. **Collaudate invertendo
l'ordinamento**: 4 rosse su 9.

**4 in browser** dentro `test-genera-immagini.mjs` (da 26 a 30), nelle due
direzioni: senza immagini la sezione **non esiste**, e dopo un **ricaricamento**
della pagina ci sono, con la descrizione e con le miniature che si caricano
davvero (`naturalWidth > 0`, non solo un `src` presente). **Collaudate
cambiando la forma della risposta** del server: la striscia sparisce e la prova
cade.

⚠️ **CHE COSA NON È PROVATO, e va detto.** Il giro completo
*genera → salva su S3 → rileggi dal database* **non è stato eseguito**: vuole un
abbonamento attivo, e non ne esiste nessuno. Le prove in browser usano un
server finto. Quel pezzo si verificherà alla prima persona che paga, oppure con
un ramo di sviluppo del database su Neon.

### E una riga che diceva il falso a metà

`IMAGE_LIMITS` conteneva «Le immagini generate non vengono salvate sui nostri
server: se chiudi la pagina senza scaricarle, sono perse». Vera per tutti fino
a ieri, da oggi vera solo per chi non ha il Pro — dentro una sezione intitolata
«Che cosa aspettarsi, **onestamente**». Ora dichiara entrambi i casi, e prima
quello di chi legge senza account, che è la maggioranza. La prova che cercava
la vecchia frase è stata riscritta perché pretenda **tutti e due**: agganciata a
una sola, sarebbe caduta sulla parola invece che sul fatto.

### Quello che resta aperto di proposito

La striscia sta **solo** su `/genera-immagini`. Nel pannello AI dell'editor non
c'è, e non è una dimenticanza: lì ogni chiave viaggia in 32 dizionari e il
margine del budget è **4.616 byte**. Si fa quando c'è il posto, o pagandolo.

---

## ✅ 7 AGOSTO — «beta gratuita» due volte, e le due voci rimaste in italiano

<!-- changelog: si · 2026-08-07 -->

Segnalato da Marco: «*nel menu c'è scritto "beta gratuita" due volte*», con il
collegamento a `/it_it#template`. Vero, e **vivo dal 30 luglio**: otto giorni,
su tutte e nove le home.

### La causa, e il secondo difetto che nascondeva

Il menu di `_landing.html` conteneva **due** link identici a `/prezzi` (righe 13
e 14). Nasce in `95d95f6` — release 67, «il prezzo esiste» — il commit che ha
messo «Prezzi» nella barra ce l'ha messo **due volte**. In italiano
`localizeLandingHtml` traduce «Prezzi» in «Beta gratuita», quindi il doppione
si vedeva come due «Beta gratuita» in fila.

⚠️ **Sotto ce n'era un secondo, che dall'italiano non si poteva vedere.** La
sostituzione delle etichette è posizionale — `navOriginal` ne elenca **sei** —
ma la barra nel frattempo era arrivata a **sette** voci: «Immaginia o Canva?» e
«Diventa beta tester», aggiunte il 30/7 dalle release 68 e 69, non erano
nell'elenco. Restavano quindi **in italiano** sulla home inglese, portoghese,
russa, araba, cinese, giapponese e coreana. Misurato prima di correggere, sulla
produzione: la barra araba leggeva `ما الذي يمكنك فعله | القوالب | نسخة تجريبية
مجانية | Immaginia o Canva? | Diventa beta tester | نسخة تجريبية مجانية |
المصادر`.

### Perché si TOLGONO invece di tradurle

`/immaginia-vs-canva` e `/beta` hanno **un solo `page.tsx` ciascuna**, in
italiano, senza varianti per lingua: verificato sui titoli veri in produzione.
Tradurre l'etichetta avrebbe consegnato la promessa a metà — una voce di menu in
giapponese che apre una pagina in italiano è peggio della voce che manca. È la
regola 17 applicata: si sceglie per chi legge, non per chi scrive. Quando quelle
pagine avranno una versione per lingua, il link torna: basta togliere una riga.

Il riconoscimento passa da un **attributo** (`data-solo-it`), non dal testo. Il
testo è fatto per cambiare, ed è esattamente agganciandosi al testo che questo
difetto è nato.

### La prova, e il suo collaudo

`e2e/smoke-editoriale-lingue.mjs` sale da 50 a **70 verifiche**. Per ognuna delle
otto lingue legge le etichette **rese**, non il sorgente — il difetto nasceva
nella traduzione, quindi guardare l'HTML statico non l'avrebbe mai visto — e
pretende che non ce ne siano di ripetute e che nessun link punti a una pagina
solo italiana. ⚠️ **E c'è il blocco opposto sull'italiano**, perché le altre
sono tutte asserzioni negative: senza, la correzione sarebbe passata anche
cancellando i due link da tutte e nove le home.

**Collaudata rimettendo il difetto**: la prova diventa rossa su **tutte e nove**
le lingue, e il messaggio stampa le etichette lette — `Beta gratuita | Beta
gratuita` in italiano, cioè le parole di Marco.

⚠️ **Un difetto trovato scrivendo la prova, e vale la pena scriverlo.** La prima
asserzione cercava `data-solo-it` dentro `page.content()` ed è diventata rossa
**per il commento HTML che spiegava l'attributo**: `_landing.html` serve i suoi
commenti al pubblico. È la trappola del 27/7 — «cercare la stringa nel sorgente
pesca il commento che spiega perché è stata tolta» — ripresentata identica. Ora
si legge l'attributo sul nodo, e il commento è di una riga: quello lungo lo
scaricavano nove home a ogni visita.

### Quello che NON è stato toccato, e va detto

`replaceAll` agisce su **tutto il documento**, non solo sulla barra: «Prezzi»
compare 4 volte in `_landing.html`, e la riga 241 dice «**Prezzi** onesti» —
che in italiano diventerebbe «Beta gratuita onesti». Misurato: **non è vivo**,
perché quella sezione in produzione è sostituita dai blocchi del pannello. È
una mina come la voce 76, non un difetto di oggi, e sistemarla dentro questa
correzione avrebbe voluto dire cambiare il meccanismo di traduzione mentre si
chiude una segnalazione. Resta scritta qui.

---

## ✅ 5 AGOSTO — Google e GitHub entrano, e collegano l'account che hai già

<!-- changelog: si · 2026-08-05 -->

Marco ha acceso le chiavi OAuth su Vercel. Misurato subito dopo:
`/api/auth/providers` in produzione espone `credentials`, **`github`** e
**`google`**. Da quel momento il login sociale c'è.

E da quel momento c'era anche un difetto, che Marco ha trovato in un minuto.

### Il difetto: la password giusta dichiarata sbagliata

Entrando con Google su un'email già registrata con password si finiva su
`/sign-in?error=OAuthAccountNotLinked` con scritto **«Email o password non
validi»**. La riga era `{!!error && <AuthError>{t("auth.error.invalid")}</…>}`:
**qualunque** codice diventava quel messaggio. Chi lo leggeva riprovava la
password, che era giusta, all'infinito.

### La domanda che decideva tutto, e Marco ha chiesto di non darla per buona

**Auth.js collega da solo l'account OAuth all'utente della sessione?** Se sì, il
lavoro era due pulsanti; se no, serviva un callback scritto a mano su un percorso
di autenticazione — cioè la cosa che si sbaglia.

Misurato eseguendo `handleLoginOrRegister`, **la funzione vera di `@auth/core`**,
con un adapter in memoria e un JWT vero: nessun database toccato, nessun segreto
OAuth, nessuna fixture da ripulire.

| Scenario | `accounts` prima | `accounts` dopo |
|---|---|---|
| Sessione attiva, provider mai collegato | (vuota) | `google/…` → **stesso utente**, nessun secondo utente |
| Dopo il logout, accesso Google | — | stesso `userId` |
| **Senza** sessione, email già nota | (vuota) | **(vuota)** — `OAuthAccountNotLinked` |
| Account già di **un altro** utente | `→ utente-B` | `→ utente-B`, **invariato** |
| Cookie con firma sbagliata | (vuota) | **(vuota)** |

**14 affermazioni su 14.** Il cookie arriva davvero al callback: `sameSite:
"lax"`, non sovrascritto.

⚠️ **Conseguenza: NIENTE callback `signIn` scritto a mano, NIENTE transazioni.**
I requisiti di sicurezza che Marco aveva elencato — collegare solo con sessione
autenticata, rifiutare un account di un altro, reggere la concorrenza, rifiutare
un cookie non valido — sono già soddisfatti dalla libreria e dalla chiave
primaria composta dello schema. Scriverli avrebbe duplicato una garanzia
esistente sul percorso dove ogni riga in più è una riga che può sbagliare.
`allowDangerousEmailAccountLinking` resta **spento**.

### E un secondo difetto, trovato misurando invece che ragionando

Marco: «misura dove finisce l'utente». Con una **sessione attiva**:

| | prima | dopo |
|---|---|---|
| `?error=OAuthAccountNotLinked` | **307 → `/`** | 307 → `/account?erroreCollegamento=…` |
| `?error=OAuthCallbackError` | **307 → `/`** | 307 → `/account?erroreCollegamento=…` |
| `?error=AccessDenied` | **307 → `/`** | 307 → `/account?erroreCollegamento=…` |

Chi premeva «Collega» e incontrava un intoppo **atterrava sulla homepage senza
una parola**. La causa: `sign-in/page.tsx` faceva `if (session) redirect("/")`
senza guardare l'errore. Corretta **una condizione**, non `pages.error` — che
vale per tutta l'autenticazione: senza sessione il login normale resta identico
(200 col riquadro), verificato prima e dopo.

### ⚠️ Tre limiti dichiarati, perché non li scopra qualcun altro

- **La concorrenza è verificata a metà.** La chiave primaria garantisce
  l'**integrità** — letta nella DDL. L'**esperienza** della collisione no:
  servirebbero due `linkAccount` in corsa contro un Postgres vero, e non esiste
  un database di prova isolato. È nella lista «serve Marco».
- **Il test sulla forma della risposta legge il SORGENTE**, non una risposta HTTP
  viva: è una rete contro la regressione di scrittura, non una misura sulla
  produzione.
- **Il giro vero con Google non è stato eseguito**: richiede una sessione reale.

### E la metà che manca, per scelta

Si **collega** e non si **scollega**. Non è una dimenticanza: scollegare può
chiudere fuori di casa chi resta senza altri metodi, e il lavoro vero è il
**divieto di togliere l'ultimo**. È la **voce 57**, aperta oggi.

**Verifica**: `npm run check` uscita 0, zero FAIL su 22 script · da 1962 a
**1972 test** · disabilitazioni ESLint **46/46**, tetto mai alzato · CI verde su
tutti e cinque i job · PR #17 unita.

---

## ✅ 5 AGOSTO — Premi e Impostazioni sotto l'avatar, e il budget che ha detto di no

<!-- changelog: si · 2026-08-05 -->

Marco: «ora fai la voce 51 e 52». Fatte, ma **non come le avevo scritte in
roadmap**: il budget ha bocciato la prima versione, e la correzione vale più
delle due voci.

### Che cosa è cambiato per chi usa Immaginia

«Premi» e «Impostazioni» escono dalla barra laterale ed entrano nel menu sotto
l'avatar, accanto ad Analytics. Il criterio è quello già applicato il 3/8:
**la barra serve a CREARE, quel menu serve alle cose TUE.** Sono
**collegamenti veri** (`asChild` + `<Link>`), non voci che navigano con
`window.location.href`: si aprono in una scheda nuova, il tasto centrale
funziona, un lettore di schermo le annuncia come collegamenti.

Nessuna chiave di traduzione nuova: `dash.nav.settings` e `premi.title`
esistevano già. Spostare una voce non deve costare trentadue dizionari.

### ⚠️ Il budget ha detto di no, e il tetto NON è stato alzato

La prima versione metteva le due voci in un file nuovo. Misura:
**423.695 su 423.500** — **195 byte oltre**, build rossa.

Due ipotesi, una sbagliata e una giusta, **tutte e due misurate invece che
discusse**:

- **Sbagliata**: «il costo è il confine di modulo del file nuovo». Unendo tutto
  al modulo che già esisteva il numero è rimasto **identico al byte**: 423.695.
- **Giusta**: il costo è **l'icona `Gift`**, 335 byte, che entra in un chunk
  condiviso che l'editor scarica pur non mostrando mai la Dashboard. `Settings`
  no: era già nel grafo (155 icone lucide lo sono).

La strada facile era alzare il tetto per la quarta volta in quattro giorni.
Marco l'aveva vietata il 4/8 — «non aumentare nuovamente il budget, recupera
prima un margine sostenibile» — e la regola della release 40 dice che
**una funzione paga il suo posto**. Quindi è stato pagato: estratte le **29
chiavi di `support.*`** da `en.ts` (`en-support.ts`, sul modello di `en-video.ts`
del 4/8, cioè un pezzo della **voce 32**).

**Il margine è SALITO da 140 a 1.042 byte**: 422.458 su 423.500. Il tetto resta
dov'è — non alzato, e non abbassato subito, perché «recupera prima un margine
sostenibile» vuol dire tenerlo, non ribruciarlo il minuto dopo.

### ⚠️ E un controllo nuovo, perché questa estrazione si farà altre 25 volte

L'estrazione ha **un solo modo di rompersi, ed è silenzioso**: se una superficie
usa una chiave estratta senza importarne il modulo, `t()` non la trova e mostra
**la chiave grezza** — `support.title` invece di «Assistenza». Nessun errore,
nessun rosso: testo sbagliato sullo schermo di qualcuno.

Non c'era nessun controllo. Adesso sì, in `check-quality-budgets.mjs`: per ogni
`src/lib/i18n/en-*.ts`, chi usa le sue chiavi deve registrarne il modulo.

⚠️ **La prima stesura del controllo era sbagliata, e l'ha detto lei stessa.**
Pretendeva che *ogni* file registrasse, e accusava quattro file dello Studio
Video importati **solo** da `app/video/page.tsx`, cioè da chi registra già: un
rosso che manda a correggere codice giusto è il difetto peggiore di un gate —
non protegge niente e intanto insegna a ignorarlo. La regola vera è che **la
registrazione è transitiva**, e adesso si calcola a punto fisso sul grafo degli
import. **Collaudato**: togliendo la registrazione da `report-dialog.tsx` il
controllo diventa rosso e **nomina quel file**; rimettendola torna verde.

### Prove

`tsc` pulito · `lint` pulito · **budget verde senza alzare il tetto** ·
`test-analytics-mie` **22/22** (con le quattro verifiche nuove: a menu chiuso le
due voci non compaiono da nessuna parte, a menu aperto sono `<a href>` verso
`/premi` e `/account`) · `test-mobile-recovery` **205/205** ·
`test-support-collaboration` **11/11**.

⚠️ **Una riga di `test-mobile-recovery` è stata cambiata, e va detto perché**:
l'ordine atteso del gruppo in fondo alla barra desktop era scritto a mano e
conteneva `/premi` e `/account`. Descriveva ieri. Che le due voci siano davvero
**uscite di lì** e **arrivate nel menu** non lo misura più quell'elenco: lo
misura `test-analytics-mie` sul DOM, nelle due direzioni.

---

## ✅ 5 AGOSTO — la prova della barra rapida misurava l'animazione, non l'esito

<!-- changelog: no · correzione di una prova instabile: niente che l'utente possa vedere -->

Il job `browser (smoke)` della **PR #11** è caduto su `e2e/test-card-actions.mjs`
**senza nessun difetto del prodotto**. La barra delle azioni rapide si stava
mostrando correttamente; la CI, su un runner carico, ha misurato
`opacity 0.966996` e ha scritto rosso.

La barra ha `transition-opacity duration-150`. Il test dava il focus col Tab e
leggeva `getComputedStyle(...).opacity` **nell'istante successivo**, pretendendo
esattamente `"1"`. Ma `.focus()` fa PARTIRE l'animazione, non la conclude:
quella lettura misura un fotogramma, e sotto carico il fotogramma è quello
sbagliato. Non era una soglia da allentare — era una misura presa nel momento
sbagliato.

- L'opacità ora si **attende** (`page.waitForFunction`). L'invariante resta
  **stretta**: esattamente `"0"` o `"1"`, mai una soglia. A transizione finita
  `getComputedStyle` non restituisce nient'altro, e un `> 0.9` direbbe soltanto
  «abbastanza visibile» — che non è la domanda a cui la prova deve rispondere.
- Quando il valore non arriva si legge quello **davvero misurato**: un rosso
  vero dice quanto è mancato, invece di un `TimeoutError` nudo.
- **Un controllo in più (22 invece di 21)**, ed è il punto meno ovvio: prima di
  provare la tastiera si aspetta che la barra sia tornata **a 0**. Senza,
  l'attesa poteva vedere un `"1"` ancora merito del mouse che stava uscendo —
  cioè restare verde anche cancellando `group-focus-within` dal componente. È
  la «verifica che passa per il motivo sbagliato», ancora una volta.

**Verifica.** `tsc` pulito · build con `NEXT_PUBLIC_E2E=true` ok ·
**card-actions 22/22** su server di produzione · **tre esecuzioni concorrenti**
(la macchina in contesa, che è la condizione che ha rotto la CI) tutte 22/22 ·
controprova in laboratorio: rallentando la transizione a 3s la lettura vecchia
misura `0` e sarebbe fallita, la nuova legge `1`; disattivando `focus-within`
il controllo torna rosso. La prova fallisce quando deve.

---

## ✅ 4 AGOSTO — i lavori 1, 2 e 3: due chiusi, il terzo misurato e riaperto

<!-- changelog: si · 2026-08-04 -->

Marco: «procedi con i lavori 1, 2 e 3 fino al completamento». Erano il
changelog (voce **34**), la copertina dell'articolo (voce **24**) e spezzare il
dizionario (voce **32**). I primi due sono chiusi; il terzo **no**, e la cosa
utile è il numero che dice perché.

### 1 · Il changelog ospita le consegne senza numero — CHIUSA

Il campo `version` è diventato **facoltativo**: una consegna senza numero si
presenta come «Consegna del <data>» invece di ricevere un numero inventato, che
sarebbe stato un dato falso messo lì per far tornare un'impaginazione. Le due
che mancavano sono state scritte.

⚠️ **La causa, non l'istanza.** Il vecchio controllo guardava `changelog
.includes(version)`: una consegna senza numero non cambia la versione, quindi era
invisibile **per costruzione**. Adesso quattro controlli derivano le consegne
dalle **sezioni datate di questo file** — che si scrivono per forza, perché è lì
che si racconta il lavoro — e pretendono che ognuna porti un marcatore:
`<!-- changelog: si · data -->` oppure `no` col motivo. Un «sì» senza la voce
corrispondente è rosso. Collaudati uno per uno facendoli fallire.

### 2 · La copertina dell'articolo — CHIUSA

Campo `copertina` con `alt` **obbligatorio**; tre superfici da un dato solo;
indirizzi ristretti ai nostri host; `og-image` che compone **1200×630**.
5 prove unitarie e 11 in browser, su una pagina di anteprima che rende **lo
stesso componente** delle pagine vere.

⚠️ **Due difetti trovati dalla prova in browser, non dal tipo.** La prima
versione della rotta compilava, passava lint, e rispondeva **niente** — stato
000, zero byte. Satori pretende un URL **assoluto** (un percorso interno faceva
fallire il disegno), e `new ImageResponse()` non disegna dentro il `try`:
prepara uno stream, quindi l'errore cadeva **fuori** dal `catch` e la
connessione moriva a metà. Per un crawler è peggio di un'immagine brutta.

⚠️ **E il budget delle disabilitazioni ESLint ha fermato la consegna**: 49 su 46.
Non è stato alzato — `next/image` al posto di `<img>` e `backgroundImage` al
posto dell'`<img>` di Satori lo riportano a **46/46 esatti**, e la rotta produce
lo stesso identico file (592.409 byte, verificato).

### 3 · Spezzare `en.ts` — ⛔ PROVATA, NON FUNZIONA COSÌ

Due strade misurate, tutte e due negative, e il dettaglio è nella voce 32. In
breve: la premessa è vera (il chunk con `en.ts` è **101 KB** ed è fra i 23
dell'editor), ma spostare 138 chiavi in un modulo importato dalla sua superficie
dà **+185 byte invece di −7.000**, perché **webpack rimette il modulo nello
stesso chunk condiviso** — verificato cercando le stringhe nei file costruiti.
L'unica strada che resta è `import()` dinamico, che però reintroduce ciò per cui
`en` è sincrono: un istante di **chiavi grezze** sullo schermo. Chi riprende
parta da quel problema, non dalla divisione. Tutto ripristinato, budget verde,
tetto non alzato.

---

## ✅ 4 AGOSTO — audit integrale: l'ordine scritto ieri mentiva in quattro punti

<!-- changelog: no · rilettura e riordino: nessuna funzione che si veda -->

Marco: «rileggi attentamente tutto, fai un'analisi approfondita; poi verifica
che tutto funzioni; poi ordina tutto e aggiorna tutte le roadmap». Nessuna
funzione nuova: **la versione non cambia**, come per l'audit del 2 agosto.

### Che cosa è stato verificato, e su che cosa

⚠️ **Ogni verde qui sotto è un'affermazione su QUESTA macchina**, non su un
commit: sono girate sul clone locale, che in questo momento contiene anche del
lavoro non committato di un'altra sessione.

| | Esito |
|---|---|
| `npx tsc --noEmit` | ✅ **pulito**, uscita 0, zero righe di output |
| I 21 gate di `npm run check` | ✅ **20 verdi**. Il ventunesimo, `test:env`, è **rosso** — ma non per colpa di `main`: `STRIPE_PRICE_ID_ULTRA` è letta da `src/features/subscriptions/piani.ts`, che **non è committato** (è il lavoro sui tre livelli di abbonamento fermo sul clone), e non è dichiarata in `.env.example`. Poiché `check` incatena i gate con `&&`, quel rosso ne aveva fermati **dodici** che non erano mai girati: li ho lanciati uno per uno, e sono tutti verdi |
| `npm run staging` | ✅ **tutte e 14 le suite del browser verdi**, `ESITO_STAGING=0` letto dal log — non l'esito dell'involucro |
| Produzione | ✅ **sana**: `/api/health` risponde `ok`, serve la revisione `614f002` (cioè l'ultimo commit di `main`: il deploy è allineato), database a 99 ms, impronta `f00e0e51` — **la stessa che `LANCIO.md` chiede a Marco di confrontare**, quindi quell'istruzione è ancora valida |
| CI su `main` | ✅ verde sull'ultimo commit, letta da `gh run list` |

### Le sei cose trovate

**1 · L'ordine di priorità, nato ieri, mentiva in quattro punti.** Dava per
aperta la voce **31** (Google Analytics), consegnata ieri sera; non conteneva
affatto la voce **32**, benché la sezione di GA scriva che sta «in cima allo
scaglione 3» e benché sia nella coda canonica; saltava la posizione **4**; e
diceva «diciassette voci aperte» quando erano quattordici. ⚠️ **La causa è la
stessa della voce 0a, un anello più in là**: l'ordine era la **quarta** coda, e
l'unica non sorvegliata — nata lo stesso giorno in cui si chiudeva il buco sulle
altre tre, e dentro lo stesso commit. Un elenco scritto a mano sopra tre elenchi
controllati deriva **più in fretta** di quelli che sorveglia, perché chi chiude
una voce tocca la tabella e non pensa all'indice. Chiuso con quattro controlli
nuovi, non con una correzione a mano.

**2 · Il changelog pubblico non aggancia le consegne senza numero di release.**
Si ferma alla 103 e non nomina né Google Analytics né «Analytics sotto
l'avatar». È la **voce 0d, dichiarata chiusa ieri e tornata lo stesso giorno**:
la 0d aveva rimesso a mano le due funzioni che mancavano, ma la causa è che il
gate verifica soltanto `changelog.includes(version)` — e una consegna senza
numero **non cambia la versione**, quindi è invisibile per costruzione. Aperta
come **voce 34**.

**3 · Tre righe di `/immaginia-vs-canva` promettono un ritmo che non c'è.**
«Decine, e ne nascono ogni giorno»: i modelli sono **10** e l'ultimo è del **17
luglio**. Aperta come **voce 33**, ed è la prima di tutta la coda perché è la più
piccola e la più visibile.

**4 · La voce «Creators» descriveva un pericolo già disinnescato.** Diceva che
la sezione live promette «compensi reali»; la sezione è stata riscritta il 3/8 —
dallo stesso commit che ha scritto l'ordine — e oggi dice «nessun compenso
oggi». Verificato sulla pagina vera con `curl`, non nel sorgente. La decisione di
spesa resta; l'urgenza no.

**5 · La issue #3 è già stata consegnata, e nessuno l'ha chiusa.** Chiede MCP
remoto con OAuth e i due scopes: le release 97-98 hanno consegnato esattamente
quello. Non è una decisione, è una chiusura.

> ⚠️ **QUESTO PUNTO ERA SBAGLIATO, e resta scritto perché l'errore insegna più
> della correzione.** Il 7/8, prima di chiudere la issue su richiesta di Marco,
> i nove criteri di accettazione sono stati rimisurati **uno per uno**:
> **quattro non sono soddisfatti** — lo scope `assets:write` (zero occorrenze),
> `immaginia_duplicate_project` (non esiste con nessun nome), `idempotencyKey`
> (zero: è l'unica difesa contro un assistente che riprova e crea tre progetti
> identici) e il registro delle scritture (nessuna traccia in `mcp.ts`).
>
> **Come nasce un errore così**: chi scrisse questo punto controllò le due cose
> più visibili — gli endpoint OAuth e gli scope, che ci sono davvero — e
> concluse per il resto. Una verifica parziale raccontata come completa. Poi la
> frase è stata copiata in `LANCIO.md`, dove è diventata un compito per Marco,
> e da lì è tornata indietro come istruzione. **Marco il 7/8: lasciarla
> aperta.**

**6 · `LANCIO.md` prometteva di contenere tutte le azioni di Marco, e ne ometteva
tre.** Dice «se una cosa non è in questa pagina, è già fatta o la faccio io. Non
serve leggere altro» — e non nominava i minuti di CI (che costano soldi ogni
giorno), il programma Creators, né i rami e le issue aperti. ⚠️ Il difetto non è
l'omissione: è la **frase che invita a non leggere altro**, che trasforma
un'omissione in un'istruzione a non cercare. Corretto il 4/8.

### ⚠️ E il push ha fatto rosso `main`, per una prova che passava per fortuna

Il commit dell'audit ha fatto **fallire `smoke-barcode-artistico`** — 36/37, due
volte di fila. Non c'entrava con quello che avevo toccato (sei file, quattro dei
quali documenti), e in locale la stessa suite passava **40/40 tre volte su tre**.

**La causa, riprodotta e non supposta.** Al passo 10 la prova **seleziona
apposta** un barcode, per verificare che il pulsante diventi «Aggiorna». Poi non
deselezionava mai. Al passo 15 premeva **lo stesso pulsante** aspettandosi un
**secondo** barcode — ma con una selezione viva quel pulsante *aggiorna quello
che c'è* invece di aggiungerne uno: `onClick` è identico, ed è `inModifica`
(cioè l'oggetto attivo) a decidere cosa fa. I barcode restavano uno e la
`waitForFunction` scadeva dopo venticinque secondi **senza dire perché**.

⚠️ **Il prodotto non c'entra**: «se ne hai uno selezionato, il pulsante lo
aggiorna» è il comportamento voluto. Era la prova a dare per scontato uno stato
che si era creata da sola. In locale qualcosa fra il passo 10 e il 15 perdeva la
selezione, in CI no: **passava per fortuna**, ed è la stessa famiglia della
«verifica che passa per il motivo sbagliato» — con l'aggravante che qui il motivo
sbagliato era il caso.

**Come è stata chiusa**: si deseleziona esplicitamente prima di premere, e si
**aspetta che la selezione sia davvero caduta** invece di sperarlo. ⚠️ L'attesa
guarda `getActiveObject()`, **non** il testo del pulsante: l'etichetta è tradotta
in 32 lingue, e agganciare un'attesa a una parola tradotta è la trappola già
pagata il 27/7. Il timeout muto è diventato un messaggio che dice quanti barcode
ci sono e se la selezione è viva — «selezione attiva: sì» è la firma esatta di
questo difetto.

**Collaudo**: rimettendo la selezione al posto della deselezione la suite torna a
fare **36/37**, cioè *identico* al rosso della CI. La causa è quella. ⚠️ Il testo
del messaggio nuovo, invece, **non sono riuscito a esercitarlo**: nei due
tentativi di forzare lo stato la prova si ferma prima di arrivarci. Per questo le
due letture che lo compongono stanno in un `try` loro — un errore lì
seppellirebbe quello vero.

**Nota sull'instabilità, che non era nuova**: la stessa suite era già caduta e
recuperata dal secondo tentativo nella corsa `30834320121` del 3/8, chiusa
**verde**. Il meccanismo di ripetizione l'aveva nascosta una volta.

### E una cosa che non è un difetto, ma va detta

Sul clone c'è **lavoro non committato di un'altra sessione**: i tre livelli di
abbonamento (`piani.ts` + 16 prove, più tre file modificati), fermi dal 3/8 alle
16:56. È la richiesta di Marco «la struttura sia fatta totalmente», ed è fatto
bene — livello e stato del pagamento tenuti come **due assi separati**, così un
Ultra che non paga resta Ultra invece di retrocedere. **Non l'ho toccato**: non è
mio. Ma va detto che com'è renderebbe `main` rosso per una riga sola
(`STRIPE_PRICE_ID_ULTRA` non dichiarata in `.env.example`).

---

## 🔴 3 AGOSTO — i 2.000 minuti di CI finiti in tre giorni

<!-- changelog: no · spesa e organizzazione interna, niente che l'utente possa usare -->

Marco ha ricevuto da GitHub: **2.028 minuti usati su 2.000 inclusi**. Da adesso
ogni corsa **si paga**, a meno di un budget a 0 $ che però spegne la CI.

### L'aritmetica, che è tutta la spiegazione

Il repository è **privato**, e i minuti si pagano solo lì. Una corsa costa
**31 minuti** — non 9: i cinque job si sommano, non si sovrappongono, e la
fatturazione guarda la somma.

| | |
|---|---|
| corse dal 1° agosto | **59** (14 il giorno 1, 22 il 2, 23 il 3) |
| costo per corsa | 31 min |
| totale | ≈ **1.830 min**, più le cancellate che pagano il già girato |

### ⚠️ Il primo errore: la parallelizzazione del 30/7 diceva il falso

`quality.yml` scriveva, di suo pugno: «**Stessi minuti fatturati**, un terzo del
tempo d'attesa». Non era vero. Le *suite* sono le stesse; la **preparazione**
si è moltiplicata per quattro. Misurato su una corsa vera, ogni job del browser
spendeva `npm ci` 30 s + **build 163 s** + playwright 24 s prima di provare
due-tre minuti: **quasi undici minuti di build duplicato a ogni push**.

E la ragione scritta per non passarsi `.next` — «una cartella da centinaia di
megabyte» — era **un numero mai preso**: `.next` sta a 1,5 GB, ma 1,4 sono
`.next/cache`, che a `next start` non serve. Da passare ce n'erano **63 MB**.

Sotto c'è una regola generale: **un argomento sul tempo d'attesa non risponde a
una domanda sui costi.** Il compromesso del 30/7 era ragionevole quando si
pagava in attesa; nessuno si è accorto che si pagava in soldi.

### ⚠️ Il secondo errore: nessuno guardava il contatore

Non c'era nessun controllo sul consumo, e per tre giorni la spesa è cresciuta
senza che niente la nominasse. **Esiste già una issue per questo, la #5 —
«Monitoring: daily repository, CI and roadmap watch»** — aperta il 31 luglio e
mai eseguita. È la seconda volta oggi che quella issue avrebbe evitato un
danno: la prima era il ramo rosso rimasto dodici ore in produzione.

### Cosa ho fatto: il build una volta sola

`static-checks` un build lo faceva già (dentro `test:warnings`, e i budget ne
leggono i manifesti) e lo **buttava via**. Adesso lo carica come artefatto —
63 MB, `retention-days: 1` perché anche lo spazio si paga — e i quattro job del
browser lo scaricano invece di rifarlo.

**Da 31 a 25 minuti a corsa, −19%** — misurato sulla corsa `fb89221`, non stimato: avevo previsto ~22 (−30%) e lo scaricamento dell'artefatto costa circa un minuto a job, più di quanto avessi supposto. Il prezzo: i job del browser vanno in
fila dopo i controlli statici, quindi l'attesa passa da ~9 a ~12 minuti. È il
contrario del compromesso del 30/7, ed è giusto che lo sia.

### ⛔ E non basta, e va detto invece di far finta

| a 31 min/corsa | a **25** min/corsa (misurato) |
|---|---|
| **2 push al giorno** stanno nei 2.000 | **2,7 push al giorno** |

Ne facciamo **venti**. L'ottimizzazione riduce il danno di un terzo; il divario
è di un ordine di grandezza. Nessuna riscrittura del workflow lo chiude: la
scelta è di Marco, ed è nella tabella «Non miei».


### 3/8 (sera) — le corse su commit di sola documentazione si saltano

Marco ha deciso di **pagare l'eccedenza** dei minuti nel breve periodo, con un
budget a 30 $. Il che rende la riduzione dei consumi un lavoro con un prezzo
scritto sopra, non un'igiene astratta.

**Che cosa cambia.** `static-checks` gira **sempre** — e non è prudenza:
`roadmap-consistency` legge ROADMAP.md, CONTINUA.md e `docs/STATO.html`, quindi
un commit di sola documentazione può romperlo davvero, ed è successo oggi. Sono
le **quattro suite del browser** a non avere niente da dire su un file di testo,
e sono loro **sedici dei ventitré minuti**.

Un passo in cima al job chiede a GitHub quali file sono cambiati e mette il
verdetto in un output; i job del browser hanno un `if` su quello.

⚠️ **Nel dubbio si prova tutto.** Ramo nuovo, cronologia riscritta, API muta →
la risposta è «codice». Sbagliare per eccesso costa minuti; sbagliare per
difetto manda in produzione roba non provata. E `.github/**` conta come codice:
un cambio al workflow va provato, compreso questo.

**Quanto vale.** Dal 1° agosto, 7 commit su 54 toccavano solo `.md`/`.html`:
sarebbero stati 7 × 16 = **112 minuti**, cioè il 5% del piano mensile, spesi per
provare un browser contro del testo.

### ⚠️ E la parte che non è codice: le corse sono troppe perché le faccio io

Ventuno al giorno. La metà sono mie, e diverse erano correzioni di documenti
spinte una per una. **Il risparmio più grande non è nel workflow: è smettere di
spingere a ogni riga.** Accorpare i commit e usare `[skip ci]` sui documenti —
come già fatto due volte oggi — vale più di ogni ottimizzazione fatta finora:
a dieci corse al giorno il conto passa da 76 a 29 dollari al mese.

---

## ✅ 3 AGOSTO — Google Analytics, dietro il consenso e con un interruttore

<!-- changelog: si · 2026-08-03 -->

Chiesto da Marco tre volte, e alla terza me l'ha fatto notare: **non era
installato.** L'avevo costruito e lasciato fermo sul clone spiegando un budget.
La risposta alla domanda «l'hai installato?» era **no**, e andava detta in una
riga invece che in tre paragrafi.

### Che cosa c'è adesso

| | |
|---|---|
| **`/admin` → Sistema → Google Analytics** | il campo per l'identificativo. **Vuoto = misurazione spenta** |
| **Dietro il consenso** | senza un sì lo script **non viene richiesto**. Non «caricato e poi spento» |
| **Solo sul dominio vero** | staging, anteprime e `localhost` non misurano mai |
| **CSP** | aperta a `googletagmanager.com`, o il tag non partiva affatto |
| **Privacy** | riscritta in italiano e inglese |

### ⚠️ La privacy dichiarava il falso — e sarebbe diventato vero installando GA

Diceva: «Usiamo solo cookie tecnici. **Non usiamo cookie pubblicitari o di
profilazione di terze parti**». Installare Google Analytics senza toccarla
avrebbe messo una **dichiarazione falsa su una pagina legale online**. È la
cosa più importante di tutta questa consegna, e non c'entra col codice.

### La forma, che non è quella della guida di Google

Google dice «incollalo nel `<head>` di ogni pagina». Qui no: il progetto aveva
già deciso il contrario per il pixel Meta, e per iscritto. GA passa dallo stesso
interruttore. **Lo strumento lo voleva Marco; la forma era mia responsabilità.**

### ⚠️ E il budget: undici build, sei strade, un tetto alzato

Il tetto sul peso dell'editor aveva **undici byte** di margine. GA ne costa
**765**. Le sei strade provate, tutte misurate:

| | |
|---|---|
| tutto nel client | +1.748 |
| solo GA con `next/dynamic` | **peggio**: l'involucro costa più del contenuto |
| intero banner con `next/dynamic` | **molto peggio**, +6 KB di macchineria |
| iniezione a mano invece dei `<Script>` | invariato |
| host deciso sul server | −776 |
| `idGa` fuori dal pacchetto client | −18, era già tree-shaken |
| GA in un layout di `(marketing)` | **peggio**, +1.622 — un layout nuovo ribilancia i chunk condivisi **senza che una riga entri nell'editor**, verificato |

**Il costo è la funzione, non come è scritta.** Quindi il tetto è stato alzato
di 800 byte, per la **terza** volta in tre giorni — e il commento del budget lo
vietava. La contraddizione è scritta lì dentro invece di essere nascosta dietro
un numero cambiato: la causa è nuova (una funzione chiesta tre volte) e il
debito che la ripaga è ora la **voce 32**, in cima allo scaglione 3.


### ⚠️ E la prova del telefono ha preso il pulsante «Salva»

`smoke-admin-mobile` boccia ogni comando più basso di **44px**: sotto quella
soglia il dito sbaglia bersaglio. Il pulsante del pannello nuovo veniva
**43,x** — con `py-2.5` e testo da 15px — e la prova l'ha fermato in CI, non a
occhio. Aggiunto `min-h-[44px]`.

È la seconda volta oggi che un gate scritto per un difetto vecchio prende una
consegna nuova (la prima era il riconoscitore della tabella, sulla voce 31): è
esattamente il lavoro che devono fare, e va contato come tale invece che come
un intoppo.

---

## ✅ 3 AGOSTO — Analytics sotto l'avatar, e i due cataloghi che nessuno allineava

<!-- changelog: si · 2026-08-03 -->

Punti **3** e **4** dell'ordine di priorità, chiusi. Senza numero di release:
l'altra sessione sta lavorando e prendere un numero lega dieci superfici.

### Analytics esce dalla barra laterale (voce 23)

Chiesta da Marco il 2/8. Il ragionamento è quello che il 26/7 aveva già portato
lì «La tua attività»: **la barra laterale è per creare, il menu dell'avatar è
per le cose tue**. I numeri dei tuoi lavori sono le seconde.

#### ⚠️ Il confine era la prova, e sono state due cose insieme

La roadmap lo diceva: `test-analytics-mie` verificava che Analytics fosse «un
collegamento vero e non una scritta con PRESTO» contando `a[href="/analytics"]`,
e quel selettore sarebbe sparito per **due motivi indipendenti** — chi ne
aggiusta uno solo resta rosso.

1. **Le voci di quel menu non erano collegamenti**: navigavano con
   `window.location.href`. Risolto rendendo la voce un `<Link>` vero con
   `asChild`, che è anche un miglioramento in sé — si apre in una scheda nuova,
   il tasto centrale funziona, e un lettore di schermo la annuncia per quello
   che è. *Un test che diventa rosso mentre il prodotto migliora è un test da
   capire, non da aggirare.*
2. **`UserButton` non si disegna senza sessione**, e l'anteprima su cui gira la
   prova non ne ha una. Risolto simulando `/api/auth/session`, come già fanno
   una quarantina di suite.

E la prova adesso verifica **anche il contrario**: che a menu chiuso non ci sia
nessun `a[href="/analytics"]` in pagina. Senza, la voce poteva restare in tutti
e due i posti e il test sarebbe stato verde lo stesso — misurando l'esistenza
invece dello spostamento.

⚠️ La prima stesura cercava `aside a[href="/analytics"]`. La barra **è** un
`<aside>`, quindi avrebbe funzionato — e sarebbe stata verde anche il giorno in
cui qualcuno cambia quel tag, senza che nulla si fosse spostato. Un'asserzione
che dipende dal nome di un elemento misura l'impaginazione.

#### ⚠️ La «decisione» che era una decisione non misurata

La prima consegna metteva la voce dentro `UserButton` e dichiarava, con tanto di
motivazione scritta, la scelta di lasciarla comparire **anche nella testata
dell'editor**: «lì il menu mostra già le cose tue, nasconderla costerebbe una
prop attraverso quattro punti di montaggio».

**Il budget l'ha bocciata: 1.694.191 byte su 1.694.000.** Centonovantuno byte di
troppo nel pacchetto iniziale dell'editor, per un'icona che nell'editor non
serve a niente.

Il difetto non era il peso — era **aver chiamato «decisione» una cosa di cui non
avevo misurato il costo**. Detta com'era scritta sembrava una scelta di prodotto
fra due opzioni equivalenti; una delle due sforava un tetto bloccante, e questo
non compariva da nessuna parte nel ragionamento.

La regola esisteva già, ed è la stessa del Brand Kit (rel. 40): sforò di 115
byte e fu risolta spedendo i soli colori invece del kit intero — **una funzione
paga il suo posto, non fa alzare il tetto**. Qui il rimedio è simmetrico: la
voce vive in `(dashboard)/user-menu-analytics.tsx` e arriva a `UserButton` come
prop `voceExtra`, quindi la montano **solo le due testate della Dashboard** e
l'editor non importa più niente. Costo per l'editor: zero.

### I due cataloghi delle icone (voce 28)

Mancava il documento, non la macchina: c'era `COME-AGGIUNGERE-TEMPLATE.md` e
non l'equivalente per gli elementi, quindi la procedura viveva nei commenti di
un file da milletrecento righe. Adesso c'è
**`docs/COME-AGGIUNGERE-ELEMENTI.md`**, e comincia dicendo la cosa più utile:
**quasi sempre non c'è niente da aggiungere**, perché sopra le 48 icone in
vista fissa c'è una libreria dinamica da circa diecimila.

Ma il pezzo che conta è l'altro. Le icone in vista esistono in **due elenchi
scritti a mano** — `ICONS` in `shape-sidebar.tsx` e `CATALOGO` in
`mcp/icone-mcp.ts` — e nessuno li teneva allineati. Aggiungerne una da una parte
sola è il gesto naturale di chi non sa che l'altra esiste, e il difetto non ha
sintomi: il pannello mostra un'icona che l'assistente non sa creare, o viceversa.

Adesso un controllo li confronta. **Non per nome** — le chiavi MCP sono in
italiano perché le legge un modello linguistico — ma per **componente**, cioè
per quale disegno offrono. Oggi combaciano: 48 e 48. Collaudato togliendo
`pizza` dal catalogo MCP: 🔴 `fuori: FaPizzaSlice`.

Il documento dichiara anche ciò che il controllo **non** copre: `ICONS` e
`ICON_LABELS` sono accoppiati per **posizione**, e inserire in mezzo senza
inserire in tutti e due sposta ogni etichetta successiva di una. Nessun errore,
nessun test rosso, e ogni icona da lì in poi risponde al nome di quella prima.

---

## ✅ RELEASE 2026.08.03-103 — la pagina dei prezzi dice che non si può ancora comprare

Le cinque voci dello **scaglione 0** chiuse in blocco, su richiesta di Marco
(«prendile in blocco»). Sono i debiti di coerenza: non funzioni nuove, ma i
motivi per cui i difetti degli ultimi giorni sono passati.

### 0b · La costante che nessuno importava

`PIANI_A_PAGAMENTO_ATTIVI` nasce il 2/8 con sopra un commento che la dichiara
«ciò che impedisce alle pagine pubbliche di vendere un abbonamento che non si
può comprare», e che «quando i pagamenti si accendono si cambia **questa riga**,
non sei pagine». Il 3/8: **non la importava nessuno**. Era codice morto —
cambiarla non cambiava niente.

Conseguenza viva, verificata in produzione: `/prezzi` mostrava il piano Pro col
prezzo e un pulsante «Passa a Pro», e **in nessun punto della pagina** era
scritto che il pagamento non esiste. La frase «i piani a pagamento sono in
arrivo» stava soltanto su `/immaginia-vs-canva`, ed era prosa scritta a mano.

Adesso la riga è vera: la leggono tutte e due le pagine. Su `/prezzi` compaiono
un contrassegno «In arrivo — non ancora acquistabile», un avviso che dichiara
che oggi non si compra nulla, e il pulsante cambia parola. Il contrassegno della
promozione **sparisce** quando i piani non sono attivi: «restano N posti» su una
porta chiusa è un conto alla rovescia su niente.

⚠️ **Il gate ha preso me.** La prima stesura del commento che spiega tutto
questo citava la cifra del prezzo, e il controllo «il prezzo si scrive una volta
sola» l'ha bocciata — giustamente: un commento che invecchia è una bugia come le
altre.

### 0c · La sezione Creators ha una prova in browser

`e2e/smoke-creators.mjs`. Nove controlli, e la direzione che conta è quella
**negativa**: che non torni a promettere denaro. Una promessa di compenso su una
pagina pubblica non è un difetto di stile — chi la legge e scrive ha in mano un
impegno. Si verifica l'assenza di quattro formule («brief pagati», «compensi
reali», «pagamenti di prova», «compenso garantito»), l'assenza di qualunque
cifra in euro, e la presenza delle due frasi che dichiarano lo stato vero.

Il nono controllo misura il **contrasto calcolato** dell'ultimo paragrafo — non
la classe CSS, che può cambiare nome: 7,37:1 oggi, ed era 3,97 quando teneva il
ramo rosso. Collaudata rimettendo nel DOM le frasi vecchie e il colore vecchio:
**quattro asserzioni su sette diventano rosse**, e il contrasto torna a misurare
esattamente 3,97.

### 0d · Il changelog racconta due funzioni che erano uscite in silenzio

**Barcode artistico** e **transizioni video** sono state consegnate il 3 agosto
senza numero di release — scelta giusta sul momento, ma il changelog è la
superficie che le persone leggono: due funzioni che si vedono, uscite e mai
raccontate, per chi legge **non esistono**. Sono in questa release, con la data
vera del giorno in cui sono arrivate.

### 0e · Un ramo rosso è già in produzione, e adesso è scritto

Scritto nella **regola 6** di `CLAUDE.md`, cioè accanto alla riga che dice come
funziona il deploy — non in fondo a un elenco di trappole. La CI è un cancello
sul **ramo**, Vercel pubblica lo stesso: «main è rosso» non vuol dire «il
difetto aspetta», vuol dire **il difetto è online**. Con il corollario: due
commit di fila hanno dichiarato verde un ramo rosso, quindi l'esito si legge da
`gh run list`, non dal messaggio dell'ultimo commit.

Due controlli impediscono a queste righe di uscire da `CLAUDE.md` in silenzio.
⚠️ E il primo è nato rosso con la lezione scritta correttamente: cercava una
frase che in quel file **va a capo**. Una frase-chiave si sceglie corta e dentro
una riga sola, o il gate segue l'impaginazione invece del contenuto.

### 0f · La voce 25 raccontava il passato

Diceva «quattro URL» e «le sezioni `gratis` e `how` restano in italiano»: dalla
release 100 le home sono **nove** e quel difetto è corretto. Riscritta in tutte
e tre le code su ciò che resta vero — `page_content` non ha una dimensione
lingua, quindi i testi del pannello sono condivisi fra tutte e nove le home. La
voce è **cresciuta**: prima quattro superfici a divergere, adesso nove.

---

## ✅ 3 AGOSTO — l'elenco che sorvegliava tutti, e che non sorvegliava nessuno

<!-- changelog: no · controlli interni sulle code -->

Voce **0a**, chiesta da Marco. È la più importante delle sei del suo scaglione
perché chiude una **categoria** di difetti, non un caso.

### Il difetto

`CODA_CANONICA` sorvegliava le due code derivate — `docs/STATO.html` e la
roadmap pubblica — ma **nessuno sorvegliava lei**. Quindi una voce scritta nella
tabella di ROADMAP.md e non aggiunta all'elenco era **invisibile**: il 3/8 è
successo alla voce 30, con questo controllo a **483/483 verde** mentre la coda
perdeva un pezzo.

Non era un difetto del controllo: era la sua **forma**. Verificava le voci del
proprio elenco, e un elenco non può accorgersi di ciò che non contiene.

### Perché la rel. 73 non era bastata

La release 73 aveva già fatto questo ragionamento un anello più in là: prima
ogni coda derivava per conto suo, e la cura fu farle derivare **tutte da qui**.
Ma «qui» si scriveva a mano — quindi il punto di dimenticanza si era **spostato
di un passo, non chiuso**. Sopra ogni elenco scritto a mano ne serve un altro,
finché uno non si aggancia a qualcosa che si tiene aggiornato **per forza**: la
tabella che la persona legge.

### ⚠️ Si deriva il NUMERO, non la frase — e la differenza è di prodotto

La strada ovvia era generare `stato` e `pubblica` dal titolo della tabella. È
sbagliata: `docs/STATO.html` parla a chi sviluppa e la roadmap pubblica a chi
usa Immaginia — «Home davvero per lingua» diventa «Home diverse per lingua, non
solo tradotte». Derivare la frase costringerebbe le tre superfici a dire la
stessa cosa con le **stesse parole**, cioè peggiorerebbe la pagina pubblica per
comodità di un controllo.

Quello che deve essere derivato è l'**insieme** delle voci aperte, non il modo
di nominarle. Le frasi restano dichiarate; a diventare obbligatoria è la loro
**esistenza**.

### I sei controlli

| | Che cosa impedisce |
|---|---|
| la tabella «Miei» è al suo posto | che il parser trovi zero righe e i controlli passino a vuoto |
| espone le sue voci (15 trovate) | lo stesso, detto col numero |
| **ogni riga della tabella è stata riconosciuta** | il riconoscitore pretende la forma `\| N \| **Titolo**`: una riga scritta in un altro modo verrebbe **saltata in silenzio**, e una voce saltata è di nuovo una voce invisibile — il difetto rientrato dalla finestra |
| ogni riga dichiara la sua voce | una riga senza numero sfuggirebbe ai due seguenti — cioè si ricostruirebbe il buco un livello più in basso |
| ogni voce della tabella ha la sua riga | **il caso della 30** |
| nessuna riga sopravvive alla sua voce | **il caso della 7**: chiudendola andavano tolte tre righe da tre file, e nessuno lo imponeva |
| nessuna voce due volte | due frasi da tenere allineate per una voce sola |

### Il collaudo: quattro rossi, tutti per il motivo giusto

Un verde non dimostra niente finché non lo si è visto diventare rosso. Provati
uno per uno, guastando apposta e ripristinando:

| Guasto introdotto | Esito |
|---|---|
| riga `\| 99 \|` aggiunta alla tabella, non all'elenco | 🔴 `scoperte: 99` |
| riga della voce 4 tolta dalla tabella | 🔴 `fantasmi: 4` |
| `voce:` tolto a una riga dell'elenco | 🔴 `senza: SDK plugin` |
| due righe sullo stesso numero | 🔴 `doppie: 4` |
| riga scritta in una forma non riconosciuta | 🔴 `riconosciuta (15 su 16)` |

### ⚠️⚠️ E una prova che è passata senza provare niente

La quinta prova, la prima volta, è risultata **verde** — e sembrava dire che il
controllo non funzionava. Il difetto era **nella prova**: dopo un
`git checkout -- ROADMAP.md` il file torna con fine-riga **CRLF**, e il `perl`
che inseriva la riga finta si ancorava a `$` senza tenere conto del `\r`. La
sostituzione non è mai avvenuta, quindi il gate girava su un file **intatto** e
diceva giustamente verde.

Il rischio vero non è quello che è successo — un verde su un guasto mai
introdotto si nota, perché ci si aspettava un rosso. È il **caso inverso**:
guastare qualcosa, vedere un rosso, e concludere che il controllo funziona
mentre stava fallendo per un motivo diverso. **La prova di una prova è
verificare che il guasto sia entrato davvero**, non che il colore sia cambiato:
qui `grep -c "^| 31 |"` doveva rispondere `1` e rispondeva `0`.

### ⚠️ E il collaudo ha trovato un difetto NEL CONTROLLO

Togliendo un `voce` a una riga, `fantasmi` diventava `[undefined]` — lunghezza
1, quindi rosso — ma `[undefined].join(", ")` è la stringa vuota, quindi il
messaggio stampava **«fantasmi: nessuno»**. Un rosso che dichiara di non aver
trovato niente manda chi legge a cercare nel posto sbagliato.

È la stessa famiglia della «verifica che passa per il motivo sbagliato», in una
forma nuova: qui falliva per il motivo **giusto**, ma lo **raccontava male**.
Corretto separando i numeri validi prima dei due confronti — le righe senza
numero le segnala già il controllo dedicato. **Nessuno se ne sarebbe accorto
senza rompere il controllo apposta.**

---

## ✅ 3 AGOSTO — il ramo era rosso, e la pagina rotta era ONLINE

<!-- changelog: no · correzione di contrasto rientrata in giornata -->

Audit integrale chiesto da Marco. La verifica ha trovato quello che nessun
documento diceva: **`main` era rosso da dodici ore**, e la violazione era
**pubblica su www.immaginia.com**.

### Il difetto, col numero misurato

`creator-program-roadmap.tsx`, ultimo paragrafo: `text-slate-500` (#64748b) su
fondo `#0f1115`. **Contrasto 3,97:1**, soglia 4,5 per un testo da 14px. Su
desktop e su telefono.

Il 3,97 non è calcolato a mano: è quello che stampa axe sulla pagina servita
davvero. E il rimedio è stato **misurato prima di essere scritto** — cambiando
la classe nel DOM vivo e rifacendo girare axe sullo stesso nodo: `text-slate-400`
dà **zero violazioni**, ed è già il colore delle schede della stessa sezione.

### ⚠️ Le due lezioni, che valgono più del difetto

**Un ramo rosso non ferma il deploy.** La CI è un cancello sul ramo, non sulla
produzione: Vercel ha pubblicato lo stesso. Quindi «la CI è rossa» non vuol dire
«il difetto è in attesa», vuol dire **il difetto è online**. Verificato
interrogando il sito, non dedotto.

**Il commit precedente si chiamava «fix: main era rosso, e avevo annunciato un
verde che non c'era» — e main era ancora rosso.** Aveva chiuso il budget di
`admin.ts` e lasciato aperto questo, che cadeva nella stessa corsa. Due
dichiarazioni di verde di fila su un ramo rosso. Il rimedio non è ricontrollare
con più attenzione: è **guardare la corsa** (`gh run list`) invece del ricordo
di ciò che si è appena sistemato. Ultimo verde vero: `4d22c1d`, 2/8 20:55 UTC.

### 🔑 E la cosa che aspetta Marco

Il difetto è arrivato dai tre commit «Creators» del 2/8 sera, che hanno
pubblicato una sezione intera su `/roadmap` **senza passare da nessuna coda,
senza una prova in browser e senza una riga in ROADMAP.md o CONTINUA.md**. La
sezione promette compensi in denaro. Vedi la voce nella tabella «Non miei».

---

## ✅ 3 AGOSTO — la distanza dal codice, e l'intensità che andava al contrario

<!-- changelog: no · gia raccontata dalla release 103, voce del codice a barre -->

Marco: «devo poter gestire la distanza del barcode dall'immagine (dove il valore
0 si toccano)». Chiesta una cosa, uscite due.

**La distanza c'è**, 0–1,5× l'altezza delle barre, e a zero il cursore scrive
«si toccano» invece di «0.00×». ⚠️ Lo spazio si toglie al **disegno**, mai al
codice: una prova lo verifica su tre distanze diverse, perché allontanare il
disegno accorciando le barre sarebbe invisibile a occhio e fatale per il lettore.
È sparito anche il margine fisso del 5% che le sagome si portavano dietro: la
distanza mostrata è quella vera.

⚠️ **E l'intensità andava al contrario.** A zero riempiva l'intera area del
disegno — più inchiostro invece di meno — perché la formula era giusta per il
modello vecchio, con la sagoma dentro le barre. Adesso l'intensità è **quanto è
alto il disegno**: a zero resta il barcode di sempre, e i vuoti della sagoma
restano a qualunque valore. Il verso vecchio li fondeva, quindi le orecchie di
un gatto sparivano appena si toccava il cursore.

78 unitarie e **40 in browser**: a distanza zero il vuoto misurato sul disegno è
**0**, alzando il cursore diventa 120.

## ✅ 3 AGOSTO — «l'immagine si deve vedere»: quattro difetti in fila

<!-- changelog: no · gia raccontata dalla release 103, voce del codice a barre -->

Marco, con una schermata di come lo vuole. Aveva ragione, e il difetto non era
uno solo — e **le 75 prove unitarie erano verdi per tutto il tempo**: dicevano
che la geometria non si muoveva, non che l'immagine si vedesse. Trovati tutti e
quattro guardando il risultato.

1. **La sagoma viveva dentro le barre.** Sessanta pixel su cinquecento di
   larghezza: un gatto e un cuore davano lo stesso barcode. Adesso l'area del
   disegno si aggiunge **sopra** il codice (0–6× l'altezza delle barre) e la
   striscia resta **intera** — più leggibile di prima, non meno.
2. ⚠️ **Un parametro accettato e ignorato.** `collocaMaschera` riceveva la
   proporzione dell'area e non la leggeva mai: adattava la sagoma alla griglia
   interna invece che allo spazio vero. Misurato: **24%** della larghezza. È
   anche il motivo per cui la prima correzione non aveva cambiato niente.
3. **L'intensità distruggeva i vuoti**: sotto il 100% i segmenti di una colonna
   venivano fusi in uno solo ancorato al fondo, e si partiva da 80. Niente
   orecchie staccate, niente buchi.
4. **L'anteprima era alta 112 px**, quindi rimpiccioliva il disegno fino a farlo
   sembrare una striscia.

**Anteprima subito sotto il formato** (la prova verifica l'ordine nel documento,
non le coordinate) e **voci opzionali richiudibili**, con il **sommario**
nell'intestazione: chiudere non nasconde quello che hai scelto.

⚠️ Le sezioni chiuse smontano il contenuto: due prove che contavano la soglia
sarebbero passate per il motivo sbagliato, e adesso aprono la sezione prima di
contare.

## ✅ 3 AGOSTO — il barcode artistico: la sagoma decide quali barre si vedono

<!-- changelog: no · gia raccontata dalla release 103, voce del codice a barre -->

Richiesta di Marco, con capitolato lungo. Consegnata.

### ⚠️ La decisione che regge tutto: niente `clipPath`

La strada ovvia era una maschera sopra le barre, e qui non funziona: l'inserimento
passa da `editor.addSvg` → `fabric.loadSVGFromString`, e **Fabric 5.3 non riporta
le maschere SVG**. Il barcode sarebbe arrivato sul foglio senza sagoma — bello in
anteprima, sbagliato nel progetto.

E c'è un motivo più profondo: **la risoluzione orizzontale di qualunque sagoma su
un barcode è il numero di barre**, per costruzione, perché spezzarne una
cambierebbe la geometria. Campionare una colonna per barra non è
un'approssimazione: è il massimo esprimibile.

Si calcola l'intersezione e si emettono **rettangoli**. Tre conseguenze: l'SVG
entra intatto in Fabric; **non esistono `id`**, quindi due barcode sulla stessa
pagina non *possono* collidere — il problema è tolto, non gestito; e anche con un
logo PNG l'esportazione non contiene raster.

### ⚠️ Tre difetti veri, trovati da prove su dati reali

Le unitarie fanno girare **JsBarcode vero** dentro jsdom. Costava di più, e ha
trovato subito due cose che un generatore finto non avrebbe mai avuto: le barre
stanno dentro un `<g transform="translate(m,m)">` — ignorarlo spostava **tutte**
le barre del margine, in silenzio; e su EAN-13 il numero è **tre** `<text>`
separati, quindi leggerne uno mostrava un codice con sotto la sola cifra «5».

Il terzo l'ha trovato la prova in browser: la configurazione si caricava solo
cambiando strumento, quindi selezionare un barcode col pannello già aperto non
faceva niente. Adesso si ascoltano gli eventi di selezione, con le dipendenze su
`[canvas, activeTool]` e non su `editor` — che si ricostruisce a ogni
salvataggio.

### La fascia protetta non è un ramo del codice

Ogni barra riceve il tratto dalla zona protetta in giù come **prima riga del
ciclo**, prima di guardare la sagoma. Non c'è nessun `if` in cui possa mancare, e
il minimo del 40% non si scavalca.

### Il tetto sul peso si è fermato per la seconda volta in due giorni

Rosso a 426 762 B. Prima di alzare, la misura: i moduli nuovi **non sono nel
pacchetto iniziale** — verificato spostandoli a caricamento differito e
rimisurando, il numero non si è mosso di un byte. È di nuovo `en.ts`, +4 189 B
per 101 chiavi. Il tetto sale a 428 000 con **1 238 B di margine**, e nel gate
c'è scritto che **questo è l'ultimo scatto accettabile per questa causa**:
spezzare il dizionario non è più una pista, è il prossimo lavoro.

### Prove

`tsc` pulito · lint 0 · **72 unitarie** (con JsBarcode vero su tutti e sei i
formati) · **32 in browser**, fra cui: la modalità standard senza regressioni,
che cambiando intensità le colonne restano identiche, che la configurazione
sopravvive alla serializzazione, undo/redo, la modifica di un barcode già
inserito, e che **lo script dentro un SVG caricato non viene eseguito**.

### I tre buchi dichiarati: chiusi

**Si decodifica** (`tests/barcode-decodifica.test.ts`, 21 prove). L'SVG che
l'utente si porta via — dopo sagoma, intensità, palette e logo — viene riletto,
i moduli ricostruiti dai rettangoli che abbiamo emesso, e confrontati con la
**codifica canonica** che JsBarcode calcola dalle tabelle dello standard. Sei
formati su sei, anche con la maschera più aggressiva e la zona protetta al
minimo: identica bit per bit.

⚠️ Continua a **non** dire «un lettore lo legge»: contrasto, inchiostro,
supporto e ottica non stanno in una prova software, e il pannello continua a
consigliare di provare sul supporto di stampa. Dice una cosa più debole e vera —
che la sequenza di barre e spazi è quella prescritta.

E le due prove sono state **misurate** l'una contro l'altra col guasto apposta:
con una barra in più spostata di un modulo, `barcode-render` diventa rossa 1
volta su 28, `barcode-decodifica` **20 su 21**. Nessuna delle due bastava.

**Il logo PNG esce senza raster.** La prova in browser fabbrica un PNG vero col
canvas, lo carica, mette il barcode sul foglio e chiama la stessa `toSVG` di
`saveSvg`: nel file non entra né raster né maschera.

**Il trascinamento c'è.** Il pulsante resta accanto: trascinare non è
raggiungibile da tastiera e sul telefono non esiste.

## ✅ 2 AGOSTO — quattro voci della coda: i diagrammi dal testo e tre hero

<!-- changelog: no · gia raccontata: diagrammi dal testo e hero sono nel changelog -->

Marco, dopo l'audit: *«procedi fino al completamento con i punti da 1 a 5»*.
Sono i primi cinque della lista «cosa posso fare da solo»: il gate SEO, i
diagrammi dal testo (voce 5) e tre voci hero (13, 14, 16).

### ⚠️ 1. Un avviso, su una pagina scritta a mano, adesso ferma la consegna

L'audit aveva trovato `/immaginia-vs-canva` con la descrizione a 197 caratteri:
l'audit SEO **l'aveva vista** e l'aveva scritta come *avviso*, quindi il gate
era rimasto verde e la pagina era andata online troncata. Un controllo che vede
il difetto e lascia passare è peggio di uno che non guarda.

**Il confine non è «tutto bloccante», ed è la parte che conta.** Le meta di una
pagina di marketing le scrive una persona: fuori misura vuol dire errore, e si
corregge in trenta secondi. Le meta di una scheda modello o di un articolo si
**derivano dai dati** — dal nome che l'utente ha battuto nel pannello. Bloccare
quelle vorrebbe dire che un nome lungo ferma la consegna di tutto il sito. Lì
resta un avviso, e il rapporto **dichiara la divisione**: `26 pagine scritte a
mano (sulle altre 43, derivate dai dati, restano avvisi)`. Un cancello che
copre meno di quanto sembra deve dirlo.

**Controprova su dati veri**, non su un caso costruito: l'audit puntato sulla
**produzione**, che in quel momento aveva ancora la descrizione vecchia, è
uscito `EXIT=1` con l'errore giusto. Prima della modifica usciva 0.

### ⚠️ 2. Diagrammi dal testo (voce 5): il formato intermedio è il lavoro

Il confine scritto in coda diceva: *«nodi e archi **verificabili**, non testo
libero da interpretare»*. Il verbo è tutto: la risposta di un modello è testo, e
finché non passa da `validaSchemaDiagramma` **non è** uno schema — è una
speranza tipizzata. La stessa funzione gira sul server (prima di rispondere) e
nel browser (prima di disegnare): due controlli, **un solo posto** dove le
regole esistono.

**Cosa rifiuta e cosa scarta, che non è la stessa cosa.** Rifiutare tutto per una
freccia storta butta via un diagramma corretto al 95%; scartare in silenzio è
peggio — si vede un diagramma plausibile a cui manca un passaggio, e nessuno lo
saprà mai. Quindi: si **scarta e si dice** (freccia verso il nulla, su sé stessa,
ripetuta), e si **rifiuta** solo ciò che rende il risultato non interpretabile —
nessun nodo, una casella senza testo, e gli **id ripetuti**, dove la freccia
finirebbe sulla casella sbagliata senza che niente lo segnali.

La disposizione riusa `layoutDiagram` (26/7) e tocca **solo le caselle nuove**:
chi ha già un diagramma a mano non se lo vede spostare da una funzione che non
ha chiamato. La prova in browser lo verifica misurando la posizione prima e dopo.

### ⚠️ 3. Hero: zone sicure, punto focale, leggibilità (voce 13)

Una hero non si vede come è stata disegnata: il tema la ritaglia, e in modo
diverso su ogni schermo. La zona sicura è **l'intersezione di tutti i ritagli
attesi** — e i ritagli sono scritti come *convenzioni*, non come garanzie: un
tema su misura può fare come vuole, e presentarlo come una certezza sarebbe la
stessa bugia della nota Shopify che il 31/7 si è scelto di scrivere.

**Il vincolo che veniva prima della funzione**: le guide non devono finire
nell'esportazione. Non è mantenuto «facendo attenzione» — è mantenuto per
costruzione, con `showInExport: false`, la bandiera che `withExportObjectsHidden`
già consulta dal giorno delle note. E la prova non guarda la bandiera: esporta
col foglio pulito, accende le guide, esporta di nuovo e pretende **due immagini
identiche**. Un controllo sulla proprietà resterebbe verde il giorno in cui
l'esportazione smettesse di leggerla.

Il controllo di leggibilità **propone**: una prova unitaria confronta l'oggetto
prima e dopo e pretende che non sia stato toccato.

### ⚠️ 4. Hero: anteprima su quattro schermi (voce 14) ed esportazione SEO (16)

L'anteprima **non tocca il progetto**: è una fotografia, ritagliata col
`background-size: cover` del browser — che fa esattamente il calcolo di
`ritaglioCentrato`, quindi il numero e ciò che si vede non possono divergere.
Quattro schermi e non dodici: sono i quattro casi che cambiano il verdetto.

Sull'esportazione, i due campi si **propongono** — il nome del file e il testo
alternativo nascono dai testi che stanno davvero nel disegno, non da una frase
generica che finirebbe identica su trenta immagini. E il controllo guarda il
caso che la richiesta nominava per nome: **la sequenza innaturale di parole
chiave**. Tre volte la stessa parola non capita scrivendo, capita impilando.

### ⚠️ 5. Il tetto sul peso dell'editor si è fermato, ed è stato alzato — con la misura

Rosso a **422 707 B** su 420 000. Prima di alzarlo, la misura: i 4 855 B **non
sono** codice dei pannelli nuovi — cercati uno per uno nei 23 chunk contati,
zero occorrenze; sono `lazy()` e restano fuori. La crescita è tutta in
`src/lib/i18n/en.ts`, il dizionario inglese, **+4 907 B** per le 62 chiavi
nuove. Il tetto sale a 425 000, cioè **2 293 B di margine**, più stretto di
quello che c'era prima. La pista per l'estrazione vera sta scritta nel gate: il
chunk del dizionario pesa 98 501 B all'apertura dell'editor e la gran parte
sono stringhe di superfici che l'editor non mostra mai.

### Prove

`tsc` pulito · lint 0 · **54 prove unitarie nuove** (17 diagrammi, 20 zone
sicure e anteprima, 17 SEO) · **due prove in browser nuove**: 13/13 sui
diagrammi, **19/19** sull'hero. E un rosso vero preso per strada, che è la parte
migliore: la prova dell'hero sosteneva che un punto focale a `x=0` fosse fuori
dalla zona sicura, e aveva torto — sul foglio del demo (1080×1350) la zona
sicura di Shopify è larga **quanto tutto il foglio** e stringe solo in altezza.
Il difetto era nella prova, non nel codice; corretta muovendo l'angolo, che è
fuori per qualunque forma di foglio.

## ✅ 2 AGOSTO — audit integrale: cinque incoerenze, e una promessa già consegnata che era LIVE

<!-- changelog: no · rilettura: nessuna funzione nuova -->

*Non è una release numerata e non aggiunge funzioni: Marco ha chiesto di
rileggere tutto, verificare che funzioni e riallineare le roadmap. La versione
resta `2026.08.02-98`. Quello che segue è cosa ho misurato e cosa ho corretto.*

### Su quale macchina è girata la verifica, che è la prima cosa da dire

Tutto su **questo computer**, `C:\immaginia` — HEAD `8357472` all'inizio,
`1fcc903` alla fine, perché un'altra sessione ha committato nel frattempo. Non
su un CI, non in produzione. Il confine conta: un verde è un'affermazione su
una macchina.

| Verifica | Esito |
|---|---|
| `npx tsc --noEmit` | pulito |
| `npm run check` (21 gate: lint, audit runtime, unitarie, copertura, patch-guard, storage, rotazione, env, coerenza roadmap, orfane, gruppi, resilienza, plugin, immagini, token, MCP ×3, warning, budget) | **verde** |
| `PORT=3100 npm run staging` (build `NEXT_PUBLIC_E2E`, server di produzione, tutte le suite del browser) | **13 suite su 13 verdi** |
| OAuth 2.1 e MCP **in produzione**, con `curl` | rispondono come dichiarato |

La verifica in produzione non è decorativa: `/.well-known/oauth-protected-resource/mcp`
espone `["projects:read","projects:write"]` **senza** `offline_access`, mentre
`/.well-known/oauth-authorization-server` **ce l'ha** — cioè le due specifiche
che si contraddicono restano soddisfatte tutte e due sul sito vero, non solo
nel test. E `POST /mcp` senza token risponde `401` con
`WWW-Authenticate: Bearer realm="Immaginia MCP", scope="projects:read projects:write"`:
**solo gli ambiti concedibili**, che è la correzione della release 98 vista
uscire dal filo.

### ⚠️ 1. La roadmap pubblica prometteva come futuro una cosa disponibile — e lo faceva IN PRODUZIONE

Su `www.immaginia.com/roadmap`, nello stesso momento:

- in **«Disponibile adesso»**: *«Le richieste che approviamo dai vostri ticket
  adesso si votano: un account un voto…»*
- in **«Nuovi requisiti registrati»**: *«Prossimo passo: voto e regole di
  moderazione.»*

Il voto è arrivato con la **release 95**, il 2/8. La seconda frase è nata
vecchia e nessuno l'ha vista, perché **nessun controllo guardava lì**.

**Togliendola una prova è diventata rossa, ed è la notizia buona.**
`e2e/test-roadmap.mjs` pretendeva il titolo della scheda fra il testo della
pagina: 7/8, rosso dopo due tentativi. Non un difetto — è il controllo che fa
il suo mestiere e chiede conto di una superficie sparita. Segue il fatto, come
già per il «Quinto split» tre righe più su nello stesso file: al suo posto
verifica che la pagina racconti la funzione **dalla parte giusta**, cioè fra le
cose disponibili.

### ⚠️ 2. Il gate della coerenza vedeva un terzo della pagina

`check-roadmap-consistency.mjs` isola la coda pubblica così:

```js
publicPage.slice(indexOf("const autonomous = ["), indexOf("const active = ["))
```

Si ferma a `const active`. Quindi **`active` e `planned` — due sezioni intere
della roadmap pubblica — non erano guardate da nessuno**, pur avendo sopra un
commento che dichiara: *«queste frasi non possono ricomparire»*. Era vero per
una lista su tre.

È la regola di CLAUDE.md applicata a sé stessa: *«un gate vede solo dove lo si
punta»*. Averne uno non basta; bisogna rileggere l'elenco a cui è puntato.

**Corretto**: il controllo copre adesso tutte e tre le sezioni, con le stesse
voci di `CHIUSE` più le parole che usa la pagina pubblica quando differiscono
(lì il linguaggio è per chi legge, e la frase tecnica non combacia mai).
**Controprova eseguita**: rimettendo la promessa il gate va **468/469**;
togliendola torna **469/469**.

E una trappola disinnescata per strada: quelle porzioni comprendono i
**commenti** del sorgente, quindi il commento che spiega perché la voce è stata
tolta non deve ripetere la frase — la farebbe risorgere agli occhi del
controllo. Stesso errore del 27/7 col `data-testid` del menu schede.

### ⚠️ 3. L'audit SEO ha trovato un difetto vero, e passava perché è un «avviso»

`npm run test:seo` su 37 URL: 37 titoli distinti, 31 con JSON-LD, 37 con
`og:image`, **1 avviso** — `/immaginia-vs-canva`, descrizione di **197
caratteri** contro un massimo di 160.

La pagina è stata riscritta oggi. Oltre i 160 Google tronca, e a cadere sarebbe
stata proprio la coda col prezzo: l'unica riga per cui una persona clicca su un
confronto. **Riscritta a 152 caratteri**, con scritto accanto che è composta da
valori variabili e che se i prezzi cambiano va **rimisurata**.

### ⚠️ 4. Un numero derivabile, scritto a mano, sbagliato di cinque

`docs/STATO.html` vantava **«153 prove e2e, tutte citate in package.json»**.
`check-e2e-orphans.mjs` ne conta **158**, e le conta lui, alla riga 48.

Il fastidioso non è lo scarto: è che stava cinque righe sotto la card che dice
*«un numero che nessuno deriva non si scrive: mentire con precisione è peggio
che non dire»*. Valeva anche per quello.

**Corretto in due modi**: la cifra è giusta, e da oggi
`check-e2e-orphans.mjs` **confronta quella scritta in STATO.html con quella che
deriva**. Se divergono, la consegna si ferma. Controprova: col 153 il gate
diceva `FAIL · docs/STATO.html dice 153 prove e2e, ma ce ne sono 158`.

E cercandoli, gli altri numeri scritti a mano nella stessa griglia erano
anch'essi vecchi: il pacchetto dell'editor diceva `416.627` raw e `143.435`
gzip, misurati oggi **`417.852`** e **`143.856`**. Riscritti, con aggiunto il
peso totale per aprire l'editor (`1.682.697` raw, `506.848` gzip) che il budget
misura e la card taceva. E i JSON-LD dell'audit SEO erano fermi a **15** mentre
sono **31**.

### ⚠️ 5. Due documenti raccontavano un'infrastruttura che non esiste

- La sezione **«Infrastruttura a zero costi aggiuntivi»** di `STATO.html`
  elencava sei pezzi che si spostano sul VPS e **taceva l'unico che non si
  sposta**: da fuori si leggeva «va tutto su ServerPlan». Aggiunta la scheda
  che dice che **il database resta su Neon**, con il perché.
- La tabella storica del **23/7** afferma che *«serverplan supporta
  Postgres+MySQL»* e consiglia *«Postgres su VPS»*. **È falso**, verificato il
  27/7: quel Plesk ha solo MySQL 8 e PostgreSQL non è installabile. Le icone
  vecchie di una sezione storica non riaprono un lavoro chiuso — quella regola
  vale — ma un **fatto tecnico falso** si segue, quindi ha adesso la sua
  correzione sopra. Nella stessa tabella, timbro clone e bacchetta magica erano
  ⬜ e sono consegnati.

### La coda è stata riverificata contro il codice, voce per voce

Non fidandomi di come è scritta. Tutte e dodici le voci «mie» sono **ancora
aperte per davvero**: `src/features/hero/` contiene solo `formati-hero.ts`
(le sei voci hero); in `src/features/video/` non c'è nulla di transizioni,
keyframe o ritaglio — che sono comunque una **proposta nostra**, non una
richiesta; i 32 dizionari di `src/lib/i18n/` sono **tutti europei**
(nessun arabo, nessun CJK); `n8n` compare in **tre file** e sempre come parola;
`rate-limit-store.ts` ha il contratto e lo store in memoria, nessun adapter
distribuito. Nessuna voce da chiudere, nessuna da riaprire.

### E una cosa che si è risolta da sola mentre l'audit girava

All'inizio della rilettura il commit `8357472` — *«fix(mcp): crea da un brief
minimo»* — **era solo qui**: `main` era un commit avanti a `origin/main`, e la
produzione serviva ancora la `-98` mentre il riquadro in cima a questo file
descriveva già il brief minimo **al presente**. Non l'ho spinto: pubblicare è
una decisione di Marco.

**Non serve più.** Mentre le suite giravano, un'altra sessione sullo stesso
clone ha aggiunto `1fcc903` — *«fix(mcp): inoltra i layout completi»* — e ha
spinto tutti e due. Verificato, non dedotto: `main` e `origin/main` sono
allineati, e `www.immaginia.com/roadmap` espone `data-revision="1fcc903"`.

Vale la pena lasciarlo scritto perché è il funzionamento normale, non
l'eccezione: **due sessioni sullo stesso clone** sono la regola qui, e il modo
in cui questo audit se l'è cavata è quello previsto — non toccare mai l'area di
lavoro dell'altra, `git add` **con i percorsi espliciti**, mai `-A`.

## ✅ 1 AGOSTO — le variabili d'ambiente hanno un elenco solo (punto 4 dell'audit)

<!-- changelog: no · elenco interno delle variabili d'ambiente -->

*Non è una release numerata: è il commit `b51a53b`, consegnato mentre la 92 era
in scrittura. Il numero appartiene alle briciole di pane; questo lavoro non ne
ha bisogno per esistere.*

### Il difetto non era «manca una variabile»

Era che **codice, `.env.example` e documentazione usavano nomi diversi per la
stessa cosa**, e niente lo rendeva rosso. Si scopre in produzione, con una
funzione spenta e nessun errore da nessuna parte.

Trovati dal gate **al primo giro**, tutti veri:

- `docs/NOTE.md` diceva di configurare `GITHUB_CLIENT_ID` e `GOOGLE_CLIENT_ID`.
  Il codice **non ha mai letto quei nomi**: NextAuth v5 legge `AUTH_GITHUB_*` e
  `AUTH_GOOGLE_*`. Chi seguiva la guida impostava due variabili che non facevano
  niente, e il pulsante di accesso non compariva — con la build verde;
- `.env.example` non nominava **nessuna** delle sei `STORAGE_*`;
- e chiedeva ancora le due chiavi UploadThing della v6, mentre `NOTE.md`
  ripeteva «UploadThing needs 3 keys, missing any one breaks uploads».

### ⚠️ Perché la validazione NON interrompe

Leggendo «validazione con Zod» la strada breve è morire all'avvio se manca
qualcosa. Su Vercel **ogni rotta è la stessa funzione**: una variabile
*facoltativa* mancante abbatterebbe tutto il sito. Questo progetto ha già la
regola scritta al contrario — *«un database muto non deve abbattere la
dashboard»*. Quindi `validaAmbiente` **descrive**, e non lancia mai; si
fallisce a voce alta **prima**, nel gate dentro `npm run check`.

### ⚠️ Il confronto è in una direzione sola, e serve

`AUTH_GOOGLE_SECRET` e `AUTH_GITHUB_SECRET` **non compaiono in nessun
`process.env.` nostro**: le legge NextAuth per convenzione sul nome. Un
controllo che si limitasse a cercare quello le direbbe morte, e qualcuno le
toglierebbe spegnendo l'accesso in silenzio. Per questo il catalogo può
dichiarare **più** di quanto il codice nomina, e ogni voce del genere porta
scritto **chi la legge**.

### La controprova ha trovato un buco nel controllo stesso

La prima versione cercava i **prefissi** che usiamo (`AUTH_`, `STORAGE_`,
`SMTP_`…) e non avrebbe mai visto `GITHUB_CLIENT_ID` — cioè **proprio il caso da
cui nasce**. Ovvio col senno di poi: un nome sbagliato ha un prefisso diverso da
quello giusto, altrimenti non sarebbe sbagliato. Adesso riconosce la **forma** di
una variabile e tiene un elenco chiuso di parole che quella forma ce l'hanno
senza esserlo. Le menzioni **barrate** non contano come promesse: dire «questa
non vale più» è l'opposto di prometterla.

### Prove

Gate variabili **5/5**, controprovato in due direzioni (una voce tolta da
`.env.example` → rosso; un nome sbagliato in un documento → rosso). Unitarie
**13 nuove**. ⚠️ `npm run check` completo **non** è stato eseguito su un albero
pulito: una seconda sessione stava scrivendo le briciole nello stesso clone. Il
commit contiene solo i sei percorsi miei, quindi la CI ha verificato un albero
sano — ed è quello che vale.

---

## ✅ RELEASE 2026.08.03-102 — un conflitto lascia una traccia, col ritardo dentro

Marco: *«fai il log dei conflitti in activity_log»*.

La 101 aveva insegnato al salvataggio a **rifiutare** chi arriva con un documento
vecchio; il rifiuto però non lasciava traccia, e «chi ha sovrascritto il mio
titolo?» tornava a dipendere da quello che qualcuno si ricorda.

**⚠️ Il numero che conta non è il fatto, è il ritardo.** 200 ms sono due
salvataggi della stessa persona che si accavallano; quarantacinque minuti sono
una scheda dimenticata aperta o un'automazione in ritardo. Sono due cause
diverse, e senza quel numero si confondono.

Finisce in `activity_log`, che esisteva già: nessuna tabella nuova, nessuna
migrazione, azione `project.save.conflitto`. E `logActivity` inghiotte i propri
errori — registrare un conflitto non può far fallire un salvataggio.

**Verificato:** 4 prove nuove con controprova eseguita; nella riga non entrano
token né contenuto del disegno, e sta sotto i 300 caratteri del taglio.

## ✅ RELEASE 2026.08.03-101 — il salvataggio smette di cancellare chi ha scritto prima

Marco: *«correggi il controllo di concorrenza sul salvataggio»*.

`PATCH /api/projects/:id` non confrontava **niente**: nessun `updatedAt` in
ingresso, nessuna versione, nessun `If-Match`. Chi scriveva per ultimo vinceva,
anche portando un documento letto un'ora prima, in silenzio. Adesso il client
manda il riferimento della versione che ha in mano e il server lo confronta
**dentro la stessa `UPDATE`** — perché «leggo, controllo, scrivo» sono tre
istruzioni, e due salvataggi insieme le passano entrambi.

**⚠️ Non può bloccare un salvataggio.** Il repository ha una cicatrice: la prima
protezione delle immagini rifiutava il salvataggio e il progetto diventò di sola
lettura. Qui il controllo è facoltativo, il riferimento si aggiorna anche dopo un
conflitto, e davanti a un valore malformato la funzione si fa da parte. Il costo
massimo di un difetto è un giro di rete.

**⚠️ Il browser ha smentito una deduzione.** Avevo concluso dal codice che aprire
un progetto lo riscrive sempre; la misura dice **zero** salvataggi all'apertura.
Su quella deduzione era costruito il pezzo più importante — distinguere un
salvataggio che porta lavoro da uno che è solo l'eco del caricamento — e
sbagliava proprio il caso che conta: dove l'apertura non salva, la **prima
modifica di chi disegna** sarebbe stata abbandonata. Il segnale giusto è
`canUndo()`.

**⚠️ E la prova mentiva prima di essere eseguita:** il 409 finto rispondeva lo
stesso riferimento delle risposte riuscite, quindi sarebbe passata anche a client
immobile. Adesso porta un valore che il client non può avere da altrove.

**Verificato:** 9 prove unitarie con contro-prove, prova in browser verde sul
codice finale con una suite esistente verde accanto come controllo dell'ambiente.

## ✅ RELEASE 2026.08.03-100 — nove home editoriali, con RTL e CJK provati

La voce 7 è chiusa. Le sezioni editoriali delle home inglese, portoghese e
russa non restano più italiane; arabo, cinese semplificato/tradizionale,
giapponese e coreano hanno contenuto nativo, URL e metadata propri. L'arabo
riceve `dir="rtl"` già nell'HTML iniziale, mentre CJK usa metriche e stack
tipografici dedicati. La prova browser percorre gli otto mercati esteri a
390 px e misura contenuto, direzione e overflow: **50/50 verdi**.

**Confine:** codice, contenuto iniziale e impaginazione sono chiusi; una
revisione professionale madrelingua resta per definizione una validazione
esterna e non viene simulata da un test.

---

## ✅ RELEASE 2026.08.02-99 — i modelli per abbonati: il cartello c'era, la porta era aperta

Marco: *«vorrei assegnare i modelli solo agli utenti pro. Modelli per abbonati.
[…] LO avevo chiesto e se non ricordo avevi detto di averlo fatto»*.

**Aveva ragione, e avevo ragione anch'io — ma su metà diversa.** Il badge PRO
sulla scheda e il blocco nel pannello esistevano dal 21/7. Quello che non è mai
esistito è il resto.

### ⚠️ Misurato con una chiamata, non dedotto dal codice

| | prima | dopo |
|---|---|---|
| `GET /api/projects/templates` (elenco) | 401 | 401 |
| `GET /api/projects/templates/:id` (**il disegno**) | **200 · 22.961 byte** | **401 · 12 byte** |
| `POST /api/projects/from-template` (**la copia**) | **già 401** | 401 + controllo abbonamento |

### Due cose mancavano, e la seconda era la porta

**(1) Nessuno poteva accendere il flag.** La rotta admin che pubblica un
modello scriveva esplicitamente `isPro: false`, e quella che lo toglie pure;
nel repository l'unico `isPro: true` stava dentro l'`.omit()` che *vieta* di
impostarlo dal salvataggio automatico. Un flag che nessuno può accendere vale
sempre falso, e un badge appeso a un flag così è soltanto una scritta.

**(2) ⚠️ CORREZIONE — la seconda porta NON era aperta.** La prima stesura di
questa voce diceva che anche `from-template` rispondeva a chiunque. **Non
l'avevo misurato**: sono andato a rileggerlo dopo, e `verifyAuth()` c'era già,
confermato dal git. Il buco era **uno solo**, ed è quello sopra.
Su `from-template` resta comunque necessario il controllo dell'**abbonamento**,
che non c'era: senza, un abbonamento scaduto si sarebbe preso un modello
riservato passando di lì. Ma «una porta chiusa e una aperta sulla stessa
stanza» era una frase più bella del fatto, e una frase bella che dice una cosa
falsa vale meno di niente.

### ⚠️ «Ha il Pro» aveva DUE definizioni, e non lo sapeva nessuno

È la ragione per cui questa voce non era una riga. Il client chiede
`/api/subscriptions/current`, che **prima** di guardare il database applica due
scorciatoie — beta aperta e allowlist di email. L'unico lettore lato server
(`haPro` in `spazio.ts`) **non conosce nessuna delle due**.

Scrivendo il controllo con quel lettore, oggi il risultato sarebbe stato il
guasto più difficile da diagnosticare che ci sia: **il pannello mostra il
modello sbloccato e il server risponde «paga»**, senza un errore nei log.
La regola sta ora in `lib/server/abbonamento.ts`, scritta una volta.

⚠️ **La differenza con lo spazio è voluta**: `haPro` NON passa da lì, perché lo
storage costa soldi a ogni megabyte e un modello no. Regalare i modelli a chi
prova la beta è marketing; regalare i gigabyte è una bolletta.

### E il 402 arriva all'utente

Se il server rifiuta, il pannello apre il paywall invece di non fare niente. Un
rifiuto silenzioso si legge come un guasto.

### ⚠️ Due trappole viste in faccia durante il lavoro

**`verifyAuth()` come middleware ha fatto rosse due suite che avevano la rotta
MOCKATA.** `smoke-brand-template` e `test-cockpit` intercettano
`**/api/projects**`, quindi la mia risposta non la vedevano nemmeno: il difetto
non era cosa rispondeva la rotta, era il montaggio della catena. Sostituito con
`getAuthUser` **dentro** il gestore — stesso 401, nessun effetto sul resto.
Trovato bisecando, dopo aver verificato che le due suite erano verdi senza il
mio cambio.

**Il pulsante nuovo ha fatto sbordare la riga a 320px** (391 su 320), e l'ha
preso `smoke-admin-mobile` — la prova scritta ieri, alla sua prima occasione
utile. Quattro comandi in fila non stanno su un telefono stretto: vanno a capo.

### ⚠️ Cosa NON succede ancora, detto chiaro

Con la beta aperta (`BETA_OPEN_ACCESS` diverso da `"false"`) **tutti** sono Pro,
quindi marcare un modello «Solo Pro» adesso non blocca nessuno. Il controllo è
giusto e in posizione, ma comincia a mordere il giorno in cui la beta si chiude.
E attenzione: la beta si chiude **solo con la stringa esatta `false`** — un
`=0` o un `=no` la lasciano aperta in silenzio, e c'è un test che lo dice.

### ⚠️ CORREZIONE — avevo annunciato un verde che non c'era

Dopo il push ho scoperto che `npm run check` **non era mai stato exit 0**. Il
comando finiva con `; echo "exit=$?"`, e quell'`echo` riesce sempre: la
notifica riportava zero parlando dell'`echo`, non del controllo. Nel log
c'era scritto **«Budget superati: dimensione API admin.ts»** — l'interruttore
«Solo Pro» aveva portato il file a **1.153 righe su un tetto di 1.126**, e
`main` è rimasto rosso finché non me ne sono accorto.

È la famiglia della *verifica che passa per il motivo sbagliato*, in una forma
che non avevo ancora visto: non ho letto il numero, **ho creduto alla scatola
che lo conteneva**. La regola che ne esce è secca — il codice di uscita si
legge dal comando, mai da un involucro che ne aggiunge un altro dopo.

Pagato come si paga qui: **ottava estrazione**. Le tre rotte
`manage-templates` hanno lasciato il lavoro sui dati in
`lib/server/admin-templates.ts` e si sono tenute il controllo d'accesso, che è
l'unica cosa che una rotta deve sapere. **1.153 → 1.108, e il tetto scende con
la misura.** Il modulo è dichiarato fra i propagatori voluti: «nessun template»
e «non riesco a leggerli» sono due risposte diverse, e a distinguerle è la
rotta.

### E l'anteprima che Marco ha chiesto

`/dev/modelli-pro-preview` mostra la corona e la finestra «Passa a Pro» con i
componenti veri, forzando il solo stato «non sei abbonato» — che con la beta
aperta non si otterrebbe. La pagina **dichiara di non provare il rifiuto del
server**, perché un lucchetto disegnato non dice niente sulla porta.
⚠️ Scrivendola ho montato il modale che il sito monta già: in pagina ce n'erano
**due sovrapposte**, invisibili a occhio perché identiche. L'ha trovato
Playwright, rifiutandosi di scegliere fra due elementi uguali — e adesso quel
numero è un'asserzione della prova.

**Verificato**: `npm run check` exit 0 · 5 prove unitarie sulla regola, con
**controprova** (tolta la scorciatoia della beta, 2 diventano rosse) · 4 prove
sulla porta vera, chiamata senza cookie · e le quattro suite che toccano i
modelli tornate verdi.

---

## ✅ RELEASE 2026.08.02-98 — il pulsante «collega» in ChatGPT: la seconda metà

Marco: *«fai la parte del bridge, securitySchemes e _meta»*.

La release 97 aveva consegnato l'authorization server e lasciato scritto un
rischio: la UI di collegamento di ChatGPT vuole **due metà**, e senza la seconda
non fallisce niente — semplicemente il pulsante non compare. Questa è l'altra.

**⚠️ `securitySchemes` non è nella specifica MCP.** Zero occorrenze negli schemi
ufficiali di tutte le revisioni: è una proposta (SEP-1488) non recepita, cioè
un'estensione proprietaria di ChatGPT.

**⚠️ E va in `_meta`.** La documentazione la mostra accanto a `description`, e il
server di riferimento di OpenAI la emette in entrambi i posti — ma quello è
Python, dove i campi extra passano. Il nostro SDK TypeScript costruisce
`tools/list` con un elenco **chiuso** di campi: un campo sconosciuto sparisce in
silenzio. Copiare l'esempio avrebbe prodotto codice che sembra fare qualcosa.

**La trappola.** Sette strumenti su tredici chiedono ambiti che OAuth non
concede. Dichiararli sarebbe **esatto** e ucciderebbe il giro: ChatGPT
chiederebbe l'ambito, l'authorize risponderebbe `invalid_scope`, e la pagina di
consenso non si aprirebbe mai. Si dichiarano solo i cinque che OAuth sblocca
davvero.

**Lo stesso difetto ce l'avevamo noi**, dalla mattina: il 403 annunciava
l'ambito mancante anche quando non era concedibile — mandando il client in un
vicolo cieco con la voce di chi sa la strada. Adesso si annunciano solo gli
ambiti ottenibili.

**L'header si inoltra, non si riscrive.** La sfida che finisce in
`_meta["mcp/www_authenticate"]` è quella del server, tale e quale: una seconda
copia scritta nel ponte divergerebbe, e la sbagliata sarebbe l'unica che il
client legge. Solo su 401 e 403 — un 429 non si risolve riautorizzando.

**16 prove nuove, con le contro-prove eseguite**, e la catena misurata sulla
rotta vera: `tools/list` restituisce 13 strumenti, cinque con `oauth2` dentro
`_meta`, sette senza, uno `noauth`.

## ✅ RELEASE 2026.08.02-97 — il server MCP si collega a ChatGPT, con OAuth 2.1

Marco: *«rendere il server MCP remoto di Immaginia collegabile come app
personalizzata di ChatGPT mediante OAuth 2.1»*.

**Il motivo non era la comodità.** La schermata «Crea app» di ChatGPT non ha un
posto dove incollare un PAT: offre OAuth, «nessuna autenticazione» o mista.
`https://www.immaginia.com/mcp` non era scomodo da collegare — era
**incollegabile**. Il PAT resta intatto per il server locale e per i client già
configurati; accanto nasce un secondo modo di presentarsi.

| A che serve | Dove |
|---|---|
| Metadati della risorsa protetta | `/.well-known/oauth-protected-resource/mcp` (anche senza coda) |
| Metadati dell'authorization server | `/.well-known/oauth-authorization-server` |
| Registrazione dinamica | `POST /api/oauth/register` |
| Pagina di consenso | `GET /oauth/authorize` |
| Scambio e rinnovo | `POST /api/oauth/token` |
| Revoca | `POST /api/oauth/revoke` |

**Gli ambiti sono due, non otto.** Un client OAuth ottiene solo `projects:read`
e `projects:write`. Ticket, utenti e moderazione restano ai PAT — che li crea
una persona sapendo cosa sta creando, mentre un client OAuth si registra da
solo, e quello che può chiedere da solo è l'unica cosa che conta.

**⚠️ Due specifiche che si contraddicono.** MCP 2026-07-28 dice `SHOULD NOT`
mettere `offline_access` fra gli `scopes_supported` della risorsa protetta;
OpenAI dice che senza, ChatGPT perde l'accesso alla scadenza. Sembrava una
scelta fra chi violare, perché i due documenti condividevano una costante. Non
lo era: sono due documenti diversi, e separarli li soddisfa entrambi alla
lettera.

**⚠️ Le rotte sono state misurate.** In App Router una cartella che inizia con
`.` poteva essere ignorata dal router: i documenti di scoperta avrebbero
risposto 404 **senza nessun sintomo**, perché il PAT continuava a funzionare.
Verificato alla fonte e poi nel manifesto della build.

**Le prove: 79 nuove.** Tre delle nove categorie chieste non si eseguono senza
database; le loro *regole* sono funzioni pure e si eseguono tutte — codice
riusato, PKCE `plain` che combacerebbe, redirect diversa di una sola barra,
refresh già ruotato, un refresh speso come access token. Sta scritto in testa
al file di prova, così nessuno lo legge e conclude che il giro intero è coperto.

**⚠️ Cosa resta.** La UI di collegamento di ChatGPT vuole due metà: i metadati
(fatti) e gli errori dei tool con `_meta["mcp/www_authenticate"]` più
`securitySchemes`. La seconda riguarda il bridge. Senza, non fallisce niente:
il pulsante non compare.

## ✅ RELEASE 2026.08.02-96 — il pannello di controllo diventa un indice, e sul telefono si usa

Marco: *«la pagina admin è troppo disordinata, collaps le voci gestione
template e attività recenti, poi se riesci anche le altre. Fai in modo che a
livello mobile l'esperienza sia piacevole e non adattata. ci sono orrori di
visualizzazione»*.

### Gli orrori sono stati MISURATI, non immaginati

Prima di toccare una riga, `/admin` è stato aperto in un browser vero a 375×812
con le API finte. I numeri:

| | prima | dopo |
|---|---|---|
| larghezza del documento | **406px** su 375 → scorreva di lato | 375px |
| altezza della pagina | 5.440px (6,7 schermate) | **2.604px** (3,2) |
| pulsanti sotto i 44px | 11 | 1 (una casella di spunta dentro l'etichetta) |
| barra delle aree | 3 righe, ~300px | 1 riga che scorre |

Lo scorrimento orizzontale non era un dettaglio estetico: una pagina larga più
del telefono si trascina di lato mentre provi a scorrerla in giù, e ogni tocco
cade dove non volevi. Il colpevole aveva un nome e una misura — i tre pulsanti
in cima (Ticket, Aggiorna, Esci) in un `flex` senza `wrap`, che sbordavano di
31px.

### ⚠️ IL CONFINE: chiudere nasconde il contenuto, mai il numero

Finché a richiudersi erano migrazione e diagnostica (28/7), dietro il titolo
c'era **uno strumento**: chiuso o aperto non cambiava niente finché non lo
cercavi. Dietro «Commenti segnalati» c'è invece una **coda**, e tre
segnalazioni che aspettano non possono sparire perché ho deciso io che la
sezione è rara.

Quindi il conteggio vive nel titolo, cioè nella parte che si vede sempre — e in
ambra quando quel numero è gente che aspetta una risposta (segnalazioni,
feedback non letti) invece di un archivio. Un blocco con una coda dentro e
nessun conteggio è un difetto, non una scelta di stile: vorrebbe dire aprire
tredici blocchi per sapere se c'è del lavoro, cioè il problema che i blocchi
dovevano risolvere.

Corollario: aperto o chiuso si decide sulla **frequenza**, non sulla lunghezza.
I cinque contatori restano fuori dai blocchi perché si guardano ogni volta, non
perché sono corti.

### Una scelta motivata da un'emergenza va rivista quando l'emergenza finisce

Il recupero immagini era **l'unico pannello aperto**, e il commento del 28/7
diceva perché: *«è quello che serve ADESSO — un guasto che ha toccato tredici
progetti»*. Quel guasto è chiuso da cinque giorni, e intanto quel pannello
costava **1.259px**: su un telefono, una schermata e mezza di roba che nessuno
sta cercando. Adesso è chiuso come gli altri, resta il primo titolo della
manutenzione, e riaprirlo è un tocco.

### Il tetto ha fatto il lavoro per cui esiste

Richiudere una sezione costa tre righe nel file che la monta, e `page.tsx` era
a **904 righe contro un tetto di 911**: sette libere per otto sezioni. Il
budget ha bloccato la strada facile e provocato l'estrazione — è uscita
`admin-templates-section.tsx` (elenco, rinomina, riassegna, togli) con le
cinque `useState` che nessun altro leggeva, più nove import morti rimasti
dall'estrazione del 30/7. **676 righe, e il tetto scende con la misura.**

### La prova che sarebbe passata mentendo

`apriBlocco` cercava il blocco con `ancestor::details`. Ma certe sezioni ora
**non stanno dentro** un blocco: sono il blocco. Con `ancestor` la ricerca non
trovava niente, la funzione non apriva nulla — e l'attesa passava lo stesso,
perché un blocco chiuso il suo titolo lo mostra. Verde, col contenuto ancora
invisibile. Corretto in `ancestor-or-self`, e cinque suite aggiornate a
premere il titolo come farebbe una persona.

### ⚠️ La revisione dopo il push ha trovato sei difetti veri

Quattro lenti indipendenti sul diff, tre scettici per segnalazione: dodici
sospetti, trentaquattro confutazioni su trentasei voti. **Quattro delle sei cose
che ho poi corretto erano state confutate a maggioranza** — le ho tenute perché
le ho misurate io, e il voto degli scettici non è la verità.

I due che pesano di più: il pallino ambra dell'antifrode contava anche i casi
già decisi, quindi **non si sarebbe azzerato mai** (un numero che non torna a
zero smette di essere letto); e i titoli dei blocchi non erano più `<h2>` ma
`<span>` in grassetto — grassetto e heading si vedono uguali e si **ascoltano**
diversi. Poi: «coda non disponibile» nascosta dietro un blocco chiuso, un
conteggio che satura a 200 accanto a una card che dice 3.100, sedici campi sotto
i 16px (su iPhone fanno ingrandire la pagina, e la pagina ingrandita si trascina
di lato: lo scorrimento rientrava dalla finestra), la voce attiva della barra
fuori schermo arrivando da `?area=sistema`.

Quest'ultimo è costato **tre tentativi**, e i primi due sembravano giusti:
`offsetLeft` è relativo all'`offsetParent` e non alla barra; poi i conti erano
esatti ma eseguiti col carattere di ripiego ancora attivo — «Sistema» risultava
a 291px invece che a 536, un numero calcolato benissimo per una pagina che mezzo
secondo dopo non esisteva più. Un font self-hosted arriva sempre dopo il primo
disegno: non è un caso limite, è il caso normale.

### La prova che mancava

`e2e/smoke-admin-mobile.mjs`: tre larghezze (320/375/430) × niente scorrimento
orizzontale (anche con un blocco aperto) + nessun comando sotto i 44px + nessun
campo sotto i 16px + le cinque aree raggiunte per link. **Appena scritta ha
trovato altri due difetti che la misura a mano non vedeva.** 27/27.

**Verificato in browser a 375px**: documento largo quanto lo schermo, tredici
blocchi chiusi, un blocco aperto che non fa sbordare niente.

---

## ✅ RELEASE 2026.08.02-95 — il voto sulla roadmap: le regole, non il pulsante

**Voce 8 chiusa.** Il confine diceva: *«accanto, nel codice, c'è scritto "regole
di voto/moderazione: da definire". **Definirle è il lavoro**»*.

E infatti il pulsante è mezz'ora. Il lavoro sono sei regole, e ognuna esiste per
un difetto preciso. Stanno scritte in `lib/roadmap-voti.ts`, che è il posto dove
si va a leggerle.

### ⚠️ Il voto ORDINA, non promuove

È la regola che tutti si aspettano diversa, ed è la più importante. **Nessuna
soglia** sposta una richiesta da «proposto» a «in arrivo».

Una soglia automatica è **una promessa presa da un contatore**: cento persone
votano, la riga diventa «in arrivo», e adesso c'è un impegno che nessuno ha
deciso di prendere — su una cosa che magari costa tre mesi o dipende da un
fornitore. Il voto dice *cosa interessa* e in che ordine. Cosa si fa lo decide
chi lo farà, e la pagina lo scrive: *«non fanno partire il lavoro da soli»*.

Una prova cerca la parola «soglia» nei tre file e diventa rossa se compare.

### ⚠️ Il titolo pubblico non è il subject del ticket

Questa è la moderazione vera, e **era un buco aperto**: fino a oggi la roadmap
pubblica mostrava il `subject` **così com'è scritto dall'utente**. Bastava
promuovere un ticket con un insulto, un nome proprio o un indirizzo email
nell'oggetto per pubblicarlo sul sito.

Adesso c'è `roadmapTitolo`, che l'admin **riscrive**, e finché non l'ha
riscritto il pulsante «Pubblica sulla roadmap» resta spento.

### L'unicità sta nel database, non in un `if`

`UNIQUE(ticketId, userId)`: un account, un voto, revocabile. Due clic
ravvicinati e due schede aperte sono modi **normali** di mandare due volte la
stessa richiesta, e nessuno dei due produce un errore — stessa lezione del
lucchetto sulle proposte (rel. 87). Un `if` si supera correndo, un indice no.

Il tetto orario per persona è una difesa **diversa**: l'indice impedisce il voto
doppio sulla stessa richiesta, non a qualcuno di votarne trecento in un minuto
con uno script.

### Cosa non esce, e cosa si vota

Esce il titolo, lo stato e **un numero**. Non l'autore, non l'elenco dei
votanti: un elenco di chi ha votato cosa è un profilo di opinioni. I votanti si
leggono in un posto solo, e solo per avvisarli.

Non si vota ciò che è già fatto — il voto serve a decidere la coda, e da una
cosa fatta non si torna indietro. Resta visibile, perché sparire toglierebbe la
prova che il ciclo funziona.

### Il ciclo ticket → rilascio si chiude

Quando l'admin porta una richiesta a «fatto», chi l'aveva votata riceve una
notifica. **Una volta sola**, con lo stesso lucchetto delle notifiche dei
traguardi: qui parlerebbe a decine di persone insieme, e una notifica ripetuta
è un assillo.

### La pagina è in cache, il voto no

La roadmap è statica con 60 secondi di cache — giusto, è marketing. Ma «l'ho
votata io» dipende da chi guarda, e servire quel dato dalla cache vorrebbe dire
mostrare a una persona il voto di un'altra. L'elenco arriva quindi dal client, a
sessione già nota, e la vecchia query lato server è stata **tolta**: due
sorgenti per la stessa lista sarebbero due cose che divergono.

La lettura resta pubblica: `getAuthUser` e non `verifyAuth()`, o la roadmap
sarebbe diventata un'area riservata senza che nessuno l'avesse deciso.

### Un difetto trovato dalla prova in browser — nella prova

Il pulsante è ottimistico: il numero si muove subito, perché un contatore che
aspetta la rete sembra rotto. La parte delicata è il **ritorno indietro** quando
il server rifiuta — un voto che si vede sullo schermo e non c'è nel database non
dà nessun errore a nessuno.

La prova è andata rossa proprio lì. Ma il difetto era **suo**: il finto server
rispondeva sempre ripartendo dal numero iniziale, quindi dopo un voto e un
ritiro tornava 4 invece di 5. Il codice era giusto. L'ho corretto nel mock, non
nel componente — *un mock che mente fa cercare il difetto nel posto sbagliato*.

### Settima estrazione

Le rotte nuove hanno portato `admin.ts` a 1.157 su 1.146. I conteggi in cima al
pannello sono usciti in `lib/server/admin-conteggi.ts`, e il tetto è sceso a
**1.126**. Nel farlo è rimasta scritta una cosa che prima era implicita: quei
conteggi possono valere `null`, e `null` **non è zero** — zero vuol dire «non ce
n'è nessuno», `null` vuol dire «non sono riuscito a contarli».

---

## ✅ RELEASE 2026.08.02-94 — i warning del build sono dichiarati

**Punto 7 dell'audit**, e la prima cosa da dire è cosa **non** si poteva fare.

### Il warning non è nostro, e prometterne la sparizione sarebbe una bugia

```
./node_modules/@huggingface/transformers/dist/transformers.web.js
Critical dependency: Accessing import.meta directly is unsupported
```

Sta dentro la libreria, arriva da `speech-engine.ts` (i sottotitoli automatici),
e da questa parte non c'è **niente** da correggere. L'audit chiedeva di
«trasformarlo in un controllo bloccante»: preso alla lettera vorrebbe dire far
fallire il build per una riga che non dipende da noi — cioè fermare le consegne
per protestare contro qualcun altro.

### Il rischio vero è un altro, ed è quello che si chiude

L'audit lo dice nella colonna accanto: *«potenziale rottura dopo aggiornamenti
di Next/Webpack»*. Il pericolo non è **questo** warning: è che il prossimo
aggiornamento ne aggiunga uno **nuovo** e nessuno se ne accorga, perché ce n'era
già uno e la riga «Compiled with warnings» era diventata parte del paesaggio.

Quindi l'insieme dei warning adesso è **dichiarato**, con accanto il motivo per
cui ognuno è accettato. `scripts/check-build-warnings.mjs` gira dentro
`npm run check`.

### ⚠️ Guarda in due direzioni, come la coda

- Un warning **nuovo** è rosso: è la ragione per cui il controllo esiste.
- Un warning dichiarato che **sparisce** è rosso anche lui — vuol dire che
  qualcuno l'ha risolto e quella riga è diventata una bugia. È la stessa regola
  della coda canonica (rel. 73): *una lista che promette il passato smette di
  essere una lista.*

### Non tocca `npm run build`

Il gate lancia il build **lui** e ne cattura l'uscita, invece di mettere un
involucro attorno a `build`. Il motivo è che `build` è il comando che esegue
**Vercel**: infilarci uno script mio vorrebbe dire mettermi fra il deploy e la
produzione, e non vale il rischio per un file di log. Dentro `npm run check` il
gate **sostituisce** il passo `build`, quindi la corsa non ne fa uno in più.

### Prove — e le due controprove

`test:warnings` **2/2**. Poi, viste diventare rosse:

- togliendo l'impronta dichiarata (come se il warning fosse sparito) → **0/2**,
  perché cade sia il controllo che lo pretende sia quello che lo riconosce;
- facendo passare per warning una riga che prima veniva scartata → **1/2**, e il
  messaggio **nomina** la riga nuova invece di dire solo «rosso».

E c'è una riga di aiuto che compare solo quando fallisce: *un warning nuovo non
si aggiunge all'elenco senza averlo capito* — quell'elenco serve a distinguere
«lo sappiamo e sappiamo perché» da «è comparso e nessuno l'ha guardato».

---

## ✅ RELEASE 2026.08.02-93 — la pagina dei traguardi: un registro tenuto e mai aperto

**Voce 3 chiusa.** Il confine diceva: *«il singolo attestato si condivide dal
30/7 e il pannello Quest sta nella Dashboard: manca la pagina che li
RACCOGLIE»*.

### Ricopiare il pannello non sarebbe stato raccogliere niente

Sarebbe stata la stessa cosa due volte. Quello che nessuna superficie mostrava è
**quando** le cose sono successe — e il dato c'era già: `quest_notice`, la
tabella nata il 30/7 per non ripetere una notifica. Una riga per traguardo, con
la data. **Un registro tenuto per un anno e mai aperto.**

Adesso `/traguardi` mostra la cronologia in ordine di tempo, gli attestati con
il collegamento alla loro pagina di verifica, e il conto di livelli, percorsi e
sfide.

### ⚠️ La parola «registrato», che è tutta la voce

La riga di `quest_notice` si scrive la **prima volta che il sistema vede** il
traguardo, non quando è stato raggiunto. Chi aveva il livello Artigiano il 25/7
ha una riga datata **30/7**, il giorno in cui la tabella è nata.

Scrivere «raggiunto il 30 luglio» sarebbe stato falso in un modo che nessuno
potrebbe correggere: **la data vera non ce l'ha nessuno**. Quindi la pagina dice
«registrato», spiega da quando si registra, e chi non ha data se la vede
scritta — *«data non registrata»* — invece di riceverne una inventata. Una data
approssimata spacciata per esatta è peggio di una assente, perché quella assente
si vede.

La prova in browser controlla proprio quello: che in pagina **non compaia mai**
«raggiunto il &lt;data&gt;».

### Il modulo puro non traduce

Le sfide portano la loro **chiave i18n**, e a tradurla è il componente, che ha
`t`. È una regola già scritta in CLAUDE.md e già pagata una volta: una stringa
tradotta cotta in un modulo puro torna in italiano a chi usa l'inglese. Livelli
e percorsi invece **non si traducono**, per la scelta del 30/7: un attestato è
un documento, e il suo testo non cambia con la lingua di chi lo guarda.

Una chiave che non si riconosce **non sparisce**: si mostra com'è. Un traguardo
vinto con una sfida che nel frattempo abbiamo tolto dal catalogo resta un
traguardo vinto, e nasconderlo sarebbe togliere qualcosa a chi l'ha fatto.

### La pagina non è pubblica, e ha una porta

`noindex` in pagina **e** in `robots.txt`: qui dentro ci sono le sfide
settimanali e i percorsi a metà di una persona. Gli attestati — che sono fatti
per essere condivisi — hanno già la loro pagina pubblica e stanno sul profilo.

E si arriva dal pannello Quest: senza collegamento sarebbe una pagina che
nessuno trova, cioè la «funzione senza porta» che in questo progetto è già
costata tre volte.

### ⚠️ La prima prova in browser era verde senza aver guardato niente

Puntava a `/traguardi`, che sta dietro `protectServer()`. Senza sessione la
pagina rimandava a `/sign-in`, il ramo `else` non veniva mai eseguito, e la
prova stampava **«tutte le verifiche superate»** avendo verificato solo il
redirect.

È esattamente la trappola scritta in CLAUDE.md — *una verifica che passa per il
motivo sbagliato è peggio di una che manca* — e stavo per consegnarla. Adesso
sono due cose separate: la **protezione** si prova sulla rotta vera, il
**contenuto** su `/dev/traguardi-preview`, che è lo stesso schema già usato per
la Dashboard.

E anche il secondo giro è stato rosso, per una ragione che vale la pena
scrivere: `NEXT_PUBLIC_E2E` si inlinea **alla build**, non all'avvio. Avevo
costruito senza la variabile e avviato con la variabile: la rotta `/dev/*`
rispondeva `404` mentre `curl` trovava lo stesso il selettore nel payload RSC.
Il selettore c'era, la pagina no.

---

## ✅ RELEASE 2026.08.01-92 — le briciole di pane su tutte le pagine, non su due

**Voce 17 chiusa.** Search Console contava **3-4 elementi validi**, e il motivo
non era un difetto: `BreadcrumbList` esisteva solo su `/modelli/[slug]` e
`/modelli/[slug]/[template]` — **2 URL su 37**. Sulle altre trentacinque non era
mai stata scritta.

### La parte difficile era il confine, non il codice

Il confine diceva: *«la scala deve rispecchiare la navigazione vera, non
inventare livelli che nel sito non esistono, o Google la segnala come non
valida»*.

La tentazione ovvia era mettere le cinque pagine-strumento sotto
`Home › Strumenti › Collage`. **Non esiste nessuna pagina `/strumenti`**: quel
livello sarebbe stato un anello verso un indirizzo che non c'è — chi lo clicca
finisce su un 404 e Google marca la struttura non valida. Una briciola che
promette una pagina inesistente è **peggio** di nessuna briciola.

Quindi le pagine-strumento stanno a **un livello solo**, come sono davvero. E i
due rami che una gerarchia ce l'hanno per davvero — `/modelli` e `/blog` — la
tengono per intero, categoria compresa.

### Un componente solo per la nav e per la struttura

`<Briciole>` disegna la `<nav>` che si vede e il `BreadcrumbList` che legge
Google **dalla stessa variabile**. Non è una comodità: una struttura che non
corrisponde a ciò che c'è in pagina è esattamente ciò che Google marca come non
valido, e scriverle separate vuol dire due posti che col tempo divergono. Una
prova verifica che `briciolePer` sia chiamata **una volta sola** nel componente.

### I nomi sono scritti per una persona

`/immaginia-vs-canva` → «Immaginia o Canva?», non «Immaginia vs canva». Ricavare
il nome dall'URL sarebbe automatico e sbagliato: la briciola la legge una
persona, e quello è il testo che compare su Google. Una pagina che l'elenco non
copre **non prende un nome inventato**: non prende briciole, e il controllo
automatico intanto è già rosso.

### Due pagine non ne hanno, e c'è scritto perché

`/demo` è l'editor a schermo intero — la pagina non ha intestazione visibile per
scelta dal 25/7, e una briciola ruberebbe spazio all'area di lavoro. `/sign-up`
è un modulo: chi ci arriva deve compilarlo, e un percorso in cima è un invito ad
andarsene. L'elenco è corto e va difeso, non allungato.

### Il controllo che l'ha trovata, e che ha trovato anche i miei buchi

L'audit SEO adesso pretende, su **ogni URL della sitemap**, sia il
`BreadcrumbList` sia la briciola **visibile**. Solo il JSON-LD sarebbe una
struttura che non corrisponde al contenuto.

Al primo giro ha bocciato **quattro pagine**, tutte mie:

- `/pt_pt` e `/ru_ru` — avevo scritto a mano l'elenco delle home localizzate e
  ne avevo messe due su quattro. Adesso si deriva da `LANDING_LOCALE_CODES`: una
  lingua nuova domani entra da sola.
- `/rimuovi-sfondo` e `/genera-immagini` — credevo che tutte e cinque le
  pagine-strumento passassero da `ToolLanding`. Due no.

Da 2 URL su 37 a **35 su 37**, con le due mancanti nominate e motivate.

### E un rosso trovato per strada, che non era mio

Lo staging è diventato rosso su `test:e2e:ai-engine` con un messaggio preciso:
*«config.json non valido: 81 byte, attesi 82»*. Ho misurato **tutte e dieci** le
righe di `verified-models.ts` contro la revisione pinnata: **sette erano
sbagliate**, byte e sha256, e non corrispondevano né alla revisione pinnata né a
`main`. Non erano misure vecchie — erano **numeri mai presi**.

Le tre giuste erano i tre `.onnx`: gli unici file che qualcuno aveva davvero
scaricato.

Il risultato è che «rimuovi lo sfondo» e i sottotitoli automatici **rifiutavano
i propri modelli**, cioè si rompevano per colpa del controllo che doveva
proteggerli. Corrette con le misure vere, e c'è `npm run modelli:verifica` che
le riprende invece di ricopiarle: sta fuori da `npm run check` perché vuole la
rete e scarica 140 MB, e va lanciato quando un modello si aggiunge o si aggiorna.

---

## ✅ RELEASE 2026.08.01-91 — il caricamento passa alla versione nuova

**La causa vera, trovata dalla release 90:** UploadThing risponde *«Unsupported
operation»* perché l'SDK v6 chiamava `/api/uploadFiles`, un endpoint **ritirato**.
Non era la chiave e non era il file: era la strada.

### La notizia buona prima di tutto

I due percorsi usano endpoint **diversi**. Il browser passa da
`/api/prepareUpload` — e infatti i caricamenti dal sito **non sono mai stati
rotti**. Era chiusa solo la strada lato server, quella che usa l'assistente.

### Cosa cambia

`uploadthing` **6.12.0 → 7.7.4** · `@uploadthing/react` **6.6.0 → 7.3.3**.

### ⚠️ Serve una variabile nuova, e senza non parte niente

La v7 legge **soltanto `UPLOADTHING_TOKEN`**: `UPLOADTHING_SECRET` non viene più
guardata (contate le occorrenze nel pacchetto: otto contro zero). La simmetria è
quasi comica — è la stessa variabile che il controllo rotto della release 89
accettava per sbaglio quando *non* valeva. Adesso è l'unica che conta.

**Misurato il rischio invece di stimarlo**: senza il token il sito **regge** —
home, galleria, prezzi e demo rispondono tutte 200 e il log non ha errori — e si
fermano solo i caricamenti. Ma il percorso del browser oggi funziona, quindi
questa release **non si spinge prima** che la variabile sia su Vercel: rompere
l'unica strada sana per riparare quella chiusa non è un affare.

### Una trappola disinnescata per strada

La v7 si porta dietro `effect < 3.20.0`, con una vulnerabilità **high**
(GHSA-38f7-945m-qr2g): quattro vulnerabilità in dipendenze di **produzione**,
cioè `npm run check` rosso e CI rossa. Risolta con un `override` a
`effect@^3.20.0`, come già si fa qui per altri quattro pacchetti. Adesso è
**3.22.1** e l'audit di produzione dice **zero**.

### Il dominio dei file cambia, e sarebbe stato un difetto silenzioso

La v7 serve da `<app>.ufs.sh`, la v6 da `utfs.io`. `next.config.mjs` autorizzava
solo il vecchio: senza la riga nuova **ogni immagine caricata da oggi** sarebbe
stata rifiutata da `next/image` — e il difetto si sarebbe visto aprendo una
scheda, cioè tardi. (`fit-box` invece accettava già `.ufs.sh`: qualcuno l'aveva
previsto.)

### Un campo solo, deciso in un posto solo

L'indirizzo adesso è `ufsUrl`; `url` è deprecato e sparirà. Invece di scriverlo
a mano in tre punti c'è `indirizzoDelFile()` in `lib/uploadthing.ts`. Il ripiego
su `url` non è pigrizia: i file caricati **prima** di oggi hanno solo quello, e
un logo che sparisce da un Brand Kit perché abbiamo cambiato libreria sarebbe un
danno fatto a mano.

### E la classificazione sbagliata, corretta

*«Unsupported **operation**»* non è *«unsupported **file type**»*: la regola
larga si mangiava il caso specifico per via di una parola, e mandava a cercare un
problema nel file. Adesso il caso specifico viene prima e dice la cosa giusta —
che la libreria è troppo vecchia per l'API.

### Prove

`npm run check` **exit 0** · gate **420/420** · unitarie **1529/1529** · audit di
produzione **0 vulnerabilità** · budget rispettato (l'editor cresce di **140
byte**) · **staging 13/13**.

### ✅ CHIUSA — provata in produzione, non solo in laboratorio

`UPLOADTHING_TOKEN` era già in Production. Commit spinto, deploy `success`, e la
prova reale rifatta **attraverso il tool MCP**, non chiamando l'API a mano:

```
isError: false
id: a61960b4-bc3d-4cd3-aaef-e8cda5946203 · url: /editor/a61960b4-…
oggetti: 2 · asset: 1 · saltati: []
```

**`saltati` vuoto** è la riga che conta: nessun livello scartato in silenzio.
Prima dello stesso identico tentativo la risposta era `400 Unsupported
operation`. E nei tre tentativi falliti **non è rimasto nessun progetto
parziale** — l'atomicità della release 89 ha retto sul caso vero, non solo nella
prova.

---

## ✅ RELEASE 2026.08.01-90 — una correzione che non correggeva

**La release 89 è uscita in produzione e ha continuato a dire la stessa cosa di
prima.** Rispondeva ancora:

```
{ "error": "upload-fallito", "causa": "provider",
  "dettaglio": "Request to https://uploadthing.com/api/uploadFiles failed with status 400" }
```

`causa` era nuova, il dettaglio no. Cioè: avevo consegnato la struttura e non
l'informazione.

### Perché non mordeva

La funzione che cerca il corpo della risposta seguiva `cause` **per nome**.
L'SDK gira dentro Effect, e l'errore che arriva è un `FiberFailureImpl`: il
corpo sta in

```
e[Symbol.for("effect/Runtime/FiberFailure/Cause")].error.json
```

cioè dietro una chiave **Symbol**. `Object.keys` non le vede, e nemmeno un
accesso per nome. La ricerca tornava sempre `undefined`, in silenzio, e il
dettaglio ripiegava sul messaggio — che era esattamente quello di prima.

### Come l'ho scoperto, ed è il punto

Non rileggendo il codice: **riproducendo l'errore vero.** Ho messo una chiave
finta mia (`sk_live_finta…`, nessun segreto) e ho chiamato l'SDK per davvero,
poi ho camminato sull'oggetto lanciato stampando dove si trovasse `json`. In
sei righe di output c'era la risposta che il ragionamento non mi aveva dato.

**La lezione ha un nome vecchio in questo progetto**: *una funzione senza prova
in browser non è consegnata* (27/7, terza volta). Qui la stessa cosa in un'altra
stanza — **una diagnosi provata solo su un errore inventato da me non è una
diagnosi.** Le mie prove sintetiche erano tutte verdi, 18 su 18, e descrivevano
un oggetto che non esiste.

### Cosa cambia adesso

La ricerca cammina in ampiezza su `getOwnPropertyNames` **e**
`getOwnPropertySymbols`, con protezione dai cicli e dai getter che esplodono.
Verificata contro l'errore **vero** dell'SDK, non contro la mia imitazione:

```
causa: "credenziale"
dettaglio: "… failed with status 401 — il servizio risponde: Invalid API key ·
           la chiave UPLOADTHING_SECRET esiste ma il servizio la rifiuta …"
```

E fra le prove ce n'è una che ricostruisce la forma **misurata** — Symbol
compreso — più una con riferimenti circolari, perché una diagnosi che va in
stallo è peggio di una che non diagnostica.

---

## ✅ RELEASE 2026.08.01-89 — un caricamento che falliva senza spiegare

**Trovato da Marco usando davvero l'MCP**, e questa è la parte che conta: la
funzione era stata provata e dichiarata verde, ma nessuno l'aveva mai vista
fallire *da fuori*. `immaginia_create_complete_project` con un PNG in base64
rispondeva:

```
Immaginia API error: upload-fallito
```

Punto. Nessun modo di sapere se riprovare, cambiare file, o fermarsi e chiamare
una persona.

### Il server lo diceva già, e il ponte lo buttava via

Questa è la riga, nel bridge MCP:

```js
const detail = typeof payload.error === "string" ? payload.error : `HTTP ${response.status}`;
```

La rotta rispondeva `{ error: "upload-fallito", dettaglio: "<la causa>" }`. Il
bridge leggeva **solo `error`**. Il difetto non era il silenzio del server: era
un traduttore che scartava la metà utile della frase. Adesso passa `causa` e
`dettaglio`.

### E il dettaglio, a sua volta, non spiegava niente

Diceva *«Request to https://uploadthing.com/api/uploadFiles failed with status
400»*: nomina l'URL e il numero. È un «non ha funzionato» più lungo. Il motivo
vero sta nel **corpo** della risposta del servizio, che l'SDK conserva in `json`
e che noi non guardavamo. Adesso lo leggiamo — anche annidato sotto `cause` — e
lo classifichiamo in sei famiglie leggibili a macchina: `configurazione`,
`credenziale`, `tipo`, `limite`, `provider`, `rete`.

### ⚠️ Un controllo che passava per il motivo sbagliato

Il controllo della configurazione accettava `UPLOADTHING_SECRET` **oppure**
`UPLOADTHING_TOKEN`. L'SDK installato è la **v6.12.0**, e `UPLOADTHING_TOKEN`
non compare **nemmeno una volta** dentro quel pacchetto: è il nome della v7. Un
ambiente configurato alla maniera nuova passava il nostro controllo, poi
falliva più avanti con un errore del provider — cioè mandava le indagini su
UploadThing invece che sull'ambiente. È la stessa famiglia del test del proxy
immagini (27/7): *una verifica che passa per il motivo sbagliato è peggio di una
che manca*.

Adesso si pretende la variabile giusta, si controlla che cominci con `sk_`
prima di fare un giro di rete inutile, e se è impostata solo l'altra **lo si
dice**.

### ⚠️ Nessun segreto nel testo dell'errore

Il dettaglio viaggia fino all'assistente e finisce nei suoi log. Passa da
`senzaSegreti`, che cancella qualunque cosa somigli a una chiave (`sk_…`, token
lunghi) e taglia a 300 caratteri. Un messaggio d'errore è il posto più facile da
cui far uscire una credenziale senza accorgersene.

### La colpa non si sposta

`configurazione` e `credenziale` adesso rispondono **500**, non 502. Un 502 dice
«il servizio a valle ha detto no»: usarlo per una nostra chiave sbagliata manda
l'assistente a incolpare UploadThing di un errore nostro.

### Atomicità: era già vera, adesso è verificata

Il caricamento sta **prima** della `INSERT`, quindi un asset che non sale non
lascia un progetto a metà. Era vero per costruzione e non lo verificava nessuno:
ora una prova guarda l'**ordine** nel sorgente e una seconda pretende che il
`catch` **risponda** invece di ingoiare — perché un catch che tornasse una lista
vuota creerebbe il progetto lo stesso, senza immagini e senza dirlo. Controprova
fatta: mutando il `catch` la prova diventa rossa.

### Quello che questa release NON risolve

Il 400 di UploadThing **resta**. La chiave in produzione c'è ed è nel formato
giusto — se non lo fosse, `new UTApi()` fallirebbe prima con un altro messaggio
— quindi è il servizio a rifiutare, e il perché lo dirà il dettaglio adesso che
esce. Questa release non ripara la causa: **la rende leggibile**. È una
distinzione onesta, non una scusa.

---

## ✅ RELEASE 2026.08.01-88 — MUSA V2 calibrata, e la calibrazione dice di non toccare niente

**Voce 1 chiusa.** Il confine diceva: *«i numeri devono uscire da una
simulazione riproducibile. Una soglia scelta a mano e chiamata "calibrata" è
peggio del non averla»*. La calibrazione adesso c'è, gira con
`npm run musa:calibra`, e **la sua conclusione è di non cambiare la costante di
produzione** — con una ragione precisa.

### Perché una simulazione, e non i dati veri

Sui dati veri manca la cosa che serve: **il valore reale di un progetto**. Si
osservano i like, non se il progetto meritava quei like. Un feed che mostra
sempre gli stessi autori produce numeri splendidi — quegli autori vengono
aperti — e non c'è modo di sapere cosa si è perso.

Qui il valore vero lo decidiamo noi, e i segnali osservabili si **derivano** da
quel valore con rumore e con un **confondente**: le impression seguono la
popolarità dell'autore, non il valore. È il difetto vero dei feed — chi è già
visto viene visto ancora — e senza di lui ogni braccio sembrerebbe bravo.

### Tre errori miei, trovati misurando

1. **La prima simulazione non distingueva niente.** Segnali quasi puliti →
   tutti e tre i bracci a NDCG **0,94**. Una simulazione che dà lo stesso numero
   a un braccio buono e a uno cattivo non è una calibrazione, è una decorazione.
   Il rumore è stato alzato fino a rendere il comportamento osservato quello che
   è davvero: un proxy **debole** del valore.
2. **Due metriche erano sature.** «Varietà» contava i formati distinti: con
   cinque formati e venti posti usciva **1,000 sempre, per tutti**. Ed
   «esordienti» usava una soglia fissa che nel catalogo generato non prendeva
   mai nessuno. Adesso sono la quota del formato più presente e il quartile meno
   visto.
3. **⚠️ Con un seme solo il verdetto si ribalta.** Misurato:

   | seme | control | musa | musa2 |
   |---|---|---|---|
   | 1 | 0,880 | 0,886 | **0,906** |
   | 7 | 0,810 | 0,877 | 0,871 |
   | 42 | **0,869** | 0,861 | 0,867 |
   | 20260801 | **0,891** | 0,847 | 0,850 |
   | 999983 | 0,838 | 0,889 | **0,894** |

   Su due semi su cinque il controllo batte MUSA V2, su tre perde. Chiunque
   avesse guardato **una corsa sola** avrebbe scritto una conclusione, e
   l'avrebbe scritta con la faccia di un dato. Da qui si misura su cinque semi.

### E un quarto errore: la soglia del verdetto era troppo severa

La prima regola pretendeva che il guadagno superasse la **dispersione fra i
semi**. Con quella regola una configurazione che vince su **tutti e cinque** i
semi veniva dichiarata «indistinguibile dal rumore»: la variabilità fra cataloghi
diversi è molto più grande della differenza fra due configurazioni sullo *stesso*
catalogo. Sarebbe stato uno strumento di calibrazione **incapace di raccomandare
qualunque cosa** — un falso negativo per costruzione.

Il confronto è **appaiato**, quindi la domanda giusta è il segno seme per seme:
vincere su cinque semi per caso ha probabilità 1 su 32.

### Cosa dice la calibrazione

Media su cinque semi, catalogo di 400 progetti e 120 spettatori:

| braccio | qualità | dispersione | concentrazione | esordienti | sovrapposizione |
|---|---|---|---|---|---|
| control | 0,858 | 0,081 | 0,180 | 0,000 | 1,000 |
| musa | 0,872 | 0,042 | 0,140 | 0,000 | 1,000 |
| musa2 | **0,878** | 0,056 | 0,142 | 0,002 | 0,834 |

MUSA V2 è il migliore in media, **ma i tre distano meno della loro dispersione**:
la risposta onesta è che a questo campione non si distinguono.

La spazzolata dei tetti direbbe di alzare `maxCraftContribution` da 1,1 a 8
(+0,040, e vince su tutti i semi). **E qui la calibrazione si ferma da sola**,
perché quel numero dipende quasi tutto da un'assunzione mia:

| quanto `craft` dice del valore | tetto consigliato |
|---|---|
| 0,10 | 1,1 (cioè quello di oggi) |
| 0,25 | 2,2 |
| 0,55 | 8 |
| 0,80 | 8 |

Il tetto scelto a occhio il 24/7 è **giusto se la cura del canvas dice poco o
niente del valore**, e sbagliato di sette volte se dice parecchio. Quale delle
due sia vera **è misurabile sui dati veri** — correlazione fra `canvasCraftScore`
e le aperture *a parità di impression* — e nessuno l'ha misurata.

Quindi: **non si tocca niente**. Il risultato di questa voce non è un numero
nuovo, è sapere **da cosa dipende** il numero e cosa misurare per deciderlo.

### Una cosa che nessuno dei tre bracci fa

Gli **esordienti** — il quarto meno visto del catalogo — non entrano nel feed in
nessun braccio (0,000 e 0,002). Il termine `fairOpportunity` esiste in MUSA V1
proprio per questo, e in questa simulazione non basta. Il meccanismo che li fa
entrare è il peso sulla cura: a `craft = 12` la quota sale a 0,275.

### Il pannello storico

Il funnel per versione c'era già, ma è un **totale su trenta giorni**: dice chi
ha vinto, non **quando**. Un braccio che peggiora da tre settimane e uno che è
sempre stato così danno lo stesso numero. Adesso c'è il tasso di apertura
settimana per settimana, per braccio — e si guarda il **tasso** e non le
impression perché i tre bracci non ricevono lo stesso traffico. Le settimane
sotto le 50 impression sono in grigio con scritto «pochi dati»: una percentuale
che balla su numeri piccoli, letta come tendenza, fa prendere decisioni su
niente.

---

## ✅ RELEASE 2026.08.01-87 — l'assistente propone, Marco conferma

**Voci 20 e 21 chiuse.** Con loro finiscono le **cinque richieste MCP** che
Marco aveva scritto il 31/7: creare (79–82), i ticket (83), il codice via PR
(83), gli elementi mancanti (84) e adesso moderazione e utenti.

### Un meccanismo solo per tre cose

Moderare un account, cambiargli il ruolo, mandargli un avviso: sembrano tre
lavori, e la parte che conta è identica — **una riga che non ha ancora fatto
niente** e che aspetta una persona. Tre tabelle sarebbero tre posti dove
dimenticarsi di controllare lo stato, e basta dimenticarlo **una volta** perché
un'automazione agisca da sola.

### ⚠️ Il lucchetto: un avviso parte una volta sola

Marco l'aveva scritto nel confine: *«un avviso è una mail a persone vere: parte
una volta sola»*. Due clic ravvicinati, due schede aperte, un ritentativo della
rete: sono **modi normali** di mandare la stessa mail due volte, e nessuno di
loro produce un errore.

L'approvazione perciò **passa dallo stato**: si aggiorna la riga
`WHERE "stato" = 'in_attesa'` e si agisce **solo se quella `UPDATE` ha morso**.
Chi arriva secondo non trova più niente, e il pannello glielo dice con parole
sue — *«qualcun altro l'ha già decisa: niente è stato rifatto»* — perché
raccontarlo come un guasto farebbe **riprovare**, cioè esattamente quello che il
lucchetto esiste per impedire.

Il costo di sbagliare al contrario è che qualcuno riprova. Il costo di sbagliare
in questo verso è una mail doppia a una persona vera. Non è un pareggio.

### Cosa non si può proporre, e perché

- **`superuser`.** Quel ruolo si assegna solo dalla migrazione. Un'automazione
  che potesse proporlo sarebbe una scala verso il pannello di controllo. E il
  superuser resta intoccabile anche in fase di applicazione: il controllo sta
  nella `WHERE` della `UPDATE`, non in un `if` che si può saltare.
- **Il piano e la quota di spazio.** Non sono campi: si **derivano**
  dall'abbonamento. Un secondo posto dove scriverli sarebbe un secondo posto
  dove sbagliarsi su chi ha pagato — e lo direbbe Stripe, un giorno, con dei
  numeri diversi dai nostri. Sta scritto nella descrizione dello strumento.
- **Cancellare un account.** Non è reversibile, quindi non esiste.

### Gli indirizzi email non escono

`immaginia_list_users` dà id, nome, `@handle`, ruolo, iscrizione, ultimo accesso
e numero di progetti. **Niente email, niente telefono, niente data di nascita.**
Per decidere cosa proporre non serve un indirizzo, e un indirizzo che esce di lì
è uscito per sempre: finisce nella cronologia di una chat, in un log, in un
contesto che nessuno ripulirà. È la stessa regola dell'elenco dei ticket.

### Gli ambiti dicono `propose`, non `write`

`users:read`, `users:propose`, `moderation:propose`. Il nome è una promessa
mantenuta dalle rotte: **non esiste nessuna via** per cui un token applichi da
solo una limitazione, un cambio di ruolo o una mail. Un ambito chiamato
`users:write` avrebbe fatto credere il contrario a chiunque lo legga fra sei
mesi — ed è su quella lettura che si fanno i danni.

### La porta, e cosa non c'è dentro

La scheda nel pannello è ambra e tratteggiata come le bozze dei ticket, e ogni
riga dice **«in attesa · non applicata»**: chi scorre di fretta deve capirlo
senza leggere. Il testo di un avviso è **leggibile prima** di approvarlo — è una
mail, e non si richiama.

Non c'è nessun **«approva tutte»**. Approvare in blocco è il modo più veloce per
approvare senza guardare, e qui dentro ci sono limitazioni di account e mail a
persone vere: la lentezza è la funzione.

### Un difetto trovato dalla prova in browser

Decidendo l'**ultima** proposta la scheda spariva — e con lei l'unica frase che
diceva se l'azione era partita. Chi approva vedeva il pannello svuotarsi senza
sapere se aveva limitato un account o premuto a vuoto. Finché c'è un esito da
raccontare, adesso la scheda resta.

### Uno strumento che si sarebbe rotto da solo

`immaginia_propose_user_change` era nato come `z.union` di due oggetti stretti.
Un'unione produce `anyOf`, che **non porta `additionalProperties: false`** in
cima — e c'è una prova che pretende quella riga su ogni strumento, giustamente.
È diventato un oggetto solo con `tipo`, e la coppia giusta di campi la controlla
il server dicendo **quale manca**: un avviso senza testo sarebbe una proposta
che, approvata, non fa niente, e chi l'ha approvata crederebbe di aver scritto a
qualcuno.

### Quinta e sesta estrazione

Le rotte nuove hanno sfondato di nuovo i tetti: `admin.ts` a 1.177 su 1.146 e il
pannello a 918 su 911. Come sempre si estrae — `lib/server/admin-segnalazioni.ts`
(la coda dei commenti segnalati) e `admin/use-report-actions.ts` (il gesto
ottimistico con ripristino).

---

## ✅ RELEASE 2026.08.01-86 — un account limitato adesso sa di esserlo

**Nessuna voce della coda si chiude qui.** Questa consegna nasce da una verifica
della release 85 fatta da capo, e porta due cose: **un difetto vero trovato
rileggendo il codice appena consegnato**, e **tre numeri dichiarati che non
erano quelli veri**.

### Il difetto: il blocco c'era, il messaggio no

La release 85 ha messo il controllo sulla strada, ed è la parte difficile: chi è
limitato riceve **403 `account-limitato`** sia da `publish` sia da `comments`,
anche chiamando le API a mano. Poi ho seguito quel 403 fino allo schermo, e non
ci arrivava.

- `use-publish-design.ts` aveva un ramo per `no-handle` e **tutto il resto in un
  `else`**: chi era stato limitato leggeva *«Pubblicazione non riuscita.»*
- `comments.ts` faceva `throw new Error("failed")` per **qualunque** risposta non
  ok: chi era stato limitato leggeva *«Non è stato possibile pubblicare il
  commento»*.

Sono i messaggi di un **guasto**. Chi li legge non conclude «sono stato
limitato»: conclude «il sito è rotto», e **riprova** — invece di scrivere a
Supporto, che è l'unica azione utile che gli resta. Una moderazione che non si
spiega non è moderazione: è un difetto travestito, e per giunta fa arrivare al
supporto una segnalazione sbagliata.

Adesso tutte e due dicono la stessa frase, in 32 lingue: *«Il tuo account è
limitato: per ora non puoi pubblicare né commentare. Se pensi sia un errore,
scrivici da Supporto.»*

### ⚠️ Il motivo NON arriva a chi è stato limitato, ed è voluto

L'API restituisce anche `motivo` — la nota che il moderatore ha scritto nella
finestra della console. **Non viene mostrata.** È una nota interna, scritta per
lo storico e per chi rivedrà il caso, non un messaggio per la persona: «like
comprati» detto in faccia a qualcuno è un'accusa, e la console non è il posto
dove si scrivono le accuse. Una riga della prova in browser verifica che quella
stringa **non compaia** sullo schermo.

### La controprova è metà della prova

Una prova che verifica solo «compare il messaggio giusto» diventa verde anche se
quel messaggio comparisse **sempre** — cioè anche a server caduto, accusando di
essere limitato chi non lo è. Nello stesso file, con lo stesso gesto, si fa
rispondere **500** e si pretende il messaggio generico. Se i due casi non si
distinguono, la prova cade. È la lezione del 27/7 sul proxy immagini: quando un
endpoint ha più motivi per fallire, si guarda il **corpo**, non il numero.

E il blocco sta su **due** rotte, quindi la prova ne apre due: provarne una sola
avrebbe lasciato l'altra a dire «Pubblicazione non riuscita» per sempre.

### I tre numeri che non erano quelli veri

Rimisurati sulla macchina, non ricopiati:

| Dichiarato | Vero | Dove stava scritto |
|---|---|---|
| gate di coerenza **378** | **379** | note della release 85 |
| staging **12/12** | **13/13** | note della release 85 e `docs/STATO.html` |
| unitari **1296/1296** su 223 suite | **1462/1462** su 260 | `docs/STATO.html` |

Il 12/12 è quello che spiega gli altri: le suite erano dodici finché
`test:mcp-grafici` è entrata nel gruppo `editor` — cioè **nella release 85
stessa**, poche righe più in là dello stesso commit. Il conteggio non è un
dettaglio di stile: è l'unico modo che ha chi legge per sapere se una corsa ha
guardato tutto. Anche `resilienza 41/41` (vero: **48**) e il peso dell'editor
erano fermi a una misura vecchia.

### Trovate strada facendo

- **La coda di `docs/STATO.html` prometteva ancora un blocco che non c'è più.**
  La voce «MCP: moderare i contenuti» diceva *«si appoggia alla voce sulle
  azioni di moderazione vere, che va fatta prima»* — fatta dalla release 85, tre
  ore prima. Il controllo automatico non se n'era accorto perché cerca la
  **frase canonica** della voce (che è giusta e deve restare): la motivazione
  accanto è testo libero, e il testo libero invecchia da solo.
- **La CI era rossa su `main`, e non per colpa del codice.** La release 84 aveva
  messo `test:mcp-grafici` dentro `npm run check`, cioè nel job che **non
  installa i browser**: `browserType.launch: Executable doesn't exist`. La
  release 85 l'ha spostata nel gruppo `editor` e ha rimesso il ramo verde. Vale
  la pena scriverlo: una prova che apre un browser va in un gruppo del browser,
  sempre.

### Prove — e la controprova, vista diventare rossa

Unitarie **1462/1462** su 260 suite · coerenza roadmap **390/390** · resilienza
**48/48** · budget EXIT=0 · `smoke-account-limitato` **9/9** (nuova) · staging
**13/13**, contate.

Poi ho tolto la correzione dai due file, **ricostruito**, e rilanciato la prova:
**4 rossi su 9** — due per superficie — mentre i due controlli del caso 500
**restano verdi**. Servivano due risposte e le dà tutte e due: che la prova sa
fallire, e che i due casi non collassano in uno. Ripristinata, ricostruita,
riverificata.

E anche stavolta il fine riga ha morso: lo script che toglieva la correzione non
trovava niente, perché `comments.ts` sta su disco con **CRLF**. Non ha stampato
`ok`: si è fermato, perché era scritto con `assert`. È lo stesso inciampo delle
release 81 e 85 — l'unica differenza che conta è se lo strumento fallisce a voce
alta.

---

## ✅ RELEASE 2026.07.31-85 — le azioni di moderazione vere

**Voce 2 chiusa**, e con lei si sblocca la voce 20 — che aspettava proprio
questa, perché non si può *proporre* un'azione che non esiste.

### Il difetto era scritto nel codice, in chiaro

`admin-abuse-console.tsx` dichiarava, nel suo stesso commento: *«nessun account
viene bloccato da qui — la console fa vedere e imparare, non punisce»*. Era
onesto, ed era il difetto: **una coda che segnala e non permette di fare niente
è una lista che si guarda.** Adesso non lo dice più, perché non è più vero — e
c'è un controllo che verifica che quella frase non torni.

### Le due regole di Marco sono la stessa scelta

Il confine diceva: *«ogni azione dev'essere REVERSIBILE e lasciare scritto CHI
l'ha presa»*. Sono due cose sole se si sceglie bene dove tenerle: qui **non
esiste uno stato da aggiornare**. Esiste un registro che si **aggiunge e non si
tocca**, e lo stato corrente è l'**ultima riga**.

- Annullare = scrivere `riabilita`, non cancellare la storia.
- Chi ha deciso resta scritto per sempre, perché niente viene sovrascritto.
- Fra sei mesi si ricostruisce cos'è successo a un account riga per riga,
  invece di trovare un booleano senza padre.

Una `UPDATE` messa lì un giorno per «semplificare» perderebbe **tutte e due**
insieme, in silenzio: c'è un controllo del gate che la vieta.

### Tre azioni, e nessuna quarta

`limita` (resta dentro, non pubblica e non commenta) · `sospendi` (uguale, ma a
scadenza: **passata la data torna libero da solo**, altrimenti «sette giorni»
diventa «per sempre, se nessuno se ne ricorda») · `riabilita`.

Nessuna cancella un account: una cancellazione non è reversibile, quindi non
esiste. È una riga di prova, non una buona intenzione.

### Il blocco sta sulla strada, non nei pulsanti

Il controllo è dentro `POST /publish/:projectId` e `POST /comments/:designId`,
**prima** della scrittura. Un blocco che vale solo per l'interfaccia non è un
blocco: chi apre le API a mano deve trovare la stessa porta chiusa, e un
controllo messo *dopo* la `INSERT` non è un controllo — è un messaggio di errore
su una cosa già successa. Una prova verifica **l'ordine**, non la presenza.

### ⚠️ Cede «aperto», ed è una decisione scritta

Se la query fallisce — tabella non ancora migrata, database irraggiungibile per
un istante — bisogna decidere cosa vale il silenzio. Cedere **chiuso** vorrebbe
dire *tutti bloccati* finché il database non torna, e prima della migrazione
sarebbe il blocco totale del prodotto. Un difetto di moderazione che colpisce
chi non ha fatto niente è peggio del caso che dovrebbe impedire.

### Tre estrazioni in un giorno, e due tetti scesi

Le rotte nuove hanno sfondato **due** budget: `admin.ts` a 1.226 su 1.190 e
`social.ts` a 1.121 su 1.105. Terza e quarta volta in un giorno, stessa risposta
di sempre: **si estrae, non si alza**. Sono nati
`lib/server/admin-analytics.ts` (le tre sezioni dell'analitica) e
`lib/server/social-notifiche.ts` (le tre query della campanella). I tetti sono
scesi con la misura: **1.146** e **1.094**.

### Trovate strada facendo

- **Un `replace` che non ha morso**, di nuovo. Un mio script Python ha stampato
  `ok` senza cambiare niente — i fine riga: cercavo CRLF in un file LF. È
  **esattamente** l'errore della release 81, ripetuto dalla stessa persona che
  l'aveva scritto nella roadmap. Rifatto con lo strumento che fallisce a voce
  alta invece di stampare `ok`.
- **Una prova che non trovava il testo**: `social.ts` sta su disco con CRLF, e
  una ricerca scritta con `\n` torna −1. `slice(-1)` non dà errore, e una prova
  scritta con meno attenzione sarebbe diventata **verde confrontando due −1**.
- **Una controprova che non mordeva**: per due giri ha detto «verde» anche col
  codice rotto, perché la mutazione colpiva la rotta sbagliata (`replace` con
  una stringa cambia la **prima** occorrenza, e `crypto.randomUUID()` compare
  prima in `publish`). Corretta, l'asserzione sull'ordine passa da `true` a
  `false`: adesso so che sa diventare rossa.
- **Il budget che pescava il proprio commento**, quinta volta: la regola che
  vieta `= ANY(${array})` bocciava il file che ne *spiegava* il divieto accanto
  alla soluzione giusta. Adesso guarda le righe di codice.

---

## ✅ RELEASE 2026.07.31-84 — il QR e i grafici a torta e a linea

**Voce 18 chiusa.** Ed è chiusa correggendo prima di tutto una cosa che avevo
scritto io.

### La ragione che teneva ferma il QR era sbagliata

La coda diceva: *«`qr-code-styling` non parte fuori dal browser
(`window is not defined`), quindi il QR vuole o un DOM finto — una dipendenza
pesante per un elemento solo — oppure un codificatore scritto da noi, come fu
per la GIF»*.

**La misura era esatta, la conclusione no.** `qr-code-styling` *disegna*, e per
disegnare gli serve il DOM. Ma il pezzo che **calcola** il codice è un'altra
libreria — `qrcode-generator` — che è pura, è MIT, e stava **già nell'albero
delle dipendenze**: ci arriva proprio da `qr-code-styling`. Verificata il 31/7
lanciandola in Node: 25×25 moduli, nessun errore.

Non serviva né un DOM finto né un codificatore nuovo. Serviva **guardare di cosa
era fatta** la libreria che avevo dichiarato inutilizzabile — e non l'avevo
fatto. È entrata fra le dipendenze **dirette**: prenderla di rimbalzo funziona
finché `qr-code-styling` non cambia idea.

### Il QR esce vettoriale, e ha due controlli che potrebbe non avere

L'editor oggi mette il QR come PNG; qui esce come **rettangoli veri** — si
ricolora con un clic e si stampa a qualunque misura. *Un QR sgranato non è
brutto: è un QR che il telefono non legge.*

I moduli scuri si **uniscono in orizzontale**: su `www.immaginia.com` sono 310
moduli e 166 rettangoli. Non cambia un pixel, e dimezza i livelli dentro il
gruppo.

I due controlli sono lì perché **il difetto non dà nessun errore**: il quadrato
c'è, sta nel posto giusto, e la fotocamera non lo prende.

1. **Scuro su chiaro.** Gli scanner cercano il contrasto in quel verso; un
   codice invertito lo legge solo qualche telefono.
2. **Contrasto almeno 3:1.** Sotto, in una stanza normale la fotocamera non
   separa più i moduli dallo sfondo.

Una coppia di colori che rompe una delle due **non viene disegnata**: il livello
è saltato e il motivo torna scritto — «contrasto 2,8:1 fra #999999 e #FFFFFF,
sotto il minimo 3:1». Consegnarlo lo stesso sarebbe peggio del non consegnarlo,
perché un QR che non funziona nessuno lo riprova.

E la **zona di silenzio** di 4 moduli sta *dentro* il lato chiesto: fa parte del
codice, non è un margine estetico da togliere.

### Torta e linea: poligoni, e il motivo è una trappola di Fabric

`charts.ts` disegna gli spicchi con un arco (`fabric.Path`, comando `A`). Qui
non si poteva: un figlio di gruppo va scritto con `left`/`top` **già calcolati**,
e il riquadro di un tracciato con arco Fabric lo ricava **dopo** aver convertito
l'arco in curve di Bézier. Il mio riquadro e il suo non coinciderebbero al
pixel — nessun errore, spicchi spostati di un capello, e ci si accorge dalla
torta stampata.

Un poligono invece ha il riquadro **esatto**: è il minimo e il massimo dei suoi
punti, la stessa identica cosa che calcola Fabric. Campionando l'arco ogni 2°
lo scostamento dalla curva vera è R·(1−cos 1°) = **0,026 px** su raggio 170.
Sotto il pixel, e soprattutto *calcolabile* invece che sperato.

La griglia del grafico a linea è fatta di rettangoli e non di `fabric.Line`:
sta in CLAUDE.md fra i difetti già pagati — dentro un gruppo la Line non
compensa lo `strokeWidth` e la riga si sposta.

**Chi non dice `stile` ha ancora le barre.** Il valore di riposo è l'unica cosa
che protegge le chiamate scritte prima della rel. 84: cambiarlo avrebbe cambiato
in silenzio il risultato di chi non ha cambiato niente.

### La prova che serviva davvero è in browser

Le 28 prove pure verificano la geometria che ho calcolato **io**. Ma `left` e
`top` di un figlio dentro un gruppo non sono una mia scelta: sono la traduzione
verso il sistema di coordinate di Fabric, e lì si può avere ragione a tavolino e
torto sullo schermo.

`e2e/smoke-mcp-grafici.ts` dà il JSON del compilatore vero a un **Fabric vero in
un browser vero**, e poi guarda i **pixel**:

- la **torta**: 360 campioni su un cerchio dentro gli spicchi. Zero pixel del
  colore del foglio = nessuna fessura;
- il **QR**: si legge il centro di ogni modulo e si **ricostruisce la matrice**,
  confrontandola con quella attesa. 625 moduli, 625 giusti. È una lettura, non
  una somiglianza;
- la **linea**: la polilinea deve restare un tratto — 24 pixel su 2301 — e non
  chiudersi nella macchia che si otterrebbe con un `fill` pieno.

**Controprova fatta**: rompendo di proposito l'unione delle corse (`+1` sulla
lunghezza), la prova del QR è diventata rossa con 149 moduli sbagliati su 625.
Una verifica che non sa diventare rossa non è una verifica.

---

## ✅ RELEASE 2026.07.31-83 — le bozze ai ticket, e il codice che passa da una PR

**Voci 19 e 22**, tutte e due decise da Marco: *«prepara, io confermo»* per i
ticket, *«una PR, tu approvi»* per il codice.

### Voce 19 · Non esiste un modo di mandare, ed è il punto

Ci sono due ambiti nuovi — `tickets:read` e `tickets:draft` — e **non ce n'è un
terzo**. Non esiste una rotta che invia, non esiste uno strumento che invia, non
esiste un permesso che invia. **Un permesso che non c'è è l'unico che non si può
usare per sbaglio**, e un messaggio partito a nome nostro non si richiama.

### Il confine sta sulla LETTURA, non sulla scrittura

Le bozze si filtrano nella rotta che legge **il cliente**, non fidandosi di chi
scrive: una riga che nascesse per sbaglio con `bozza = false` sarebbe già
partita. Nel pannello di chi approva, invece, **si vedono** — una bozza
invisibile anche lì sarebbe una risposta preparata e persa, cioè peggio del non
averla.

### La porta per approvare, che è quello che rende vera la decisione

Senza, la bozza si scriverebbe e resterebbe lì per sempre: **una funzione senza
porta**, difetto che questo progetto ha già pagato tre volte. Nel thread admin
la bozza è gialla, tratteggiata, con **«NON inviata»** in cima e due pulsanti.

Non somiglia a una risposta **di proposito**: chi scorre di fretta deve
capirlo senza leggere, o concluderà di aver già risposto.

### Approvare toglie il flag, non copia il testo

Copiandola in una riga nuova si perderebbe `bozzaDi`, e fra sei mesi non si
saprebbe più che quella risposta l'aveva preparata un'automazione. **La data
invece si aggiorna**: nel thread del cliente il messaggio deve comparire quando
è *partito*, non quando un'assistente l'aveva scritto — altrimenti spunta in
mezzo a una conversazione vecchia e sembra sempre stato lì.

### Due dettagli che sembrano piccoli

**Il default della colonna è `false`.** Se nascesse `true`, ogni risposta già
letta dai clienti sparirebbe dai thread in un colpo solo.

**L'elenco dei ticket non porta fuori le email.** Per preparare una risposta non
serve l'indirizzo, e un indirizzo che esce di lì è uscito per sempre.

### La rotta era esattamente al tetto, e la funzione ha pagato il suo posto

`admin.ts` stava a **1190 righe su 1190**: qualunque rotta nuova lo sfondava, e
infatti l'ha sfondato (1246). Come alla release 67, la risposta non è alzare il
limite — *un budget che si alza non è un budget* — ma spostare. Sono nati due
moduli: `lib/server/ticket-bozze.ts` (cosa succede a una bozza, `decidiBozza`
compreso) e `lib/server/admin-ticket-letture.ts` (il contatore e l'elenco). La
rotta è tornata a **1180** ed è di nuovo solo controllo d'accesso.

Non è cosmesi: il difetto vero che questo evita è avere **due posti** che
decidono cosa succede a una bozza, di cui uno aggiornato e uno no. Un controllo
nuovo lo impedisce — la prova pretende che `admin.ts` chiami `decidiBozza` e che
non contenga più nessuna SQL sulle bozze.

Le due letture **propagano l'errore di proposito**, ed è dichiarato nell'elenco
di `check-resilience.mjs`: un elenco vuoto e un elenco irraggiungibile non sono
la stessa cosa, e a deciderlo è la rotta. Il permesso di propagare non è gratis:
due controlli nuovi verificano che chi le chiama le avvolga davvero in un `try`.

### Voce 22 · Il codice passa da GitHub, non dal nostro token

Documentato in `docs/CONDIVIDERE-CON-CHATGPT.md`. Il token MCP **non tocca il
repository, e non deve**: un permesso che scrive nel codice è un permesso che,
se esce, **manda in produzione qualunque cosa** — e un token dentro una chat
esce più facilmente di uno in un file di configurazione. Sono due domini di
fiducia diversi, e tenerli separati vuol dire che la fuga di uno non è la fuga
dell'altro.

Il token GitHub è a permessi ristretti: `Contents` e `Pull requests`, e
soprattutto **`Workflows: nessuno`** — senza quel permesso ChatGPT **non può
disattivare i controlli** che dovrebbero bocciare il suo codice.

**🔑 Una riga resta a Marco**: attivare la protezione di `main` su GitHub.
Finché non c'è, «su main non si scrive» è una convenzione — e le convenzioni si
dimenticano.

### Prove

**16 unitarie** sul confine, non sulla funzione: il thread del cliente filtra in
SQL, il pannello admin invece mostra, la migrazione nasce `false` ed è
idempotente, approvare aggiorna la data, e — la più importante — **non esiste
una rotta che invia**, verificato al contrario. Se un giorno qualcuno
aggiungesse `POST /tickets/:id/invia`, quella riga diventa rossa.

**MCP end-to-end 33/33**, incluso il controllo che **nessuno strumento** abbia
un nome che parli di inviare, e che la risposta della bozza dica a chiare
lettere che non è partita: un assistente che legge `ok` può concludere di aver
risposto, e dirlo a chi lo usa.

## ✅ RELEASE 2026.07.31-82 — icone, adesivi, cornici e grafici · e un difetto spedito ieri sera

**Voce 18, il resto.** Più una correzione che va detta per prima.

### 🔴 Ho spedito la release 81 con lo strumento MCP non aggiornato

La 81 annunciava bottoni, tabelle e **caroselli**. Lo **strumento** MCP non è
mai stato aggiornato: una sostituzione automatica è andata a vuoto e ha stampato
«ok» lo stesso — io ho letto quell'«ok» e sono andato avanti.

Conseguenza: `pagine` non era dichiarato nello schema dello strumento, che è
`.strict()`. **Un assistente che chiedeva un carosello se lo vedeva rifiutare
dal suo stesso strumento**, mentre il server lo accetta senza problemi. Nessun
errore da nessuna parte: solo una funzione annunciata e non usabile.

**È la terza volta oggi** che una sostituzione cieca produce un no-op
silenzioso. Le prime due le ha prese il gate; questa no, perché nessun controllo
guardava *lo strumento*.

**Adesso lo guarda**: nove controlli verificano che ogni tipo di livello sia
dichiarato **sia nel server sia nello strumento**. Se domani uno dei due
cambia da solo, diventa rosso e nomina il tipo.

### Le icone sono tracciati, non immagini

Le 48 icone del pannello sono componenti React: non esiste un file da leggere.
Nel browser l'editor fa `renderToStaticMarkup(<Icon/>)` e passa l'SVG a Fabric —
qui si fa **la stessa identica cosa**, ed è la ragione per cui l'icona creata
dall'assistente è **la stessa** che si ottiene cliccandola.

Incollarla come immagine sarebbe stato più corto e avrebbe dato un'icona
**morta**: non si ricolora, non si ingrandisce senza sgranare. Estraendo il
tracciato si ottiene un oggetto Fabric vero.

E si chiedono **per nome** (`"instagram"`), non per indice: un numero in una
richiesta è illeggibile e si rompe il giorno in cui qualcuno riordina l'elenco.

### Un rosso che `tsc` non poteva vedere

La prima versione usava `renderToStaticMarkup`, come fa il browser. **Il build
di Next l'ha rifiutata**: importare `react-dom/server` dentro il grafo delle
rotte è un errore bloccante. `npx tsc --noEmit` era **pulito**, il lint pure —
l'ha preso solo `npm run build`, cioè il penultimo passo di `npm run check`.

E non serviva un renderer: i componenti di `react-icons` **tornano già**
l'albero. Chiamandoli come funzioni normali si ottiene `props.attr.viewBox` e i
figli `<path d=…>`. Zero dipendenze, zero rendering, stesso disegno.

Nel farlo è saltata fuori una cosa che la prima versione sbagliava: alcune icone
hanno **più tracciati** (il quadratino dentro la «a» di Instagram, il cerchio
dell'obiettivo). Prendere solo il primo dava icone **mutilate** — e non dava
nessun errore. Si uniscono, così i buchi restano buchi.

### La scala, che è il difetto che non si vede

Un tracciato nasce grande quanto il suo `viewBox` — spesso **512**. Messo in un
riquadro da 64 senza scalarlo esce **otto volte troppo grande**, e non dà nessun
errore. Vale identico per le cornici, che sono native 400.

### Adesivi e cornici

Gli **adesivi** sono 101 illustrazioni con decine di tracciati l'una: entrano
come **immagine** che punta al file del nostro dominio. Il limite — non si
ricolorano — è scritto nella descrizione dello strumento, invece di lasciarlo
scoprire.

Le **cornici** hanno il tracciato già pronto e puro in `frame-shapes.ts`, e
portano `isFrame`: senza quel marchio resterebbero un tracciato colorato, e
trascinarci dentro una foto non farebbe niente.

### I grafici: solo le barre, e si dice

Torta e linea vogliono archi e polilinee, cioè un'altra geometria.
**Prometterle e darle a metà sarebbe peggio che non averle.**

Una barra a **zero** resta comunque visibile per due pixel: una barra invisibile
sembra un dato mancante, ed è un'informazione persa.

### Il QR resta fuori, con una ragione misurata

`qr-code-styling` non parte fuori dal browser: **«window is not defined»**,
provato. Servirebbe un DOM finto — una dipendenza pesante per un elemento solo —
oppure un codificatore scritto da noi, come fu per la GIF. È in coda con questa
frase, non con un «più avanti».

### Prove

Da 47 a **56 unitarie**. Il compilatore resta **puro**: la funzione che
disegna le icone viene **iniettata**, così si misura senza React e le prove
passano una funzione finta. Verificato che l'icona sia un `path` e non
un'immagine, che la scala vada da 512 alla misura chiesta, che un nome di
adesivo malformato (`../secret`, `.png`, un indirizzo esterno) non passi lo
schema, che la cornice porti `isFrame` e il grigio segnaposto dell'editor.

## ✅ RELEASE 2026.07.31-81 — bottoni veri, tabelle e caroselli

**Voce 18.** La release 80 dava testi, sei forme e immagini. Qui arrivano i
**bottoni**, le **tabelle** e le **pagine multiple**.

### I bottoni si scelgono, non si descrivono

`utils/buttons.ts` contiene **sedici stili disegnati apposta** — pillole,
gradienti, contorni, frecce, ombre — ed è un modulo **puro**, zero Fabric.
Quindi l'assistente indica `stile: "gradient-purple"` e ottiene **il pulsante di
Immaginia**, non una sua approssimazione.

Lasciarglielo descrivere avrebbe dato pulsanti che *somigliano* ai nostri:
raggio sbagliato di due pixel, ombra assente, gradiente al contrario. Una cosa
che nessun controllo vede e che si nota solo mettendo due grafiche vicine.

Il testo dentro è un normale livello di testo **centrato sul pulsante**, come fa
una persona nell'editor: con l'allineamento a sinistra uscirebbe dal bordo.

### La trappola dei gruppi, che non dà errori

**Fabric serializza i figli di un gruppo relativi al CENTRO, non all'angolo.**
Costruire un gruppo con coordinate assolute produce un oggetto che si apre
**scomposto** — le celle sparpagliate, il pulsante col testo altrove — e non
dà nessun errore.

La traduzione sta in **una funzione sola** (`gruppo`), così non c'è un secondo
posto dove sbagliarla. La prova la misura: il rettangolo di un pulsante 280×88
deve stare a `-140, -44`.

### Le tabelle rispecchiano quelle dell'editor

Stessa altezza di riga (58 px), stessa intestazione viola, stesse righe
alternate di `utils/tables.ts` — e soprattutto **`name: "table"`**, che è il
marchio con cui l'editor la riconosce: senza, il doppio clic non la separa in
celle e la tabella smette di essere una tabella.

Se le due divergessero, una tabella creata dall'assistente sarebbe riconoscibile
a occhio da una fatta a mano. **Un elemento che somiglia a quello dell'editor
senza esserlo è peggio di uno che manca.**

E una riga più corta delle altre non lascia buchi: la griglia resta una griglia,
non diventa una scala.

### Le pagine multiple, e il limite che non è una scelta

Un carosello o una presentazione sono più fogli. Si mandano con `pagine`, e
ognuno riceve **il suo id** — due pagine con lo stesso id si confondono nella
striscia dell'editor.

**Tutte le pagine condividono le misure del progetto**, e non è una
semplificazione: `projects` ha **una sola** coppia `width`/`height`. È scritto
nello schema perché nessuno provi a mandarne di diverse e si chieda perché non
funziona. (È anche la ragione per cui la coppia hero desktop+mobile resta la
voce 11.)

### Due rifiuti nuovi

**Un progetto vuoto non si crea**: creare un foglio bianco e chiamarlo fatto è
esattamente il buco che questa rotta esiste per chiudere. E **`livelli` e
`pagine` insieme si rifiutano**: sarebbe ambiguo quale vince, e un'ambiguità
risolta in silenzio è una grafica consegnata a metà.

### Prove

Da 29 a **47 unitarie**. Quelle che contano guardano il **documento riaperto**:
i figli del gruppo sono relativi al centro, il gradiente si serializza nella
forma che Fabric rilegge (uno scritto male non dà errore — dà un pulsante nero),
la tabella porta `name: "table"`, il contenuto finisce nelle celle nell'ordine
giusto, e tre pagine hanno tre id diversi.

## ✅ RELEASE 2026.07.31-80 — un post completo in una chiamata sola

**Marco, scegliendo la strada C ed estendendola:** *«Non voglio la necessità di
aprire il progetto nel browser per svuotare una coda, né una sequenza manuale
upload → progetto → comandi. L'agente deve poter creare un post completo in
autonomia in una sola chiamata.»*

### Il fatto che rendeva tutto questo possibile

**Costruire il JSON di Fabric non richiede un canvas: il canvas serve per
disegnarlo.** È l'intera differenza fra questa release e la coda dei comandi —
che esiste dal 24/7 e aspettava che qualcuno aprisse il progetto perché
`executeEditorCommands` pretende un `fabric.Canvas`.

Il documento invece è una struttura dati. Si compone sul server, si salva, e il
progetto è già pieno prima che qualcuno lo guardi.

### Perché una descrizione e non il JSON di Fabric

Lasciar scrivere il JSON all'assistente sembra la strada corta ed è la trappola:
un campo sbagliato **non dà nessun errore**. Il progetto si salva, si apre, e il
foglio è storto — un testo fuori pagina, un colore che non esiste, un'immagine
stirata. Si scopre guardando, cioè tardi.

Qui l'assistente descrive **cosa vuole** con parole verificabili, e il
compilatore produce il JSON. Ciò che non passa lo schema non arriva mai al
documento.

### Quello che una chiamata porta

Nome, misure, sfondo · **testi** (font fra quelli che il prodotto serve davvero,
dimensione, colore, allineamento, peso, corsivo, interlinea, spaziatura) ·
**sei forme** (rettangolo con angoli tondi, ellisse, triangolo, linea, freccia,
stella) · **immagini**, mandate come **base64 nella stessa richiesta** o
riferite per indirizzo · posizione, misura, angolo, opacità ed etichetta su
tutto.

### Le quattro decisioni che tengono in piedi il resto

**Gli asset si caricano PRIMA, il progetto si scrive DOPO.** L'ordine inverso
lascerebbe in dashboard un progetto con dentro immagini che non esistono, e
nessuno saprebbe che è rotto finché non lo apre.

**Il file non finisce dentro il documento.** La strada corta sarebbe un `data:`
URI nel JSON: funziona, e costa per sempre — quel JSON viaggia **per intero a
ogni apertura e a ogni salvataggio automatico**. È l'audit dell'egress del 26/7,
quando la quota di Neon è finita per meno di questo. Il file va dove vanno gli
altri file (`UTApi`, già una dipendenza), e nel documento resta un indirizzo.

**Il foglio `clip` si costruisce esplicitamente.** L'editor non disegna un
foglio: usa un oggetto chiamato `clip` **come** foglio e come maschera. Un JSON
senza quel rettangolo si apre su una tela infinita e `ensureWorkspace` ne ricrea
uno di misura predefinita — cioè il progetto nascerebbe **della grandezza
sbagliata**, senza errori.

**`styles: {}` su ogni testo.** Un Textbox senza quel campo fa esplodere Fabric
al caricamento. È in CLAUDE.md fra i difetti già pagati una volta, e adesso ha
la sua prova.

### Quello che NON fa, detto invece che nascosto

**La miniatura non si genera qui.** Disegnare vuole un canvas, e sul server non
c'è: la risposta lo scrive (`«assente: si genera alla prima apertura»`) invece
di lasciar credere che manchi per un difetto.

**I livelli saltati si restituiscono.** Un'immagine che punta a un asset mai
mandato **non diventa un rettangolo grigio**: si salta, e il motivo torna
nell'elenco `saltati`. Un segnaposto silenzioso è una grafica sbagliata che
sembra giusta — l'assistente crede di aver finito e ha lasciato un buco.

### I limiti, e perché non impediscono il lavoro vero

120 livelli · 24 asset · 8 MB l'uno, 24 MB in tutto · 20 chiamate all'ora per
token. Una locandina con sessanta elementi esiste; una con seicento è un errore
di ciclo. La prova che conta è l'ultima: **un post professionale completo**
— sfondo, foto, velo, titolo, sottotitolo, pulsante e riga decorativa —
**passa senza inciampi**, e produce sette livelli sul foglio.

### Prove

**29 unitarie** sul compilatore, che guardano il **documento riaperto**, non la
stringa: il foglio è primo e della misura chiesta, l'ellisse porta i raggi, la
stella sta dentro il suo riquadro, una linea non nasce invisibile, l'etichetta
va in `label` e non in `name`, `crossOrigin` c'è (senza, l'esportazione sporca
il canvas e il PNG non esce).

E lo schema **rifiuta prima che il documento esista**: `red` e `rgb(255,0,0)`
non sono colori, un font inventato non passa (il browser ripiegherebbe in
silenzio su un altro), un campo inventato come `ownerEmail` viene respinto.

**MCP end-to-end 28/28**, con il controllo che risponde alla richiesta di Marco:
**una sola chiamata**, con asset e livelli dentro la stessa richiesta, e nessun
caricamento fatto per conto suo.

## ✅ RELEASE 2026.07.31-79 — l'MCP sa creare: un progetto nasce da un token, non da un cookie

**Marco: «modifica l'MCP in modo che possa creare template, pagine, immagini,
elementi e progetti; scrivere codice; rispondere ai ticket; moderare i
contenuti; aggiornare gli utenti».**

### Cosa era impossibile, non rimandato

L'MCP sapeva **elencare**, **ispezionare** e **mettere in coda** modifiche. Non
sapeva creare: in `api/[[...route]]/mcp.ts` non esisteva **una sola scrittura**
sulla tabella `project`. E `/api/projects` pretende il cookie di sessione
NextAuth, che un'automazione non ha.

Quindi «ChatGPT costruisce un progetto nuovo» non era una funzione mancante da
mettere in coda: era una cosa che **non si poteva fare in nessun modo**.

### Perché non ho riusato la rotta che c'era

`/api/templates/ingest` (22/7) crea progetti e si apre con `ADMIN_SETUP_KEY` —
**la stessa chiave che apre le migrazioni del database**. Darla a un assistente
esterno per fargli fare un volantino è sproporzionato, e in caso di fuga non si
revoca senza rompere tutto il resto.

Un PAT invece **si revoca da solo**, appartiene a una persona, e porta scritto
cosa può fare.

### L'ambito nuovo NON si applica ai token vecchi

`projects:write` si aggiunge all'elenco degli ambiti, e i token emessi prima
**non ce l'hanno**: gli ambiti si salvano dentro la riga del token quando nasce,
e `parseApiTokenScopes` filtra ciò che trova contro l'elenco corrente.

Sembra un fastidio — per far creare progetti a un'automazione serve **un token
nuovo** — ed è la parte importante: allargare i poteri di una chiave già in giro
senza che nessuno l'abbia deciso è il modo in cui si scopre troppo tardi chi ce
l'aveva. Lo dice anche la descrizione dello strumento, altrimenti l'assistente
legge un 403 e non capisce che deve solo rifare il token.

### Il tetto, che non è una formalità

Dietro questa rotta c'è un'AI, cioè qualcosa che può sbagliare **dentro un
ciclo**. Senza limite, un `for` andato storto riempie il database di migliaia di
progetti in un minuto — e nessuna quota lo ferma: quella del 31/7 conta i
**file caricati**, non le righe.

**Cinquanta creazioni all'ora per token**: abbastanza per una fabbrica di
template, poco per un disastro. E la risposta manda `Retry-After`, perché senza
un'automazione riprova subito e resta a girare a vuoto.

### Due cose che la rotta rifiuta di proposito

**Il proprietario non si sceglie.** Niente `ownerEmail` nel corpo: chi può
creare per conto di altri può riempire la dashboard di chiunque, e nessuno sa da
dove arrivi. Il padrone è sempre quello del token.

**Il `json` del documento non è un parametro dello strumento.** Un assistente
che scrive a mano il JSON di Fabric produce fogli storti **senza nessun errore**.
Il foglio nasce vuoto e si compone con i comandi, che sono validati uno per uno.

### Prove

**7 unitarie** sugli ambiti, e quella che conta è al contrario: *un token
emesso prima non guadagna il potere di creare*. Se un giorno qualcuno
«semplificasse» `parseApiTokenScopes` facendogli tornare l'elenco completo, ogni
chiave in circolazione guadagnerebbe di colpo il permesso di scrivere, **in
silenzio**. Più: un ambito inventato viene scartato, una colonna corrotta non
apre niente.

**MCP end-to-end 23/23**, e guarda il **corpo che parte**: `POST /projects` con
le misure chieste, e **senza** `json`. Il controllo sul numero di strumenti è
diventato un **elenco per nome**: un numero dice che sono sei, un elenco dice
*quali* — e il giorno in cui qualcuno ne aggiunge uno che legge gli utenti o
cancella progetti, quella riga diventa rossa e lo nomina.

### Le altre quattro richieste, e cosa ho deciso con Marco

Sono in coda (voci 18-22) perché sono **quattro lavori distinti**, non rifiniture:

- **Elementi** (bottoni, icone, adesivi, frecce, cornici, grafici, tabelle): il
  livello comandi oggi conosce `addText` e quattro forme. Ogni tipo nuovo va
  validato nello schema.
- **Ticket** e **moderazione**: Marco ha scelto **«prepara, io confermo»**.
  L'assistente scrive la bozza e propone l'azione; parte dopo un clic.
- **Utenti**: leggere è innocuo; **modificare piano/ruolo/quota e mandare
  avvisi** seguono la stessa regola — un avviso è una mail a persone vere, e
  parte una volta sola.
- **Scrivere codice**: Marco ha scelto **la pull request**. Resta **fuori dal
  token Immaginia**, di proposito: un PAT che scrive nel repository è un PAT
  che, se esce, manda in produzione qualunque cosa. Si passa da un token GitHub
  ristretto che apre solo PR; su `main` non si scrive, e la CI resta il cancello.

## ✅ RELEASE 2026.07.31-78 — la matitina di «Da spuntare», e due difetti trovati dalla prova

**Marco, con lo screenshot: «metti una matitina che mi permette di modificare il
nome della riga».**

### Mancava su due strati, non uno

Una riga si poteva **spuntare** e **cancellare**, e basta: chi scriveva «pasat»
doveva rifarla da capo, **perdendo la spunta**. E non era «una funzione senza
porta» come il nome della bacheca (rel. 70): la rotta
`PATCH /:id/carte/:carta/voci/:voce` accettava **solo `{ fatta: boolean }`** —
il testo non passava nemmeno dal server. Costruiti tutti e due i pezzi.

La stessa rotta adesso fa due cose diverse, e **pretende almeno una delle due**:
rispondere `ok` a una PATCH vuota sarebbe il tipo di bugia che poi fa cercare il
difetto dalla parte sbagliata.

### I due difetti che ha trovato la prova, non io

**1 · Escape salvava proprio ciò che stava annullando.** La prima versione
faceva `setInModifica(null)` e poi `blur()`. Non funziona: `setInModifica` è
**asincrono**, `blur()` è **sincrono**, quindi `onBlur` partiva subito col testo
buttato. Serve un `useRef`, che cambia nello stesso istante in cui lo si scrive.

**2 · Escape chiudeva tutta la scheda.** Il pannello ha un ascoltatore su
`window` che chiude su Escape: premerlo per annullare una parola faceva sparire
descrizione, commenti e tutto il resto. In un campo di testo Escape annulla **il
campo**, non la finestra che lo contiene — `e.stopPropagation()`.

Nessuno dei due dà un errore. Il primo salva la cosa sbagliata, il secondo
chiude una finestra: entrambi si sarebbero scoperti usando la bacheca, cioè
tardi.

### Le regole scritte

**Il vuoto non si salva**, e su tutti e due gli strati: una spunta senza testo
non si sa più cosa fosse. Chi vuole toglierla ha il cestino accanto.
**Uscire cliccando altrove salva** — chi ha finito di scrivere e va via si
aspetta di aver finito, non di aver buttato. E **correggere non spunta**: nel
corpo che parte c'è `testo` e basta.

### Un difetto di contorno, corretto per non replicarlo

La matitina era `opacity-0 group-hover`. **Da telefono l'hover non esiste**:
sarebbe stata invisibile e comunque toccabile — cioè peggio che assente. Adesso
è nascosta **solo dove c'è un mouse** (`@media (hover: hover)`). Stessa
correzione al cestino accanto, che aveva il difetto da prima: lasciarne uno
visibile e l'altro no sarebbe sembrato rotto.

### Prove

`smoke-scheda-bacheca` guarda **il corpo che parte, e anche quello che non
parte**: il testo nuovo arriva; Escape manda **zero** richieste; una riga
svuotata manda **zero** richieste; la spunta non viene toccata. Una prova che
guardasse solo il testo a schermo sarebbe verde su una matitina che apre il
campo e poi non salva niente.

## 🟡 RELEASE 2026.07.31-77 — una prova instabile che NON sono riuscito a riprodurre

**Marco ha mandato lo screenshot di una CI rossa.** Questa release non chiude
niente: dice cosa ho trovato, cosa ho misurato, e **cosa non so ancora**.

### Il rosso non era nostro, ma il problema sì

`main` era **verde**: le release 73, 74 e 75 sono passate tutte. Il rosso era su
**PR #7 `agent/immaginia-operating-system`**, che tocca **un solo file, un
markdown** — +462 righe, **zero codice**.

Ed è proprio questo che lo rende un problema nostro: **una prova che fallisce su
un ramo che non tocca il codice è instabile di suo**. Su `main` era stata solo
fortunata. `smoke-elem-menu.mjs`, due tentativi su due, in attesa di
`[data-testid="element-menu-popover"]`.

### Quello che ho misurato, e che smentisce l'ipotesi comoda

L'ipotesi ovvia era: *la lista dei risultati sta ancora crescendo, il nodo si
stacca, il clic finisce nel vuoto*. **È falsa, e l'ho misurata**: dopo il primo
risultato il conteggio resta **16 per due secondi**, senza muoversi di uno.
Scritto nel file, perché la prossima persona non la ricontrolli.

Quello che invece è **vero e misurato**: il grilletto ha `opacity: 0` senza
hover e `1` con hover, e c'è **un solo** grilletto nella card.

### 🔴 Quello che NON sono riuscito a fare

**Non l'ho riprodotto.** 12 giri della versione vecchia con la **CPU rallentata
8×** e quattro in parallelo: **zero fallimenti**. Idem la nuova.

Quindi **non ho una cura dimostrata**, e non la spaccio per tale.

### E un errore mio, nel mezzo, che vale la pena scrivere

Il primo confronto A/B ha detto «0 fallimenti su 14». **Era falso**: gli script
giravano da una cartella senza `node_modules`, morivano su
`ERR_MODULE_NOT_FOUND` prima di partire, e io contavo i fallimenti **cercando la
stringa `FALLITO`** — che uno script morto non stampa mai. Quattordici crash
contati come successi.

È esattamente la regola del 27/7 — *una verifica che passa per il motivo
sbagliato è peggio di una che manca* — commessa da chi l'aveva scritta. Rifatto
contando i **codici d'uscita**.

### Cosa ho cambiato, e con quale pretesa

**Tolto `click({ force: true })`.** Non perché sia la cura: perché `force`
**salta i controlli di azionabilità** — compreso «l'elemento riceve davvero
l'evento» — e non riprova. Toglierlo non guarisce il difetto: toglie l'unica
cosa che impediva a Playwright di **accorgersene**.

**Aggiunta la diagnostica al fallimento.** Prima usciva un `TimeoutError` nudo:
dopo due rossi in CI l'unica informazione era «non è comparso». Adesso il
fallimento porta con sé quanti risultati c'erano, quanti grilletti, l'opacità
calcolata, se il popover è nel DOM, e — la domanda che oggi non ha risposta —
**chi c'è davvero sotto al puntatore** al centro del grilletto (`elementFromPoint`).

Finché non si riproduce, la cosa più utile non è una correzione a caso: è che il
**prossimo rosso arrivi con i dati addosso**.

### Verifica

12 giri della versione nuova sotto lo stesso carico: **0 fallimenti**, contati
sui codici d'uscita. Che dimostra che non ho rotto niente — **non** che il
difetto sia chiuso. Resta 🟡 finché non lo si vede fallire e capire.

## ✅ RELEASE 2026.07.31-76 — il formato HERO c'è, e la coppia responsive ha un ostacolo con un nome

**Marco: «Tra i formati tra cui scegliere, manca il formato HERO»**, con allegata
una specifica in venticinque sezioni scritta da ChatGPT.

### Prima l'onestà sulla misura del lavoro

Quella specifica **non è una release**: è un cantiere di settimane — generazione
AI con livelli separati, zone sicure, punto focale, ricomposizione mobile,
anteprime responsive, quattordici modelli professionali, esportazione ZIP,
campi SEO, venti prove. Dichiararla «fatta» oggi sarebbe esattamente la bugia
che questo progetto ha passato tre giorni a togliere dai documenti.

**Questa release consegna la cosa che Marco ha chiesto per prima** — il formato
hero che mancava — **per intero e verificata**. Il resto è in coda, voce per
voce, con il confine scritto. Sotto c'è cosa c'è e cosa no.

### L'architettura che ho trovato, prima di scrivere codice

| Pezzo | Dove | Com'è fatto |
|---|---|---|
| Dialogo «Crea nuovo» | `components/new-design-dialog.tsx` | quattro categorie in `CATS`, formati in `FORMATS`, **un solo** aggancio: `onCreate(w, h)` |
| Misure dei social | `lib/social-formats.ts` | fonte unica, condivisa col menu «Post social» dal 29/7 |
| Ricerca formati | `features/projects/formats.ts` | alimenta il Cockpit — **un secondo elenco**, che ora attinge alla stessa fonte |
| Tavole | `features/editor/utils/pages.ts` | `PageState { id, name, json }` |
| Misure progetto | `db/schema.ts` → `projects.width/height` | **una sola coppia per progetto** |
| Foglio | `createWorkspace(canvas, w, h)` | il rettangolo `clip` |
| i18n | 32 dizionari + `scripts/i18n-add.mjs` | lo script c'era già |

### L'ostacolo, che ha un nome preciso

**«Shopify Hero Responsive» — due tavole di misure diverse nello stesso
progetto — oggi non è costruibile.** Non per mancanza di tempo: `PageState` non
ha misure per pagina, e `projects` ne ha **una coppia sola** per l'intero
progetto. Tutte le pagine di un progetto sono grandi uguali, per costruzione.

Farlo vuol dire portare le misure dentro la pagina e poi seguirle in tutto ciò
che oggi legge `project.width` — editor, miniature, esportazione, duplicazione,
e i progetti **già esistenti**, che non devono rompersi. È un lavoro suo, ed è
la voce 11 della coda.

**Quindi il preset "Responsive" non c'è.** Metterlo come pulsante che crea due
tavole della stessa misura sarebbe il «pulsante finto» che la specifica vieta al
punto 22 — e che sarebbe passato inosservato fino al primo negozio Shopify.

### Cosa c'è, e funziona

**Cinque preset**, in una categoria nuova che sta **prima** dei social, perché
chi apre quel dialogo per un articolo cerca la testata:

| Preset | Misura | A cosa serve |
|---|---:|---|
| Hero articolo | 1600 × 900 | testata di articoli, blog, magazine |
| Hero Full HD | 1920 × 1080 | hero a tutta larghezza, schermi ad alta risoluzione |
| Anteprima social e Open Graph | 1200 × 630 | l'anteprima quando il link viene incollato |
| Shopify hero, desktop | 1600 × 500 | banner panoramico |
| Shopify hero, telefono | 800 × 1200 | hero verticale |

Più il **formato personalizzato**, che c'era già e vale anche qui.

**La nota Shopify sta sopra i formati, non dentro un bottone**: va letta *prima*
di scegliere, perché riguarda come si compone l'immagine. E dice due cose, non
una: che il tema ritaglia in modo diverso su ogni schermo, **e cosa fare** —
tenere al centro la parte importante. Una cautela senza rimedio è solo un
disclaimer.

### Un elenco solo, prima che nasca il secondo

Le misure vivono in `features/hero/formati-hero.ts`, e **sia** il dialogo
**sia** la ricerca del Cockpit le importano da lì. Il 29/7 questa lezione è
già stata pagata: le misure dei social stavano dentro il dialogo, ne è servita
una copia altrove, e due elenchi della stessa cosa si disallineano — con
l'aggravante che **una misura sbagliata non dà errore**, si scopre a
pubblicazione fatta.

### Le decisioni della validazione

Il formato personalizzato **rifiuta** invece di aggiustare:

- **`"1600px"` non si legge.** `parseInt` darebbe 1600, cioè indovinerebbe: e
  indovinare qui vuol dire consegnare una misura che nessuno ha scritto.
- **I decimali non si arrotondano di nascosto.** Un foglio da 1600,5 px non
  esiste; chi ha sbagliato a digitare deve vederlo.
- **`NaN` e infinito sono rifiutati esplicitamente**, perché passerebbero un
  controllo `n > 0` — e un lato infinito arriva al canvas e chiude la scheda
  senza dire niente.

E il rapporto si mostra **solo quando qualcuno lo riconosce**: «1600 × 900
(16:9)» aiuta, «1600 × 500 (16:5)» è rumore che fa sembrare rotta
l'interfaccia. Con una tolleranza dello 0,5%, perché le misure vere quasi mai
sono frazioni esatte.

### Le prove

**23 unitarie**, con le misure **riscritte a mano** dentro la prova: una che
rileggesse il registro per confrontarlo con se stesso sarebbe verde per
costruzione.

**In browser (`smoke-hero-formati.mjs`) si guarda la chiamata al server.**
Verificare che i bottoni ci siano non direbbe niente — un bottone che mostra
«1600 × 900 px» e crea un foglio 1080×1080 supererebbe qualunque controllo sul
testo. Si preme il preset e si legge il **corpo della POST**: `1600×500`,
esattamente quello scritto sopra. Più il controllo che le quattro categorie di
prima siano ancora al loro posto, e che la nota Shopify sparisca cambiando
categoria.

**Una prova mi ha corretto**, ed è il caso migliore: avevo scritto che 1600×901
non dovesse avere etichetta. Sbagliavo — dista lo 0,11% da 16:9, cioè **è** 16:9
per qualunque occhio, ed è precisamente ciò per cui la tolleranza esiste.
L'asserzione ora documenta quel comportamento invece di negarlo.

### Cosa NON c'è, detto per intero

Della specifica in venticinque sezioni restano fuori: la **coppia responsive**
(voce 11, bloccata dal modello dati), la **generazione AI della hero** con i
livelli separati (12), le **zone sicure e il punto focale** (13), le **anteprime
responsive** (14), i **modelli professionali** (15), l'**esportazione ZIP coi
campi SEO** (16). Sono sei voci in coda, ognuna col confine scritto.

## ✅ RELEASE 2026.07.31-75 — il tetto sul peso dell'editor guarda dove il peso cresce

**Marco: «fai anche il tetto sul peso dell'editor».** Era la voce 11, aperta
poche ore prima dalla release 74.

### 🔧 Prima una correzione: una cosa che ho scritto ieri era falsa

Nella release 74 ho scritto che il budget «conta 46 chunk, e **24 di quei 46 non
esistono nemmeno su disco**». **Non è vero, e la correzione va detta prima di
tutto il resto**, perché è finita in tre documenti e in un commit.

Quel manifesto alterna **id numerico e percorso** (`[4909, "static/chunks/4909-….js", …]`).
I ventiquattro «mancanti» erano **gli id**, non file perduti: il codice li
saltava correttamente. Avevo visto un elenco con dei numeri dentro e concluso
troppo in fretta.

**Il difetto vero era uno solo, ed era quello grosso**: il chunk che contiene il
codice dell'editor non era in elenco.

### Quanto pesa davvero aprire l'editor

Misurato sui manifesti del build, non a occhio:

| | file | raw | gzip |
|---|---:|---:|---:|
| Rotta, all'apertura *(quello che il tetto vedeva)* | 11 | 433.187 B | 132.519 B |
| **Editor, caricamento differito** *(nessun tetto)* | 16 | **1.244.931 B** | **372.298 B** |
| **Totale per vedere l'editor** | **27** | **1.678.118 B** | **504.817 B** |

Il tetto sorvegliava **416.117 B**: circa **un quarto** del peso vero.

### Il tetto di prima non era sbagliato: era parziale

E questa distinzione conta, perché quel numero **va difeso**. Misura ciò che
arriva **all'apertura**, e il 29/7 Fabric — 676 kB, metà del pacchetto — è stato
spostato apposta a caricamento differito, facendolo scendere da 1.391.328 a
395.300 B. Quel tetto è la ricompensa di quella scelta.

Il problema è che **la metà differita non aveva nessun tetto**. Un peso che
nessuno misura è un peso che cresce: 1,2 MB liberi di gonfiarsi senza che un
solo controllo diventasse rosso. **«Differito» vuol dire *dopo*, non *gratis***:
chi apre l'editor lo scarica comunque, e su una connessione lenta lo aspetta.

### L'elenco si deriva, non si scrive

Da due manifesti generati dal build:
- `app-build-manifest.json` → i chunk **iniziali** della rotta;
- `react-loadable-manifest.json` → i chunk che l'import dinamico dell'Editor si
  porta dietro (è il manifesto di `next/dynamic`).

Se domani qualcuno spostasse altro codice nel differito, **questo tetto se ne
accorge da solo**. Un elenco scritto a mano no — ed è esattamente il difetto che
questo blocco esiste per non ripetere.

La chiave del manifesto si **cerca** invece di scriverla, perché contiene
separatori di percorso: su Windows sono `\`, in CI sono `/`. Un budget che vale
solo sulla macchina di chi l'ha scritto non vale niente.

### I numeri, e perché sono stretti

**1.690.000 B raw** (11.882 di margine) e **510.000 B gzip** (5.183). Sono
margini stretti **per scelta**: la metà differita è cresciuta senza che nessuno
la guardasse, e un tetto largo sarebbe il permesso a continuare. Quando servirà
spazio si guadagna **spostando**, come il 29/7 con Fabric — è la stessa regola
dell'altro tetto.

### Quello che non deve poter succedere: morire in silenzio

Un gate che smette di guardare **restando verde** è peggio di un gate che non
c'è. Quindi tre casi che altrove sarebbero un `continue` qui sono **rossi
dichiarati**: manifesto assente, chiave non trovata, chunk citato e non trovato.
L'ultimo in particolare — sommare solo i file presenti darebbe un numero più
basso del vero, cioè un tetto che **si allarga da solo**.

### Le prove, cioè le quattro volte che l'ho visto fallire

Un tetto mai visto diventare rosso non si sa se guarda. Tutte e quattro
diventano rosse **e dicono perché**:

| Cosa ho rotto | Cosa ha detto |
|---|---|
| tolto il manifesto | `peso editor: eseguire npm run build prima del budget` |
| tolta la chiave dell'Editor | `peso editor: non trovo la rotta o il caricamento differito` |
| aggiunto un chunk inesistente | `peso editor: 1 chunk citati e non trovati` |
| abbassato il tetto a 1.000.000 | `Peso totale per aprire l'editor (raw): 1678118 / 1000000` |

**E gira in CI**: `npm run check` termina con `build && test:budgets`, quindi il
tetto nuovo è dentro il controllo che protegge ogni ramo.

## ✅ RELEASE 2026.07.31-74 — la selezione a rettangolo come nei CAD

**Marco: «fai la selezione a rettangolo CAD».** Chiesta la mattina, in coda con
la release 73, costruita subito dopo.

### Da dove si partiva, ed era peggio di come sembrava

Il canvas nasceva **senza** `selectionFullyContained`, quindi valeva il
predefinito di Fabric: `false`, cioè **intersezione**. Una regola sola in tutte
e due le direzioni — il rettangolo prendeva tutto quello che sfiorava, e non
c'era nessun modo di chiedere l'altra. Chi voleva un gruppo **senza** lo sfondo
che ci stava sotto non poteva averlo.

Quindi la convenzione CAD non aggiunge una modalità: **rende raggiungibile
quella che mancava**.

### La regola, e perché il verso invece di un tasto

| Verso | Nome CAD | Regola |
|---|---|---|
| **→** sinistra→destra | **finestra** | solo ciò che è **interamente** dentro |
| **←** destra→sinistra | **intersezione** | tutto ciò che il rettangolo **tocca** |

È l'unico modo di avere due regole **senza aggiungere né un tasto né un menu**:
il verso è un'informazione che chi trascina sta già producendo, e che fino a
ieri buttavamo via. Chi non conosce la convenzione non se ne accorge, perché il
caso comune — trascinare verso destra — resta il gesto di sempre.

### Il difetto che avrebbe reso la funzione morta, e come è saltato fuori

La prima versione dell'aggancio usciva quando `event.target` esisteva. Sembra
ovvio — *«se hai preso un oggetto non stai selezionando»* — ed **era
sbagliato**: `_checkTarget` di Fabric richiede `visible && evented`, **non**
`selectable`, quindi il **piano di lavoro bianco** sotto al disegno viene
restituito come bersaglio. Ogni trascinamento che comincia sul foglio — cioè
praticamente tutti — sarebbe uscito di lì, e la convenzione non si sarebbe
accesa **mai**. Fabric intanto il suo rettangolo lo disegnava lo stesso: nessun
errore, nessun sintomo, tutto verde.

L'ho trovato **leggendo il sorgente di Fabric prima di scrivere la prova**, non
dall'interfaccia. Adesso la condizione è **copiata da quella che governa
`_groupSelector`**, e un controllo automatico impedisce di «semplificarla».

### Le quattro decisioni, tutte con la loro prova

- **Il verso si decide una volta sola.** Se seguisse il mouse, chi allarga a
  destra e poi torna indietro vedrebbe la selezione **ribaltarsi a metà gesto**,
  con gli oggetti sfiorati che entrano ed escono mentre li sta inquadrando.
- **Soglia morta di 4 px.** Un trascinamento quasi verticale ha un `dx` che
  oscilla di segno a ogni movimento: senza soglia il rettangolo sfarfallerebbe
  fra continuo e tratteggiato. E protegge il **clic**: con «interamente dentro»
  acceso, un rettangolo di misura zero in Fabric non seleziona **niente**.
  Restando indecisi sotto i 4 px, un clic non incontra mai quel caso.
- **Il rettangolo dice quale regola sta usando**: continuo per la finestra,
  **tratteggiato** per l'intersezione, come i CAD da trent'anni. Un
  comportamento che cambia in silenzio è peggio di uno sbagliato ma costante.
- **Col dito resta l'intersezione.** Il verso non è un gesto deliberato quando
  si trascina con la mano: regalare una regola invisibile a chi non può vederla
  è peggio del non averla.

### Le prove

**Unitarie 15/15** sulla logica pura (`selezione-cad.ts`, zero dipendenze),
compresa quella che conta: *le due regole danno numeri diversi* — se un giorno
fossero collegate alla stessa strada, diventa rossa mentre le altre restano
verdi.

**In browser `smoke-selezione-cad.mjs`**, che **conta gli oggetti** invece di
leggere la proprietà: due oggetti, uno dentro e uno a cavallo del bordo; col
mouse vero, verso destra ne seleziona **1**, verso sinistra **2**. Una prova che
guardasse `selectionFullyContained` sarebbe verde anche se Fabric smettesse di
applicarlo. Verificato anche il tratteggio **a metà trascinamento** — dopo il
rilascio il rettangolo non c'è più, quindi guardarlo alla fine non direbbe
niente su ciò che la persona ha visto.

**E vale nell'editor vero, non solo nella demo**: `/demo` e `/editor/[projectId]`
rendono lo **stesso** componente `Editor`, che passa da `useCanvasEvents`.
Controllato, perché in questo progetto «funziona nella demo» è già stato
scambiato per «funziona» una volta (voce 2j).

### Un difetto del gate trovato per strada, e non nascosto

Il codice nuovo pesa **1.537 B raw / 893 B gzip** minificato. Il budget delle
prestazioni è rimasto **identico al byte** — e non perché il codice sia
gratuito: perché **non lo misura**.

Il budget somma i chunk presi dal manifesto della rotta, e il chunk che contiene
davvero il codice dell'editor (**373 kB**) non è fra quelli contati. È lo stesso
difetto della release 73, su un altro gate: *un controllo vede solo dove lo si
punta*. **Messo in coda** (voce 11) invece di essere sistemato di corsa, perché
allargare la copertura può far diventare rosso un tetto oggi verde — e quel
numero va scelto dopo aver misurato, non durante una consegna.

> 🔧 **Correzione del 31/7 (rel. 75).** Qui avevo scritto anche che «24 dei 46
> chunk contati non esistono su disco». **Era falso**: quel manifesto alterna
> **id numerico e percorso**, quindi i ventiquattro erano id, non file perduti,
> e il codice li saltava correttamente. Il difetto vero era uno solo — quello
> qui sopra — ed è stato chiuso dalla release 75.

## ✅ RELEASE 2026.07.31-73 — la coda torna in cima, e smette di promettere il fatto

**Nessuna funzione nuova. Una rilettura integrale del repository su richiesta di
Marco**, con la verifica completa prima di toccare qualsiasi documento.

### Prima la verifica, perché senza non si può dire niente

`npx tsc --noEmit` pulito · ESLint `--max-warnings=0` pulito · `npm audit
--omit=dev` **0 vulnerabilità** · unitari **1296/1296** (223 suite) · resilienza
**41/41** · prove e2e **148 citate, nessuna orfana** · budget **EXIT=0** con
l'editor a **416.117 B raw** su 420.000 e **143.221 B gzip** su 150.000 ·
`npm run staging` **12 suite su 12 verdi**, audit SEO compreso: **37 URL, 37
titoli distinti, 37 con og:image**.

Il prodotto stava bene. **A stare male erano i documenti**, e in un modo che
questo progetto ha già pagato tre volte.

### 1 · La coda non era dove il file diceva

La riga 29 dichiara da sempre che «la coda corrente sta **in cima a questo
file**». In cima non c'era niente: l'unico elenco vivo stava a **duemilaottocento
righe**, dentro le note della release 49, e prometteva ancora **«blog scrivibile
dal pannello»** e **«barra delle aree nell'admin»** — chiusi dalla **release
57**, sedici release fa.

Adesso la coda sta in cima, dove il file ha sempre detto che stesse.

### 2 · `docs/STATO.html` prometteva come da fare una cosa consegnata il 30/7

Nella coda di STATO.html c'era ancora: *«La casella "per il tuo brand" accanto ai
template non si ricorda: si riazzera a ogni apertura della Dashboard.»*

**Si ricorda dalla release 63**, cioè da nove release. Il codice è verificabile
in tre righe: `templates-section.tsx` legge `immaginia.templates.conBrand` in un
effetto e lo riscrive a ogni cambio.

### 3 · Tre lavori aggiunti il 30/7 non erano entrati in nessuna coda

**Reel automatici**, **diagrammi di flusso dal testo** e il **sito di prova
gemello** sono stati scritti il 30/7 in cima a questo file, in un blocco di
risposta a Marco — e **non sono mai stati riportati in nessuno dei tre elenchi
di lavoro**. Un lavoro che vive solo dentro la risposta a una domanda è un lavoro
che sparisce quando la domanda invecchia.

### Perché i gate non l'hanno vista, di nuovo

`check-roadmap-consistency` era a **249/249 verde** per tutto il tempo, e aveva
ragione: **nessuno dei suoi controlli guardava queste cose.** I controlli della
release 63 verificano che la presentazione nasca col brand e che `atempo` non
superi 2 — cioè che **la funzione sia arrivata**. Nessuno verifica che la coda
**abbia smesso di prometterla**.

È esattamente la frase scritta il 29/7 in questo file: *«un gate scritto una riga
per volta protegge il passato, non il presente»*. Era stata scritta come diagnosi
e **si è riavverata**, perché il rimedio di allora era ancora una riga per volta.

### Il rimedio: un elenco solo, e i controlli che si derivano da lui

La coda canonica adesso vive **in un posto solo** dentro il gate
(`CODA_CANONICA`), e ogni voce porta con sé tre cose: la frase che deve comparire
in `docs/STATO.html`, quella che deve comparire sulla **roadmap pubblica**, e le
frasi che **non devono più comparire da nessuna parte** perché quel lavoro è
chiuso.

La differenza è tutta qui: prima si aggiungeva un controllo *dopo* aver
consegnato, e ci si ricordava di farlo. Adesso, per chiudere una voce, si
**sposta una riga** in quell'elenco — e le due superfici sono obbligate a
seguirla, in tutte e due le direzioni. Chi dimentica una coda diventa **rosso**,
non silenzioso.

In più due controlli che sarebbero bastati a prendere questa deriva:
la **data** stampata su STATO.html deve coincidere con quella dichiarata qui (era
ferma al 30 luglio), e `docs/CONDIVIDERE-CON-CHATGPT.md` deve portare la
**versione corrente** — era una riga libera che nessuno guardava, nel documento
che esiste apposta perché un assistente esterno non riproponga il fatto.

### 4 · Due stati sbagliati dentro i documenti

**La voce 2i era ancora 🟡.** Il suo ultimo passo — indicare l'oggetto col dito —
è stato consegnato dalla **release 55**, con 13 unitari e 11 prove in browser.
Per la legenda di questo file 🟡 vuol dire «da finire», e conta come **rosso**:
era un lavoro chiuso che si dichiarava aperto.

**`LANCIO.md` era fermo al 20 luglio.** Avvertiva di un segnaposto `P.IVA
IT0000000000` nel piè di pagina che **non esiste più** (sostituito con ragione
sociale e partita IVA vere) e descriveva Stripe come «codice pronto» quando dalla
release 59 l'accesso segue davvero il pagamento e dalla 67 il prezzo esiste.

### Verifica dopo le modifiche

Coerenza roadmap **249 → 280** controlli, tutti verdi, e verificata **nelle due
convenzioni di fine riga** (CRLF come qui, LF come il checkout della CI).
Controprova dei controlli nuovi, perché un controllo mai visto fallire non si sa
se guarda davvero: **rimettendo in coda una qualunque delle voci chiuse, il gate
diventa rosso e la nomina**.

## ✅ RELEASE 2026.07.31-72 — lo spazio ha un limite, e la compressione lo fa bastare

**Marco: «vai con il limite di spazio e la compressione».**

### Il buco che chiude, e quanto costava

Fino a oggi **non c'era nessun limite**. Un account gratuito poteva caricare
all'infinito: nessuna quota, nessun tetto ai progetti, nessun controllo. Con la
pubblicità accesa sarebbero stati gigabyte di storage e di traffico pagati da
noi per gente che non paga niente — e la cosa peggiore è che **non se ne sarebbe
accorto nessuno finché non arrivava la fattura**.

Limiti: **500 MB gratis, 5 GB Pro**. Sono numeri decisi, non tecnici: si cambiano
in una riga.

### La compressione viene prima del limite

L'ordine è tutta la sostanza. Un limite da solo dice «non puoi»; la compressione
fa sì che il limite **non si incontri quasi mai**.

Una foto da telefono di 12 MB ridotta a 2500px in WebP pesa circa **800 kB** —
quindici volte meno, e in un volantino non si vede la differenza. Con 500 MB
diventano **seicento foto invece di quaranta**.

**E si fa nel browser.** Comprimere sul server vorrebbe dire pagare il traffico
in entrata del file grande *e* la CPU per ridurlo. Nel browser il file grande
non parte nemmeno: parte già piccolo. Costo per noi: **zero** — la stessa scelta
dello sfondo e dei sottotitoli.

### Le regole che si sbagliano in silenzio

- **Un'immagine più piccola del massimo non si tocca.** Ingrandirla per
  «uniformità» la peggiorerebbe e la farebbe pesare di più.
- **Le GIF non si comprimono**: si perderebbe l'animazione, e chi carica una GIF
  la carica per quella. Una perdita silenziosa di contenuto è peggio di un file
  grande.
- **Se il risultato pesa più dell'originale, si tiene l'originale.** Succede con
  le immagini già ottimizzate.
- **Se la compressione fallisce si carica l'originale.** Perdere un caricamento
  per non essere riusciti a fare un'ottimizzazione sarebbe il baratto sbagliato.
- **Il proporzioni restano**: deformare la foto di qualcuno per far quadrare un
  numero non è comprimere, è danneggiare.

### Il controllo sta sul server, non nel browser

Il browser controlla per **gentilezza** — per dirlo prima di far aspettare — ma
un controllo che vive solo nel browser non è un limite: è un suggerimento. Il
`507` lo decide il server, e dice **quanto** usi e **quanto** hai: «spazio
esaurito» senza numeri non fa capire se cancellare una foto o cinquanta.

**Un difetto trovato e chiuso mentre lo scrivevo**: la prima versione passava
`spazioDelPiano(false)` sempre, cioè **500 MB anche a chi paga**. Sarebbe stato
un abbonato bloccato al limite del gratis.

### Il conto si ricalcola, non si accumula

Una riga per file, non un contatore. Un contatore che si incrementa prima o poi
diverge, e quando diverge non c'è modo di sapere di quanto né di correggerlo.
Una riga per file dice **che cosa** occupa lo spazio: il totale si ricalcola
sempre, e chi vuole fare pulizia sa cosa cancellare.

### L'interruttore, e cosa dice

Chi ha il Pro può **spegnere** la compressione — una stampa grande, un ritocco
fotografico sono ragioni vere. Accanto all'interruttore c'è scritto che gli
originali occupano **quindici volte** lo spazio: è la differenza fra una scelta
e una trappola.

E la barra si vede **anche quando è vuota**: un limite che si scopre il giorno
in cui lo si incontra è un limite che fa arrabbiare. L'avviso scatta all'**80%**
e non al 95 — avvisare quando mancano venti megabyte non è avvisare, è
comunicare un fatto compiuto.

### Prove

17 unitarie e 9 in browser, fra cui che l'interruttore sia **spento per chi non
paga** — perché è esattamente quella la ragione per cui 500 MB bastano.

## ✅ RELEASE 2026.07.31-71 — il flusso di revisione compare quando serve

**Marco: «ok nascondilo».**

### Nascondere non è cancellare

Il riquadro del flusso di revisione era in cima a `/board`, e Marco ci è finito
dentro convinto che fosse la Bacheca. Il 30/7 l'ho spostato in fondo, e non è
bastato: **il problema non era la posizione**. Era che a chi lavora da solo quel
riquadro non serve — parla di «permessi e avvisi a chi deve muoversi» quando non
c'è nessuno da avvisare.

Adesso si mostra **solo a chi lavora con qualcuno**: chi ha invitato una persona
su una bacheca, o ha un compagno su un progetto. Il giorno in cui inviti
qualcuno **ricompare da solo**.

La funzione **non è toccata**: resta intera al suo indirizzo, `/board/revisione`.
Cancellarla avrebbe buttato via l'unica cosa che le bacheche non fanno — gli
stati che non si saltano, il ruolo che impedisce di approvare il proprio lavoro,
e le mail automatiche a chi deve guardare.

**Nel dubbio si nasconde.** Se la lettura fallisce, il riquadro non compare:
mostrarlo per errore riporta la confusione che questa modifica esiste per
togliere, nasconderlo per errore lascia una funzione raggiungibile dal suo
indirizzo. Il danno minore è chiaro.

### Il buco SVG chiuso anche sull'altra porta

Controllando la segnalazione di Search Console ho trovato che il caricamento
degli allegati (aggiunto ieri) usava la **categoria** `image` di UploadThing,
che comprende anche `image/svg+xml`. Quei file stanno su `utfs.io` e non sul
nostro dominio — quindi non c'entrano con «pagine ingannevoli» — ma il tipo non
ha ragione di essere accettato da nessuna delle due porte.

Adesso i tipi si **elencano** invece di prendere la categoria, e l'elenco è lo
stesso di `/api/upload`: jpeg, png, webp, gif. **Due porte che accettano cose
diverse sono due porte di cui una prima o poi si dimentica.**

### Su «pagine ingannevoli», per il diario

La causa è chiusa dal 29/7 e l'ho **verificata di nuovo oggi**: l'elenco dei
caricamenti non contiene SVG, e i file serviti dal nostro dominio escono con
`default-src 'none'; sandbox`. Il flag in Search Console **non si spegne da
solo**: serve premere «Richiedi esame».

Gliel'avevo scritto il 29/7 e **non gliel'ho più ricordato in sei giorni**. Una
cosa che tiene l'interstiziale rosso di Chrome sul sito non va sepolta in un
documento: va ripetuta a ogni consegna finché non è chiusa.

### Prove

La prova in browser adesso verifica **le due direzioni**: che chi lavora da solo
non lo veda, e che ricompaia — sotto le proprie bacheche — quando il server dice
che c'è qualcun altro. Una che guardasse solo l'assenza sarebbe verde anche se
la funzione fosse sparita per sempre.

## ✅ RELEASE 2026.07.31-70 — la bacheca, le cinque cose che mancavano

**Marco, con gli screenshot alla mano.** Cinque segnalazioni, tutte giuste.

### 1 · Il nome della bacheca non si poteva cambiare

La rotta per rinominare c'era **dal 30/7**, e non c'era nessun modo di
chiamarla: una funzione senza porta, per l'ennesima volta. Adesso si clicca il
titolo e si scrive, come per le colonne. Escape annulla — chi ci ripensa a metà
non deve ritrovarsi un nome monco.

### 2 · Le scritte non si vedevano sul fondo colorato

«Condividi» e «Tutte le bacheche» erano `text-slate-700` e `text-primary` su uno
sfondo viola: **invisibili**. Il colore del testo adesso segue lo sfondo, come
già faceva il titolo. La prova legge il colore **calcolato** dal browser, non la
classe CSS: una classe giusta con un fondo diverso resterebbe invisibile lo
stesso.

### 3 · Un progetto si collega a una scheda che esiste già

Prima si poteva solo *creare* una scheda da un progetto. Chi aveva già scritto
descrizione, spunte e commenti su un appunto doveva **rifare tutto** per
aggiungerci il disegno. Adesso si collega (e si scollega) dal pannello.

### 4 · Allegati sulla scheda

File veri, caricati da UploadThing: il file **non passa dal nostro server** —
farlo transitare vorrebbe dire pagarne la banda due volte, in entrata e in
uscita, per non aggiungere niente.

**Si accettano solo indirizzi nostri.** Un URL qualsiasi mandato dal browser
sarebbe due cose sbagliate insieme: un'immagine che la nostra pagina carica da
un sito che non controlliamo, e un allegato che sparisce quando quel sito decide
di toglierlo.

### 5 · La copertina si sceglie fra gli allegati

Come su Trello: si preme l'icona su un'immagine allegata e quella diventa la
faccia della scheda. **Non è «il primo allegato»** — cambiare copertina non deve
voler dire riordinare i file: sono due domande diverse.

E se si cancella l'allegato che era copertina, la copertina va via con lui:
lasciare puntato un file cancellato darebbe un rettangolo rotto in cima alla
scheda.

### Nota su scadenza, checklist e membri

Marco li ha chiesti, e **c'erano già** dalle release 64 e 65 — dentro il
pannello che si apre cliccando una scheda. Il fatto che non li abbia trovati
dice qualcosa comunque: erano dietro un clic che nessuno ha mai suggerito di
fare. Con la copertina in cima e gli allegati sotto, adesso la scheda **sembra**
apribile.

### Prove

Le verifiche in browser salgono a 24 su questa superficie, fra cui che il nome
arrivi davvero al server e che il colore **calcolato** delle scritte sia bianco
sul viola.

## ✅ RELEASE 2026.07.30-69 — pronti ad accendere gli annunci

**Marco: «fai i punti 1, 2 e 3».**

### 0 · Una cosa che non era nella lista, e viene prima di tutto

Il pixel di Meta è uno strumento di **profilazione**: in Europa non si può
caricare prima che qualcuno abbia detto di sì. Non c'era nessun meccanismo di
consenso sul sito, quindi il consenso **fa parte di questa consegna** — non è un
extra da fare dopo. È la differenza fra una campagna e una sanzione, e i clienti
sono italiani.

Il pixel **non viene caricato** finché non c'è un sì. Non «parte e si spegne»:
uno script di Meta caricato ha già fatto la sua richiesta ai loro server, e a
quel punto il consenso è arrivato tardi. La prova in browser guarda le
**richieste di rete vere** — è quello che vedrebbe un'autorità.

**I due pulsanti hanno lo stesso peso.** Un banner in cui il «no» è grigio e
piccolo è un no che si spera nessuno prema. E chi ha detto no **non se lo vede
richiedere**: ottenere il consenso per sfinimento non è ottenerlo.

**Senza pixel configurato il banner non compare affatto**: chiedere il permesso
per una cosa che non esiste è un fastidio gratuito, e fa perdere fiducia in
quelli veri.

### 1 · Il pixel e le tre conversioni

Tre eventi, non venti: **ha guardato i prezzi**, **si è iscritto**, **ha
cominciato il pagamento**. Con questi tre si sa quale annuncio funziona; con
venti si hanno venti numeri che nessuno guarda. Sono i nomi *standard* di Meta,
perché gli eventi personalizzati non si possono usare per ottimizzare le
campagne — che è l'unica ragione per cui un pixel esiste.

**Un difetto trovato e chiuso mentre lo scrivevo**: l'evento «si è iscritto»
sarebbe partito a **ogni apertura della Dashboard** — cento conversioni per una
persona sola. Un numero gonfiato non è un numero ottimista: è quello su cui Meta
decide a chi mostrare gli annunci, e lo manderebbe a cercare gente che si
iscrive e non torna più. Adesso parte una volta per browser.

Manca solo l'identificativo: appena crei l'account business, `NEXT_PUBLIC_META_PIXEL_ID`
su Vercel e tutto si accende da solo.

### 2 · `/prova` — dove atterrano gli annunci

Non si mandano gli annunci sulla home: chi arriva ha visto **una** frase e cerca
quella; su una pagina piena di sezioni la ritrova al terzo scorrimento, o non la
ritrova. Con 5-10 € al giorno ogni clic si paga.

**Una promessa e un pulsante.** Niente navigazione, niente sezioni: la prova
conta i collegamenti della pagina e sono **uno**. Ogni altra cosa cliccabile è
un modo di non iscriversi, e su una pagina pagata quello è l'unico esito che
conta.

È `noindex`: una landing pubblicitaria non deve competere nei risultati con la
home e con `/prezzi` — sono la stessa offerta detta in tre modi, e Google
sceglierebbe lui quale mostrare.

### 3 · `/beta` — e il criterio, che è la parte che conta

La scala è quella decisa da Marco: **2 segnalazioni accettate → 3 mesi, 5 → 12**.

Ma la cosa importante della pagina è la definizione di **«accettata»**: ha
prodotto una correzione, o è entrata nella roadmap. Non è un giudizio a
sentimento — o è cambiato qualcosa nel prodotto, o no. Senza un criterio
scritto, «feedback vero» è una promessa che qualcuno si sentirà tradire: manda
tre messaggi, non riceve niente, e ha ragione lui.

E c'è anche **cosa non conta** («bello», «non mi piace il viola», la stessa cosa
due volte). Dirlo prima costa una riga e risparmia una delusione a entrambe le
parti.

Nessun modulo d'iscrizione: per essere beta tester non serve iscriversi, serve
**segnalare**. Un modulo in più sarebbe una porta chiusa davanti a una aperta.

### Prove

10 unitarie sul consenso — fra cui che «SI», «true» e `1` **non** siano un sì —
e 12 in browser, di cui una guarda il traffico di rete verso Meta.

## ✅ RELEASE 2026.07.30-68 — i premi arrivano in cassa, e la pagina che intercetta chi sta decidendo

**Marco: «fai i punti 1, 2, 7 e 8».**

### 1 · I mesi guadagnati diventano uno sconto vero

Chi ha portato amici o mandato segnalazioni accettate arriva alla cassa con un
**coupon Stripe al 100% per quel numero di mesi**. È l'unico modo di regalare un
mese senza toccare i soldi veri e senza la contabilità che un premio in denaro
porterebbe con sé.

Il coupon si crea **al momento** e vale una volta sola: uno riutilizzabile è un
codice che gira, e un codice che gira non è più un premio — è uno sconto per
chiunque lo trovi.

**E se la creazione fallisce si va al checkout senza sconto.** Bloccare un
pagamento per non essere riusciti a fare un regalo è il baratto sbagliato: i mesi
restano contati e si applicano al rinnovo dopo.

**1 € il primo mese per chi entra con un codice** (confermato da Marco). I due
sconti si escludono a vicenda — Stripe ne applica uno per sessione — e la
precedenza va ai **mesi guadagnati**: dare la precedenza al primo mese
brucerebbe un premio da dodici mesi per risparmiarne sei euro.

### 2 · Il contatore dei 500 posti è vero

«5,90 € per i primi 500» con un numero inventato è la cosa che, scoperta, costa
più di quanto la fretta faccia guadagnare: basta una persona che torna dopo un
mese e vede lo stesso numero. Ora si contano gli abbonamenti veri, **in cache**
— la pagina è pubblica, e senza cache ogni visitatore sarebbe una lettura del
database (il 26/7 la quota Neon è finita per meno di così).

Si contano gli abbonamenti **esistiti**, non quelli attivi adesso: chi ha preso
il prezzo di lancio e poi ha disdetto ha comunque occupato un posto. Contare
solo gli attivi farebbe *risalire* il numero a ogni disdetta.

### 7 · Il paywall dice quanto costa

La finestra «Passa a Pro» elencava cosa si ottiene e **non diceva il prezzo**:
chiedere di premere senza dire quanto costa è chiedere di firmare in bianco, ed
è il momento in cui la gente chiude. Il numero si legge da `features/prezzi`,
l'unico posto dove è scritto.

### 8 · «Immaginia o Canva?»

«alternativa a Canva» è fra le ricerche più fatte della categoria: chi la scrive
ha già un problema con Canva e sta cercando dove andare. È l'unica pagina del
sito che intercetta qualcuno **mentre sta decidendo**.

**Dice anche cosa fa meglio Canva** — modelli, app per telefono, stampa
integrata. Una pagina di confronto in cui vinciamo su ogni riga non la crede
nessuno, e chi la legge smette di credere anche alle righe vere. Tre righe di
onestà valgono la credibilità delle altre dieci.

### La pubblicità — decisione di Marco

**Facebook e Instagram, 5–10 € al giorno.** Il conto: a 7,50 € medi sono
**225 € al mese**, cioè 2.700 l'anno. Con un costo per acquisizione realistico
per la categoria (15–25 € per abbonato) sono **9–15 abbonati al mese** —
370–560 € l'anno di ricavo per ognuno che resta. Si ripaga, ma **lentamente**:
il punto non è il ritorno immediato, è imparare quale messaggio funziona
spendendo poco.

Da fare prima di accendere: il **pixel di Meta** sulle pagine `/prezzi` e
`/immaginia-vs-canva`, e la conversione «iscritto» / «abbonato» — senza, si
spende alla cieca. È lavoro che posso fare da solo.

### Prove

14 verifiche in browser (era 10), fra cui che la pagina di confronto **dica cosa
fa meglio Canva** e che il numero dei posti sia un numero vero.

## ✅ RELEASE 2026.07.30-67 — il giro dei premi si chiude, e il prezzo esiste

**Marco: «fai i punti 1, 2, 3 e 7».**

### 1 · Il premio matura al pagamento

Il webhook di Stripe, su `checkout.session.completed`, segna che chi ha usato un
codice invito **ha pagato**. È l'unico momento che non si può simulare creando
account, ed è l'intera differenza fra un programma che funziona e una stampante
di abbonamenti gratis.

Sta in un `try` suo: se la tabella dei premi non esistesse, il pagamento deve
registrarsi lo stesso. **Perdere un abbonamento per un premio è il baratto
sbagliato.**

### 2 · Le segnalazioni si accettano dal pannello

La scala (2 accettate → 3 mesi, 5 → 12) contava le segnalazioni **accettate**, e
non c'era nessun posto dove accettarle: quel numero restava zero per tutti, e la
scala era una promessa che non paga mai — peggio che non averla.

**«Accettata» non è «letta».** Leggere è archiviare; accettare è un giudizio che
vale dei soldi. Due pulsanti diversi, apposta: tenerli sulla stessa colonna
avrebbe voluto dire che archiviare un messaggio regala un abbonamento.

### 3 · Il codice invito sopravvive all'iscrizione

Chi arriva da `/sign-up?invito=ABCDEFG` **non ha ancora un account**: non c'è
nessuno a cui attribuire il codice. Fra il clic e l'esistenza di un utente
passano un'iscrizione, magari un giro su Google e una conferma via email — e
senza un posto dove tenerlo, il codice si perde. Il programma funzionava solo
per chi si iscriveva nello stesso istante, cioè quasi nessuno.

Adesso si ricorda per **trenta giorni**: oltre, un clic non è più un invito, è
un residuo. Si usa da solo appena c'è una sessione, **senza chiedere niente**:
chi ha cliccato ha già scelto, e una finestra di conferma è il passo dove ci si
ferma. E si prova **una volta sola** — un rifiuto non cambia idea.

### 7 · Il prezzo, che non era scritto da nessuna parte

Fino a oggi il prezzo di Immaginia viveva **solo dentro il checkout di Stripe**:
chi arrivava sul sito non poteva saperlo senza cominciare a pagare, che è il
modo più efficace di non vendere niente.

C'è `/prezzi`: **7,90 € al mese, 79 € all'anno** (due mesi in regalo), con la
promozione **5,90 € per i primi 500 e poi 7,90**, scritta con la sua fine. Senza
una fine dichiarata il prezzo di lancio *diventa* il prezzo, e alzarlo dopo
sembra un rincaro; con la fine scritta, chi entra a 5,90 sa di aver preso
qualcosa — e lo tiene per sempre.

Il confronto usa il **listino italiano** di Canva (110 € l'anno): siamo il 28% in
meno. E la pagina dice anche **cosa resta gratis**, che è la differenza vera —
sfondo, ridimensiona e Brand Kit da loro sono a pagamento. Una pagina che elenca
solo il Pro fa pensare che senza non si faccia niente, e chi lo pensa non prova.

Nella **sitemap nello stesso rilascio**: il 27/7 lo Studio Video è rimasto fuori
dai motori per giorni perché l'audit SEO legge quell'elenco.

### Le due estrazioni che il budget ha imposto

Aggiungere «accetta» portava `admin.ts` a 1225 righe contro un tetto di 1191, e
`admin/page.tsx` a 942 contro 918. La regola del progetto è che **una funzione
nuova non alza il limite: paga il suo posto.** L'SQL dei feedback è uscito in
`lib/server/admin-feedback.ts`, i due gesti in `admin/use-feedback-actions.ts`, e
i tetti sono **scesi** con la misura — 1190 e 911.

### Una correzione mia, trovata da una prova

Avevo scritto nel test che l'annuale regala **un** mese. Sono **due**: 7,90 × 12
fa 94,80, meno 79 fa 15,80, cioè due mesi esatti. Il codice era giusto, il mio
conto no — ed è una notizia migliore di quella che avevo scritto.

### Prove

23 unitarie nuove, 10 in browser che verificano i numeri **decisi** (non «un
prezzo qualsiasi») e che il codice sopravviva davvero al giro sign-up →
dashboard.

## ✅ RELEASE 2026.07.30-66 — calendario, «Pubblicato», filtri e premi

**Marco: «fai i punti 1, 2, 4 e 5».**

### 1 · Le scadenze nel tuo calendario

Un file `.ics`, non un'integrazione. Collegarsi a Google vorrebbe dire OAuth, un
consenso da rinnovare e i **permessi di scrittura sul calendario di qualcun
altro**: una superficie di fiducia enorme per una funzione che serve a
ricordarsi una data. Il `.ics` lo aprono Google, Apple, Outlook e Thunderbird
senza chiedere niente a nessuno.

**Tre regole del formato che si sbagliano in silenzio** — e nessuna dà errore,
danno un calendario che «non si importa»: righe oltre 75 **ottetti** da spezzare
(«à» ne occupa due, quindi un file italiano sfora sembrando corto), virgole e
punti e virgola da proteggere, e gli a capo che diventano `\n` letterale. In
più: `DTEND` è **esclusiva** (il giorno dopo, o l'evento dura zero) e l'UID deve
restare **stabile**, o chi si abbona vedrebbe l'evento cancellato e ricreato a
ogni aggiornamento, notifiche comprese.

Le schede **completate non entrano**: un calendario pieno di cose già fatte è un
calendario che si smette di guardare.

*Detto subito*: oggi il file si **scarica**. L'abbonamento `webcal://` che si
aggiorna da solo richiede un indirizzo raggiungibile senza cookie — un token
firmato come quello degli attestati. Il formato è già pronto; manca la porta.

### 2 · «Pubblicato», dopo «Approvato»

«Approvato» dice che il lavoro **va bene**; non dice che è **uscito**. Fra le due
cose passano giorni, ed è esattamente lì che un lavoro finito si perde:
approvato lunedì, e venerdì nessuno sa se è andato online.

**Si pubblica solo ciò che è stato approvato.** Pubblicare qualcosa che nessuno
ha approvato è il difetto che questo flusso esiste per impedire. E pubblicare
pretende `approve`, non `submit`: mettere una cosa davanti ai clienti è l'atto
più irreversibile del flusso, non può pesare meno che dire «va bene».

### 4 · I filtri della bacheca

Testo (anche nella descrizione: il titolo di una scheda-progetto è il nome del
file, e quello che uno ricorda è spesso quello che ha scritto dentro),
etichette, persone, «in scadenza», «nascondi fatte».

**Etichette in OR fra loro, criteri diversi in AND**: è l'unica combinazione che
si comporta come la gente si aspetta — in AND anche le etichette darebbero quasi
sempre zero risultati.

**Le colonne restano tutte**, anche quelle diventate vuote: nascondere una
colonna sembra ordinato e non lo è, la bacheca cambia forma sotto le mani.

**Il filtro non si salva.** Se sopravvivesse alla chiusura, il giorno dopo si
riaprirebbe la bacheca con tre schede su venti, e si penserebbe che le altre
sono sparite. E il numero di schede nascoste si vede **sempre**.

### 5 · Codici invito e premi

Due programmi, una meccanica sola: si guadagnano **mesi di Pro**.

**Porta un amico** — un mese per ogni amico che *paga*, tetto a dodici l'anno;
chi entra paga 1 € il primo mese. **Il premio scatta al pagamento**: premiare le
iscrizioni è un invito a creare account finti, premiare gli abbonamenti no
perché un abbonamento finto costa più del premio. Tre rifiuti chiudono tre porte
diverse: non ci si invita da soli, un codice per persona, e chi ha già un
abbonamento non è un invito.

**Beta tester** — la scala decisa da Marco: **2 segnalazioni accettate → 3 mesi,
5 → 12 mesi**. È a **scalini, non cumulativa**: cinque danno dodici, non quindici.
«Accettata» ha un significato verificabile — ha prodotto una correzione o è
entrata in roadmap — e lascia una traccia nel database, perché «feedback vero»
senza criterio è una promessa che qualcuno si sentirà tradire.

**Il codice non ha O, 0, I, 1 né L**: si detta al telefono e si riscrive a mano, e
un codice che non si riesce a ridigitare è un invito che non arriva.

**Il totale si ricalcola dalle righe, non si accumula in un contatore**: un
contatore che si incrementa prima o poi diverge, e quando diverge non c'è modo
di sapere di quanto.

### Prove

47 prove unitarie nuove (26 su calendario e filtri, 21 sui premi), 12 verifiche
in browser che contano le schede **prima e dopo** ogni filtro — non che i
pulsanti si accendano.

---

## ✅ RELEASE 2026.07.30-65 — chi se ne occupa, l'avviso, e la porta giusta

**Marco: «fai i punti 1, 2 e 5».**

### 1 e 2 · Le persone sulla scheda, e la mail che le avvisa

Una scheda dice **chi se ne occupa** (fino a cinque), coi cerchietti visibili
anche sulla bacheca senza aprirla — perche' «di chi e' questa roba?» e' la
domanda che ci si fa guardando una colonna piena.

E c'e' il pulsante **«Avvisa per email»**: manda a chi e' assegnato una mail che
dice chi l'ha assegnato, su quale bacheca, con la scadenza se c'e' e le prime
righe della descrizione. Il link porta dritto alla bacheca.

**Si assegna solo chi e' DAVVERO membro.** Il filtro sta sul **server**, non
nel browser: un id qualsiasi mandato da fuori diventerebbe un destinatario di
mail che non ha accesso a quella bacheca. E chi viene tolto dalla bacheca sparisce
anche dalle schede, invece di restare scritto e continuare a ricevere avvisi.

**Dieci clic non sono dieci mail.** La scheda ricorda quando l'avviso e' partito
e per un'ora rifiuta di rimandarlo — e **lo dice**, invece di far finta di
niente: «non ha funzionato» farebbe premere di nuovo, che e' esattamente cio'
che il limite serve a evitare. E' cosi' che un avviso utile diventa una ragione
per mettere il mittente fra lo spam.

**Non si riusa la mail del flusso di revisione.** Quella ha un «da» e un «a» —
parla di un progetto che cambia stato. Qui non c'e' nessuno stato: c'e' una
scheda su una bacheca. Piegarla avrebbe voluto dire un «da» e un «a» finti in
ogni chiamata.

**Chi manda non riceve la propria mail**: e' rumore, e fa credere che l'avviso
sia partito a tutti quando magari e' fallito per gli altri.

### 5 · La porta sbagliata

Il flusso di revisione stava **in cima** a `/board`, in un riquadro viola
grande. Marco ha cliccato la cosa piu' evidente ed e' finito nel vecchio flusso
a quattro colonne — quello che aveva gia' chiamato deludente — convinto che
fosse «la Bacheca». **Un riquadro piu' vistoso di quello che stai cercando E'
una porta sbagliata**, anche se dietro c'e' una funzione che serve. Adesso sta
sotto le tue bacheche, e la prova misura le **posizioni in pixel**: se tornasse
in cima diventerebbe rossa.

### Prezzi e crescita — decisioni di Marco (in fondo al file)

**7,90 EUR/mese, 79 EUR/anno, 5,90 in promozione.** Irlanda **no per ora**.
Beta tester: **un anno di Pro gratis**, due anni + bonus per chi manda feedback
veri. E il **«porta un amico»** che aveva proposto, sviluppato: un mese gratis
per ogni amico che paga, tetto a dodici mesi — premio al **pagamento**, non
all'iscrizione, perche' premiare le iscrizioni e' un invito a creare account
finti.

### Prove

11 prove unitarie nuove (31 in tutto su `board-card`), 6 verifiche in browser
nuove (28 in tutto), fra cui che il pulsante si spenga dopo il primo invio e che
le tue bacheche stiano **sopra** il flusso di revisione.

---

## ✅ RELEASE 2026.07.30-64 — la scheda della bacheca si apre

**Marco: «nella bacheca manca praticamente tutto».** Aveva ragione, e la lista
era precisa: colonne, anteprima, trascinamento, commenti, etichette, checklist,
descrizione, mail, completati, calendario, condivisione, sfondo, schede colorate.

### 0 · Prima di tutto: due cose che c'erano già, e una porta sbagliata

Lo schermo che Marco ha fotografato è **`/board/revisione`** — il vecchio flusso
a quattro colonne fisse con dentro *tutti* i progetti. Le bacheche nuove sono su
`/board` e dal 30/7 hanno già: colonne che crei tu, **trascinamento col mouse**,
anteprima del progetto sulla scheda, e **condivisione con ruoli**.

Ci è finito perché **il flusso di revisione stava in cima all'elenco, in un
riquadro viola grande**: ha cliccato la cosa più evidente ed è tornato nella
bacheca che aveva già chiamato deludente. È un difetto di disposizione, non di
funzione — e conta uguale, perché il risultato per chi guarda è identico.

E soprattutto: in produzione **le tabelle non esistono ancora**. Il pannello lo
dice («Le bacheche non sono ancora attive: serve la migrazione»), ma finché
nessuno preme il pulsante, l'unica Bacheca raggiungibile *è* quella vecchia.

### 1 · La scheda ha un corpo (migrazione v29)

Colonne su `board_card` — descrizione, completata, scadenza, etichette, colore —
`sfondo` su `board`, e due tabelle nuove: `board_check` e `board_comment`.

**Le nuove colonne si leggono in una query SEPARATA da quella di base.** Nella
stessa `SELECT`, finché la migrazione non è passata quelle colonne non esistono
e la query fallirebbe **intera**: la bacheca si aprirebbe **vuota**, come se le
schede fossero sparite. Separata, il peggio è una bacheca senza etichette.

**Le etichette sono una stringa, non una tabella.** Sono sei, da un elenco
chiuso, e servono *sempre tutte insieme* alla scheda: una tabella d'appoggio
vorrebbe dire una join in più a ogni apertura per un dato da venti caratteri.

### 2 · Si salva a ogni gesto, e non c'è un «salva»

Una bacheca si usa mentre si parla al telefono. Un pulsante «salva» in fondo a
un pannello è la cosa che non si preme, e il lavoro scritto sparisce chiudendo.
Ogni interruttore scrive subito; la descrizione scrive **all'uscita dal campo**,
non a ogni tasto — che sarebbe una richiesta per lettera.

### 3 · Quello che si vede senza aprire

Sulla scheda piccola: etichette, striscia di colore, **scadenza colorata per
urgenza**, «1/2» delle cose da spuntare, il numero di commenti. È l'informazione
che dice «qui dentro c'è del lavoro» — su venti schede, aprirle una a una per
scoprirlo è esattamente ciò che rende inutile una bacheca.

### 4 · Le regole che si sbagliano in silenzio

- **Una lista vuota è allo 0%, non al 100%.** «0/0 · 100%» direbbe che una cosa
  mai iniziata è finita.
- **«Completata» vince su «scaduta».** Una cosa finita in ritardo è *finita*:
  lasciarla rossa in eterno insegna a ignorare il rosso.
- **Il colore del testo delle etichette è scritto, non calcolato.** Su giallo il
  bianco non si legge, e una regola automatica sbaglia proprio lì.
- **L'orologio non si legge mai durante il disegno** (#418, pagato tre volte in
  un giorno): l'istante arriva da fuori — ed è anche il motivo per cui queste
  regole si possono misurare invece che guardare.

### Cosa resta della lista di Marco

Mail dal task («devi approvare questo progetto»), calendario, membri assegnati
alla singola scheda, e lo stato «Pubblicato». Sono la prossima consegna.

### Prove

`tests/board-card.test.ts` (20) · `e2e/smoke-scheda-bacheca.mjs` (22), che
verifica che i campi **cambino qualcosa** — un'etichetta scelta nel pannello
compare sulla scheda piccola, una voce spuntata muove la barra — non che
esistano. È la lezione della release 50.

---

## ✅ RELEASE 2026.07.30-63 — le presentazioni col tuo brand, le clip a velocità variabile

**Marco: «fai il punto 1, 2 e il 3 fino al completamento».** I tre punti della
lista di stamattina.

### 0 · Una correzione, prima di tutto

Nella lista avevo scritto che delle presentazioni AI «manca il passo dalla
scaletta alle diapositive impaginate». **Non era vero**: `buildDeck` le impagina
dal 17/7 — formato, colonne, grafici, copertina. Ho riletto il codice invece di
fidarmi della mia nota, e quello che mancava è più preciso: il deck nasceva con
una **tavolozza inventata dall'AI**, bella e di nessuno. Chi ha un Brand Kit si
ritrovava una presentazione coi colori di un altro.

Stesso controllo sul video: i **sottotitoli automatici** non sono da fare — ci
sono dal 26/7, con Whisper che gira nel browser e l'audio che non esce dal
computer. Restano davvero da fare le **transizioni** e i **titoli animati**.

### 1 · La casella «per il tuo brand» si ricorda

Chi ha un Brand Kit lo vuole *sempre*. Rimetterlo a ogni apertura era un dazio
su una preferenza che non cambia mai. Ora la scelta vive in `localStorage`
(`immaginia.templates.conBrand`), **letta in un effetto e mai durante il
disegno** — leggere `localStorage` mentre React rende è il difetto #418, pagato
tre volte in un giorno.

### 2 · Le clip video vanno al rallentatore, o veloci

Sei velocità (0.25× → 4×), solo per i video: **un'immagine ferma non ha una
velocità, ha una durata**, ed è già la casella accanto.

**L'aritmetica sta fuori dalla pagina** (`features/video/clip-speed.ts`), perché
tocca quattro cose che devono restare d'accordo: quanto dura la clip sul
montaggio, dove guardare dentro il file sorgente, cosa fa l'anteprima, cosa si
scrive nella riga di ffmpeg. Se una sola sbaglia il difetto non è un errore: è
un audio che scivola di mezzo secondo — la cosa che si nota per ultima e che
rovina il filmato intero. 22 prove unitarie la misurano.

**La trappola vera era `atempo`.** Il filtro audio di ffmpeg accetta un fattore
fra 0.5 e 2.0: a 4× la riga non dà un errore leggibile, semplicemente il
segmento non nasce e l'esportazione muore su «conversione fallita». Si
incatenano: 4× = `atempo=2,atempo=2`.

**E anche il ripiego tiene la velocità.** Quando un filtro colore non è
supportato, l'export riprova con una riga «sicura». Se lì la velocità sparisse,
il segmento durerebbe quanto il taglio intero mentre il montaggio lo conta
accorciato: da lì in poi **ogni clip successiva scivolerebbe**, e il ripiego
passerebbe per un successo.

**Tre punti che si spostavano insieme**, trovati leggendo il codice e non
dall'interfaccia: il **taglio** (`Forbici`) usava un istante del montaggio come
se fosse un istante del file; il **trascinamento dei bordi** muoveva la sorgente
alla velocità del mouse invece che a quella della clip; la **trascrizione
automatica** estraeva l'audio a velocità naturale, e da lì tutti i sottotitoli
successivi si sarebbero spostati in avanti.

**Un difetto trovato per strada, che non c'entrava con la velocità.** I filmati
**registrati** — MediaRecorder, OBS, quasi ogni `.webm` da uno screen recorder —
dichiarano durata `Infinity` finché non si cerca oltre la fine. Era una
particolarità nota di Chromium che qui diventava una clip con `end = Infinity`:
barra larga `NaN`, impossibile da tagliare. Ora si cerca oltre la fine e la
durata vera si trova.

### 3 · Le presentazioni AI nascono col tuo brand

**Il brand entra prima che le diapositive esistano.** Non si riusa `applicaBrand`
— quello lavora sul JSON a disegno già fatto, cerca i colori usati e li
sostituisce. Qui si arriva prima: la tavolozza è ancora un oggetto di sei valori,
e sostituirla alla fonte è più preciso e più economico. Il deck **nasce** giusto
invece di nascere sbagliato e venire corretto.

**Fondo e testo non si toccano mai.** Sono la leggibilità, non l'identità: un kit
con due colori scuri sul fondo renderebbe illeggibili tutte le diapositive in
blocco. Dal kit si prende il colore principale e l'accento — la stessa scelta
della ricolorazione dei template.

**Con un colore solo, l'accento resta quello del deck.** Due elementi dello
stesso identico colore smettono di distinguersi: la diapositiva perderebbe
gerarchia invece di guadagnare identità.

**Mezzo kit cambia mezza tipografia.** Chi ha dichiarato solo il carattere dei
titoli non ha scelto di usarlo anche nel corpo.

### Prove

`tests/clip-speed.test.ts` (22) · `tests/brand-deck.test.ts` (14) ·
`e2e/smoke-video-velocita.mjs` — che **registra un filmato vero nel browser**,
perché un mp4 finto di quattro byte dura zero secondi e una barra lunga zero
resta lunga zero a qualunque velocità: sarebbe stata verde senza misurare niente.

---

## ✅ RELEASE 2026.07.30-62 — bacheche condivise, attestati sul profilo

**Marco: «fai il punto 1 e il 2 fino al completamento».** Le prime due voci
della lista di ieri sera.

### 1 · Le bacheche si condividono

**Due ruoli, non quattro.** *Editor* sposta e aggiunge; *lettore* guarda. Il
lettore non è una casella da spuntare: serve a far vedere l'avanzamento a un
cliente senza che possa spostargli le schede sotto le mani. Un terzo ruolo
«amministratore» non esiste perché il proprietario è già registrato sulla
bacheca — duplicarlo sarebbe un posto in più dove le due verità divergono.

**Un solo punto decide chi può cosa.** Non c'è un `eMia` che risponde sì/no più
controlli sparsi: c'è `permesso`, che dice **quale** ruolo hai, e **ogni rotta
dichiara il minimo che pretende**. Così «chi può cancellare una bacheca?» ha una
risposta che si legge nella rotta, non sparsa fra tre file.

**Invita e revoca solo il proprietario.** Un editor che potesse invitare farebbe
entrare qualcuno nella bacheca di un altro, e chi l'ha creata lo scoprirebbe
guardando l'elenco dei membri — cioè mai.

**E se l'indirizzo non ha un account, lo diciamo.** Non partono mail con un link
d'invito: il server risponde «non registrato» e il pannello lo scrive. Far finta
di aver invitato qualcuno che non riceverà niente è una bugia che si scopre solo
quando la persona non arriva.

**Il confine dichiarato, dentro il pannello.** Non c'è il lavoro simultaneo: due
persone sulla stessa bacheca non si vedono muovere le schede, l'ultima scrittura
vince, e ci si accorge ricaricando. **Sta scritto lì**, perché una condivisione
che sembra Google Docs e non lo è fa perdere lavoro alla seconda persona.

### 2 · Gli attestati sul profilo pubblico

Dal 24/7 un attestato si verifica, dal 30/7 si manda con la sua immagine. Ma chi
riceveva il link di un traguardo non aveva modo di vedere gli altri. Un attestato
solo racconta un momento; tutti insieme raccontano una persona.

**La regola era scritta dentro una rotta, e adesso vive in un posto solo.**
«Uno per il livello, uno per ogni percorso completato, nessuno senza @handle»
stava dentro `/api/quest`: due copie vogliono dire che il giorno che si aggiunge
un tipo di attestato una delle due resta indietro, e le due superfici cominciano
a dire cose diverse dello stesso traguardo.

**Si leggono in cache, e non è un'ottimizzazione: è la condizione.** Calcolare i
traguardi vuol dire una manciata di `count(*)`; su una pagina **pubblica**,
moltiplicati per ogni visitatore e per ogni crawler, sono esattamente la forma
con cui il 26/7 è finita la quota di Neon.

**La sezione non si disegna per chi non ne ha.** Un titolo con niente sotto
sembra che il contenuto sia sparito.

### E un tetto che è SCESO

Aggiungendo gli attestati, `social.ts` ha sforato: **1.129 righe su 1.118**. La
risposta prevista dal budget è estrarre, non alzare il tetto — la raccolta dei
dati del profilo è andata in `lib/server/social-profile.ts`, e il tetto è scESO
a **1.105**. È l'unico modo in cui un budget resta un budget invece di diventare
un promemoria.

### Verifica

`npm run check` **EXIT=0**. Unitari **1140/1140**, sei nuovi sulla regola degli
attestati — compreso il caso che nessuno prova: un percorso **vuoto** non risulta
completato per vacuità (`0 su 0` è vero). Due prove in browser verdi: la
bacheca dice **cosa può fare** ogni persona invece del nome interno del ruolo e
avverte del lavoro non simultaneo; il profilo mostra ogni attestato col **suo**
indirizzo di verifica, e **niente** a chi non ne ha. Coerenza roadmap
**194/194** (erano 190). Migrazione **v28**: una tabella nuova.

---

## ✅ RELEASE 2026.07.30-61 — la bacheca, completata

**Marco: «fai il punto 1 e il 2 fino al completamento».** Le due voci che
lasciavano la bacheca a metà.

### 1 · Le schede si aggiungono scegliendo un progetto

Fino a ieri una scheda si creava scrivendo un titolo a mano. Su un prodotto di
grafica è il modo sbagliato: quello che segui non è un appunto, è un **progetto
che esiste già** — e finché non lo si poteva scegliere da un elenco, le
copertine costruite ieri non avevano niente da mostrare.

**Il selettore dice quali sono già dentro, e li spegne.** Un doppione in una
bacheca non dà errore: dà due schede identiche, cioè qualcosa che sembra un
difetto anche quando l'hai fatto tu. E c'è la ricerca, perché con cinquanta
progetti scorrere non è un'opzione.

L'elenco arriva dalla **lista leggera** della Dashboard, quella che dal 22/7 non
porta né il disegno né i byte della miniatura: per una tendina servono nomi e
misure, e chiedere di più vorrebbe dire pagare megabyte per un menu.

### 2 · Le colonne si spostano e si rinominano

Si trascinano **dalla maniglia**, non dall'intestazione intera. È una scelta,
non una svista: se fosse trascinabile tutto il titolo, ogni clic per rinominare
rischierebbe di diventare un trascinamento accidentale — due gesti diversi sullo
stesso pixel si annullano a vicenda. E il nome si annulla con Escape, perché
rinominare per sbaglio una colonna piena e non poter tornare indietro è il tipo
di piccolo dispetto che si ricorda.

### E il pezzo che mancava al trascinamento

Ieri una scheda trascinata finiva **sempre in fondo**: si poteva cambiare
colonna, non riordinare. Adesso ogni scheda è anche un **posto dove lasciarne
un'altra**, e l'ordinamento a numeri decimali — scritto e provato ieri — serve
finalmente a quello per cui era stato fatto.

### Verifica

`npm run check` **EXIT=0**. Prova in browser a **venti verifiche**, e nessuna
guarda l'esistenza di un pulsante: il progetto già presente **è spento**, la
ricerca restringe da 2 a 1, sceglierne uno crea la scheda **col progetto
dentro**, il nome nuovo della colonna **si vede subito**, la maniglia è
trascinabile e **il titolo no**. Coerenza roadmap **190/190** (erano 187).

---

## ✅ RELEASE 2026.07.30-60 — le bacheche che crei tu

**Marco: «bacheche che crei tu, come Trello», e poi «procedi».** La Bacheca che
aveva definito «estremamente deludente» non esiste più nella forma di prima.

### Il difetto non era l'aspetto, era il modello

La vecchia Bacheca prendeva **tutti** i progetti — fino a duecento — e li metteva
in quattro colonne fisse. Con 44 bozze, «Bozza» era un muro e le altre tre erano
vuote: è esattamente la schermata che Marco ha mandato. Aggiungere trascinamento
e copertine lì dentro sarebbe stato decorare un muro.

Una bacheca Trello funziona perché è **un perimetro che scegli tu**. Adesso è
così: `/board` è l'elenco delle tue bacheche, `/board/[id]` è una bacheca vera.

### Il flusso di revisione non si è perso, ed era il rischio

Quella vista era l'**unico** posto dove si cambia lo stato di un progetto —
bozza, lavorazione, revisione, approvato — coi permessi e le mail a chi deve
muoversi. Cancellarla per fare spazio avrebbe scambiato una funzione con
un'altra. Sta in `/board/revisione`, ed è la prima voce dell'elenco: una bacheca
che non si crea e non si cancella, perché non è tua — è del lavoro.

### Il trascinamento, e stavolta c'è davvero

`@atlaskit/pragmatic-drag-and-drop`, **Apache 2.0** — verificata leggendo il file
LICENSE, non il badge. È il motore che fa girare **Trello, Jira e Confluence**:
Marco si era offerto di cercare un clone di Trello, e questo è meglio di un
clone perché è l'originale ed è permesso usarlo.

**I pulsanti restano.** Ogni scheda ha anche «→ In corso»: col trascinamento da
solo la bacheca è inagibile da tastiera e scomoda dal telefono.

**E il commento che mentiva è stato cancellato.** In testa alla vista vecchia
c'era scritto «il drag c'è», e il drag non c'era: zero gestori, zero libreria.
Adesso quella riga dice la verità, e il trascinamento vero sta dove serve.

### Due decisioni di costruzione che vale la pena ricordare

**La posizione è un numero con la virgola.** Una scheda lasciata fra due altre
prende il valore a metà fra le loro: **una riga scritta**, non cinquanta. Con le
posizioni intere ogni trascinamento riscriverebbe tutta la colonna sotto.

Ha un limite, e non è teorico: dimezzando, dopo **una cinquantina** di
spostamenti nello stesso punto i numeri finiscono e due schede collidono — cioè
un ordine casuale, che è il difetto peggiore perché non somiglia a un guasto.
`serveRinumerare` lo vede prima, e c'è una prova che **dimostra** che il limite
esiste invece di dichiararlo.

**Si sposta subito, si scrive dopo.** La scheda si muove quando la lasci; se la
scrittura fallisce **torna dov'era** e lo si dice. Fingere che sia andata è il
modo per far perdere lavoro a qualcuno senza che se ne accorga.

### La scheda mostra il disegno

La query di prima selezionava cinque campi e nessuna miniatura, su un prodotto
di grafica. La copertina arriva con una `JOIN`, non con una chiamata per scheda:
su una bacheca da cinquanta la differenza è fra **una lettura e cinquantuno** —
la moltiplicazione che il 26/7 ha esaurito la quota di Neon.

### Il terzo #418 della giornata, fatto da me

L'anteprima di prova leggeva `?board=` con `typeof window !== "undefined"`
**dentro il render**: il server disegnava l'elenco, il browser la bacheca. Stessa
famiglia di «2 ore fa» e della data nella scheda «riprendi», e la prova l'ha
trovato in un minuto perché conta gli errori JS.

### Verifica

`npm run check` **EXIT=0**. Unitari **1134/1134**, dieci nuovi sull'ordinamento —
compreso quello che dimostra che lo spazio fra due posizioni si esaurisce. Prova
in browser verde su tutto: si crea una bacheca, la scheda **si sposta davvero**
(i contatori vanno 2→1 e 0→1, non «il pulsante c'è»), la richiesta parte con la
posizione calcolata, e il flusso di revisione è ancora lì. Migrazione **v27**:
tre tabelle nuove, quindi da premere in produzione ma innocua.

---

## ✅ RELEASE 2026.07.30-59 — l'accesso segue il pagamento (il buco chiuso)

**Marco: «3 giorni di tolleranza e blocco morbido, procedi».** Le due decisioni
che mancavano, e il buco di ricavo trovato stamattina e' chiuso.

### Il difetto, e perche' non si vedeva

`checkIsActive` guardava **una cosa sola**: la data di fine periodo. Lo `status`
che arriva da Stripe lo salvavamo e non lo leggevamo mai. Ma quando un rinnovo
fallisce Stripe **avanza comunque il periodo** e mette `past_due`: ricevevamo una
data spostata in avanti, la scrivevamo, e rispondevamo «attivo». **Chi non pagava
teneva il Pro per tutto il periodo non pagato.**

Non si vedeva perche' `BETA_OPEN_ACCESS` da' accesso a tutti: il paywall non
decide ancora niente in produzione. Si sarebbe visto **il giorno della chiusura
della beta**, cioe' il giorno in cui contava.

### Tre stati, non due

· **attivo** — ha pagato, tutto acceso.
· **in ritardo** — addebito fallito da meno di tre giorni. Apre, modifica e
  **scarica quello che ha gia' fatto**; niente funzioni Pro, niente progetti
  nuovi.
· **scaduto** — oltre i tre giorni, o cancellato.

**I tre giorni si contano da `updatedAt`, che il webhook scrive SOLO quando lo
stato cambia davvero.** Non e' un dettaglio: Stripe ritenta per settimane e a
ogni tentativo rimanda `invoice.payment_failed`. Rinfrescare la data a ogni giro
avrebbe reso la tolleranza **infinita, in silenzio** — un difetto che nessun
errore avrebbe segnalato.

### La tolleranza serve solo se la persona lo sa

`invoice.payment_failed` **non era ascoltato da nessuna parte**: non lo sapeva
chi paga, non lo sapevamo noi. Adesso parte una mail — che dice cosa CONTINUA a
funzionare, non solo cosa si spegne, e porta al posto dove si cambia la carta,
non alla pagina dei prezzi — e compare un avviso in cima alla Dashboard.

### Due difetti miei, trovati dalle prove

**Un componente client che tirava dentro il database.** `lib.ts` importava
`@/db/schema` e da oggi lo legge anche il browser: bastava quella riga per
trascinare drizzle nel pacchetto del client e mandare **la Dashboard intera** nel
riquadro d'errore. La forma dell'abbonamento adesso e' descritta per struttura.

**E la prova aveva dato due verdi su quella pagina rotta**, perche' «non si vede
l'avviso» e' vero anche quando non si vede niente. Adesso conta gli appigli:
una Dashboard viva ne ha 162, una rotta quattro. Il finto era anche troppo
largo — rispondeva `{data: []}` a tutto, compreso `/api/quest`, che si aspetta
un oggetto: rompeva quello che non stava provando.

### Verifica

`npm run check` **EXIT=0**. Unitari **1124/1124**, dodici nuovi sulla regola —
compreso il caso che il difetto rappresentava (data nel futuro + `past_due` non
da' accesso) e il confine esatto dei tre giorni. Prova in browser verde: chi ha
pagato non vede l'avviso, chi e' scaduto da tempo nemmeno (gli direbbe una cosa
falsa), chi e' in ritardo si'. Coerenza roadmap **181/181** (erano 177), con
quattro controlli nuovi e due controprovati — uno dei quali pescava il commento
invece del codice, **quarta volta**, e adesso guarda l'`import` a inizio riga.

---

## ✅ DECISIONE DI MARCO (30/7) — la Bacheca · ✅ COSTRUITA dalla release 60

**Parole sue: «bacheche che crei tu, come Trello».** Era l'unica decisione che
bloccava il rifacimento della Bacheca, ed e' presa. Quindi il modello e':

- **piu' bacheche**, create dall'utente, ognuna col suo nome;
- dentro una bacheca ci va **quello che l'utente ci mette**, non tutti i suoi
  progetti (e' il difetto del muro di 44 bozze, vedi
  `docs/BACHECA-DA-TASKCLOUD.md`);
- **colonne rinominabili** e trascinamento vero con
  `@atlaskit/pragmatic-drag-and-drop` (Apache 2.0 — il motore di Trello, Jira e
  Confluence), coi pulsanti che restano per tastiera e telefono;
- schede con **copertina** (la miniatura esiste gia'), contatore per colonna,
  scadenza colorata, e l'anatomia studiata in Task Cloud;
- niente integrazioni Google: da Task Cloud si prende il pensiero, non la
  piattaforma.

Il lavoro e' costruibile senza altre domande. In coda sta DOPO il buco degli
abbonamenti (che perde soldi), salvo diversa indicazione di Marco.

---

## 📊 I NUMERI CHIESTI TRE VOLTE (30/7) — pareggio e 20.000 EUR/mese, in ABBONATI ANNUALI

Marco: «qual e' il break-even? quanti paganti annuali per lo zero e per 20.000
EUR al mese di guadagno? ricordati che in Italia le tasse sono ~51% per lo
Stato». Risposta secca, ad abbonamento annuale da 69 EUR (margine per abbonato:
35,47 EUR/anno con uso AI normale, 18,67 con uso vorace, tolto TUTTO — IVA,
Stripe, AI, coda di gratuiti, infrastruttura):

| Obiettivo | Uso normale | Tutti voraci |
|---|---|---|
| Zero, solo noi due | **38** | 71 |
| Zero con 1 persona (2.000 EUR/mese) | 714 | 1.357 |
| Zero con 3 persone | 2.067 | 3.927 |
| 20.000 EUR/mese di utile alla societa' | 6.804 | 12.924 |
| **20.000 EUR/mese NETTI in tasca (Italia)** | **13.846** | 26.302 |

**Le tasse:** il «51%» di Marco e' quasi esatto — IRES+IRAP ~27,9% piu' 26% sui
dividendi fa **~47% allo Stato**. L'**Irlanda** non porta al 12,5%: quello e'
solo il primo strato; i dividendi a un residente italiano pagano comunque il
26% qui, il risparmio reale e' dal ~47% al ~35%, e le regole CFC pretendono
sostanza vera (ufficio, persone, decisioni prese li'). Ha senso ragionarci
sopra i 100-150k di utile, con un commercialista. Meccanica, non consiglio
fiscale.

**La via corta sono le aziende:** un piano team a 129 EUR/posto (5 posti) rende
~465 EUR/anno ad azienda — per i 20.000 netti servono **~1.057 aziende** invece
di ~13.800 privati. Le «funzioni da azienda» che avevo declassato a «non e' il
nostro cliente» vanno riviste: e' il cliente **piu' conveniente**.

**Il tetto pubblicitario:** un abbonato vale ~71 EUR di margine in due anni →
si puo' pagare al massimo **~23 EUR** per acquisirne uno. La pubblicita' sociale
tipica ne costa 100-150: quindi **zero euro di ads finche' un canale non porta
abbonati sotto i 23 EUR, misurato coi link tracciati**. La crescita viene da
SEO, passaparola e piano gratuito; gli ads amplificano solo cio' che ha gia'
funzionato gratis.

**Le persone (la domanda «cosa faranno?»):** sviluppo, contenuti/SEO, video
pubblicitari e controlli **li faccio io** (sono ~10-12k EUR/mese di mercato che
spariscono). Supporto: 80% automatizzato, la prima mezza persona serve verso i
5.000 abbonati. Commercialista: esterno, 200-400 EUR/mese, non un dipendente.
Vendita alle aziende: la seconda persona, e si ripaga (un'azienda chiusa a
settimana ≈ 23.000 EUR/anno di margine). **Massimo due assunzioni per arrivare
ai 20.000 netti, non tre-quattro**: gli «84.000 EUR» di persone non esistono in
questo piano.

I conti completi, con un calcolatore, nella pagina condivisa con Marco il 30/7.

---

## 💶 CORREZIONE (30/7) — il prezzo del Pro era sbagliato, e il numero da battere e' 110 EUR

**Marco ha mandato il listino italiano di Canva.** Il piano che avevo scritto
poche ore prima diceva che a 9,90 EUR/mese saremmo stati «meta' di Canva»:
**falso**, perche' avevo usato il listino AMERICANO ($15/mese). Il listino
italiano dice **110 EUR all'anno**, cioe' **9,17 EUR al mese**.

**A 9,90 EUR saremmo costati 118,80 EUR l'anno: piu' cari di Canva.** La sua
sensazione che il prezzo andasse rivisto era giusta.

| | All'anno | Al mese |
|---|---|---|
| Canva Pro | 110 EUR | 9,17 EUR |
| Canva Business | 170 EUR | 14,17 EUR |
| **Immaginia Pro (DECISO da Marco, 30/7)** | **79 EUR** | **7,90 EUR** (5,90 in promozione) |

**Marco ha deciso 7,90 / 79, con 5,90 di promozione** (30/7). E' un euro sopra
la mia proposta, e la direzione e' quella giusta per la ragione detta sotto: un
prezzo **si puo' alzare e non abbassare**, quindi partire un po' piu' alti costa
meno che doverlo alzare dopo. *79 contro 110* si legge comunque in un secondo, e
resta **il 28% meno di Canva** sull'annuale.

**Il prezzo di lancio a 5,90 non e' uno sconto: e' una leva.** Va dichiarato
come temporaneo e con una scadenza vera — «5,90 per i primi 500, poi 7,90» — o
diventa il prezzo vero e alzarlo a 7,90 sembrera' un rincaro. Chi entra a 5,90
lo tiene per sempre: e' quello che rende sensato entrare subito.

### Il conto per utente, al netto di TUTTO

A **7,90 EUR** IVA inclusa: meno IVA (1,42) meno Stripe (0,36) meno AI del Pro
per un utente generoso (2,20) = **3,92 EUR**. Tolto il costo degli utenti
gratuiti (1,5 centesimi al mese, cinquanta gratuiti per ogni pagante) restano
**3,17 EUR** — il **40%** del prezzo, contro il 34% a 6,90.

A **5,90** (promozione): meno IVA (1,06) meno Stripe (0,34) meno AI (2,20) =
**2,30 EUR**, meno i gratuiti **1,55 EUR** — il 26%. **Regge**, ma un euro di
margine in meno vuol dire che al pareggio servono quasi il doppio di abbonati:
e' il motivo per cui la promozione deve avere una fine.

**L'IVA e' la voce piu' dimenticata**, ed e' la piu' grossa dopo l'AI: vendere
abbonamenti a privati in Europa vuol dire regime OSS e aliquota del paese del
cliente. Va sistemata **prima** del primo incasso.

### Il punto di pareggio

| Situazione | Abbonati |
|---|---|
| Solo noi due, a **7,90** | **35** |
| Solo noi due, a 5,90 (promozione) | 71 |
| **+ una persona a partita IVA (2.000 EUR), a 7,90** | **666** |
| + una persona a partita IVA, a 5,90 | 1.362 |
| + un dipendente da 2.000 EUR **netti** (~4.000 costo azienda), a 7,90 | 1.297 |

**Una sola persona dietro fa passare il pareggio da 47 a 898: diciannove
volte.** E un dipendente non costa quello che gli dai — 2.000 netti in busta
costano circa 4.000 all'azienda, mentre un collaboratore a partita IVA che
fattura 2.000 costa 2.000. La differenza raddoppia gli abbonati che servono.

### Quante persone servono (risposta alla domanda «si puo' automatizzare il 100%?»)

**Quasi tutto il lavoro si', la responsabilita' no.** Codice, prove,
documentazione, pagine SEO, blog, montaggio e doppiaggio dei video, supporto di
primo livello, controlli e rapporti: li faccio io. Servono una persona:
decidere, firmare e pagare, il cliente arrabbiato al secondo messaggio, e
rispondere davanti alla legge.

**Al lancio: zero assunzioni.** La prima persona si assume su un numero, non su
una data — il supporto oltre due ore al giorno, oppure gli abbonati sopra i 900.
E non e' un programmatore: e' qualcuno che parla con le persone.

### Il vantaggio strutturale, in numeri

Con trentamila utenti gratuiti, il modello di Canva (AI sul server) costerebbe
~3.000 EUR/mese di gente che non paga. Il nostro (AI nel browser) ne costa
300-600. **E' quello che ci permette di stare a 69 contro 110 e guadagnarci.**

I conti per esteso, con un calcolatore da muovere, stanno nella pagina dei conti
condivisa con Marco il 30/7.

---

## 🗂 BACHECA (30/7) — la libreria si prende da Trello, legalmente

Marco: «quello che hai fatto e' improponibile, volevo qualcosa con i trascina e
la possibilita' di mettere dei nomi. Se vuoi ti cerco una repo che cloni Trello».

**Ho cercato, e c'e' di meglio di un clone:
[`@atlaskit/pragmatic-drag-and-drop`](https://github.com/atlassian/pragmatic-drag-and-drop)
di Atlassian, licenza Apache 2.0** — verificata leggendo il file LICENSE, non il
badge. E' la libreria che fa girare **Trello, Jira e Confluence**: non un clone
di Trello, il motore di Trello. Sotto i 4 KB, nessuna opinione sulle animazioni.

L'alternativa e' `@dnd-kit` (MIT, 17k stelle): piu' comoda, con preset di
ordinamento e rilevamento delle collisioni. Per una bacheca vanno bene
entrambe; prenderei **pragmatic** perche' e' Apache 2.0, e' quello che usa il
prodotto che vogliamo eguagliare, e non impone uno stile alle animazioni.

**Google non c'entra**, come ha detto Marco: da Task Cloud si prende solo
l'anatomia della scheda e della colonna, non le integrazioni.

**Confermato che la prima cosa non e' il trascinamento**, ma il perimetro: con
44 bozze in una colonna sola, il trascinamento sposta schede dentro un muro.
Vedi `docs/BACHECA-DA-TASKCLOUD.md`.

---

## 💰 RICHIESTA DI MARCO (30/7) — prezzi, costo dell'AI del Pro, e la pubblicita'

Marco: «nel piano di marketing non si parla di **quanto dovra' costare il PRO**,
di **quanto ci costera' l'intelligenza artificiale per il PRO**, e di **quanto
costa la concorrenza**. E dobbiamo pensare alla **pubblicita'**».

Aveva ragione su tutti e tre. I numeri **esistevano** — in
`docs/COSTI-MODELLI-AI-PRO.md`, scritto su sua richiesta — e non erano mai
arrivati nel piano di marketing. La pubblicita' invece non c'era proprio.

### I prezzi, verificati il 30/7

| | Al mese | All'anno |
|---|---|---|
| **Canva Pro** | $15 | $120 (~$10/mese) |
| **Adobe Express Premium** | $9,99 | $99,99 |
| **Immaginia Pro** | **7,90€** (5,90€ in promozione) | **79€** — deciso da Marco il 30/7 |

**Il numero che vende non e' 9,90: e' il confronto.** Sfondo, ridimensiona e
brand kit sono le tre cose per cui si paga il Pro di Canva, e da noi stanno nel
piano libero. Il nostro Pro non vende *funzioni sbloccate*, vende **modelli AI
migliori** — che e' una promessa piu' onesta e molto piu' difficile da copiare.

**E i crediti.** Adobe da' 250 crediti al mese e te li fa contare. Contare i
crediti e' la cosa che la gente odia di piu' nei prodotti AI, e noi possiamo
permetterci di non farlo: il conto qui sotto spiega perche'.

### Quanto ci costa l'AI del Pro

Dal documento dei costi, invariato: **il piano gratuito resta a costo zero** per
noi (gira nel browser o su modelli nostri). Il Pro accende i commerciali.

Default **FLUX.2 pro** ($0,015/immagine), **Ideogram v3** ($0,030) quando serve
testo leggibile dentro l'immagine, **Recraft v3** ($0,040) per loghi e
vettoriale, **PhotoRoom** ($0,020) per lo scontorno premium.

Un Pro generoso — 80 immagini + 20 poster + 30 scontorni al mese — costa
**~$2,40** contro **~$10,70** di ricavo: **78% di margine lordo** prima di
Stripe e infrastruttura.

**Il rischio non e' il costo medio, e' il singolo che macina.** Dieci utenti su
mille che generano diecimila immagini si mangiano il margine di tutti. Il tetto
di uso equo non e' una furbizia: e' la condizione perche' «senza contare i
crediti» resti vero per i normali. Va scritto nella pagina dei prezzi in chiaro.

### La pubblicita', e cosa serve PRIMA di farla

Tre cose, e nessuna e' facoltativa:

1. **Il buco degli abbonamenti chiuso** (voce qui sopra). Portare mille persone
   su un prodotto dove chi non paga tiene il Pro vuol dire crescere e perdere
   soldi insieme.
2. **Sapere da dove arrivano.** Link tracciati e pagina d'atterraggio per
   campagna. Senza, dopo un mese sappiamo quanto abbiamo speso e non quanto ha
   reso.
3. **Gli account social**, che oggi non esistono. Mezza giornata, ma senza non
   parte niente.

**L'idea dei video con l'AI e' giusta, con tre correzioni.**

**Il protagonista e' lo schermo, non la persona.** Per un prodotto visivo il
formato «guarda cosa faccio in venti secondi» batte la persona che parla in
camera: il volto serve nei primi due secondi per fermare lo scorrimento, il
resto dev'essere il prodotto che fa una cosa che sembra magia. E li montiamo
**dentro Immaginia** — l'annuncio fatto con la cosa che vende.

**I volti si prendono in licenza, e si dichiarano.** TikTok e Meta obbligano a
etichettare i contenuti generati con l'AI, e un volto che somiglia a una persona
vera e' un problema legale, non di immagine. Per noi l'etichetta non e' una
scomodita': e' il messaggio — *questo annuncio e' fatto con l'AI, come tutto
quello che puoi fare tu*.

**Le lingue sono il nostro vantaggio e costano quasi niente**: gli stessi venti
secondi doppiati con voce sincronizzata in dieci lingue moltiplicano per dieci
il pubblico a parita' di girato. Trentadue lingue nel prodotto, e l'annuncio in
swahili che porta su un'app in swahili e' una cosa che Canva non fa.

**Il conto:** ~$24-29/mese per gli avatar, ~$3/minuto via API (trenta video da
venti secondi = ~$30), doppiaggio incluso, montaggio zero perche' e' nostro.
**Circa 60€/mese** per la macchina. Il budget pubblicitario vero e' a parte, e
si mette **solo dietro ai video che hanno gia' funzionato gratis**.

### Cosa entra in coda da questa voce

Da me: la pagina pubblica «noi contro Canva», le pagine d'atterraggio e i link
tracciati, il pannello che dice quanti arrivano/creano/tornano, i modelli di
annuncio dentro Immaginia, e i modelli AI commerciali del Pro col tetto di uso
equo.

Da Marco: aprire gli account social, il prezzo annuale su Stripe, il budget, e
se il volto e' un avatar in licenza o una persona vera.

---

## 🔴 RICHIESTA DI MARCO (30/7) — abbonamenti · ✅ CHIUSA dalla release 59

**Marco, parole sue:** «facciamo gli abbonamenti… mensile o abbonamento
automatico… **se i soldi non li prendiamo, si blocca il servizio**… se ha la
carta di credito in scadenza bisogna avvisarlo».

**Ho guardato il codice prima di rispondere, e il buco è reale.** Non è una
funzione mancante: è che oggi **l'accesso Pro non guarda i pagamenti**.

### Cosa c'è già (e funziona)

Checkout Stripe in modalità abbonamento, portale di fatturazione per l'utente, e
quattro eventi ascoltati: primo pagamento, rinnovo riuscito, abbonamento
modificato, abbonamento cancellato. La release del 16/7 ha già chiuso due difetti
seri qui dentro (una `WHERE` che non trovava mai la riga, e la cancellazione che
non revocava niente).

### Il difetto, detto con precisione

`checkIsActive` decide l'accesso **guardando una sola cosa**: la data di fine
periodo, più un giorno di tolleranza. Lo `status` che arriva da Stripe lo
**salviamo** e non lo **leggiamo** mai.

Il punto è cosa fa Stripe quando un rinnovo non va a buon fine: **avanza comunque
il periodo** e mette l'abbonamento in `past_due`. Quindi noi riceviamo una data
di fine spostata in avanti, la scriviamo, e `checkIsActive` risponde «attivo».

**Conseguenza pratica: chi non paga tiene il Pro per tutto il periodo non
pagato.** Non è una svista di poco: è esattamente il caso che Marco descrive, ed
è quello che oggi non succede.

E `invoice.payment_failed` **non è ascoltato da nessuna parte**: non lo sa
l'utente, non lo sappiamo noi. Il primo segnale è l'abbonamento che sparisce
settimane dopo, se Stripe è configurato per cancellare — altrimenti nemmeno
quello.

### Le altre due cose che mancano

**Mensile o annuale: oggi non si sceglie.** C'è **un solo** `STRIPE_PRICE_ID`. Un
piano annuale non è codice complicato, ma il prezzo va creato su Stripe: quello
è l'unico pezzo che non posso fare io.

**La carta in scadenza non avvisa nessuno.** Stripe manda l'evento un mese prima
(`customer.source.expiring`), e noi non lo ascoltiamo. L'impianto per mandare la
mail c'è già — le impostazioni SMTP nel pannello sono del 28/7.

### Cosa costruirei

1. **L'accesso segue il pagamento, non il calendario.** `past_due`, `unpaid` e
   `canceled` non danno accesso Pro, con una tolleranza breve dichiarata perché
   una carta che rimbalza una volta non deve buttare fuori qualcuno a metà
   lavoro.
2. **`invoice.payment_failed` ascoltato**, con una mail che dice cosa è
   successo e il collegamento diretto al portale per aggiornare la carta.
3. **Carta in scadenza**: avviso un mese prima, stessa strada.
4. **Mensile o annuale** alla cassa, col piano annuale che compare solo se il
   prezzo esiste su Stripe — così non si offre un piano che non si può comprare.
5. **Nel pannello**: chi è in ritardo, da quanto, e quanto vale. Oggi non si
   vede da nessuna parte.

### Le decisioni che non sono mie

Quanti giorni di tolleranza dopo un addebito fallito, e se il blocco è **netto**
(le funzioni Pro si spengono) o **morbido** (si può ancora aprire e scaricare
quello che si è già fatto, ma non crearne di nuovi). La seconda cambia quanto
ruvido è il prodotto con chi ha semplicemente cambiato carta.

---

## 📌 RICHIESTA DI MARCO (29/7) — blog scrivibile dal pannello + pannello admin riorganizzato con sidebar · ✅ CHIUSA dalla release 57

**Costruiti tutti e due il 30/7** (rel. 57): il blog si scrive da `/admin`, e la
pagina pubblica **lo legge** — sitemap compresa; il pannello ha la barra delle
aree, e l'indirizzo la ricorda. Quello che segue è la ricerca che li ha
preceduti: resta qui perché le decisioni prese allora sono le stesse che sono
finite nel codice, e leggerle spiega **perché** è fatto così.

### 1 · Scrivere il blog dal pannello — **e NON serve una migrazione**

La scoperta che cambia il costo: **esiste già `page_content`**, la tabella
versionata dell'editor delle pagine (migrazione del 25/7), con la rotta
`/api/admin/pages/[key]` che salva contenuti **strutturati** — non HTML.

Quindi un articolo è una riga `page_content` con chiave **`blog:<slug>`**.
Conseguenze, tutte buone:
· **nessuna tabella nuova**, quindi **nessun pulsante «Esegui la migrazione»**
  da premere in produzione — che è la cosa che di solito blocca una consegna;
· il **versionamento c'è già** (`page`, `createdAt`): un articolo modificato
  conserva le versioni precedenti senza scrivere una riga;
· il contenuto resta **strutturato**, quindi vale ancora la regola del progetto:
  niente markup libero salvato nel database.

**La decisione che resta da prendere, ed è di prodotto:** che cosa vince fra un
articolo scritto dal pannello e uno che sta in `src/lib/blog.ts`. Proposta: il
pannello vince, e il modulo dati resta come **seme** — così le pagine
funzionano anche a database muto, che è la regola di resilienza già applicata
alla roadmap pubblica e ad `/attestato`.

**Confine da non fingere completato:** il blog pubblico oggi legge SOLO il
modulo dati. Finché non legge anche il database, scrivere dal pannello non
pubblica niente — e sarebbe la classica funzione senza porta, per la quarta
volta.

### 2 · Il pannello admin: sidebar e riorganizzazione

**Misurato prima di promettere:** `src/app/admin/page.tsx` è a **1055 righe
contro un tetto di 1056**. Non c'è spazio per aggiungere una barra laterale:
va **estratta** roba prima, esattamente come impone il budget bloccante. Non è
un dettaglio di stile, è il primo passo obbligato.

Lo stato di oggi: cinque sezioni analitiche hanno già un dispatcher
(`admin-sections.tsx`, `openSection`), ma le altre dodici — migrazione,
storage, SMTP, editor pagine, antifrode, recupero, manutenzione, sistema,
ticket… — sono riquadri impilati, resi richiudibili il 28/7 perché «il pulsante
che serviva c'era e non si trovava».

**Il lavoro vero, in ordine:** (a) enumerare **tutte** le aree come dati, non
solo le cinque analitiche; (b) estrarre da `page.tsx` finché il tetto lo
consente, e **abbassarlo** con l'estrazione come si è sempre fatto; (c) la
barra laterale che mostra **un'area per volta**, con l'indirizzo che la ricorda
(`?area=`) — così una sezione si può mandare per link, che è la ragione
principale per cui una sidebar è meglio di dodici riquadri.

---

## 📌 RICHIESTA DI MARCO (29/7) — l'ultima data di accesso · ✅ CHIUSA dalla release 53

> «Se puoi registra anche l'ultima data di accesso (aggiungi alla roadmap).»

**Fatta**, e il dettaglio sta nella release 53 qui sotto: migrazione **v25**
(`lastSeenAt` su `"user"`, fuori dallo schema drizzle), scrittura **al massimo
una volta ogni sei ore per persona** — perché una UPDATE a ogni richiesta è la
forma esatta che il 26/7 ha esaurito la quota di Neon — e colonna **«Ultimo
accesso»** accanto a «Iscritto il» nel pannello, con tre stati distinti: una
data, «Mai», oppure «—» finché la migrazione non è stata eseguita.

🔑 **L'unica cosa che serve da te:** aprire `/admin` e premere **«Esegui la
migrazione»**. Finché non lo fai la colonna dice «—» e non si rompe niente.

---

## ✅ 2i — LIVELLI MAGICI SU PIÙ OGGETTI: chiusa dalla release 55

> **Stato corretto il 31/7 (rel. 73).** Questo titolo è rimasto 🟡 — cioè, per la
> legenda di questo file, **rosso** — per nove release dopo che il lavoro era
> finito. L'ultimo passo, *indicare l'oggetto col dito*, è stato consegnato dalla
> **release 55** il 30/7 con 13 prove unitarie e 11 in browser: il testo qui sotto
> è la fotografia del 29/7, quando ne restava uno. Si conserva perché la misura
> che contiene (25-40 MB contro 395 kB) è la ragione per cui la strada è quella.

**La roadmap chiedeva di misurare prima il costo in byte. Misurato, e la
risposta cambia la strada.**

| Strada | Costo in byte | Verdetto |
|---|---:|---|
| **MobileSAM / SAM in ONNX** (segmentazione a punti con modello) | **25-40 MB** | **Fuori discussione.** Il pacchetto iniziale *dell'intero editor* è **395 kB**: sarebbero **cento volte** l'editor per una funzione sola |
| **Separare la matte che BiRefNet produce già** | **0** | ✅ **Fatto** — vedi sotto |
| **Indicare l'oggetto col dito/mouse** (`magicWandSelect`, che c'è già) | **0** | Il passo successivo |

**La scoperta che conta.** BiRefNet non produce «un soggetto»: produce una
**matte**, cioè quanto ogni pixel appartiene al primo piano. Quella mappa può
contenere **macchie separate** — due persone, un cane e una bici, tre barche. Le
incollavamo tutte in un livello solo **non perché fosse giusto, ma perché
nessuno le aveva mai separate**. È la terza volta in tre giorni che il lavoro si
rivela «collegare» e non «costruire».

**Consegnato: `src/lib/separa-oggetti.ts`**, modulo puro, zero byte nuovi.
Quattro decisioni scritte dentro, tutte con la loro prova:
· collegamento a **4 direzioni e non 8** — in diagonale due persone che si
  sfiorano per un pixel tornerebbero un blocco solo, cioè il difetto che stiamo
  togliendo;
· esplorazione **iterativa con una pila**, non ricorsiva — su un'immagine da 12
  megapixel la ricorsione esaurisce lo stack, e lo fa chiudendo la scheda senza
  dire niente (provato su 2000×2000);
· le **briciole non diventano livelli**: sotto lo 0,4% è sporcizia della matte,
  non un oggetto;
· sopra **otto** macchie si torna a un oggetto solo — una foto che ne produce
  quaranta non ha quaranta oggetti, ha una matte rumorosa, e quaranta livelli
  sarebbero peggio di uno.

Unitari **11/11**.

### ✅ Collegato al foglio (secondo passo, stesso giorno)

`replaceWithDecomposition` accetta adesso **`subjectUrls`**, un elenco. Due
oggetti nella matte diventano **due livelli**, che nel pannello si chiamano
«Oggetto 1» e «Oggetto 2» — con **uno solo** resta «Soggetto», come si e sempre
chiamato: una funzione nuova non deve cambiare il comportamento di chi non la
usa.

Tre dettagli che valgono piu del codice: si aspettano **tutti** i ritagli prima
di toccare il foglio (aggiungerli via via darebbe un passo di annulla per
oggetto, mentre scomporre una foto deve restare un gesto solo); si riempie per
**indice** e non accodando, perche i caricamenti finiscono quando vogliono e
«Oggetto 1» deve restare il piu grande; e la separazione **non allarga** la
maschera come fa `subjectMask` — li serve per riempire lo sfondo, qui
rifonderebbe due macchie vicine, cioe rimetterebbe il difetto.

Prova in browser `e2e/smoke-piu-oggetti.mjs` **5/5**, e verifica anche il caso
normale: con un oggetto solo il livello si chiama ancora «Soggetto».
`test-magic-layers` 46/46, nessuna regressione.

**E non risolve il caso di Marco.** Il paesaggio con l'isola non fallisce perché
la matte ha più macchie: fallisce perché BiRefNet **non trova niente**, non
essendoci un primo piano saliente. Lì serve che sia la persona a indicare
l'oggetto — con `magicWandSelect`, sempre a costo zero. Due passi, e questo è
il primo: dirlo adesso è meglio che farglielo scoprire riprovando sulla stessa
foto.

---

## ✅ RELEASE 2026.07.30-58 — togliere un articolo, il difetto sotto carico, l'attestato che si manda

**Marco: «fai i prossimi 3».** Le prime tre voci della coda che avevo appena
riscritto. Una era il buco più stretto della release precedente, una era un
difetto che avevo lasciato **aperto e dichiarato**, e la terza è la metà che
mancava a una funzione che esiste dal 24 luglio.

### 1 · Un articolo si toglie dal sito — senza cancellare niente

La release 57 sapeva pubblicare e riscrivere, non **togliere**: uno slug
sbagliato restava online per sempre, e l'unico rimedio era una riga scritta a
mano nel database. L'avevo scritto io stesso in cima alla coda, ed è il primo
punto chiuso.

**«Archivia» non cancella.** `page_content` è **versionata**: ogni salvataggio
inserisce, e la lettura prende la riga più recente per chiave — è la proprietà
che il 30/7 ci ha regalato la cronologia degli articoli senza scrivere una riga
di codice. Una `DELETE` la butterebbe via. Quindi si inserisce una **lapide**:
una riga che dice «da qui in poi questo indirizzo non c'è più». La versione
precedente resta nella tabella, e **ripubblicare lo stesso slug lo riporta in
vita** — perché la riga nuova torna a essere la più recente. È anche l'unica
forma sicura: quasi sempre quello che serve è «toglilo adesso», non «distruggi
il testo».

**Un articolo del codice NON si archivia, e il pulsante non c'è.** Il seme di
`lib/blog.ts` è quello che il sito mostra anche a database muto. Se lo si
potesse archiviare, sparirebbe finché il database risponde e **ricomparirebbe**
quando non risponde: un pulsante che funziona solo quando tutto va bene è peggio
di un pulsante assente. Il server risponde 409 e dice dove sta la cosa da
cambiare — nel codice — e il pannello, coerentemente, non mostra un'azione che
sa già di veder rifiutata.

**Verifica:** unitari **4** sul riconoscimento della lapide, compreso il caso
che conta: un `"true"` stringa o un `1` — cioè una riga toccata a mano — **non**
archiviano. Trattarli come lapidi vorrebbe dire far sparire un articolo per il
refuso di qualcun altro. E la prova in browser guarda la differenza fra i due
articoli: sul seme il pulsante non c'è, sull'altro sì, e premendolo parte
l'archiviazione **di quello giusto**.

### 2 · Il #418 sotto carico: trovato, e la strada che avevo scritto era sbagliata

Nella release 57 avevo lasciato una voce aperta: un errore di idratazione che
compariva **solo sotto carico**, causa non identificata. Avevo anche scritto il
prossimo passo: «riprodurlo in sviluppo sotto carico artificiale». **Non
funziona**, e vale la pena dirlo: in sviluppo il difetto **non esiste** — sei
prove in parallelo, zero errori. La build di sviluppo riporta solo il `lang`
dell'`<html>`, che è un disallineamento voluto per il WCAG.

Quello che ha funzionato è stato **misurare in produzione**: intercettare il
documento HTML che il browser riceve davvero, tenerlo da parte, e confrontarlo
parola per parola col DOM dopo l'idratazione — su otto prove in parallelo, che
è il carico che lo fa uscire. Otto volte su otto, e la riga era questa:

```
server: Jul 30, 06:59 AM
browser: 30 lug, 07:00
```

**Una data assoluta scritta dal server.** `toLocaleString` nella scheda
«riprendi» del Cockpit dipende da due cose che il server non conosce: il **fuso**
di chi guarda (il server sta su UTC) e la sua **lingua** (parte in inglese, il
browser passa all'italiano dopo aver caricato il dizionario). Con la macchina
libera server e browser rendono nello stesso minuto e le due stringhe combaciano
**per caso**; con otto browser in parallelo il minuto cambia, e salta fuori.

Stessa cura già usata per «2 ore fa» nella release 57: al primo giro il browser
disegna esattamente quello che ha disegnato il server — niente — e la data
compare subito dopo, quando a rispondere è un orologio solo.

**E il filtro è stato tolto.** Per un giro la prova ignorava i #418 per non
avere un rosso intermittente su un difetto che non sapevo nominare. Adesso è
nominato e chiuso — verificato **con lo stesso carico che lo faceva uscire**,
otto su otto puliti dove prima erano otto su otto rossi — quindi la prova torna
a contare tutto. Una prova che ignora una famiglia di errori è una guardia in
meno, e va tenuta solo finché serve davvero.

### 3 · L'attestato si manda: adesso ha un'immagine

Quest V2 rilascia attestati verificabili dal 24 luglio, e da allora si possono
mandare. Ma un attestato si condivide su LinkedIn, in chat, in una storia — e lì
non si apriva niente: si vedeva un rettangolo. Il link di un traguardo aveva lo
stesso aspetto di un link qualunque.

**Zero letture del database**, ed è il pezzo che rende questa voce economica:
l'attestato è **firmato dentro il token**, quindi handle, livello e data si
leggono dalla firma. Una rotta pubblica che i crawler chiamano a ogni
condivisione non tocca Neon nemmeno una volta.

**Un token manomesso non dà un 404**, dà un'immagine che dice «attestato non
valido». Un 404 farebbe sembrare rotto il nostro sito invece del link ricopiato
male da qualcuno.

**Due strade sbagliate, e la seconda era una piccola falla.** Il primo tentativo
leggeva i font accanto al sorgente con `import.meta.url`: dopo la compilazione
quell'indirizzo punta al pacchetto generato, la lettura fallisce, scatta il
ripiego e l'immagine esce col carattere predefinito — **senza errori**. Me ne
sono accorto solo perché il PNG pesava *esattamente* gli stessi 32.750 byte di
prima. Il secondo tentativo li scaricava dall'origine della richiesta:
funzionava, ed era una **SSRF** — l'origine si ricava dall'intestazione `Host`,
che la manda il client, quindi bastava falsificarla per farci scaricare un file
da un indirizzo scelto da altri. Scartato. Adesso si legge dal disco e
`next.config.mjs` dichiara i due file fra quelli da portare nel pacchetto
serverless: nessuna rete, niente che dipenda da cosa il client racconta di sé.

**Il ripiego silenzioso è diventato controllabile.** Siccome mi ha già
ingannato una volta, la rotta dichiara in un'intestazione quale carattere ha
usato, e la prova lo verifica. Un difetto che si vede solo confrontando il peso
di due file non è un difetto che si trova.

### Verifica

`npm run check` **EXIT=0**. Unitari **1112/1112** (otto nuovi: quattro sulla
lapide, quattro sulle etichette dell'attestato — che erano nate **duplicate** fra
la pagina e l'immagine, e sono state unite in un posto solo). Tre prove in
browser verdi, compresa quella nuova che **scarica** l'immagine e ne guarda i
byte: un `og:image` che punta a un indirizzo rotto è peggio di un `og:image`
assente, perché l'anteprima la vede chi riceve, non chi condivide.

Coerenza roadmap **177/177** (erano 170), con sette controlli nuovi derivati dai
file. Due li ho **controprovati**: togliendo il salto della lapide in lettura la
verifica diventa rossa e lo dice, e rimettendo l'origine della richiesta nella
rotta dell'immagine — la SSRF scartata — anche. Uno di questi guarda una cosa
che di solito non si controlla: che il **filtro sui #418 non torni** nella prova
del brand. `PORT=3100 npm run staging` verde su dodici suite.

---

## ✅ RELEASE 2026.07.30-57 — template col tuo brand, blog dal pannello, aree nell'admin

**Marco: «fai i prossimi 3».** Tre voci che erano in coda da giorni, e due
avevano un pezzo che valeva più della funzione.

### 1 · «Per il tuo brand» — e la parola sbagliata era «filtrati»

La voce diceva «i template **filtrati** per il tuo brand», ed era una richiesta
che non si poteva soddisfare come scritta: filtrare vuol dire mostrare solo i
modelli che *per caso* usano già i tuoi colori, e su un catalogo di poche decine
il risultato sarebbe quasi sempre **nessuno** — una sezione vuota, cioè peggio
di una sezione assente.

La frase originale del Creative Cockpit era più giusta: «**coi colori già
dentro**». Non si sceglie fra i template: si **applica** il brand a quello che
scegli. Un interruttore accanto a «vedi tutti», e il template si apre coi tuoi
colori e i tuoi caratteri.

**Quarta volta in una settimana che il lavoro è collegare.** Non c'era niente da
inventare: `extractPalette` legge i colori in ordine di quanto sono usati,
`matchPalette` li abbina a una tavolozza nuova, `applyPalette` li sostituisce —
sono le tre funzioni della ricolorazione globale (voce C5, 27/7), pure e con
quindici prove. L'unica cosa aggiunta è che la tavolozza nuova è quella del
**kit attivo** (che esiste dal 30/7, rel. 56) e che coi colori viaggiano i
caratteri.

**Tre decisioni scritte dentro.** Il colore **più usato** prende il primo colore
del brand: abbinare a caso darebbe un disegno coi colori giusti e la gerarchia
sbagliata — l'accento sui fondi e viceversa. La soglia fra titolo e corpo è
**relativa al disegno** (il 60% del testo più grande), perché 40pt su un
biglietto da visita è un titolo e su un manifesto è una didascalia — lo stesso
ragionamento del controllo «testo leggibile». E il brand si applica **prima che
il progetto esista**: applicarlo dopo vorrebbe dire un passo di annulla che
riporta a un disegno mai visto.

**Il logo NON lo mette**, ed è dichiarato: sostituire un colore è reversibile e
non sposta niente, infilare un logo vuol dire decidere dove, quanto grande e
sopra cosa — cioè comporre al posto di chi disegna.

**Verifica:** unitari **11/11**, e non guardano solo che sostituisca: controllano
che il disegno resti **intero** (stessi oggetti, stessa geometria, stesso testo).
Un JSON che l'editor non apre più sarebbe il difetto peggiore possibile qui.

### 2 · Il blog si scrive dal pannello — **e il sito lo legge**

La ricerca era già in roadmap dal 29/7, e la parte che contava era una frase:
«finché il blog pubblico non legge anche il database, scrivere dal pannello non
pubblica niente — **la classica funzione senza porta, per la quarta volta**».

Quindi la porta è stata la prima cosa, non l'ultima: `/blog`, `/blog/[slug]` **e
la sitemap** leggono adesso il seme del modulo dati **più** gli articoli
salvati, coi secondi che vincono a parità di indirizzo. La sitemap non è un
di più: un articolo che non ci finisce non viene guardato dall'audit SEO e non
lo trova nessun motore — è il difetto che il 27/7 è costato una superficie
intera.

**Nessuna tabella nuova, quindi nessun pulsante da premere in produzione.** Un
articolo è una riga di `page_content` con chiave `blog:<slug>`, la tabella
versionata dell'editor delle pagine. In regalo arriva il **versionamento**: ogni
salvataggio inserisce una riga invece di sovrascrivere.

**La lettura è in cache con la sua etichetta**, e il salvataggio la invalida.
Una lettura del database per visitatore su una pagina pubblica, moltiplicata per
ogni crawler, è **esattamente** come il 26/7 è finita la quota di Neon; ma senza
invalidazione un articolo pubblicato non si vedrebbe per cinque minuti, e chi ha
premuto «pubblica» premerebbe di nuovo.

**La regola del progetto diventa un filtro.** «Niente markup libero salvato nel
database» si rispettava da sé finché gli articoli li scrivevamo noi in un modulo
tipizzato. Da quando li scrive una persona, serve `lib/blog-sanitize.ts`: ogni
blocco viene ricostruito pezzo per pezzo, e ciò che non riconosciamo **sparisce**
— un `{tipo:"html"}` non arriva alla pagina. Si **scarta, non si corregge**:
salvare metà articolo aggiustato farebbe credere di aver pubblicato una cosa
diversa da quella che si vede.

E si **risanifica anche in lettura**: una riga scritta da una versione
precedente del codice, o toccata a mano nel database, non deve poter arrivare a
una pagina pubblica.

**Verifica:** unitari **15/15**, compresi i casi che contano — un tipo ignoto
sparisce, uno slug non è un percorso (`../../etc` è rifiutato), una data
impossibile come `2026-02-31` non passa il controllo perché si confronta il
risultato con la stringa.

### 3 · La barra delle aree nell'admin — e l'estrazione che veniva prima

La voce si apriva con una **misura**, non con un'idea: «`admin/page.tsx` è a
1055 righe contro un tetto di 1056. Non c'è spazio per aggiungere una barra
laterale: va **estratta** roba prima». Era vero, ed è stato il primo passo:
le tre sezioni-elenco — commenti segnalati, feedback, attività — sono uscite in
`admin-lists.tsx` **senza cambiare una riga di JSX**, e il tetto è sceso con
loro. Netto del giro: **−144 righe**, con dentro sia l'editor del blog sia la
barra.

**Perché una barra e non dodici riquadri**, e non è l'ordine: perché **un'area
si può mandare per link**. `?area=blog` apre il pannello lì. Senza, l'unico modo
di dire a qualcuno dove guardare è «scorri fino a metà pagina».

**Le aree sono dati**, che era il primo punto chiesto: un elenco in
`admin-sidebar.tsx`, non JSX sparso. Aggiungere una sezione vuol dire aggiungere
una riga — e se qualcuno se ne dimentica, la sezione resta visibile in «Tutto»
invece di sparire.

**«Tutto» esiste di proposito** ed è la voce predefinita: chi arriva senza sapere
dove guardare non deve prima imparare la tassonomia, e chi cerca col Ctrl+F del
browser continua a trovare tutto in una schermata sola.

**La prova guarda quello che la release 50 aveva mancato.** Allora le cinque
viste della Dashboard si accendevano, cambiavano colore e non filtravano niente,
e nessuna prova se n'era accorta perché tutte guardavano la linguetta attiva.
Qui si **contano le sezioni visibili** prima e dopo, e si verifica che aprendo
`/admin?area=persone` si arrivi già nell'area giusta.

### Le due prove in browser, e il difetto che hanno trovato

26 prove unitarie nuove (11 sul brand, 15 sul filtro degli articoli) non dicono
niente su ciò che conta: che premendo un pulsante succeda qualcosa. Quindi due
prove in browser, e nessuna delle due guarda l'interruttore.

`smoke-admin-aree.mjs` **conta le sezioni visibili** prima e dopo — in «Tutto»
ce ne sono 4, in «Contenuti» 2 — e verifica che aprendo `/admin?area=persone` si
arrivi già nell'area giusta. `smoke-brand-template.mjs` intercetta il JSON che
parte verso il server e confronta **due esiti reali**: senza casella rosso 2 /
verde 0, con casella rosso 0 / verde 2, più il carattere del kit e gli oggetti
ancora tutti al loro posto. Se l'interruttore non facesse niente le due misure
sarebbero identiche, e la prova sarebbe rossa.

**Il difetto che ne è uscito riguarda la Dashboard di tutti.** La seconda prova
conta anche gli errori JS, e ne trovava **due** su una pagina che nessuno
sospettava. Il primo era vero e l'ho chiuso: `formatDistanceToNow` legge
l'orologio nell'istante del render, il server ne ha uno e il browser un altro, e
fra i due «meno di un minuto fa» diventa «circa un minuto fa». Per React è una
pagina diversa — butta via l'HTML del server e ridisegna, errore #418. Curato
col sistema canonico: al primo giro il browser disegna **esattamente** quello
che ha disegnato il server, la data compare subito dopo. Da sola, la pagina
adesso è pulita: zero errori, misurati.

**Il secondo NON l'ho identificato, e lo scrivo invece di dichiararlo chiuso.**
Compare **solo sotto carico**: cinque volte su cinque con la macchina occupata,
zero volte su nove con la macchina libera. Ho provato le due strade che di
solito bastano — il diff fra l'HTML del server e il DOM dopo l'idratazione (lo
scarto che salta fuori è la barra laterale che si apre *dopo*, cioè un falso
indizio) e la build di sviluppo, che riporta solo il `lang` dell'`<html>`, un
disallineamento **voluto** e documentato per il WCAG. L'ipotesi che resta in
piedi è che il dizionario i18n arrivi **mentre** React sta ancora idratando e
cambi i testi sotto: sarebbe coerente col fatto che dipende dal carico, ma non
l'ho dimostrata e quindi non la scrivo come causa.

Quello che ho fatto è togliere di mezzo il **rosso intermittente** senza togliere
il controllo: la prova ignora i #418/423/425 — che non sono guasti, sono React
che dice «ridisegno» — e continua a contare gli errori veri, un `TypeError` o un
`undefined is not a function`. Un rosso che si impara a ignorare è peggio di un
controllo che manca. **Resta aperto**, ed è la voce qui sotto.

Il terzo errore, quello che si vedeva prima, veniva dall'editor in cui la prova
finiva dopo la creazione: lì ora si ferma sulla soglia, perché contare gli
errori di un'altra pagina sarebbe un rosso che parla d'altro.

### Aperto e dichiarato · ✅ CHIUSO dalla release 58

**Un #418 sotto carico su `/dev/dashboard-preview`**, causa non identificata.
Era `toLocaleString` nella scheda «riprendi». Il dettaglio sta nella release 58
qui sopra, compreso il motivo per cui la strada scritta qui — «riprodurlo in
sviluppo» — **non poteva funzionare**: in sviluppo il difetto non esiste.

**La trappola costata tre giri**, che ora sta nei gotcha: per leggere il
messaggio esteso di React ho avviato `next dev` su un'altra porta mentre
`next start` serviva la staging. **Condividono `.next`.** Il server di
produzione rispondeva `200` su ogni pagina e aveva smesso di montare mezza
Dashboard, e io cercavo il difetto in una prova che era giusta.

### Verifica

`npm run check` **EXIT=0**. Coerenza roadmap **170/170** (erano 163), con sette
controlli nuovi **derivati dai file**: le tre superfici pubbliche del blog
devono importare la funzione che unisce seme e database, e ogni `mostra("x")`
del pannello deve esistere nell'elenco delle aree. **Controprove fatte su
entrambi**: il primo passava anche con un `blog-storeX` inesistente — troppo
largo, cioè una verifica che passa per il motivo sbagliato — ed è stato stretto
alla funzione chiamata; adesso nomina il file. Unitari **1104/1104**. Budget
rispettati, e quello del pannello Admin è **sceso**. `PORT=3100 npm run staging`
verde su tutte e dodici le suite.

---

## ✅ RELEASE 2026.07.30-56 — altri tre della coda: multi-brand, avatar, CI parallela

**Marco: «fai anche i prossimi tre».** Erano le tre voci successive, e ognuna
aveva un pezzo scomodo che valeva più del resto.

### 1 · Multi-brand — e la chiave primaria che andava spostata

Il Brand Kit era **uno per persona per costruzione**: `userId` era la CHIAVE
PRIMARIA della tabella. Non «non c'era il pulsante»: non c'era il posto dove
mettere il secondo.

**La migrazione v26 è l'operazione più delicata di tutto il file**, perché se si
applica a metà la tabella resta senza chiave. Quindi ogni passo guarda il
catalogo di Postgres prima di agire: si aggiunge `id` e lo si riempie **con lo
userId** delle righe che ci sono — così il kit di oggi resta lo stesso oggetto e
non un duplicato — poi si sposta la chiave solo se non è già stata spostata, poi
l'indice su `userId`, che da chiave primaria diventa un campo di ricerca.
Rilanciarla dieci volte fa quello che fa la prima.

**`attivo`, e perché è la decisione che conta.** Con più kit, «i colori del
brand» nel selettore dell'editor diventa una domanda ambigua, e rispondere «il
primo che torna dal database» vuol dire rispondere **uno a caso, che cambia**:
i colori cambierebbero da soli fra una sessione e l'altra e nessuno capirebbe
perché. L'ordine è dichiarato e provato: il kit marcato attivo → il più recente
→ il primo. E cancellando l'attivo, il più recente viene **promosso**, invece di
lasciare l'editor senza colori senza che nessuno l'abbia scelto.

**Chi ha un brand solo non si accorge di niente:** il selettore compare da due
kit in su, `GET /api/brand` continua a tornare in `data` il kit attivo, e `PUT`
senza `id` salva quello. È la stessa regola dei Livelli Magici, dove con un
oggetto solo il livello si chiama ancora «Soggetto».

**Il controllo che non si vede ma serve:** `PUT` con un `id` che non è tuo
risponde **404**. `userId` viene dalla sessione, ma `id` arriva dal corpo — senza
quel confronto si riscriverebbe il brand di un'altra persona.

**Confine dichiarato, non nascosto:** la voce di roadmap diceva «più kit **e i
template filtrati "per il tuo brand"»**. I kit ci sono; **il filtro sui template
no**, e non è cominciato. Resta in coda scritto così invece di sparire dentro una
spunta.

**Verifica:** unitari **7/7** sulla regola dell'attivo, compresi i casi che
contano — l'attivo vince anche sul più recente (altrimenti modificare un kit lo
renderebbe attivo per effetto collaterale) e una data illeggibile non fa sparire
il kit.

### 2 · L'avatar esce dal database (voce D4)

L'immagine del profilo era un **data URL dentro `user.image`**: 15-25 kB che il
base64 gonfia di un terzo, **letti a ogni accesso** — la sessione li porta, il
profilo pubblico li porta, la galleria li porta per ogni autore mostrato.

**E il 22 luglio questo ha già rotto il sito**, il che spiega perché non basta
dire «è pesante»: l'incidente 494 nasce da qui. L'avatar finiva nel token JWT, il
token viaggia nei **cookie a ogni richiesta**, il cookie sfondava il limite degli
header di Vercel e **tutto il sito** rispondeva `494` per quell'utente, a ogni
login. Allora si tolse l'immagine dal token. La causa — un'immagine intera in un
campo di testo — è rimasta fino a oggi.

Adesso il ritaglio a 256×256 passa da `/api/upload` (che pretende una sessione,
controlla il peso e dal 29/7 rifiuta gli SVG) e nel database va **solo
l'indirizzo**. Nessuna migrazione di dati: chi ha un data URL lo vede ancora, e
si converte da sé la prima volta che cambia la propria immagine.

**Il rifiuto è un rifiuto.** La tentazione era «se il caricamento non riesce,
salva il data URL come prima»: sarebbe la scelta peggiore possibile, perché il
problema tornerebbe **solo** quando lo storage ha un guasto, cioè quando nessuno
sta guardando. Meglio un errore che si vede. E l'API rifiuta un `data:` con un
motivo nominato, così il cancello vale anche per chi chiamasse l'endpoint a mano.

**Un difetto mio, trovato dalla prova in dieci secondi.** La prima versione
faceva `toDataURL()` e poi `fetch(dataUrl)` per ottenere i byte da caricare —
e nel commento avevo perfino scritto che «un `data:` non tocca la CSP». **Falso:**
`connect-src 'self' https: wss:` non ammette `data:`, quindi quel `fetch` viene
bloccato. Adesso si usa `toBlob`, che dà i byte direttamente: niente base64,
niente rete, niente CSP di mezzo. È la seconda volta in due giorni che la CSP mi
smentisce un commento — la prima fu il `blob:` della GIF.

**Verifica:** unitari **11/11**, e `test-profile` riscritta sulla regola nuova —
prima pretendeva un data URL nel payload, ed era giusta *allora*. Adesso conta
che nel payload vada **un indirizzo sotto i 512 caratteri**.

### 3 · CI in job paralleli — e l'elenco che stava scritto due volte

Dodici suite in fila dentro un job solo: **sedici minuti e mezzo** prima di
sapere se il ramo è sano, con un tetto a 30 minuti che questa stessa roadmap
chiamava «un cerotto». Adesso `static-checks` e **quattro job `browser`** girano
insieme.

**MISURATO A COSE FATTE, non stimato** — che in questo progetto è una regola,
e il 29/7 una stima sbagliata di cinque minuti è finita in roadmap: la prima
corsa parallela ha impiegato **8 minuti** contro i **16** della precedente.
Esattamente la metà, e il tetto del job `static-checks` è sceso da 30 a 15.

**Il pezzo che vale più della parallelizzazione** è quello che l'ha resa sicura.
L'elenco delle suite stava scritto **due volte** — nel workflow e in
`staging.mjs` — e spezzarlo in quattro gruppi avrebbe trasformato quella
duplicazione in una macchina per perdere pezzi: **una suite che non sta in
nessun gruppo non gira, e non girando non fallisce.** È la stessa famiglia dei
diciannove file trovati il 27/7 in `e2e/` senza essere citati da nessuno script:
156 controlli che tutti credevano di avere.

Adesso l'unica definizione è **`e2e/suite-groups.mjs`**: la legge lo staging e la
legge la CI (che nomina *gruppi*, non suite). E `test:suite-groups`, dentro
`npm run check`, verifica **sei cose**: che ogni suite della corsa stia in un
gruppo, che nessun gruppo nomini una suite inesistente, che nessuna stia in due
gruppi, che ogni gruppo sia nella matrice, che il workflow non torni a elencare
suite a mano, e che nessun gruppo sia vuoto. Controprova fatta: togliendo
`test:seo` da un gruppo, il controllo diventa rosso **e la nomina**.

I gruppi sono divisi **per durata misurata**, non alfabeticamente: le quattro
suite grosse in quattro gruppi diversi, le piccole intorno a pareggiare. Un
gruppo sbilanciato annullerebbe metà del guadagno, perché il tempo della CI è
quello del gruppo più lento.

`fail-fast: false`: se cade un gruppo voglio sapere lo stesso come sono andati
gli altri tre.

### Verifica

`npm run check` **EXIT=0**, e adesso contiene anche `test:suite-groups`.
Unitari, coerenza roadmap e budget verdi. `npm run staging` verde su tutte e
dodici le suite — che continua a eseguirle **in fila**, perché lì serve la corsa
completa su una macchina sola, non la velocità.

---

## ✅ RELEASE 2026.07.30-55 — i primi tre della coda autonoma, chiusi

**Chiesti da Marco: «fai i punti 1, 2 e 3 della lista autonoma».** Erano i tre
in cima, e nessuno dei tre era un lavoro da poco: uno perché la decisione
difficile è *cosa non correggere*, uno perché il caso che restava non era quello
che sembrava, uno perché voleva un codificatore scritto da zero.

### 1 · Il pulsante che CORREGGE (voce 1)

Il Controllo qualità **misura** dal 28/7 (rel. 42) e taceva: sistemare restava a
mano, ed era «la metà con più valore».

**La parte difficile non è correggere: è decidere cosa NON correggere.** La
roadmap lo diceva in una riga — «spostare un testo è innocuo, riscrivere un
refuso no» — e qui è diventata un criterio scritto: **si corregge solo ciò che è
geometrico e reversibile**, cioè dove esiste una risposta giusta sola.

| Controllo | Si corregge? | Perché |
|---|---|---|
| **margini** — elemento fuori dal foglio | ✅ | c'è una posizione giusta sola: dentro |
| **risoluzione** — immagine oltre i suoi pixel | ✅ | torna alla sua misura vera, col centro fermo |
| **testo** troppo piccolo | ❌ | ingrandirlo cambia gli andare a capo e può far uscire il blocco: si correggerebbe un difetto creandone un altro |
| **testo** con poco contrasto | ❌ | scegliere un colore al posto di chi disegna è gusto travestito da correzione |
| **colori** oltre sei tinte | ❌ | quale tinta si toglie? Non esiste una risposta giusta |
| **brand** non applicato | ❌ | ricolorare il disegno di qualcun altro |

Le quattro righe con ❌ **non sono lavoro rimandato**: sono il confine, scritto
in `features/quality/design-fix.ts` perché la prossima persona non lo scopra
provando.

**Tre dettagli che valgono più del codice.** L'ordine è *prima la scala, poi la
posizione* — un'immagine riportata alla sua misura è più piccola e potrebbe già
essere rientrata, e calcolare la posizione sulla misura vecchia la sposterebbe
più del necessario. Il **centro resta fermo**: un'immagine che si rimpicciolisce
saltando in alto a sinistra sembra un guasto, non una correzione. E ciò che è
**più largo del foglio** non si finge risolto: si conta e si dice, perché
spostarlo non basta e rimpicciolirlo sarebbe una scelta di composizione.

**Un solo passo di annulla** per tutta la correzione, e non è un dettaglio: chi
non si fida di un pulsante «correggi» deve poter tornare indietro con un gesto,
altrimenti non lo premerà una seconda volta. Non passa da `editor.save()`, che
`Editor` non espone: si emette **una volta** l'evento `object:modified`, che la
cronologia già ascolta.

Sta nella barra **Ctrl+K** e non in un pannello nuovo: il pacchetto iniziale
dell'editor è a 396 kB su un tetto di 420, e un pannello lo pagherebbe anche chi
non corregge mai.

**Verifica**: unitari **19/19** — compresa la prova che conta, *dopo la
correzione l'audit non segnala più quei due controlli*, e quella che fissa il
confine (testo, colori e brand non si toccano: se un giorno qualcuno li
«correggesse», diventa rossa). Browser **11/11**, e il controllo che vale più
degli altri è *quello che era a posto non si è mosso di un pixel*.

### 2 · Indicare l'oggetto col dito (voce 2i, ultimo passo)

Il caso di Marco — il paesaggio con l'isola — non si risolveva con i due passi
del 29/7, e il motivo va detto: **quelli separano una matte, e su un paesaggio
senza primo piano saliente BiRefNet non produce nessuna matte**. Non c'era niente
da separare meglio: doveva scegliere la persona.

**Costa zero byte, e i pezzi c'erano tutti.** Un modello di segmentazione a punti
(MobileSAM in ONNX) sta fra 25 e 40 MB contro i 395 kB dell'intero editor:
misurato, fuori discussione. Invece: `magicWandSelect` (26/7) dà la maschera dal
clic, `sheetPointToSourcePixel` traduce il punto, `inpaintMasked` (27/7)
ricostruisce lo sfondo dietro, `replaceWithDecomposition` mette i livelli sul
foglio. **Quarta volta in tre giorni che il lavoro è collegare, non costruire.**

**Due guardie, e senza sarebbe peggio del niente**: una selezione sotto lo 0,3%
è rumore e diventerebbe un livello da tre pixel che nel pannello sembra un
guasto; una sopra il 90% vuol dire che si è toccato lo sfondo, e «staccare
l'oggetto» svuoterebbe la foto. Si rifiuta **dicendo quale dei due**, perché
«non riuscito» non insegna dove ritoccare la tolleranza.

**Un difetto vero trovato dalla prova, non da me.** La prima versione ritagliava
il PNG sul riquadro della selezione — idea sensata, per non lasciare un livello
quasi tutto trasparente con un riquadro di selezione enorme. Sbagliata:
`replaceWithDecomposition` applica al livello la geometria dell'immagine di
partenza, perché nasce per le matte a piena misura. Un PNG da 60×60 veniva
**stirato a 200×200**, e l'oggetto compariva tre volte più grande e nel posto
sbagliato. La prova lo ha visto perché misura i pixel, non i livelli.

**Verifica**: unitari **13/13** sulle due guardie e sul nome del livello (si
conta il **massimo** e non quanti sono: cancellandone uno, contare gli elementi
creerebbe un doppione). Browser **11/11**, e i due controlli che contano sono
sui **pixel** — dentro la sagoma opaco e rosso, in un angolo trasparente: un PNG
stirato o pieno fallirebbe il secondo.

### 3 · Export animato in GIF (voce 3)

Stava in coda con una ragione scritta invece che nascosta sotto un verde: «vuole
un codificatore LZW e la riduzione a 256 colori, e a metà darebbe file che certi
programmi aprono e altri no». **Quella frase è stata la specifica.**

`src/lib/gif-encoder.ts`, **zero dipendenze**: `gif.js` è MIT e si potrebbe
usare, ma porta un worker e decine di kB in un editor che è a 396 kB su 420. Un
formato di trent'anni non cambierà: è codice che si scrive una volta.

**Le tre decisioni che rendono il file apribile da tutti:** tavolozza **locale**
su ogni fotogramma (una globale sola darebbe bandeggio sulle transizioni, e costa
768 byte per fotogramma, cioè niente); **c'è anche una tavolozza globale** che a
noi è inutile, perché alcuni lettori vecchi rifiutano un GIF senza; e il
**ritardo mai zero**, perché 0 significa «il più veloce possibile» e i browser lo
reinterpretano a 10 — cioè un'animazione diversa da quella vista nell'anteprima.

**La cattura non registra in tempo reale**, e questa è la differenza col
filmato: `MediaRecorder` su una macchina lenta perde fotogrammi e il file dura
quanto è durata la registrazione. Qui lo stato si chiede a **istanti calcolati**,
quindi la GIF esce identica su qualunque macchina. È la ragione per cui il
modello delle animazioni chiede i fotogrammi a un istante e non a un indice.

**Tre misure dichiarate**: 10 fotogrammi al secondo, lato lungo 480 px, cento
fotogrammi al massimo. Una GIF a piena risoluzione arriva a decine di megabyte, e
una GIF che non si può mandare non serve a niente — chi vuole la qualità scarica
l'MP4, che c'è dal 27/7.

**Verifica — ed è la parte di cui vado più tranquillo.** Le prove unitarie
contengono un **decodificatore LZW scritto per l'occasione**: **17/17**, col giro
completo (indici → compressi → riletti) anche su 20.000 byte casuali, cioè il
caso in cui il dizionario arriva a 4096 e si azzera. Più la rilettura del flusso
**dentro al file prodotto**. E nel browser, la prova che chiude la questione:
**Chrome la decodifica** — 4113 byte, 8 fotogrammi, 200×118. Se il flusso fosse
sfasato di un bit, `naturalWidth` resterebbe 0.

### Verifica complessiva

`npx tsc --noEmit` pulito · `npm run lint` pulito · unitari **1060/1060** ·
budget rispettati, **e uno ha fatto il suo lavoro**: la disabilitazione ESLint
che avevo aggiunto ha sforato il tetto (47 su 46) e l'ho **tolta** spostando
una costante fuori dal componente, invece di alzare il tetto. Sei suite del
browser verdi, comprese le tre nuove e le due che avevo toccato.

**Un numero scritto a mano, corretto.** `smoke-command-palette` aveva `const
totale = 13`: col quattordicesimo comando il messaggio avrebbe detto «su 13»
restando verde. Adesso si conta.

### E la cosa più grave l'ha trovata lo staging, non io: l'audit SEO mentiva

Lo staging è finito con **una suite rossa** — `test:seo`, `ECONNREFUSED` sulla
porta 3000 — e la causa è **la voce 2h rimasta aperta sull'ultima suite**.

La voce 2h (29/7, rel. 45) ha reso configurabile la porta di `npm run staging` e
ha fatto leggere `BASE_URL` a 106 prove. `test:seo` è rimasta fuori, perché il
suo indirizzo non veniva dall'ambiente: stava scritto **dentro lo script npm**
(`seo-audit.mjs http://localhost:3000 --gate`). Su `PORT=3100` interrogava
quindi la 3000.

**E per due giorni ha risposto «34 pagine, zero problemi».** Non perché
funzionasse: perché sulla 3000 c'era un `next start` **avanzato da una corsa
precedente**. Undici suite provavano la build nuova sulla 3100 e l'audit ne
provava un'altra su un'altra porta. È **esattamente il «verde falso» che la voce
2h temeva** — «peggio di un rosso: può essere verde per il motivo sbagliato» —
arrivato dall'unica porta che era rimasta aperta. Oggi la 3000 era libera, quindi
l'audit ha smesso di mentire ed è diventato rosso: **un rosso onesto vale più di
due giorni di verde**.

**Va detto anche cosa questo fa alle mie affermazioni delle release 53 e 54:**
quando ho scritto «audit SEO su 34 pagine, `/blog` dentro», il numero era giusto
ma **la macchina che rispondeva non era quella che stavo provando**. Rifatto
adesso puntato sulla porta giusta: **34 URL, 34 analizzate, zero problemi** — la
sostanza tiene, la verifica no. La differenza conta e non la nascondo.

**Chiuso da due lati**, perché i modi di sbagliare erano due: l'indirizzo arriva
da `BASE_URL` (che `staging.mjs` già passava, e che ora la CI dichiara
esplicitamente); e **col cancello acceso il ripiego è `localhost:3000`, non il
sito live** — togliendo l'URL dallo script avevo creato il rischio opposto, un
audit di produzione che sarebbe rosso per un guasto del sito e verde per un
difetto appena introdotto. Due controlli nuovi nel gate (**157**).

---

## 🔴 RELEASE 2026.07.29-54 — «pagine ingannevoli»: un file dell'utente era una pagina nostra

**Segnalato da Marco con lo screenshot di Search Console: «1 problema
rilevato — Pagine ingannevoli». Non è SEO, è sicurezza: finché è attivo,
Chrome mostra l'interstiziale rosso a chi apre immaginia.com.**

### La causa più probabile, e perché è probabile

Il 29/7 (release 47) i file caricati hanno smesso di essere serviti da
UploadThing e hanno iniziato a essere serviti **dal nostro dominio**
(`/api/files/…`). Era la scelta giusta e necessaria — l'editor legge le
immagini con `crossOrigin` e da un dominio senza CORS fallivano in silenzio.

Ha però una conseguenza che non era scritta da nessuna parte: **da quel momento
un file caricato da un utente è una pagina di `www.immaginia.com`.** E fra i
tipi accettati in caricamento c'era **`image/svg+xml`**.

Un SVG non è un'immagine come le altre: è un documento XML che può contenere
`<script>` e `<foreignObject>` con dentro HTML. Aperto direttamente il browser
lo **esegue** — e la nostra CSP globale ha `script-src 'self' 'unsafe-inline'`,
che quello script lo **autorizza**, perché arriva dalla nostra origine.

Quindi chiunque avesse un account (la registrazione è libera e gratuita)
poteva pubblicare una finta pagina di accesso all'indirizzo
`www.immaginia.com/api/files/…`. È la definizione di «pagina ingannevole» per
Google Safe Browsing, e la data combacia: la rotta è nata oggi.

**Detto con onestà: non posso *dimostrare* che sia questa la pagina che Google
ha visto.** Il rapporto dice «URL di esempio: N/D» e io non ho accesso né a
Search Console né al database di produzione. Quello che posso dire è che questo
è un buco vero, aperto oggi, che produce esattamente il tipo di pagina
segnalata — e che adesso è chiuso.

### Chiuso su due strati, perché uno solo non basta

**1 · `image/svg+xml` esce dai tipi accettati** in `api/upload`. E non è una
funzione tolta: l'editor importa gli SVG **leggendoli sul computer**
(`navbar.tsx` → `input.accept=".svg"` → `loadSVGFromString`) e non passa mai da
quell'endpoint. Verificato prima di toglierlo, non dopo.

**2 · Ogni risposta di `/api/files` porta una CSP propria**, `default-src
'none'; sandbox`. Serve perché il primo strato non tocca ciò che è **già** nel
bucket. Quando un browser riceve due CSP le applica **entrambe** e vince la più
restrittiva; `sandbox` senza `allow-same-origin` mette il documento in
un'origine opaca: niente script, niente invio di moduli, niente nostri cookie.
Un SVG torna a essere un'immagine e smette di poter essere una pagina.

Più `nosniff` esplicito, e `Content-Disposition: attachment` **solo** per ciò
che non sappiamo mostrare. Non sulle immagini: un `attachment` su un PNG
farebbe sparire le foto dai disegni, e una difesa non deve costare la funzione.

### Verifica

`tests/file-headers.test.ts` **7/7**, e prova le due direzioni: che la CSP ci
sia su ogni file, e che le immagini **non** si scarichino. Tre controlli nuovi
nel gate di coerenza (**148**), fra cui uno che vieta il ritorno di
`"image/svg+xml"` nell'elenco dei caricamenti.

### 🔑 Cosa devi fare tu, e in quest'ordine

1. **aspetta che Vercel finisca il deploy** di questo commit;
2. in Search Console → **Problemi di sicurezza** → **RICHIEDI ESAME**. Nella
   descrizione scrivi che il sito accettava caricamenti SVG serviti dal proprio
   dominio, che il tipo è stato rimosso e che i file esistenti sono ora serviti
   con `Content-Security-Policy: default-src 'none'; sandbox`;
3. se Google rifiuta l'esame ti darà **un URL di esempio**: mandamelo, perché è
   l'unica cosa che trasforma questa diagnosi in una certezza.

**E una cosa che posso fare solo con te:** se mi dai un accesso in sola lettura
al database (o esegui tu una query che ti scrivo io) posso **cercare i file
`.svg` già caricati** e dirti quanti sono e di chi — così si toglie il dubbio
invece di aspettare il verdetto di Google.

---

## ✅ RELEASE 2026.07.29-53 — il ramo era rosso da cinque commit, e il blog non aveva una porta

**Nessuna funzione nuova chiesta da me. Un ramo rotto, una superficie pubblica
irraggiungibile, una prova che mentiva — più la richiesta di Marco
sull'ultimo accesso.**

### 1 · `main` era ROSSO da cinque commit, e nessuno lo sapeva

Le release 50, 51 e 52 sono state consegnate scrivendo «verifica» sotto
ognuna, e la verifica c'era davvero: ogni release ha eseguito **la propria
suite nuova** e l'ha vista verde. Nel frattempo GitHub falliva a ogni push
dalle 13:47 in poi — **cinque corse consecutive**, sette ore.

Perché la release 49 aveva chiuso lo stesso problema («`main` era ROSSO da
un'ora») e due giorni dopo era tornato: la lezione scritta allora era *guarda
la CI*, e una lezione scritta non è un controllo. Chi consegna guarda ciò che
ha appena costruito; il ramo intero non lo guarda nessuno, a meno che non ci
sia un momento in cui è obbligatorio.

**Tre prove rotte, e nessuna delle tre per un difetto del prodotto** — tutte
per lo stesso motivo: **dipendevano da dati che qualcun altro ha cambiato.**

| Prova | Che cosa dava per scontato | Chi gliel'ha tolto |
|---|---|---|
| `test-dashboard-organization` | che «Post saldi estate» partisse **senza** stella: la premeva per aggiungere ai preferiti | la **release 50** ha messo `starred: true` proprio su quel progetto (serviva alla vista «Preferiti», che fino ad allora era finta). Il clic **toglieva** la stella: filtro vuoto |
| `test-social` (due punti) | che `.first()` fosse «Locandina concerto» e `.nth(1)` «Deck lavoro ibrido» | la **release 50** ha introdotto le **sezioni**: le schede si raggruppano, quindi la prima del DOM non è più la più recente. La prova apriva il menu del progetto sbagliato, e la POST partiva per un altro id |
| `test-real-poster` | che la scomposizione producesse **al massimo due** immagini: sfondo + un soggetto | la **voce 2i** (29/7) separa le macchie della matte in livelli distinti. Su quel poster ne escono quattro, e il tetto vecchio le dichiarava un difetto |

**Le correzioni non alzano i limiti: tolgono le ipotesi.** Chi ha bisogno del
progetto pubblicato adesso lo **chiama per nome** invece di contare le
posizioni; chi verifica la stella **legge** lo stato iniziale e controlla la
*transizione* (uno in più, ed è quello giusto) invece di pretendere un numero;
e il poster verifica la regola nuova — mai zero, uno solo sfondo ricostruito,
gli altri livelli nominati come impone la voce 2i, e nove come massimo perché
sopra otto macchie il modulo torna a un oggetto solo.

**Un dettaglio che vale più della correzione:** il messaggio di `test-real-poster`
diceva «soggetto scartato dalla guardia» — una diagnosi **inventata**, che con
cinque livelli non c'entrava niente. Una prova che fallisce dando la causa
sbagliata fa cercare il difetto dove non è, e costa più di una che tace.

### 2 · Il blog era in produzione e non lo sapeva nessuno

`/blog` e `/blog/[slug]` sono stati consegnati il 29/7: 633 righe, un articolo
vero sulle misure dei social, canonical e OpenGraph corretti, **in sitemap** —
la lezione del 27/7 applicata bene, tant'è che l'audit SEO li controlla e li
promuove (34 pagine su 34, zero problemi).

E poi:

· **nessuna pagina del sito li collegava.** Raggiungibili solo digitando
  l'indirizzo o arrivando da Google. È la **quarta volta** in questo progetto
  — bacchetta magica (rel. 19), pagine-strumento (rel. 25), menu dei social
  (rel. 51) — e ogni volta il codice era giusto e finito. Adesso il blog sta
  nel footer della home (colonna «Azienda») e in quello delle pagine-strumento,
  che sono la porta d'ingresso dai motori;
· **nessuna roadmap lo nominava**: non ROADMAP.md, non CONTINUA.md, non il
  changelog pubblico, non la roadmap pubblica, non STATO.html. Il commit del
  blog è l'unico degli ultimi venticinque a non aver toccato **nessun**
  documento;
· **nessuna prova nel browser.** Solo unitari sul modulo dati — che non è la
  pagina. Adesso c'è `e2e/smoke-blog.mjs`, e **parte dalla home**: cerca la
  porta, la preme, e solo dopo guarda l'articolo. Una prova che aprisse
  `/blog` direttamente sarebbe stata verde per tutto il tempo in cui il blog
  era irraggiungibile.

### 3 · Una prova che diceva di confrontare, e non confrontava

`tests/blog.test.ts` conteneva un controllo chiamato **«le misure dei social
nell'articolo coincidono con quelle del prodotto»**. Non importava
`social-formats.ts` e non lo guardava: cercava **sei stringhe** scritte a mano
dentro il testo. Cambiando una misura nel prodotto restava **verde**, e
l'articolo — pubblico, indicizzato, con la nostra firma sopra — avrebbe
continuato a mandare la gente a pubblicare con la misura sbagliata.

È il difetto del 27/7 sul proxy immagini, con un nome diverso: *una verifica
che passa per il motivo sbagliato è peggio di una che manca*. Adesso legge le
misure scritte nell'articolo e le cerca in `RETI_SOCIAL`, rete per rete —
**senza creare una terza copia dei numeri**. Controprova fatta: rimettendo
820×312 la prova diventa rossa e **nomina la riga** («Facebook — Copertina»).

### 4 · Ultimo accesso degli utenti (richiesta di Marco, 29/7)

> «Se puoi registra anche l'ultima data di accesso.»

Il pannello diceva **da quando** una persona è iscritta, e non **se sia mai
tornata**: due colonne che si somigliano e rispondono a domande opposte —
«quanti si sono iscritti» contro «quanti la usano ancora».

**Migrazione v25**, colonna `lastSeenAt` su `"user"` e quindi **fuori dallo
schema drizzle**, come impone la regola: il login non deve mai dipendere da una
colonna appena aggiunta. **NULL di proposito** per le righe esistenti — un
`now()` come valore predefinito direbbe che sono passati tutti oggi, cioè un
numero inventato al posto di «non lo sappiamo».

**Non si scrive a ogni richiesta**, e questa è la decisione che conta: sarebbe
stato il modo più veloce per rifare il **26 luglio**, il giorno in cui la quota
di Neon è finita perché delle pagine leggevano il database a ogni visita. Si
scrive **al massimo una volta ogni sei ore per persona** (`lib/server/last-seen.ts`),
con la finestra tenuta in processo come fa già il rate-limit. Sei ore e non
ventiquattro: con una finestra da un giorno chi entra ogni mattina risulterebbe
visto «ieri» per tutta la giornata di oggi.

E si scrive nel callback della sessione, **non al login**: chi resta collegato
per giorni non fa più un accesso, quindi «ultimo accesso» sarebbe diventato
«ultima volta che ha digitato la password» — un dato che invecchia mentre la
persona sta usando il prodotto in quel momento.

**Tre stati nella colonna, non due**, e la differenza è vera: una **data** (è
tornato, ed ecco quando) · **«Mai»** (migrato, ma da allora non si è più visto:
è un fatto) · **«—»** (la migrazione non è ancora stata eseguita: qui non
sappiamo, e scrivere «Mai» sarebbe un'accusa inventata a chi magari entra ogni
ora).

🔑 **Serve un gesto di Marco**: aprire `/admin` e premere **«Esegui la
migrazione»**. Finché non lo si fa, la colonna dice «—» e il pannello resta
identico a prima — la rotta ha già il ripiego che evita il 500.

**E il budget ha fatto il suo lavoro davanti a me.** Aggiungendo la colonna,
`api/[[...route]]/admin.ts` è passato da 1217 righe a **1222 su un tetto di
1217**: rosso. La risposta prevista non è alzare il tetto — è **estrarre**, e
infatti le due query della sezione «utenti» ora vivono in
`lib/server/admin-users.ts`. La rotta è scesa a **1191**, e **il tetto è sceso
con lei** (1217 → 1191) invece di restare dov'era: un tetto che non si abbassa
mai diventa un permesso.

### 5 · Due controlli che non vanno riscritti a ogni release

Il gate di coerenza era a **124/124 verde** mentre succedeva tutto quello che
c'è scritto qui sopra. Il motivo l'avevo già scritto nella release 49 — «un
gate scritto una riga per volta protegge il passato, non il presente» — e
questa volta la prova è arrivata due release dopo. I due nuovi si **derivano
dai file** invece di elencare frasi congelate:

· **ogni rotta pubblica della sitemap è collegata da una pagina del sito**
  (home, home localizzata, guscio delle pagine-strumento). Oggi sono **15 su
  15**; con il blog orfano sarebbe stato rosso. Vale per la superficie che
  verrà aggiunta domani, senza che nessuno se ne ricordi;
· **il blog è nominato nelle cinque code** (ROADMAP, CONTINUA, changelog
  pubblico, STATO, guida per gli assistenti esterni).

Più tre controlli al contrario per le voci chiuse che erano rimaste aperte —
le sezioni dell'elenco progetti (chiuse dalla **release 50** e ancora promesse
in tre code) e la voce 2i, che diceva «da valutare il costo in byte» quando il
costo è stato misurato e scritto.

### Verifica

`npm run check` completo **EXIT=0**. Unitari del blog **11/11** con la
controprova, `tests/last-seen.test.ts` **7/7** (compreso l'orologio che torna
indietro). Suite riparate contro un server di produzione vero:
`test-dashboard-organization` **21/21**, `test-social` **14/14**,
`test-real-poster` **10/10**. Coerenza roadmap **144/144** (erano 124).
`npm run staging` verde su tutte e dodici le suite, audit SEO su 34 pagine
compreso — `/blog` e l'articolo dentro.

---

## ✅ RELEASE 2026.07.29-52 — il Cestino non ci portava, e il logo era doppio

**Due segnalazioni di Marco, due difetti gia visti in questo progetto.**

**1 · Il Cestino non faceva niente.** La voce di menu era `href="/dashboard"`:
dalla Dashboard — e ci si e sempre, perche e da li che si preme — portava dove si
era gia. **Identico al «+» della testata** (voce 2b, 28/7). Il cestino ESISTE ed
e pieno: e il filtro `tab: "trash"`, che pero si raggiungeva solo aprendo il
menu «Filtra». Ora la voce porta a `?cestino=1`, che `projects-section` legge
allapertura. Il parametro si legge in un EFFETTO e non durante il render: sul
server `window` non esiste, e leggerlo li darebbe due HTML diversi.

**2 · Il logo era doppio, su desktop.** La testata disegnava `Spark` **e**
`Wordmark`, ma il Wordmark **contiene gia** la sua stella: se ne vedevano
**due**, una grande e una dentro la scritta. E lo stesso difetto della release
37 — «il logo era duplicato perche la struttura era sbagliata» — **rientrato da
unaltra porta**: allora erano due loghi in due contenitori, adesso e un logo
dentro un logo. Ora si escludono: sotto `lg` la sola stella, da `lg` in su il
marchio intero.

**Le due prove nuove CONTANO invece di verificare che ci sia:** «il logo c e» era
vero anche con due stelle, e «la voce Cestino esiste» era vero anche quando non
portava da nessuna parte. Si conta il numero di marchi visibili nel collegamento
della testata, e si guarda **dove punta** la voce di menu.

---

## ✅ RELEASE 2026.07.29-51 — «Post social» chiede dove pubblichi (richiesta di Marco, chiusa)

**Premendo «Post social» si apre un menu che scorre: prima la rete, poi la
forma.** Instagram (quadrato, verticale, storia), TikTok, YouTube (miniatura e
banner), Facebook (post e copertina), WhatsApp, Pinterest, X, LinkedIn.

**Il lavoro era collegare, non costruire** — ed è la parte che conta di questa
consegna. Le misure c'erano dal 29/7 (voce 2k), ma vivevano dentro
`NewDesignDialog`, che si apriva da `banner.tsx`: **un componente non montato in
nessuna pagina**. Il menu esisteva e si poteva raggiungere solo da *dentro*
l'editor, cioè solo dopo aver già scelto una misura. `banner.tsx` è stato
**cancellato**, non lasciato lì: un file che sembra una porta e non lo è fa
credere che la funzione sia raggiungibile.

**Una sorgente sola per le misure.** L'elenco è passato in
`src/lib/social-formats.ts` e il dialogo completo ora lo importa. Due elenchi
delle stesse proporzioni vorrebbero dire aggiornarne uno solo il giorno che
Instagram cambia una misura — e una misura sbagliata **non dà errore**: si
scopre a pubblicazione fatta. Le misure non sono state reinventate: sono le
stesse già in produzione, spostate.

**Tre scelte fatte per il pubblico dichiarato** («ragazzini che vogliono
giocare», telefono):
· la **forma disegnata a proporzione vera** — un rettangolo alto dice
  «verticale» a chi non sa cosa voglia dire 1080×1920; il numero resta sotto,
  piccolo, per chi lo cerca;
· il **nome della rete è il titolo del gruppo**: si scorre cercando «TikTok»,
  non «1080×1920»;
· **bersagli grandi e scorrimento verticale**, e la prova gira a **390px** —
  sul telefono, che è dove questa schermata sarà toccata di più.

**L'ordine delle reti non è alfabetico**, ed è deliberato: Instagram e TikTok in
cima perché sono le due che un ragazzino apre per prime, LinkedIn in fondo.
Alfabetico metterebbe Facebook davanti a Instagram — corretto per un computer,
sbagliato per la mano che scorre.

### Le misure NON erano complete — segnalato da Marco, con la tabella alla mano

Avevo scritto in questa stessa pagina che «le misure vanno verificate, non
ricordate», e poi ho **spostato l'elenco che c'era senza controllarlo**.
Confrontandolo con la tabella 2026 mandata da Marco mancavano **tredici
formati**, e uno era **sbagliato**:

· **foto profilo** delle quattro reti che ne hanno una — Instagram 320×320,
  Facebook 170×170, X 400×400, LinkedIn 400×400;
· **copertine** di X (1500×500) e LinkedIn, che ne ha **due diverse**: profilo
  1584×396 e pagina 1128×191. Metterne una sola vuol dire sbagliarne metà;
· **post quadrato** di Facebook, X e LinkedIn · **post verticale** di Facebook,
  X e LinkedIn (627×1200, che è verticale davvero) · **post orizzontale**
  Instagram (1080×566) · **storia** Facebook (1080×1920);
· e la **copertina Facebook era 820×312**, vecchia di anni: quella giusta è
  **851×315**. Non dava errore da nessuna parte — un JPEG della misura vecchia si
  carica benissimo, viene solo sgranato e ritagliato al momento di pubblicare.

Da **12 formati a 27**. E adesso c'è la protezione che mancava:
`tests/social-formats.test.ts` tiene una **tabella delle misure attese**, rete
per rete, e la confronta con quella del prodotto. Se una misura cambia si cambia
lì e si vede subito, invece di scoprirlo a pubblicazione fatta.

Le etichette generiche («Foto profilo», «Post quadrato», «Storia / Reel») sono
**sette chiavi riusate su quattro reti**: il nome del social lo dà il titolo del
gruppo, quindi non serviva una chiave per ogni combinazione. Conseguenza da non
dimenticare: la chiave di traduzione **non identifica più** un formato, e due
elementi React con la stessa chiave si sovrascrivono in silenzio — per questo
c'è `idFormato(rete, formato)`, con una prova che lo verifica.

### Un difetto trovato da uno SCREENSHOT, non dalla prova

Guardando la foto del menu su telefono: **la barra di navigazione in basso
copriva l'ultima riga** — «Miniatura» e «Banner» tagliate a metà. Il menu era
`z-[60]`, la barra `z-[70]`. **La prova era verde**, e non mentiva: verificava
che il menu ci fosse, che le reti ci fossero e che scorresse. Nessuna delle tre
è falsa con mezza riga coperta.

Portato a `z-[80]`, e aggiunto alla prova il controllo che mancava — **chi
occupa quel punto dello schermo** (`elementFromPoint`), la tecnica imparata su
«Specchia» nella release 47.

**E la prima versione del controllo nuovo era cieca.** Guardava il *centro* del
bottone, e la barra ne copre il **fondo**: l'etichetta e la misura. La
controprova l'ha smascherata — zero coperti anche col difetto rimesso. Adesso
guarda tre punti, e col difetto rimesso trova esattamente i due bottoni della
foto (`ytthumb` e `ytbanner`). Un formato di cui non si legge il nome è
inservibile quanto uno che non si può premere.

### Verifica

`e2e/smoke-social-picker.mjs` **13/13 a 390px**, nella suite smoke che gira in
CI e in staging. Non controlla che il menu «esista»: **segue il pulsante**, e
verifica che prima del clic il menu non ci sia e dopo sì — un controllo
sull'esistenza del componente sarebbe stato verde anche quando il menu era
irraggiungibile, che è com'era fino a oggi. Poi: le cinque reti chieste da Marco
per nome, **tre forme diverse** (se fossero tutte quadrate il menu sarebbe una
decorazione sopra un formato solo), lo **scorrimento misurato** (`scrollHeight >
clientHeight`, perché «menu a scorrimento» è testuale nella richiesta), e che
chiudere non crei niente né apra l'editor.

Suite vicine rieseguite: `smoke-project-views` 10/10, `test:e2e:cockpit` 32/32.

---

## 📌 RICHIESTA DI MARCO (29/7) — scegliere il SOCIAL, non i pixel · ✅ CHIUSA dalla release 51

> «Spingendo il pulsante "Post social", sarebbe opportuno che si aprisse un menu
> a scorrimento dove si può scegliere il tipo di social dove andremo a
> pubblicare il post. LinkedIn, Instagram, Facebook, TikTok, YouTube… quindi
> quadrato, verticale. Questa è una funzione molto importante, perché il
> prodotto sarà usato soprattutto da **ragazzini** che vogliono giocare
> costruendo immagini, facendo fotomontaggi, facendo piccoli video.»

**Stato reale, verificato nel codice prima di rispondere: esiste per tre quarti,
e non ha una porta.**

· I formati **raggruppati per rete** ci sono dal 29/7 (voce 2k, rel. 47) dentro
  `NewDesignDialog`: Instagram quadrato/verticale/storia, Facebook post e
  copertina, YouTube miniatura e banner, X, LinkedIn, Pinterest, TikTok,
  WhatsApp. Dodici formati, con la proporzione **disegnata** e le misure scritte,
  e il contenitore scorre già.
· **Ma dalla Dashboard non ci si arriva.** Quel selettore si apriva dal
  componente `Banner`, che **non è montato in nessuna pagina** — codice morto
  dopo la riprogettazione della Dashboard. Oggi «Post social» chiama
  `onCreate(preset)` e crea **direttamente 1080×1080**, senza chiedere niente.
  Il menu per rete si apre **solo da dentro l'editor**, cioè solo dopo che una
  misura è già stata scelta.

**Terza volta**: bacchetta magica (rel. 19), pagine-strumento (rel. 25), e ora
questa. Il lavoro non è «costruirla»: è **collegarla al pulsante che la gente
preme**, e togliere `banner.tsx` invece di lasciarlo lì a far credere che una
porta esista.

**Che cosa cambia per via del pubblico dichiarato** (ragazzini, telefono):
si sceglie **dove pubblichi**, non quanti pixel — prima la riga delle reti, poi
le forme disegnate a proporzione, e `1080 × 1350` scritto sotto in piccolo per
chi lo cerca; bersagli grandi e scorrimento col dito, perché la Dashboard su
telefono sarà la superficie più usata; **zero chiavi di traduzione nuove**
(Instagram e TikTok non si traducono); e le misure **verificate una a una**, non
ricordate — una misura sbagliata si scopre a pubblicazione fatta.

**Confine da non fingere completato:** nessuno. È interamente nel repository.

---

## ✅ RELEASE 2026.07.29-50 — le cinque viste non filtravano niente (voce 1)

**Doveva essere «aggiungere le sezioni all'elenco progetti». Guardando il codice
per farlo è saltato fuori che le VISTE, dichiarate fatte il 27/7, erano
decorative.**

`view2` veniva dichiarato come tipo, messo in stato, passato al componente,
usato **una volta** per colorare la linguetta attiva e riscritto al clic. E mai
letto da nessun filtro: la lista arriva da `useGetProjects({sort, archived,
folder, starred, trash})`, dove nessun parametro dipende dalla vista. Verificato
per esaurimento — `view2` compare **undici volte in tutto il repository**, e
nessuna è un filtro.

Quindi premendo «Pubblicati» la linguetta si accendeva e l'elenco restava
identico. **È peggio di una funzione mancante:** il comando c'è, si vede, si
preme e *risponde* — cambia colore. Chi lo usa non ha modo di capire che non è
successo niente, perché qualcosa è successo. È la famiglia della bacchetta
magica (rel. 19), ma quella almeno non aveva un pulsante.

### Che cosa c'è adesso

· **Le cinque viste filtrano davvero.** «Recenti» è una finestra di **sette
  giorni** — non trenta: se «Recenti» contiene quasi tutto non è una vista, è
  un sinonimo di «Tutti», e due linguette che mostrano la stessa cosa insegnano
  che le linguette non servono.
· **«Condivisi» aveva la linguetta e non aveva il dato.** `project_member`
  esiste dal 25/7 ma nessuno lo chiedeva: nuova rotta `/api/team/shared-with-me`
  e hook `useSharedWithMe`, gemelli identici di `my-published`/`useMyPublished`.
  Tornano **solo gli id**, non le righe: il progetto è già nella lista, e
  rispedirlo intero è il traffico che il 26/7 ha esaurito la quota di Neon.
  `p."userId" <> me` è il punto — «condiviso con me» significa **di un altro**.
· **Le sezioni** «Recenti · Condivisi · Pubblicati» in «Tutti»: raggruppamenti,
  non filtri. Un filtro pretende che tu sappia già cosa cerchi; una sezione ti
  fa trovare senza chiedere niente. **Zero chiavi di traduzione nuove** per i
  titoli: riusano quelle delle linguette, così la sezione si chiama come la
  vista.
· **Tre decisioni scritte nel modulo**: un progetto sta in **una sola** sezione
  (due schede uguali si leggono come un duplicato, cioè come un difetto); una
  sezione vuota non si disegna; e ciò che non entra in nessuna sezione **non
  viene buttato** — torna in fondo, perché un raggruppamento che nasconde in
  silenzio quello che non sa classificare fa credere che un lavoro sia perso.
· **Il caso nuovo che rompe ogni raggruppamento**: una vista vuota mentre i
  progetti ci sono. Prima non poteva succedere — le viste non filtravano. Adesso
  «Condivisi» senza niente di condiviso lascerebbe una pagina bianca sotto una
  linguetta accesa, e una pagina bianca dove un attimo prima c'erano dieci
  lavori si legge «li ho persi». Si dice quale vista è vuota e si offre la via
  d'uscita.

### Verifica

Unitari **10/10** in `tests/project-views.test.ts` — compresi i confini dei
sette giorni, la data illeggibile (che non deve far sparire il progetto) e
l'elenco vuoto. Prova in browser **10/10** (`e2e/smoke-project-views.mjs`, nella
suite smoke che gira in CI e in staging): **non guarda se la linguetta si
illumina — conta le schede**, perché un controllo sullo stato attivo sarebbe
stato verde per tutto il tempo in cui il difetto c'era. Misurato:
`{all:7, recent:6, starred:1, shared:1, published:1}`; prima era `7` cinque
volte. Controprova: rimettendo il filtro che non filtra, la prova diventa rossa.

**Un difetto trovato dalla prova, non da me:** i dati dell'anteprima di sviluppo
non contenevano **nessun** progetto attivo più vecchio di sette giorni, e
nessuno preferito o condiviso. Su quei dati la prova sarebbe stata verde **anche
con la vista rotta**. Aggiunti i tre casi: un'anteprima che contiene solo il
caso facile rende verdi delle prove che non provano niente.

---

## ✅ RELEASE 2026.07.29-49 — il ramo era rosso, e le code dicevano il passato

### Prima cosa: **`main` era ROSSO da un'ora**

**Falliva `smoke-upload-guard`**, il controllo «un caricamento fallito non resta
muto». Due tentativi su due, quindi non instabilità.

**E sotto ce n'era un secondo, che si vedeva solo togliendo il primo.** Corretta
la prova, la corsa è arrivata più in là — e lì è stata **annullata dal
`timeout-minutes: 15`** del job, dentro `test:e2e:a11y`. Non fallita: **tagliata**,
con tutte le suite fino a quel punto verdi.

> #### ⚠️ E un terzo, che ho introdotto io — nello stesso commit in cui scrivevo la lezione
>
> Il controllo nuovo che doveva impedire il ritorno della frase falsa su Vercel
> **era rosso solo in CI**. Cercava una frase che **attraversa un a capo**
> (`…continua a non\nfunzionare…`): su Windows i file hanno **CRLF**, quindi non
> la trovava e il controllo passava; su Linux hanno **LF**, la trovava, e il
> ramo diventava rosso. `npm run check` in locale: EXIT=0. In CI: 122/123.
>
> **Verde sulla macchina di chi l'ha scritto, rosso ovunque altro** — cioè
> esattamente la frase con cui ho descritto il difetto della prova del
> caricamento, due paragrafi più sopra, nello stesso commit.
>
> **Un a capo non è un carattere del testo**: è una convenzione di sistema
> operativo, e per di più *dove* va a capo una frase in un documento è un caso —
> basta riscrivere un paragrafo e un controllo così cambia esito da solo.
>
> Due correzioni. La prima: la regola era sbagliata in partenza. Non volevo
> vietare la frase — la frase sbagliata **resta**, barrata, perché spiega da dove
> nasceva l'errore; deve solo non comparire mai *senza* la barratura. Adesso si
> verifica **contando** le occorrenze e le barrature, su una riga sola.
> La seconda: la regola «un controllo non cerca mai attraverso un a capo» è
> diventata **automatica**, non ricordata — il gate legge il proprio sorgente e
> boccia qualunque `.includes()` con un `\n` dentro, guardando le righe di
> codice e non i commenti (la trappola del commento che spiega il difetto è già
> stata pagata due volte). Controprova su sei casi: pesca i due difetti veri,
> compresa la riga esatta che ha fatto rossa la CI, e non tocca i quattro sani.

Non è una regressione: il tetto era stato scelto quando le suite erano meno, e
da allora ne sono state aggiunte **sei** (tool-pages, cockpit, card-actions,
brand-kit, analytics-mie, seo) senza che nessuno rimisurasse il budget. Il
difetto della prova lo teneva nascosto — la corsa moriva prima di arrivare al
tetto. Misurato su questa corsa: build e `check` ~6 minuti, poi social 2:00,
core 1:30, editor-color 3:20, smoke 1:25, product 4s. Quindici minuti per
arrivare dove si è fermata, con sei suite ancora da fare.

Tetto portato a **30 minuti**, e nel workflow è scritto perché non è la
soluzione giusta: un tetto più alto fa solo aspettare di più prima di sapere se
il ramo è sano. **La correzione vera è spezzare il job in job paralleli** — le
suite sono indipendenti e girano già contro lo stesso server: stessi minuti
fatturati, un terzo dell'attesa. Tocca anche `scripts/staging.mjs`, che
riproduce quest'ordine, quindi va fatto insieme e con la sua verifica. **In coda,
scritto.**

**E la misura a cose fatte corregge la mia stima.** Avevo scritto «servono ~22
minuti»: la prima corsa intera ne ha impiegati **16 e 28 secondi**. Sbagliato di
cinque, in eccesso — le ultime sei suite costano **novanta secondi in tutto**,
non i sei minuti che avevo supposto. Il che rende il difetto più interessante di
come sembrava: il tetto dei 15 non era largamente insufficiente, era mancato
**per un minuto e mezzo**. Ecco perché nessuno se n'era accorto prima: fino a
ieri ci stava dentro.

> #### ⚠️ E qui ho corretto una cosa che questo documento diceva, e che è FALSA
>
> Stavo per scrivere — e per un'ora l'ho scritto — che «finché la CI è rossa
> Vercel non pubblica», quindi che le correzioni della 48 non erano online. Lo
> avevo preso da `CONTINUA.md`, che lo dichiara nella voce della release 48. **Non
> l'avevo verificato**, e verificandolo è risultato falso:
>
> · `gh api repos/.../commits/2e95898/status` → **`Vercel=success`**, sul commit
>   il cui controllo di qualità è **fallito**;
> · lo stesso su `ac3a0c1`, `357c3ff`, `f96fbff` — tutti con Quality rosso o
>   annullato;
> · e il commit di questa release è andato **live in circa due minuti**, mentre
>   Quality era ancora in corso: `www.immaginia.com/roadmap` serviva già
>   `2026.07.29-49` e la revisione del commit.
>
> **Vercel costruisce a ogni push, indipendentemente da GitHub Actions.** Le
> correzioni della 48 erano online. La riga in `CONTINUA.md` era sbagliata, ed
> è stata corretta lì dove è nata.
>
> **Il rosso resta un problema serio, per un'altra ragione.** Il controllo esiste
> per fermare un difetto **prima** della produzione; se è rosso e si pubblica lo
> stesso, si sta pubblicando senza rete. E un rosso che resta insegna a non
> guardarlo: il guasto vero dopo ha lo stesso aspetto di quello che c'è già.
>
> Lezione, la stessa di sempre e stavolta pagata da me: **una riga che si legge in
> un documento del progetto non è una misura.** Bastava un comando.

**E il prodotto non c'entrava niente.** L'errore lo dice, correttamente, in
tutte e trentadue le lingue. Era la **prova** a essere sbagliata: cercava la
parola «riprova» per **dieci secondi**, e la parola inglese «again» solo dopo.
Su CI, che parla inglese, i primi dieci secondi finivano a vuoto — e quando
finalmente guardava la parola giusta l'avviso **era già sparito**: misurato,
vive **4,2 secondi**. Passava sulla macchina di chi l'aveva scritta (italiana),
falliva su qualunque altra.

È la **terza volta** che una parola tradotta rende rosso un ramo verde, dopo
`aria-label="menu"` (27/7) e «senza titolo» (27/7). La regola sta già in
CLAUDE.md; il difetto è stato reintrodotto lo stesso, perché lì l'aggancio era
al *contenuto* e non a un attributo. Ora la prova aspetta l'avviso per **tipo**
(`data-type="error"`), che non si traduce, e verifica anche che dica una
**frase** e non un codice.

**Controprova, non ragionamento:** la stessa sequenza eseguita in `en-US`,
`it-IT` e `de-DE`. Con la logica vecchia sarebbe stata verde solo in italiano;
con quella nuova è verde in tutte e tre, e il messaggio letto è quello giusto in
ognuna. Trovato un secondo difetto latente nello scriverla: l'avviso del
controllo precedente (foto da 17 MB) è **anch'esso** `data-type="error"`, quindi
cercarlo subito avrebbe dato un verde per il motivo sbagliato — la prova adesso
aspetta che quello sparisca prima di provocare il nuovo.

### Seconda cosa: le code raccontavano il passato

**Nessuna funzione nuova. Un difetto di onestà**, che in questo progetto è già
stato pagato tre volte (26/7 sulla coda autonoma, 27/7 sulla roadmap pubblica,
27/7 sulla spunta del Brand Kit) e che era **tornato**.

Le release 43-48 hanno consegnato quattordici lavori in due giorni. Le **note**
di release sono state aggiornate ogni volta — sono quelle che si scrivono per
ultime, quando il lavoro è fresco. Le **code** no: sono in fondo ai documenti,
nessun gate le guardava riga per riga, e sono rimaste ferme al 27/7. Risultato,
misurato contando le voci:

| Dove | Voci che promettevano lavoro già consegnato |
|---|---|
| **Roadmap pubblica**, riquadro «Nuovi requisiti registrati» | **6 su 14** |
| **Roadmap pubblica**, «Cosa posso fare autonomamente» | **4 su 11** |
| **ROADMAP.md**, tabella canonica della coda | **10 su 37** interamente chiuse, più **3** aperte per intero quando ne restava un pezzo |
| **docs/STATO.html**, «Cosa posso fare autonomamente» | **5 su 12** |
| **docs/ANALISI-CONCORRENZA-2026-07.md**, «Quello che manca davvero» | **9 su 12** |
| **docs/CONDIVIDERE-CON-CHATGPT.md**, «Cosa manca DAVVERO» | **5 su 6** |

La pubblica è la peggiore, perché la legge chi non ha modo di smentirla:
prometteva come «in arrivo» il limite di 16 MB sulle foto (fatto il 29/7), il
messaggio d'errore del caricamento (fatto il 29/7), le tre correzioni del
telefono (fatte il 28 e 29/7), lo sfondo ricostruito senza fantasmi (fatto il
27/7), il Ctrl+K che esegue e i pacchetti campagna (fatti il 29/7), e il motore
del Controllo qualità (fatto il 28/7). Chi apriva quella pagina leggeva che
Immaginia stava per fare cose che Immaginia **faceva già**.

E il documento per gli assistenti esterni era il caso più dannoso in proporzione:
sotto il titolo «Cosa manca DAVVERO» elencava animazioni, penna Bézier, maschere
sui livelli, creazione in blocco da CSV e mockup di prodotto — **cinque su sei
consegnate**, e la sesta (modifica simultanea) è l'unica vera. Quel documento
esiste apposta perché un assistente non riproponga il fatto: diceva l'opposto.

**Perché il gate non l'ha vista.** `check-roadmap-consistency` era a 102/102
verde per tutto il tempo. Controlla che la **versione** sia la stessa in otto
documenti e che certe stringhe **congelate** esistano o non esistano — una per
release, scritte a mano. Non conosce le voci nuove: le release 45-48 non avevano
nessun controllo, quindi le loro chiusure non potevano contraddire niente. Un
gate scritto una riga per volta protegge il passato, non il presente.

**Che cosa è stato fatto.** Le cinque code riallineate ai fatti; le voci chiuse
marcate con la release che le ha chiuse invece di essere cancellate (chi legge
deve poter vedere **quando**); e **ventidue controlli nuovi** nel gate (102 →
**124**) — le chiusure delle release 45-49 e, soprattutto, **otto controlli al
contrario**: la coda pubblica non può contenere le frasi delle cose appena
consegnate. Più uno che confronta la **data** stampata sulla roadmap pubblica
con quella dichiarata qui: era ferma di due giorni, perché la versione è una
costante controllata e la data accanto era testo libero che nessuno guardava.

### La coda vera, dopo il riallineamento

> ⚠️ **Questo elenco era già invecchiato quando è stato scritto: rifatto il
> 29/7 dalla release 53.** Conteneva le sezioni dell'elenco progetti, chiuse
> dalla release 50 il giorno dopo, e dava la voce 2i come intera quando ne
> restava un pezzo solo. L'elenco corrente è quello qui sotto.

> ⚠️ **Le prime tre voci sono state chiuse dalla release 55 (30/7)**, su
> richiesta di Marco: il pulsante che corregge, l'ultimo passo della 2i e
> l'export GIF. Sono cancellate da qui e hanno la loro sezione sopra — la data
> di chiusura è l'unica cosa che rende verificabile una chiusura.

> ⚠️ **SUPERATA il 31/7 dalla release 73. Non è più la coda: è la fotografia del
> 29/7.** Questo elenco è rimasto l'**unico** vivo per sedici release, a
> duemilaottocento righe dalla cima, mentre il file dichiarava che la coda
> stesse in cima — e ha continuato a promettere «blog scrivibile dal pannello» e
> «sidebar dell'admin» **chiusi dalla release 57**. L'elenco valido è
> **🧭 CODA CORRENTE**, in cima al file.

Aperti **e miei**: ~~il pulsante che corregge~~ ✅ rel. 55 · ~~2i, ultimo
passo~~ ✅ rel. 55 · ~~export GIF~~ ✅ rel. 55 ·
~~multi-brand~~ ✅ rel. 56 (resta «Per il tuo brand» nei template) · ~~avatar fuori dal database (D4)~~ ✅ rel. 56 ·
~~**CI in job paralleli**~~ ✅ rel. 56 (sedici minuti di attesa diventano otto) ·
~~**blog scrivibile dal pannello**~~ ✅ rel. 57 · ~~**sidebar dell'admin**~~ ✅
rel. 57 (erano le due voci che questo elenco ha continuato a promettere per
sedici release) · calibrazione MUSA V2 · moderazione collegata
all'antifrode · adapter Redis del rate-limit · editoriale e RTL/CJK · voto sulla
roadmap · SDK plugin · workflow n8n.

Aperti **e non miei**: diff pixel col mockup (serve il PNG su disco, 1g) ·
musica con l'AI (servono le repository che aveva indicato Marco, 2f) · il «+» da
telefono nell'editor vero (serve sapere cosa succede quando lo si preme, 2j) ·
`--destructive` dal 45% al 40% (è un colore del marchio) · certificato di posta,
SSH del VPS, licenza dei contenuti.

### Verifica

`npm run check` completo **EXIT=0** — typecheck, lint, audit runtime 0
vulnerabilità, unitari, coverage, resilienza, build e budget. Coerenza roadmap
**124/124** (erano 102), e verificato **nelle due convenzioni di fine riga** —
CRLF come qui, LF come il checkout di CI. Suite del browser: **`npm run staging`
verde su tutte e dodici le suite**, audit SEO su 32 pagine compreso.

**E infine in CI, che è l'unica verifica che conta**: corsa `30453728125`
**verde per intero** in 16m28s — dodici suite più l'audit SEO, zero rossi.
`main` era rosso dalle 11:30; adesso non lo è.

**Controprova dei controlli nuovi**, perché un controllo che non è mai stato
visto fallire non si sa se guarda davvero: rimettendo nella coda pubblica una
qualunque delle otto frasi consegnate, il gate diventa rosso e nomina la voce.
Le due volte in cui è diventato rosso durante questo lavoro l'ha fatto per
motivi giusti — la specifica del Cockpit tolta da STATO.html e la riga vecchia
di `CONDIVIDERE-CON-CHATGPT.md` — e in entrambi i casi il difetto era mio.

---

## ✅ RISOLTA 27/7 — lo sfondo ricostruito conserva il fantasma del soggetto

> **CHIUSA.** La causa non era quella scritta qui sotto, e la differenza conta:
> la «strada 1» (svuotare la maschera prima di diffondere) **era già
> implementata** dal giorno in cui `inpaintMasked` è nato — chi l'avesse
> costruita avrebbe passato mezza giornata per non veder cambiare nulla.
>
> **La causa vera.** BiRefNet calcola la matte a 512 px e la si ingrandisce alle
> dimensioni della foto: il suo bordo sfumato diventa largo diversi pixel ed è
> colorato **come il soggetto**. La soglia `alpha > 40` in `subjectMask`
> (`magic-layers-sidebar.tsx`) lo lasciava **fuori** dal buco. Il riempimento
> prendeva quindi i propri valori di bordo da pixel che erano ancora Giove, e
> riga per riga li ricopiava verso l'interno: il fantasma non era un residuo mai
> cancellato, era **il contorno del pianeta ridisegnato**. Ecco perché aveva la
> forma di un disco e dentro le bande orizzontali.
>
> **La correzione.** La maschera del soggetto viene **allargata** oltre l'alone
> prima di ricostruire (`dilateMask` + `matteDilationRadius`, in
> `src/lib/inpaint.ts`): il riempimento parte da pixel di solo cielo. In più le
> passate di diffusione non sono più 96 fisse ma proporzionali al buco
> (`diffusionIterations`) — quello era il secondo difetto scritto qui sotto, ed
> era reale.
>
> **La prova misura i pixel**, come chiedeva il paragrafo finale:
> `tests/inpaint-ghost.test.ts` ricostruisce un soggetto a bande su fondo
> uniforme e conta la varianza **per canale** dentro l'area occupata — con la
> maschera grezza resta sopra 200, allargandola scende sotto 1 e il colore
> coincide col cielo. (Prima versione della prova impastava R, G e B in un
> elenco solo: su un cielo `[8,10,24]` dava varianza 50 su un riempimento
> **perfetto**, perché misurava quanto il blu è diverso dal rosso. Un fantasma è
> una variazione **nello spazio**: si guarda un canale alla volta.)
>
> Resta valida la **strada 3** (MI-GAN onnx in-browser) come V2 per le texture:
> si innesta dietro la stessa firma. La strada 2 (multi-risoluzione) non serve
> più per questo caso, ma resta l'opzione se un giorno servisse attraversare
> buchi enormi a costo minore.

### Testo originale della segnalazione (conservato)

Marco, provando i Livelli Magici su una foto di Giove:

> «Quando viene ricostruito un livello, il livello deve essere coerente con la
> parte di **sotto**, non con la parte di **sopra**. Se sotto naturalmente è
> nero, quindi c'è uno sfondo, l'intelligenza artificiale che ricrea l'immagine
> inferiore deve tenere conto che un fondo non può tenere conto della parte
> superiore, quindi deve essere pulito.»

Nella sua schermata il livello «Sfondo (ricostruito)» **conserva la sagoma del
pianeta**: si vede il cerchio, più scuro, con dentro le bande orizzontali di
Giove. Intorno c'è cielo nero uniforme, che è ciò con cui il buco andava
riempito.

Uno sfondo, per definizione, non sa cosa gli sta davanti. Se conserva la forma
di ciò che è stato tolto, non è uno sfondo: è il soggetto sbiadito.

### La diagnosi, che non è «l'AI sbaglia»

Il motore è `inpaintMasked` (`src/lib/inpaint.ts`): ricostruzione **per
diffusione** (Gauss-Seidel), i pixel del bordo invadono il buco. Nessuna rete
neurale — ed è una scelta giusta, perché è gratis, istantanea e non manda niente
fuori dal browser. Su buchi piccoli e sfondi piatti funziona bene, ed è il caso
per cui era stata scritta (gomma magica, tratti di pennello).

Qui il caso è un altro: **il soggetto occupa quasi tutto il fotogramma**. Due
cause, entrambe strutturali:

1. **La diffusione parte dai pixel del soggetto.** L'area mascherata non viene
   svuotata prima: resta seminata con Giove, e il bordo deve «riconquistarla»
   passata dopo passata. Al centro di un buco grande non ci arriva mai.
2. **Le passate sono un numero fisso** (96), non proporzionale al buco. Su
   un'area grande sono troppo poche per costruzione, qualunque immagine sia.

### Le tre strade, in ordine di costo

| | Cosa | Costo | Cosa risolve |
|---|---|---|---|
| **58** | **Svuotare la maschera prima di diffondere** — riempirla col colore medio del bordo invece di lasciarci il soggetto | poche righe | Toglie il fantasma. Da solo basta sugli sfondi uniformi, che è il caso di questa foto |
| **59** | **Diffusione multi-risoluzione** — rimpicciolire, diffondere, ingrandire, rifinire | mezza giornata | Fa attraversare buchi grandi a costo basso: è il modo standard di far propagare una diffusione su distanze lunghe |
| **60** | **MI-GAN onnx in-browser** (MIT), già registrata come V2 dell'inpainting | 2-3 gg | Ricostruisce anche le texture (muri, erba, folla), non solo i fondi lisci |

**1 e 2 insieme risolvono la segnalazione di Marco** e non aggiungono nessuna
dipendenza. La 3 resta la V2, e si innesta dietro la stessa firma.

### Come si verifica che sia risolta

Non «l'immagine sembra meglio». La prova deve **misurare i pixel**: preso un
soggetto su fondo uniforme, dentro l'area che occupava il colore ricostruito
deve stare vicino a quello del bordo, e la **varianza** dentro il buco deve
essere bassa — un fantasma è esattamente una varianza che non dovrebbe esserci.

## ✅ RELEASE 2026.07.29-48 — le anteprime, e una causa sola dietro a quattro guasti

**Quattro segnalazioni diverse, un solo meccanismo.** Anteprime dei livelli
mancanti, «Adatta il riquadro» muto, miniature delle pagine vuote: tutte e tre
LEGGONO I PIXEL, e il browser lo vieta quando sul foglio c'è anche una sola
immagine di un altro dominio senza permesso. Da quel momento fallisce per
tutti gli oggetti, anche quelli che col problema non c'entrano.

· **Livelli**: per un'immagine l'anteprima non ha bisogno di leggere niente —
  l'immagine È l'anteprima. Ora si mostra lei.
· **Adatta il riquadro**: qui i pixel servono davvero, quindi quando il browser
  non può leggere il lavoro passa al **server** (`/api/fit-box`, sharp), che
  rifila il file e lo restituisce come immagine NOSTRA — quindi da lì in poi
  quel livello non sporca più niente.
· **Miniature delle pagine**: indirizzi riscritti prima del disegno, e se la
  lettura fallisce lo stesso si resta senza miniatura invece di far cadere la
  pagina.

**Effetti: le anteprime non c'erano proprio.** Il pannello era un elenco di
nomi, e «kodachrome» o «brownie» non dicono niente a chi non li ha mai visti.
Ora ogni voce mostra la TUA foto con l'effetto applicato, usando i filtri del
browser: approssimato ma istantaneo su 26 voci, e funziona anche sulle immagini
che non ci è permesso leggere.

**Due errori miei, corretti:** il server rifiutava le immagini *dei nostri
utenti* (la lista dei domini consentiti conosceva solo le CDN di foto libere), e
nel giro dal server un segno invertito faceva **spostare** l'immagine invece di
lasciarla ferma.

**E la CI era rossa per un motivo giusto:** sei prove scritte ieri non erano
citate in nessuna suite — esistevano e non le eseguiva nessuno. ~~Finché è rossa,
Vercel non pubblica: le correzioni non arrivavano.~~ ⚠️ **CORRETTO il 29/7
(rel. 49): quest'ultima frase è FALSA**, ed era scritta anche in `CONTINUA.md`.
Misurato: `Vercel=success` sui commit con Quality rosso. **Vercel costruisce a
ogni push, indipendentemente da GitHub Actions** — le correzioni arrivavano. Il
rosso resta grave perché si pubblica senza rete, non perché fermi il deploy.

### Verifica
`npm run check` completo EXIT=0 · unitari 952/952 · `smoke-filter-preview` 3/3 e
`smoke-thumbs-tainted` 2/2, entrambi con **controprova** sul codice vecchio.

---

## ✅ RELEASE 2026.07.29-47 — un megabyte in meno, e i difetti che Marco vedeva ogni giorno

**Fabric caricato dopo l'interfaccia (scelta B).** Misurato: **1 391 328 → 395 300
byte** all'apertura dell'editor (compresso: 424 787 → 135 469). Barra, strumenti
e pannelli compaiono subito; il foglio si riempie quando il motore è pronto.
Il prezzo è dichiarato: per un istante si vede la struttura col foglio vuoto,
e lo scheletro dice che sta aprendo — un foglio muto, a chi ha un progetto
pieno, si legge come «non c'è più niente».

**Le foto si caricano di nuovo.** Non era il limite (476 KB contro 16 MB): era
UploadThing. Ora il caricamento passa dal nostro spazio e i file si servono dal
NOSTRO dominio — l'editor legge le immagini con `crossOrigin`, e un dominio
senza intestazione CORS le fa fallire **in silenzio**: niente sul foglio,
niente nei livelli, nessun errore. Bonus: l'indirizzo dentro i progetti è
nostro, quindi cambiare fornitore non sarà più una migrazione di dati.

**«Specchia» era ritagliato via.** Il menu si apriva davvero, ma la barra aveva
`overflow-x-auto` e tagliava i discendenti: invisibile e non cliccabile. La mia
prova ci passava sopra perché Playwright SCORRE i contenitori — cosa che un
dito non può fare. Ora la prova chiede al browser chi c'è in quel punto.

**La rotazione non è più coperta**, la lingua è giusta **nell'HTML servito**
(Chrome smette di proporre la traduzione), «Importa» accetta anche le foto e le
voci si chiamano SVG/PSD/PDF/JSON.

**Nuove:** «Adatta il riquadro» (dopo «Rimuovi sfondo» il riquadro si stringe
sul soggetto, senza spostarlo di un pixel) e i **formati raggruppati per
social** (voce 2k): Instagram, Facebook, YouTube, X, LinkedIn, Pinterest,
TikTok, WhatsApp.

### Verifica
`smoke-fit-box` 4/4 · `smoke-flip` 7/7 · `test-layers` 12/12 · unitari 944/944.
Tetti abbassati con la misura: raw 420 000, gzip 150 000.

---

## ✅ RELEASE 2026.07.29-46 — il blocco 1b chiuso (Ctrl+K, campagne) e le foto del telefono

**1b — Ctrl+K che ESEGUE.** Una ricerca dice dove si trova il comando; questa lo
fa. Tredici comandi (annulla, testo, elementi, livelli, duplica, elimina,
specchia, PNG/JPG/PDF, campagna). **Zero chiavi di traduzione nuove**: si
riusano quelle dei pulsanti, così il comando si chiama qui come nella barra.
Tutto a caricamento differito — e i 477 byte che restavano sono stati **pagati
estraendo l'importazione SVG/PSD**, non alzando il tetto: 1 394 916 B, più
leggero di prima della funzione nuova.

**1b — campagne multi-formato.** Lo stesso disegno in post, storia, card e A4,
scaricati insieme. La cosa che non può andare storta è il ritorno alla misura di
partenza: sta in un `finally`, e il test lo verifica come controllo principale.

**2d — caricare una foto.** «L'importazione non funziona» non era rotta:
RIFIUTAVA in silenzio. Tre difetti: limite a 4 MB (una foto da telefono ne pesa
3-12), **nessun gestore d'errore** (falliva e non succedeva niente) e limite
nascosto. Ora 16 MB, messaggio col peso reale, controllo prima di spedire.

### Verifica
`smoke-command-palette` 7/7 · `smoke-campaign` 5/5 · `smoke-upload-guard` 4/4 ·
`test-svg-import` 10/10 (l'estrazione non deve rompere chi paga il conto).

---

## ✅ RELEASE 2026.07.29-45 — il telefono, gli export e le prove che mentivano

**2c — trascinare i livelli col dito.** Era committato ieri come «scritto, non
verificato». Verificato oggi col dito vero (eventi touch, non un mouse
travestito): **non funzionava**. Arrivava `pointercancel`, mai `pointerup`.
Causa: mettevo `touch-action: none` DOPO 8px di movimento, ma il browser decide
al primo contatto se il gesto e' suo. Rifatto con una **maniglia** dedicata, che
lo dichiara da subito — il resto della riga resta scorrevole. Prova nuova:
`e2e/smoke-touch-layers.mjs`, 4/4.

**2e — «specchia».** Riprodotto dai pulsanti, non dall'API. Sulle immagini
funzionava; sui **testi il pulsante non c'era** (`!isText`). Non rotto: assente
— che per chi lo cerca e' lo stesso. Ora c'e', piu' i `data-testid` che
mancavano. `e2e/smoke-flip.mjs`, 6/6.

**2g — l'editor dimagrisce e il tetto SCENDE.** Misurato prima di agire: dei
1366 KB iniziali, 676 sono Fabric (non rimandabile) e 87 il dizionario inglese
(non rimandabile: e' anche quello del render sul server, l'HTML dei motori di
ricerca resterebbe vuoto). Spostati gli **export** a caricamento differito:
−3246 byte per tutti. Tetto da 1 399 200 a **1 396 000**, sotto l'obiettivo di
1 398 000 promesso il 28/7.

**2h — due sessioni insieme.** 106 prove avevano `localhost:3000` scritto
dentro: l'indirizzo ora nasce in `e2e/e2e-base.mjs`. Provato per davvero con un
server sulla 3100 mentre un altro occupava la 3000.

**2a — la lingua del documento.** `<html lang>` dice la lingua scelta: Chrome
smette di proporre la traduzione e i lettori di schermo leggono giusto.

**Budget.** Un rosso in CI da 35 byte: NON era mio codice. Misurato togliendo il
mio e ricostruendo — stesso numero al byte. Era una chiave di traduzione, e la
causa vera e' strutturale: `en.ts` viaggia nel caricamento iniziale di ogni
pagina, quindi ogni chiave nuova tassa anche l'editor.

---

## ✅ RELEASE 2026.07.28-44 — le immagini che sparivano (incidente, e cosa ha insegnato)

Segnalazione di Marco: «quando apro qualunque progetto, le immagini inserite
spariscono». Era vero, ed era grave: **perdita di dati permanente**.

### La catena, per intero

1. `isStorageConfigured()` **non pretendeva** `STORAGE_PUBLIC_URL`. Senza,
   `publicUrl()` ripiegava sull'**endpoint API** di R2, che al browser risponde
   401.
2. La bonifica ha caricato le immagini su R2 — riuscendo — e nel progetto ha
   scritto quell'indirizzo. Le immagini rimaste **inline** continuavano a
   vedersi: per questo nel progetto di Marco la montagna c'era e la donna no.
3. All'apertura il caricamento falliva. **Fabric non tiene l'oggetto: lo
   scarta.** Il salvataggio automatico dopo scriveva un disegno che non la
   conteneva più.
4. Da lì il file era sano su R2 e il progetto non sapeva più dove fosse.

**Il punto grave è il passo 3**: un errore *temporaneo* di lettura diventava una
perdita *definitiva*, e causa ed effetto erano separati da giorni. Chi apriva e
non toccava niente non perdeva nulla; chi apriva e spostava un testo distruggeva
la foto senza saperlo.

### Che cosa è stato fatto

| | |
|---|---|
| **La falla** | Un salvataggio che porta via un'immagine **non si fa**: al primo salvataggio dopo l'apertura si confronta il numero di immagini col documento caricato, e se ne mancano ci si ferma |
| **La causa a monte** | `STORAGE_PUBLIC_URL` è **obbligatoria**: senza, lo storage risulta non configurato e le immagini restano nel progetto — pesanti ma visibili |
| **I danni** | **13 progetti riparati, 30 link corretti** con un pulsante che prima conta e poi scrive |
| **Il recupero** | Pannello Admin: elenca le immagini del progetto nel bucket e, quando l'abbinamento è **obbligato**, le ricollega da solo |
| **La pagina Admin** | Era una colonna di dodici sezioni tutte aperte: il pulsante che serviva **c'era** e non si trovava. Ora è un indice, con le cose rare chiuse |

### Tre diagnosi, e due sbagliate

**La prima** — «manca `STORAGE_PUBLIC_URL`» — l'ho scartata perché la montagna
si vedeva. Era giusta: la montagna si vedeva *perché non era mai passata da R2*.

**La seconda** — «il `src` viene azzerato» — ha prodotto una guardia che non
copriva il caso vero, e un conteggio che diceva **zero** mentre una foto
mancava. Lo zero era corretto: era la domanda a essere sbagliata.

**La terza**, quella giusta, l'ha risolta uno screenshot di Marco in dieci
secondi: nei livelli non c'era un riquadro vuoto — non c'era *nessun* livello.

La lezione, la stessa di 1e e 1j: **una misura vale più di un ragionamento**, e
oggi il ragionamento ha sbagliato tre volte su tre.

---

## ✅ RELEASE 2026.07.28-43 — il «+» della testata (voce 2b), come ponte

Prima segnalazione di Marco dal telefono. **Non era rotto**: era un
`<Link href="/dashboard">`, quindi premuto DALLA Dashboard portava dove sei già.

### Perché è un ponte e non la versione finale

Volevo un **menu con i tre percorsi** del Cockpit. Costava ~3KB sul budget
bloccante del pacchetto iniziale dell'editor. Ho pagato tre volte prima di
chiedere: file separato con `next/dynamic` (**peggio** — l'infrastruttura pesa
più di ciò che risparmia), `fetch` grezza al posto della mutazione react-query
(3.087 → 2.899), niente menu e creazione diretta (2.899 → **305**).

A 305 byte mi sono fermato e ho chiesto invece di alzare il tetto da solo.
Marco: «fai B, e intanto A come ponte». Il tetto sale **una volta, con la
scadenza scritta accanto** (voce **2g**): quando il pacchetto sarà dimagrito,
torna a 1.398.000 e qui torna il menu.

### Una diagnosi che avevo dato sbagliata

Avevo scritto che «`/editor` vive dentro `(dashboard)`». **È falso**: sta in
`src/app/editor/[projectId]`. Il costo passa dai **chunk condivisi** — il budget
somma tutti i moduli client del manifesto dell'editor, e il codice della testata
finisce in un pacchetto che l'editor scarica pur non mostrandola mai. Corretto
nei due commenti in cui l'avevo scritto: una spiegazione falsa nel codice è
peggio di nessuna spiegazione.

---

## ✅ RELEASE 2026.07.28-42 — il motore del Controllo qualità (blocco 1b, prima parte)

Il widget esisteva dalla release 36, ma leggeva i **metadati** dei progetti —
nome, misure, anteprima — e per tre voci su cinque diceva onestamente «Non
verificato». Adesso apre il disegno.

| Controllo | Che cosa misura, e con quale soglia |
|---|---|
| **Testo leggibile** | corpo **relativo al foglio** (1,2% dell'altezza) e contrasto WCAG ≥ 4,5 contro **lo sfondo vero** |
| **Colori equilibrati** | tinte distinte: oltre **sei** non è più una tavolozza |
| **Brand applicato** | almeno **un** colore del Brand Kit presente nel disegno |
| **Margini** | elementi che escono o sfiorano il bordo (2%), **esclusi** gli sfondi a pagina piena |
| **Risoluzione** | immagini ingrandite oltre **1,3×** i loro pixel |

### Le tre decisioni che lo rendono credibile

**1 · Ogni verdetto è spiegabile in una frase e riproducibile.** Niente modelli,
niente punteggio estetico: «bello» non è misurabile e chi lo pretende mente. Si
misura solo ciò che ha una soglia oggettiva **e un rimedio evidente**.

**2 · Le soglie sono relative al foglio.** 8pt su un biglietto da visita si
leggono, su un manifesto 1000×1400 sono un capello — e il corpo si conta dopo la
scala, perché un 8pt ingrandito quattro volte si vede benissimo.

**3 · Ciò che non si può giudicare non si giudica.** Un testo appoggiato su una
foto non riceve un numero di contrasto inventato: quel controllo non si esprime.
E un progetto **senza verdetto non è «a posto»**, è non misurato — appiattire le
due cose darebbe una spunta verde a chi non l'ha guadagnata.

### Dove gira, e perché non altrove

Nell'**editor**, dove il canvas è già in memoria. Il disegno pesa; il verdetto
pesa meno di duecento byte. Calcolarlo sul server vorrebbe dire caricare il JSON
di ogni progetto a ogni apertura della Dashboard — il modo esatto in cui il 26/7
la quota Neon è finita. Il verdetto si scrive in `project.qualityJson`
(migrazione **v25**), fuori dallo schema drizzle perché è una colonna su tabella
esistente, e con una rotta dedicata: **il salvataggio del disegno non deve
fallire perché un controllo di qualità non è andato a buon fine.**

### Che cosa resta del blocco 1b

**Campagne multi-formato** e **Ctrl+K che esegue** sono arrivati il 29/7 (release 46).

### Verifica

19 prove unitarie sul motore · 889/889 sull'intera suite unitaria · **32/32**
nel browser, fra cui il caso che conta: **senza verdetti il pannello torna a
dire «Non verificato»** invece di dare per buono ciò che non ha guardato.

---

## ✅ RELEASE 2026.07.28-41 — Analytics per chi crea (blocco 1d)

L'ultima voce del riferimento che non esisteva. La coda diceva «i dati ci sono
già nella telemetria, serve la pagina»: **verificato prima di crederci**, ed è
vero — impressioni in galleria, aperture, riusi e cuori vengono registrati da
mesi. Solo che li guardava soltanto il pannello Admin, cioè Marco, in forma
aggregata su tutto il prodotto. **Chi pubblica non ha mai visto i propri.**

### La domanda a cui risponde

Non «quanto traffico fa Immaginia» — quello resta l'Admin. Qui: **quali dei miei
lavori vengono guardati, riusati e apprezzati, e quali no.**

### Le tre decisioni che la distinguono da un pannello di vanità

**1 · Si mostra anche ciò che non ha funzionato.** I lavori pubblicati che
nessuno ha aperto hanno un riquadro proprio, **sopra** l'elenco, non una nota in
fondo. Un cruscotto che mostra solo le buone notizie è pubblicità del proprio
lavoro, e dopo due visite non lo si apre più. Con una spiegazione, perché il
dato da solo scoraggia: di solito «mai aperto» vuol dire *non trovato*, non
*non piaciuto*.

**2 · «Zero» e «non lo sappiamo» sono schermate diverse.** Se la telemetria non
risponde non si disegna una pagina di zeri: si dichiara che i numeri mancano.
Una fila di zeri, davanti a chi ha pubblicato dieci lavori, si legge come
«nessuno ti guarda» — falso, e la lettura più scoraggiante possibile. È lo
stesso principio delle spunte «Non verificato» del Controllo qualità.

**3 · Si dice subito che i progetti privati non hanno numeri.** Non è un limite
da nascondere: è la definizione del dato. Chi non lo sa conclude che i suoi
progetti non funzionano, quando semplicemente non sono pubblicati.

### Due dettagli che sembrano piccoli

Il **tasso di apertura senza impressioni non è 0%**, è «nessuno l'ha ancora
visto passare»: *non farsi trovare* e *non farsi scegliere* sono due problemi
con due rimedi diversi, e uno 0% li confonderebbe.

Nell'elenco i design **senza un solo evento compaiono lo stesso** (`LEFT JOIN`
voluto): «pubblicato e mai aperto» è l'informazione che serve di più, e una
`JOIN` normale l'avrebbe fatta sparire proprio nei casi che contano.

### Egress

Nessuna riga grezza esce dal database: solo conteggi aggregati e venti righe con
quattro colonne leggere. `public_design` ha una colonna `json` col disegno
intero — portarsela dietro per mostrare cinque numeri è **esattamente** il modo
in cui il 26/7 la quota Neon è finita.

### Verifica

10 prove unitarie · **14/14** nel browser, fra cui: il riquadro «mai aperti» sta
davvero **sopra** l'elenco (misurato in pixel), «non disponibile» non disegna
zeri, e senza impressioni il tasso non è 0%.

---

## ✅ RELEASE 2026.07.28-40 — Brand Kit (blocco 1c)

Marco aveva chiesto questa voce di menu **tre volte**. Le prime due ho risposto
di no e l'ho lasciata spenta con «PRESTO», perché una voce che porta a una
pagina vuota insegna a diffidare di tutto il menu. Questa release è il «dietro».

| | Che cosa c'è |
|---|---|
| **Dove si tiene** | Tabella `brand_kit` (migrazione **v24**). Era una riga per persona; dal 30/7 (**v26**) la chiave primaria è `id`, `userId` è un campo di ricerca e `attivo` dice quale kit vince. La previsione era giusta: **è stata una migrazione, non una riscrittura** |
| **Che cosa contiene** | Nome, logo, fino a **otto** colori, carattere dei titoli e del testo, contatti (email, telefono, sito) |
| **Dove si rilegge** | **Nel selettore colore dell'editor**, sopra i colori del progetto |
| **Che cosa NON è** | Un sistema di identità visiva con regole, varianti e approvazioni. Quello serve a chi ha un ufficio marketing; qui c'è una persona che rifà lo stesso volantino ogni mese |

### La decisione che regge tutto

**I colori vengono per primi**, prima del nome e prima del logo. Non è ordine
estetico: «che rosso avevo usato?» è la domanda che fa perdere dieci minuti a
ogni volantino, ed è l'unica ragione per cui questa pagina esiste. Il resto è
comodo; i colori sono il motivo.

E per la stessa ragione **il kit finisce nel selettore dell'editor**: una pagina
che raccoglie dati e non li restituisce dove servono è un modulo, non uno
strumento. La fila «Il tuo brand» sta **sopra** quella dei colori del progetto —
i colori del progetto dicono «che cosa ho usato qui», quelli del brand «che cosa
devo usare», e aprendo il selettore la seconda domanda viene prima.

### Le regole sui colori, e perché

· **Massimo otto**: una fila di venti non è una tavolozza, è la cronologia dei
tentativi · **normalizzati** a `#rrggbb` (si accetta `#FFF`, `rgb(...)`, con o
senza cancelletto: è ciò che una persona incolla davvero) · **niente doppioni**,
perché due pallini identici affiancati sembrano un errore di disegno e chi li
vede prova a capire una differenza che non c'è.

### Che cosa NON si chiude con questo

La spunta **«Brand applicato»** del Controllo qualità resta «Non verificato», e
il motivo è **cambiato**: prima mancava il termine di paragone, adesso manca chi
guarda il disegno. «Brand applicato» non chiede se il kit esiste — chiede se il
foglio lo rispetta, e per saperlo serve il motore del blocco 2. Metterci una
spunta adesso vorrebbe dire dire «il tuo brand è applicato» a chi ha appena
riempito un modulo.

### Verifica

12 prove unitarie sulla logica dei colori · **17/17** nel browser
(`e2e/test-brand-kit.mjs`), fra cui quella che conta: i colori salvati compaiono
nel selettore dell'editor e **premendoli il colore cambia davvero**.

---

## ✅ RELEASE 2026.07.28-39 — due gate che mentivano, e un difetto vero sotto

I punti **1i** e **1j** erano scritti come «suite instabili». Uno dei due non lo
era affatto.

### 1i — non era instabilità: l'audit guardava un'altra pagina

`test:e2e:a11y` dichiarava di controllare `/support`. Ma `/support` sta dentro
`(dashboard)` e chiama `protectServer()`: **da ospite rimanda al login**. La
suite stampava «PASS · /support» senza aver mai visto `/support` — misurava la
schermata d'accesso. E siccome il rimando a volte portava con sé `?error=` e a
volte no, la stessa build dava esiti diversi. I «tre risultati» erano questo.

È lo stesso difetto del gate SEO che leggeva la sitemap invece delle rotte
(27/7): **un controllo vede solo dove lo si punta**. Due volte in due giorni.

**E sotto c'era un difetto reale.** Il riquadro d'errore dell'autenticazione ha
contrasto **4,32** contro i 4,5 di WCAG AA — misurato dal browser, `#c81e5f` su
`#f7dde7` — ed era ripetuto in **cinque** schermate. È l'unico testo che si legge
proprio quando si è bloccati fuori: chi ha vista ridotta o lo schermo al sole è
esattamente chi in quel momento non deve faticare. Ora c'è **un** componente
(`AuthError`), luminosità 45% → 41%, contrasto **5,02**. Non 44%, che darebbe
esattamente 4,50: margine zero significa tornare sotto al primo ritocco del
colore senza che nessuno lo veda. Aggiunto anche `role="alert"`, che mancava: il
messaggio compare dopo l'invio, quindi un lettore di schermo non lo annunciava.

La suite ora **fallisce se una pagina rimanda altrove**, e distingue i due casi:
`/` → `/en_us` è voluto (riconoscimento della lingua) e viene dichiarato col
nome della pagina di arrivo; `/support` era un errore. Trattarli uguali avrebbe
prodotto un rosso permanente, cioè un altro gate che nessuno legge.
Cinque corse di fila: **5/5 verdi, deterministiche**.

### 1j — misurato, e l'ipotesi ovvia era sbagliata

`test-dashboard-organization` era caduta **una** volta in parallelo e aveva
fatto 21/21 al ritentativo seriale. L'ipotesi era la contesa di CPU. Misurata:
con otto browser in parallelo sulla stessa build, **64 reload di fila, zero
fallimenti** — mediana 310ms, massimo 455ms. Da sola: 98ms.

Con un'occorrenza sola e nessuna riproduzione, alzare il timeout sarebbe stato
un cerotto su una diagnosi che non ho, e un timeout più alto non risolve un
blocco: lo fa aspettare di più. Quello che ho fatto è rendere **leggibile la
prossima occorrenza**: il caricamento si ritenta una volta e, se il primo giro
cade, il registro stampa indirizzo, presenza della radice, stato di idratazione
ed errori di console. La riga «RESET LENTO» resta anche quando il secondo giro
riesce, quindi non sparisce in silenzio.

---

## ✅ RELEASE 2026.07.28-38 — la sezione template, guardata per la prima volta

Il punto **1f** della coda diceva: «la sezione template non è mai stata
verificata con gli occhi». Il motivo era strutturale — `dev/dashboard-preview`
**non la montava**, e quella pagina è la superficie su cui girano nove suite e
si fanno gli screenshot. Montata e guardata, sono usciti tre difetti veri.

| | Che cosa succedeva | Perché contava |
|---|---|---|
| **61** | **Un solo template senza miniatura faceva sparire l'INTERA sezione.** `thumbnailUrl \|\| ""` finiva in `next/image`; il browser tratta `src=""` come «ricarica la pagina», React fallisce l'idratazione di quel sottoalbero e non resta nulla: né titolo, né card, né «Vedi tutti» | La miniatura si genera al salvataggio: **ogni template appena pubblicato** ne era privo. In silenzio, senza errori a schermo |
| **62** | **Le anteprime venivano tagliate ai fianchi.** Il riquadro aveva `aspectRatio: w/h` e insieme `h-full`, e `h-full` vince: in griglia tutte le card si allungano quanto la più alta, quindi ogni formato prendeva la forma della storia 9:16 — misurato, 191×342 anche per le miniature 1080×1080 e 1920×1080 | È lo stesso difetto per cui «-50%» si leggeva «50%» sulle card progetto, chiuso con la stessa regola: riquadro 4:5, i verticali riempiono, gli altri si vedono interi |
| **63** | **«Parti da un template» compariva due volte nella stessa schermata**: pulsante nella scheda «Crea» e titolo della sezione, in tutte e trentadue le lingue | Due cose diverse con lo stesso nome insegnano che il nome non vuol dire niente. Ora le sezioni si chiamano come le voci di menu (nomi), i pulsanti dicono cosa fanno |

**E un quarto, che riguarda la fiducia nell'anteprima**: `dev/dashboard-preview`
riproduceva ancora la struttura **vecchia** — testata dentro la colonna del
contenuto, barra laterale sopra — cioè esattamente quella che il 27/7 aveva
prodotto il «logo duplicato» e che in produzione era già corretta. Verificare lì
dentro voleva dire verificare il passato. Ora la struttura è quella del layout
vero.

Dieci verifiche nuove in `e2e/test-cockpit.mjs` (29/29), la prima delle quali è
il template senza miniatura.

---

## ✅ RELEASE 2026.07.27-37 — la Dashboard allineata al mockup, e i tre punti che restano fuori

Terzo giro sul riferimento desktop. Marco ha indicato due segnali — logo
duplicato, icone dei formati non colorate — dicendo che erano **sintomi di una
mancata replica della composizione**, non due difetti da correggere. Aveva
ragione: sono ripartito dal confronto sezione per sezione.

### 1 · Il logo era duplicato perché la struttura era sbagliata

Non c'erano due loghi per distrazione. La testata stava **dentro** la colonna
del contenuto, quindi cominciava dopo la barra laterale: il simbolo finiva a
224px dal bordo, e nell'angolo in alto a sinistra restava l'interruttore della
barra. Due marchi a due centimetri l'uno dall'altro.

Ora la testata attraversa tutta la larghezza e la barra comincia sotto —
com'è nel riferimento. Non è allineamento: è ciò che fa leggere il logo come
identità del prodotto invece che come intestazione di una colonna.
L'interruttore è sceso in fondo, sotto Impostazioni.

Tolto anche «Buonasera, Marco»: ripeteva col doppio del peso il titolo dentro
la card viola, che ora porta il testo esatto del mockup — **«Continua da dove
avevi lasciato»**.

### 2 · Sette icone grigie non si distinguono: si contano

Ogni formato ha la sua tinta, quella del riferimento: rosa Instagram per il
post social, viola per la storia, arancione presentazione, turchese A4, verde
locandina, viola-blu copertina, rosa video. E i tre percorsi lilla, pesca, blu.

Non è decorazione: il rosa di Instagram fa trovare il post social **senza
leggere**. È la differenza fra riconoscere e cercare.

### 3 · Il resto della composizione

Sidebar 196px con tutte le voci del riferimento · header con logo 28px,
ricerca 420×42, «Crea» 42px, icone 40×40 · **cinque colonne** di progetti ·
«Da completare» a tre schede · Quest come card strutturata · Controllo qualità
con le **cinque etichette del mockup**, agganciate ai controlli veri.

Studio Video e Bacheca sono scesi in un gruppo secondario invece di sparire:
«non alterare l'impianto principale» non voleva dire cancellare due sezioni
del prodotto.

### 4 · Quattro difetti miei, trovati guardando e misurando

**a) `object-fit: cover` tagliava le anteprime.** Un 1920×1080 dentro un
riquadro 4:5 perdeva metà del disegno, e un post con «-50%» grande mostrava
«50%». Un'anteprima che mente su cosa contiene è peggio di una con un bordo.
Adesso riempiono solo i verticali veri; gli altri si vedono interi.

**b) A cinque colonne la barra rapida non entrava più nella card.** Le card
scendono a 223px e i cinque pulsanti non ci stavano: il menu `•••` finiva
fuori dal riquadro e **non si poteva premere**. Il badge delle pagine è salito
in alto a destra. È il terzo giro sullo stesso angolo — prima era la barra a
coprire il badge, e l'anteprima multipagina non si caricava.

**c) Il sollevamento di 1px all'hover** spostava i pulsanti sotto il cursore e
il clic non si stabilizzava mai. Tolto; l'ombra resta.

**d) Due etichette della barra** si troncavano a 196px.

### 5 · Una decisione di prodotto ribaltata su richiesta

«Progetti non completati» compare **anche quando è tutto sano**. L'avevo
scritta, bocciata dai test e tolta: scattava su ogni progetto privato, cioè
sulla maggioranza, e il principio scritto in `project-health.ts` è che il
pannello **taccia** quando non ha niente da dire — altrimenti in una settimana
diventa rumore e non lo guarda più nessuno.

Marco l'ha chiesta due volte, esplicitamente: «non nascondere la card».
È una sua decisione di prodotto e vale più della mia obiezione, quindi c'è —
con la finestra stretta a **sette giorni** per contenere il rumore, e i tre
test che affermavano il contrario aggiornati citando la sua frase.

### Verifica

`tsc` pulito · eslint pulito · unit **772/772** · `npm run staging` verde su
**nove** suite · coerenza roadmap **75/75** · 0 vulnerabilità · budget
rispettati · GitHub Quality verde · a 1440/1600/1920: **un solo logo**, nessun
saluto, 5 colonne, 3 schede, nessun overflow, minimo 11px.

### Quello che NON è allineato — e perché

Sta tutto in coda, ai blocchi **1e-1h**. In sintesi: l'altezza della hero, il
diff pixel automatico, la sezione template mai verificata con gli occhi, e le
tre spunte del Controllo qualità che nel mockup sono verdi e da noi dicono
«Non verificato».

Quest'ultima è l'unico punto in cui **ho scelto di non replicare il
riferimento**: mettere una spunta verde accanto a «Colori equilibrati» senza
aver guardato un solo colore è una bugia che chi la legge non ha modo di
smascherare, e che gli farebbe pubblicare un lavoro fidandosi di un controllo
mai fatto. Il motivo è scritto dentro `quality-score.ts`, non solo qui.

## ✅ RELEASE 2026.07.27-36 — la Dashboard desktop riallineata al riferimento

Marco ha mandato tre immagini — lo stato online, il riferimento desktop
approvato, il confronto fra i due — con una richiesta netta: *«non devi
limitarti a prendere ispirazione dal riferimento»*. Fasi 1-4 del suo piano.

### 1 · La testata non esisteva

Su desktop la vecchia `navbar` era una striscia trasparente con tre icone
spinte a destra e **nessun logo** (`lg:hidden`). Il risultato è che la Dashboard
non sembrava un'applicazione: sembrava una pagina lunga con dei comandi sparsi
dentro il contenuto.

Ora: logo, **ricerca universale da 480px con `Ctrl + K`**, pulsante «Crea»,
notifiche, aiuto, avatar. 72px, appiccicata in alto.

La ricerca è salita dal Cockpit alla testata. Sposta un problema di dati — la
testata vive nel `layout`, il filtro dei progetti nella pagina, due alberi
diversi — risolto con un **contesto minimo** (`dashboard-search.tsx`). Le
alternative sono scartate per iscritto lì: lo stato nella pagina è impossibile,
il parametro nella URL scriverebbe nella cronologia a ogni tasto premuto.

E `Ctrl + K` è **scritto dentro la casella**: una scorciatoia che non si vede
non esiste.

### 2 · Sidebar, e due voci che ho rifiutato di mettere

Aperta di default a 224px con le parole accanto alle icone, stato attivo lilla,
voci Template / AI Studio / Community, box promozionale in fondo.

Il riferimento elenca anche **Brand Kit** e **Analytics**. **Non le ho messe:
non esistono.** Nessuna pagina, nessun codice, nessuna traduzione — è la stessa
assenza che il 27/7 avevo trovato dichiarata per errore come «fatta»
nell'analisi della concorrenza. Una voce di menu che porta a una pagina che non
c'è, la prima volta sembra un guasto e la seconda insegna a diffidare del menu
intero.

### 3 · Misure

Larghezza **1280 → 1440** (`max-w-screen-xl` fermava tutto a 1280, e su un
monitor largo la Dashboard era una colonna stretta sospesa al centro) · hero
**45/55** · griglia progetti a **4 colonne**, 5 oltre i 1800px · template da 4 a
**6** per riga · spazio fra sezioni a 40px.

«Da completare» da barra ambra a **tre schede** con icona, titolo e azione: la
striscia gialla si leggeva come un avviso di sistema, cioè quel genere di cosa
che si impara a saltare con gli occhi.

### 4 · Controllo qualità — e la decisione che conta

Widget nuovo: anello col punteggio e checklist. Il punteggio è **derivato da
dati reali** (`features/dashboard/quality-score.ts`): anteprime presenti, nomi
veri, formati riconosciuti, versione verticale sui pubblicati.

**«Brand applicato» resta dichiarato non misurabile invece di essere verde.**
Un motore di qualità vero legge il contenuto del disegno — dove sta il testo,
che contrasto ha, che risoluzione hanno le immagini — e quel motore non c'è: la
Dashboard ha in mano solo i metadati. Un verde accanto a «Brand applicato»
calcolato senza guardare un solo logo non è ottimismo, è una bugia che chi
guarda non ha modo di smascherare, e che gli farebbe pubblicare un lavoro
fidandosi di un controllo mai fatto.

Le voci non misurabili **non diluiscono il punteggio**: quattro controlli su
quattro puliti fanno 100, non 80 perché il quinto non si è potuto fare.

### 5 · Cinque difetti miei, trovati verificando

**a) La ricerca navigava al focus.** Bastava un clic — o un `Tab` di passaggio —
per essere portati via dalla pagina che si stava guardando. Poi l'ho legata alla
digitazione, e la prima lettera cambiava pagina mandando le successive nel
vuoto. Ora è **Invio**, l'unico gesto che significa «portami lì».

**b) Sotto i 1024px la ricerca spariva del tutto.** Con `lg:block` restava solo
su desktop — ed era l'unica casella rimasta dopo averla tolta dal Cockpit,
quindi su telefono e tablet non si poteva più cercare niente. L'ha trovato
`test-mobile-recovery` a 320px, non un utente. Ora è **un solo** campo che va a
capo: due campi con lo stesso `data-testid` avrebbero risolto la grafica e rotto
i test.

**c) Duecento pixel di gradiente vuoto.** I tre percorsi impilati allungavano la
scheda di destra, e siccome le due colonne avevano la stessa altezza il viola a
sinistra si stirava. Affiancati — che è anche ciò che chiedeva il riferimento —
finiscono insieme.

**d) La barra rapida copriva il badge «8 pagine».** Sta a `bottom-2 right-2` e
apre l'anteprima a scorrimento al passaggio del mouse: coperta, l'anteprima
delle otto pagine non si caricava mai. Nessun errore, il badge si vedeva ancora
sotto il vetro smerigliato. È la stessa famiglia del difetto corretto poche ore
prima nell'altro verso.

**e) Il gradiente di Quest non era stato committato.** Avevo elencato i file uno
per uno per non inglobare il lavoro della sessione parallela, e in quell'elenco
`quest-panel.tsx` mancava: **lo screenshot che ho mostrato non descriveva quello
che avevo consegnato**. Committare a percorsi espliciti evita di rubare il
lavoro di altri e, se l'elenco è incompleto, lascia indietro il proprio.

### Tre test aggiornati, e perché non è un aggiustamento

«+ Crea» si verifica ora in **testata** — e che **non** sia duplicato in
sidebar. La barra parte **aperta**. E l'hover punta alla **miniatura** invece
che al centro della card: con le anteprime più grandi il centro geometrico cade
fra titolo e metadati, quindi il test aspettava trenta secondi una cosa che
nessuno aveva chiesto. Il prodotto era sano — verificato a mano.

### Verifica

`tsc` pulito · eslint pulito · build ok · a 1440px: **cockpit 19/19**,
**card-actions 21/21**, **dashboard-pages 15/15**, **dashboard-organization
21/21**, format-search verde, **quest-v2 14/14** · header 72px, sidebar 224px,
ricerca 480px, 4 colonne, **nessun overflow orizzontale**.

### Cosa NON è allineato, e va detto

La toolbar dei progetti è ancora su **due righe** (Attivi/Archiviati/Cestino più
la riga delle cartelle); il riferimento ne vuole una sola con Tutti · Recenti ·
Preferiti · Condivisi · Pubblicati. E mancano le **sezioni** dell'elenco
(«Continua a lavorare», «Condivisi con te»), «Scelti per te» e «Per il tuo
brand» — le ultime due aspettano il Brand Kit, che non esiste.

Il criterio di accettazione di Marco è «stesso impianto, stessa gerarchia,
proporzioni molto simili». Impianto, gerarchia e proporzioni ci sono; la toolbar
e le sezioni no. Restano in coda scritte così invece di essere date per chiuse.

## ✅ RELEASE 2026.07.27-35 — penna, mockup, animazioni: gli ultimi tre pezzi grossi

Marco: «Allora seguiamo il tuo consiglio. Risolvi tutto e completali.»

Tre voci fra le più care della roadmap, più il test orfano che era rimasto in
sospeso — e che è stato il primo a ripagare.

### 1 · Il test che nessuno eseguiva ha trovato un difetto vero

`e2e/test-social.mjs` non era referenziato né in `package.json` né nei workflow:
fermo al 20 luglio, cercava `/esplora` (rinominata `/gallery`) e uno stato vuoto
che aveva cambiato nome. Riparato e **rimesso in CI**, la prima cosa che ha fatto
è stata trovare questo:

> **Sulle schede multipagina le azioni non si potevano premere.** Su un deck,
> passando il mouse compare l'anteprima a scorrimento delle pagine, a `z-20`. La
> barra rapida e la stella non avevano nessun z-index. Il puntatore finiva
> **sempre** sulla miniatura: i pulsanti si vedevano, erano illuminati, e non
> rispondevano. Nessun errore in console, niente in rete.

È la stessa trappola del livello di ritocco sopra la foto (26/7), qui in DOM.
Invece di forzare il clic — che avrebbe nascosto il difetto e fatto passare il
test su un pulsante impossibile da premere — si è chiesto al browser **chi riceve
davvero il puntatore** in quel punto. Quella domanda è diventata una verifica.

### 2 · Penna Bézier (A4) — l'ultima cosa per cui si usciva da Immaginia

Clic fa un angolo, clic e trascina fa una curva con le maniglie speculari. Si
chiude tornando sul primo punto, disegnato **quadrato** perché è l'unico su cui
bisogna saper mirare.

Due punti d'angolo danno `L` e non una cubica degenere: la stessa retta, ma con
un terzo dei numeri — e quella stringa finisce nel JSON del progetto, nel
database e in ogni salvataggio.

**La trappola di `buildEditor` pagata una quarta volta**, e stavolta l'ha presa
la prova. Il motore della penna è a caricamento differito per rispettare il
budget, e il ponte che lo carica teneva lo stato in una chiusura: appena si
salvava, il ponte rinasceva vuoto e il pannello si congelava a «0 punti» mentre
l'utente disegnava. `e2e/smoke-pen.mjs` l'ha trovato in venti secondi. È
esattamente il motivo per cui quella disciplina esiste.

L'estrazione ha tolto più di quanto la penna aggiungesse, quindi **il tetto
scende** a 1 398 000 B: è l'altra metà della stessa regola.

### 3 · Mockup di prodotto (B4) — il problema della licenza tolto di mezzo

Il costo indicato era «reperire mockup con licenza libera», e quello era il
problema vero: le fotografie che si trovano in giro sono quasi tutte sotto
licenze che vietano la ridistribuzione.

Quindi i mockup **li disegniamo noi**, in vettoriale. Pesa meno di qualunque
JPEG, resta nitido a ogni ingrandimento, e il problema sparisce invece di essere
amministrato. Cinque prodotti: maglietta, confezione, schermo, borsa, quadro.

L'area di stampa è un **parallelogramma**, dichiarato con tre angoli e non
quattro: su un parallelogramma l'affine è esatta, su un quadrilatero generico
servirebbe una prospettiva vera e approssimarla darebbe un'immagine storta.
Chiedere quattro angoli permetterebbe di scriverne uno che parallelogramma non è.

### 4 · Animazioni ed export (A1 + C) — e la decisione sul codificatore

Non «una dissolvenza»: un modello temporale sul documento. Otto entrate/uscite,
quattro movimenti continui, ritardo per elemento, durata per pagina.

**La decisione che la roadmap chiedeva di prendere insieme e non dopo: nessuno
dei due.** ffmpeg.wasm vorrebbe dire centinaia di PNG dati a un codificatore
software — lento proprio nel formato più richiesto, cioè quello che il punto C
diceva di evitare. WebCodecs è la direzione giusta ma produce pacchetti, non un
file: servirebbe un multiplatore MP4 in più. Oggi si usa **`MediaRecorder` sul
flusso del canvas**: dentro al browser, zero dipendenze nuove, stessa
accelerazione hardware, e il costo è il tempo del filmato.

Il modello è già pronto per il passaggio: i fotogrammi si chiedono a un
**istante** e non a un indice, quindi cambiare codificatore non toccherà né il
documento né le animazioni salvate.

### Quello che NON è stato consegnato, detto qui e non nascosto

- **La GIF.** Vuole un codificatore LZW e la riduzione a 256 colori con
  dithering: consegnarla a metà darebbe file che certi programmi aprono e altri
  no. Resta in coda.
- **La registrazione non è verificata automaticamente.** Manda in crash il guscio
  senza interfaccia con cui girano le prove — prima con H.264, poi anche in WebM,
  perché lì la scheda grafica è emulata via software. Su un browser vero
  funziona; in CI non è provabile, e una prova che fa cadere il browser è peggio
  di non averla. La prova verifica tutto il resto e **lo dichiara nel file**.

## ✅ RELEASE 2026.07.27-34 — le rifiniture del timbro, e due verdi che mentivano

Marco: «Rifiniture del timbro: scorciatoie `[` e `]`, gomma sul livello di
ritocco, pressione della penna grafica.»

### 1 · `[` e `]` — la misura si cambia senza staccarsi dal foglio

Sono le scorciatoie di Photoshop, GIMP, Krita e Procreate: chi ritocca le ha
nelle dita. Inventarne altre due avrebbe significato chiedere a quelle persone
di **disimparare** qualcosa.

Il passo non è fisso, ed è la parte che conta: due pixel su un pennello da 6
sono un terzo della sua misura, gli stessi due su un pennello da 120 sono
impercettibili e per raddoppiarlo servirebbero sessanta pressioni. Il passo è
**un ottavo della misura corrente**: controllo fine dove serve, corsa veloce
dove serve.

Dentro un campo di testo le parentesi quadre si scrivono e basta — altrimenti
rinominare un progetto sarebbe diventato impossibile.

### 2 · La gomma, e la promessa che non si poteva rompere

Non è un attrezzo nuovo: è **lo stesso pennello che invece di aggiungere
toglie**, e toglie **solo dal livello di ritocco**. La foto sotto resta intatta.
Una gomma che avesse intaccato l'originale sarebbe stata la contraddizione
peggiore possibile del ritocco non distruttivo.

Un dettaglio che non si vede e senza il quale non funziona: cancellando, il
canvas di lettura torna a mostrare la foto originale in quel punto. Senza,
la passata successiva avrebbe ripescato i pixel appena cancellati.

E la gomma **non pretende una sorgente**: chiedere di sceglierne una per
cancellare non avrebbe avuto senso.

### 3 · La pressione della penna, e il caso che rovinava tutto

Con una penna grafica l'intensità segue la mano. Ma **il mouse riporta pressione
0,5 fissa** e certi browser riportano 0: presa alla lettera, un mouse avrebbe
dipinto per sempre a metà intensità — o a zero, cioè non avrebbe dipinto. Il
difetto sarebbe stato «il timbro è diventato debole», senza nessun indizio.

Solo `pointerType: "pen"` con una pressione diversa dai valori fissi è una penna
che sta davvero misurando. Chi non ne ha una non deve accorgersi che questa
funzione esiste.

Quindici prove nuove sulle regole pure, timbro **17/17** in browser.

### 4 · Il ramo principale rosso, due volte, e nessuna delle due per il codice

**Un selettore agganciato a una parola tradotta.** Il menu delle schede aveva
`aria-label="menu"` — inglese fisso su trentadue lingue — e una sessione
parallela l'ha giustamente tradotto. Quattro file di prova cercavano quel testo:
tradurre una parola li ha rotti **senza dare nessun errore**, solo un
`TimeoutError` in CI un'ora dopo. Il rimedio non è rimettere l'inglese: il
pulsante ha ora `data-testid="card-menu"`. Un identificatore di prova non è
contenuto — non si traduce, e chi lo tocca sa di toccare un contratto.

**Un `git add -A` con due sessioni sullo stesso clone.** Ha spinto la release
`-33` a metà: quattro documenti aggiornati, cinque fermi. Il gate di coerenza ha
fatto esattamente il suo mestiere — 52/61 e ramo rosso. Da adesso: `git add` con
i percorsi espliciti, mai `-A`, finché c'è più di una sessione.

### 5 · La verifica anti-SSRF passava senza verificare niente

La più importante del file, e mentiva. Il proxy immagini risponde 403 per due
motivi diversi — `bad-signature` e `host-not-allowed` — e il test guardava solo
il **numero**. Con i segreti disallineati, `example.com` veniva respinto per la
firma: la richiesta non arrivava mai al controllo dell'host, ma il test scriveva
OK. **Se qualcuno avesse cancellato la whitelist, sarebbe rimasto verde.**

Una verifica che passa per il motivo sbagliato è peggio di una che non c'è: una
che manca si vede, una che mente no. Ora ogni controllo pretende il codice
d'errore giusto. Provato sul serio — server avviato con un segreto noto,
**26/26**, con `host-not-allowed` verificato davvero.

## ✅ RELEASE 2026.07.27-33 — Cockpit 3, il seguito: le azioni escono dal menu

L'intervento 3 era chiuso «sette su nove» nella `-30`: filtri in due menu,
anteprime più grandi, barra laterale apribile. Restava la parte che Marco aveva
scritto per prima, e che era anche la più concreta:

> «Al passaggio del mouse comparirebbe una barra rapida: Modifica · Anteprima ·
> Duplica · Ridimensiona · Condividi · ••• […] **Le azioni importanti non
> emergono.**»

### 1 · Una barra di sei azioni al posto di un pulsante solo

Al passaggio del mouse compariva **un solo pulsante**, il `•••`. Duplicare,
rinominare, archiviare, pubblicare: tutto dietro due clic e la lettura di un
menu. Un'azione che si fa dieci volte al giorno dietro un menu è un'azione che
si smette di fare.

Adesso la barra ha Modifica, Ridimensiona, Duplica, Condividi e il `•••`, che
resta ed è l'ultimo posto dove si guarda.

**«Ridimensiona» non è costato una riga di logica nuova**: riusa
`?strumento=settings`, il deep-link scritto nella `-25` per le pagine-strumento.
Un lavoro di due giorni fa che paga qui da solo — e il test lega le due cose,
perché se quel parametro cambiasse nome il pulsante aprirebbe l'editor senza
pannello, **senza dare errore**.

**«Anteprima» compare solo sui progetti pubblici.** La pagina `/d/<id>` esiste
soltanto per i pubblicati: mostrarla sempre vorrebbe dire mandare metà delle
volte su una pagina che non c'è.

**«Condividi» fa due cose diverse e lo dice**: copia il link se il progetto è
già pubblico, lo pubblica se non lo è. Un pulsante che pubblica senza dirlo
sarebbe un tranello.

### 2 · Il difetto che nessuno dei controlli avrebbe visto

Alla prima scrittura la barra era posizionata dentro la card intera invece che
dentro l'anteprima: compariva **sopra il titolo e i metadati** — cioè copriva
esattamente le informazioni che servono per decidere su quale progetto agire.

`tsc` pulito, eslint pulito, e il test verde: «esiste», «è visibile», «si
clicca» erano tutti veri. L'ho trovato **misurando** i rettangoli, non
guardando: la barra finiva a 677px, i metadati cominciavano a 649. Adesso la
misura è dentro il test — barra fino a 581, metadati da 649 — e un ritorno
indietro diventa rosso invece che silenzioso.

### 3 · Lo stato del lavoro sulla card, e uno che non ho inventato

Marco chiedeva «Bozza, Pubblico, Programmato, Template». Ne mostro **tre**:
**«Programmato» non esiste come funzione** — la pubblicazione programmata non
c'è — e un badge che non può mai comparire è peggio di un badge mancante.

«Pubblico» e «Template» c'erano già; mancava **«Bozza»**, che è lo stato della
maggior parte dei progetti. Senza, la card non diceva mai in che stato fosse il
lavoro: diceva solo quando era eccezionale.

### 4 · «+ Crea» sempre visibile, e un `aria-label` inglese su 32 lingue

Da Bacheca, Reputazione, Studio Video o Supporto si poteva cominciare un
progetto nuovo solo tornando prima alla schermata iniziale: l'azione per cui il
prodotto esiste era l'unica che chiedeva un passaggio in mezzo.

Nel farlo è saltato fuori che il `•••` aveva `aria-label="menu"` **scritto in
inglese e fisso**: su trentadue lingue uno screen reader diceva «menu», e «menu»
da solo non dice menu di che cosa. Ora è tradotto.

### 5 · La suite di accessibilità è ballerina, e va detto

Durante la verifica `test:e2e:a11y` è fallita. **Stesso codice, stesso build,
tre esecuzioni: `/support`, poi otto pagine su mobile, poi zero.** Non è una
regressione di questa release — le pagine coinvolte (`/privacy`, `/termini`,
`/sign-in`, `/attestato`) non montano una riga di Dashboard — è la prova che
quel gate non è deterministico.

Un gate che dice cose diverse a ogni giro è peggio di un gate assente: la prima
volta lo si indaga, la seconda lo si rilancia, la terza si smette di leggerlo.
Sta in coda come lavoro suo, non nascosto dentro questa release.

Una cosa vera l'ha però trovata, ed è misurata: nel riquadro d'errore
dell'accesso il testo `text-destructive` su `bg-destructive/15` ha un contrasto
di **4,32** contro i **4,5** richiesti. Chi sbaglia la password legge il perché
in un rosso troppo chiaro. **Non l'ho corretto**: si sistema portando
`--destructive` da `45%` a `40%` di luminosità (contrasto 5,22, stessa tinta),
ma è un colore del marchio e la decisione è di Marco, non mia.

### Verifica

`tsc` pulito · eslint pulito · unit **+4** in `tests/card-quick-actions.test.ts`
· **barra rapida 20/20 in browser** (`e2e/test-card-actions.mjs`, in CI e in
staging) · dashboard multipagina 15/15 e organizzazione 21/21 col flusso nuovo ·
coerenza roadmap · budget rispettati.

### Cosa resta dell'intervento 3

Le **sezioni** dell'elenco («Continua a lavorare», «Condivisi con te»,
«Pubblicati» come raggruppamenti, non come filtri) e la **riga principale**
Tutti · Recenti · Preferiti · Condivisi · Pubblicati. Sono l'unica parte del
punto 3 ancora aperta, e restano in coda scritte così invece di essere
dichiarate chiuse.

## ✅ RELEASE 2026.07.27-32 — la verifica trova due cose, e la seconda è grossa

Marco ha chiesto di verificare il lavoro. Rieseguire i verdi non è una verifica:
quello che serviva era cercare **ciò che è rotto senza dirlo**. Ha trovato due
cose.

### 1 · Quattro funzioni su cinque non avevano nessuna prova in browser

Di quanto consegnato ieri e oggi, solo le **maschere pronte** avevano una prova
che fossero raggiungibili e funzionanti. Ricolorazione, statistiche, blocchi e
«i miei blocchi» avevano `tsc` pulito, unitari verdi, budget rispettati — e
nessuno che avesse mai verificato **che premendo il pulsante succedesse
qualcosa**.

È la classe di difetto che sul timbro clone è costata **tre consegne**.

`e2e/smoke-editor-additions.mjs`, nove verifiche. Non che la funzione esista:
che **faccia**. Il numero di oggetti sul foglio prima e dopo, la percentuale
scelta che finisce davvero nell'anello, i colori che cambiano davvero.

Buona notizia: **funzionano tutte, 9/9**. Ma questo si sapeva solo adesso.

### 2 · «Da completare» non avrebbe segnalato mai un progetto senza nome

Il difetto vero, e in silenzio. La regola confrontava il nome con «senza
titolo» e «untitled». Il nome che l'editor mette davvero è
`t("dash.untitled")` — cioè **«Progetto senza titolo»** in italiano e «Untitled
project» in inglese, più altre trenta stringhe nelle altre lingue.

Nessuna delle due combaciava. Il pannello non avrebbe mai mostrato quella riga,
e sarebbe sembrato semplicemente «vuoto perché è tutto a posto».

Ora l'etichetta la passa **chi conosce la lingua** — il componente ha `t`, la
regola no. Una regola che prova a indovinare la lingua è una regola che sbaglia.
Tre test nuovi usano le **stringhe vere dei dizionari**, che è ciò che mancava:
i primi test usavano nomi inventati che combaciavano per caso.

### Il resto della verifica

CI verde su tutte le consegne della giornata · `tsc` pulito · eslint pulito ·
unit **675/675** · contratto plugin 11/11 · coerenza roadmap 57/57 · 0 pagine
pubbliche che leggono il database senza cache · 0 selezioni pesanti non
giustificate · budget rispettati · `npm run staging` verde su tutte e otto le
suite.

## ✅ RELEASE 2026.07.27-31 — «Da completare»: cosa manca, detto prima

Prima parte dell'intervento 4 del Cockpit, che era la voce 2 della richiesta.

È l'opposto di una notifica. Una notifica dice «è successo qualcosa»; questa
dice **«manca qualcosa, ed ecco cosa»**. Chi apre la Dashboard non ricorda di
avere tre bozze senza nome di due settimane fa: gliele deve dire lo schermo.

### Le tre regole che rendono utile un elenco del genere

**Solo cose vere, mai supposizioni.** «Forse volevi pubblicarlo» è fastidioso e
si impara a ignorarlo. «Questo è pubblico e non ha la versione verticale» è un
fatto, e si agisce.

**Ognuna con la sua azione.** «Mostrameli» restringe l'elenco a quei progetti.
Un avviso che dice cosa manca senza offrire il modo di rimediare fa fare il
doppio del lavoro: leggere, e poi andarseli a cercare.

**Silenzio quando non c'è niente da dire.** Se non c'è nulla, la sezione non
compare affatto. Un pannello che trova sempre qualcosa da segnalare diventa
rumore in una settimana, e da quel momento non lo guarda più nessuno — nemmeno
quando avrebbe ragione.

### Le quattro cose che guarda, e in che ordine

Prima quello che **gli altri vedono già** — un progetto pubblico incompleto è
online adesso — poi quello che riguarda solo chi lavora:

1. pubblicati senza versione verticale (sul telefono si vedono tagliati);
2. pubblicati senza anteprima (nella galleria sembrano vuoti);
3. progetti che si chiamano ancora «Senza titolo»;
4. bozze ferme da due settimane.

**Quattordici giorni e non tre**: un progetto lasciato lì tre giorni è normale,
non è un problema. Segnalarlo troppo presto trasforma l'elenco in un rimprovero,
e a un rimprovero quotidiano si smette di guardare.

Le regole stanno in `project-health.ts`, pure e con diciotto test — fra cui
quello che verifica il silenzio, e quello che verifica che una bozza senza nome
**e** ferma produca una riga sola invece di due.

### Cosa resta dell'intervento 4

Pacchetti campagna multi-formato, controllo qualità con punteggio e barra Ctrl+K
restano nella coda, alle voci 2, 3 e 4. Sono tre lavori distinti, non tre
dettagli di questo.

### Verifica

`tsc` pulito · eslint pulito · unit **672/672** (18 nuovi) · coerenza roadmap ·
budget rispettati · `npm run staging` verde su tutte e otto le suite.

## ✅ RELEASE 2026.07.27-30 — Cockpit, intervento 3: due menu al posto di dieci pulsanti

Voce 1 della richiesta di Marco. **Sette su nove.**

### Prima di tutto: due parti su cinque c'erano già

Andando a scriverle è venuto fuori che il **titolo modificabile sul posto** e le
**azioni rapide al passaggio del mouse** erano state consegnate il 18/7 e
funzionano. Rifarle sarebbe stato lavoro buttato, e dire di averle fatte sarebbe
stato peggio.

Restavano tre: i filtri, l'anteprima, la barra laterale.

### Filtra e Ordina, con la difesa contro il rischio che creano

Dieci controlli affiancati non si leggono come dieci scelte: si leggono come
rumore. Adesso sono due pulsanti.

Ma nasconderli crea un problema serio: **un filtro attivo diventa invisibile**.
«Non trovo più il volantino» quando in realtà è nascosto da un filtro
dimenticato è il modo più veloce di far credere che il programma abbia perso il
lavoro. Tre difese, tutte visibili senza aprire niente:

· il pulsante porta **quanti** filtri sono attivi;
· sotto la barra compaiono le etichette di **quali**, ognuna con la sua crocetta;
· «togli i filtri» azzera tutto in un colpo.

E sul secondo pulsante c'è il **criterio corrente** invece della parola
«Ordina»: si sa com'è ordinato l'elenco senza aprirlo. La barra è appiccicata in
alto, così scorrendo un elenco lungo i comandi restano raggiungibili.

### Un difetto trovato mentre lo scrivevo

Il menu salvava l'**etichetta tradotta** del formato, mentre il filtro confronta
con la **chiave**. Non avrebbe dato errore: avrebbe dato zero progetti trovati,
sempre, e in silenzio. È la stessa famiglia di difetti del timbro — corretto
prima di consegnare.

### Anteprima più grande e barra laterale apribile

Una colonna in meno sugli schermi larghi e un riquadro più alto: su quattro
colonne le anteprime erano francobolli, e per capire quale fosse il volantino
giusto bisognava leggere il titolo invece di guardarlo.

La barra laterale si apre con le parole accanto alle icone. **Apribile e non
aperta**: sempre aperta costa 130 pixel a chi la conosce a memoria, e su un
portatile quei pixel sono anteprime in meno. La scelta **resta**, perché
chiederla a ogni apertura sarebbe una domanda ripetuta ogni giorno.

### Verifica

`tsc` pulito · eslint pulito · unit **654/654** (15 nuovi) · dashboard **21/21**
in browser · coerenza roadmap · budget rispettati · `npm run staging` verde su
tutte e otto le suite.

## ✅ RELEASE 2026.07.27-29 — blocchi di contenuto e «i miei blocchi»

Voce 5 della richiesta di Marco, C2 e C3 del confronto. **Sei su nove.**

Un modello è una pagina intera: o ti va bene o non ti serve. Un **blocco** è un
pezzo mezzo disegnato — intestazione, invito all'azione, citazione, piè di
pagina — da lasciar cadere dove serve. È il modo in cui Visme fa comporre una
pagina a chi non sa comporre: non gli chiede di disegnare, gli chiede di
scegliere.

«I miei blocchi» è la stessa idea rovesciata: si salva un pezzo proprio — la
propria intestazione col logo — e lo si ritrova in ogni progetto. Per chi lavora
tutti i giorni vale più di mille modelli, e nessun catalogo può indovinarlo al
posto suo.

### Perché stanno nel browser e non nel database

Un blocco salvato è il JSON di qualche oggetto: pochi kilobyte, ma letti e
riletti. Nel database vorrebbe dire una tabella da migrare, una rotta da
proteggere, e — proprio adesso che la quota Neon è esaurita — altro traffico per
un dato che riguarda **una persona sola**.

Il limite è dichiarato **dentro il pannello**: cambiando browser non ci sono.
È un compromesso vero, e va detto dove si usa, non nascosto in una nota di
rilascio che nessuno legge.

### Quello che arriva dal browser non è dato nostro

Una stringa in `localStorage` può essere stata modificata, può venire da una
versione vecchia, può essere mezza scritta perché il browser si è chiuso durante
il salvataggio. Ogni voce si valida, e quelle rotte si **scartano in silenzio**:
chi ha salvato dieci pezzi in sei mesi non deve perderli perché uno si è scritto
male. Sedici test, fra cui proprio questo.

E un nome già usato **sostituisce** invece di aggiungere: chi salva due volte
«Intestazione» sta correggendo la prima, non creandone una seconda identica da
distinguere a occhio.

### Restano due

**Cockpit interventi 3 e 4** (voci 1 e 2): giornate di lavoro sull'interfaccia
della Dashboard, non ore.

### Verifica

`tsc` pulito · eslint pulito · unit **639/639** (16 nuovi) · coerenza roadmap ·
budget rispettati · `npm run staging` verde su tutte e otto le suite.

## ✅ RELEASE 2026.07.27-28 — cinque voci su nove: traffico, maschere pronte, ricolorazione, statistiche

Marco ha chiesto i lavori da 1 a 9. **Cinque sono chiusi e verificati**, quattro
no — e sotto c'è scritto quali e perché, invece di lasciarlo capire.

### Fatte: 3, 4, 6, 7, 8, 9

**C1 · Maschere pronte** *(voce 3)*. Le maschere esistevano dal 26/7 ma per
usarne una bisognava disegnarsi la forma. Undici sagome cliccabili — otto
riusate dalle cornici porta-foto, tre nuove: anello, croce, ellisse. La scelta
che conta: la sagoma si scala **in modo uniforme**, non deformata per riempire
il riquadro. Un cuore stirato non è un cuore, è un errore che sembra un difetto
del programma. Dieci test puri, e dieci verifiche in browser.

**C5 · Ricolorare tutto il disegno** *(voce 4)*. Il problema vero non era
sostituire: era che lo stesso nero compare nel JSON come `#000`, `#000000`,
`rgb(0,0,0)` e `rgba(0,0,0,1)`. Senza normalizzare, la tavolozza mostrerebbe
quattro voci per un colore solo e il disegno resterebbe **a chiazze** — il
difetto peggiore, perché sembra che il comando funzioni a metà. Sei tavolozze
pronte, e il colore più usato prende il primo della nuova.

**C4 · Numeri e statistiche** *(voce 6)*. Un grafico confronta, una statistica
**dichiara**: anello, barra, pittogramma. La trappola che il test protegge:
l'arco parte da **ore dodici** e gira in senso orario — l'opposto di come lo
disegna la matematica, e sbagliarlo dà un anello che sembra solo «storto».

**D1–D3 · Traffico del database** *(voci 7, 8, 9)*. Il rapporto contava
ventisei selezioni larghe tutte uguali: adesso distingue le tabelle **pesanti**
dalle leggere e accetta un marcatore `egress-ok:` per le letture che devono
esserlo — con il motivo scritto accanto. Quattro delle pesanti erano legittime:
aprire un progetto nell'editor *deve* portarsi via il disegno. Selezioni pesanti
non giustificate: **4 → 0**. E `scripts/project-weight.mjs` dice con un numero
quanto pesano i progetti, perché una migliorìa che non si misura è
indistinguibile da una che non c'è stata.

### Non fatte: 1, 2, 5

· **Cockpit interventi 3 e 4** *(voci 1 e 2)* — sono giornate di lavoro
  sull'interfaccia della Dashboard, non ore. Cominciarle e lasciarle a metà
  sarebbe peggio che non averle cominciate.
· **C2+C3, blocchi di contenuto e «i miei blocchi»** *(voce 5)* — restano in
  coda, sono le prossime.

Le tre restano nella coda canonica, ai posti che avevano.

### Verifica

`tsc` pulito · eslint pulito · unit **623/623** (42 nuovi) · maschere pronte
10/10 in browser · 0 pagine pubbliche scoperte · 0 selezioni pesanti non
giustificate · coerenza roadmap · budget rispettati (`use-editor.ts` 2.310 →
**2.245**: `makeCollage` è uscita per pagare la ricolorazione) · `npm run
staging` verde su tutte e otto le suite.

## ✅ RELEASE 2026.07.27-27 — la coda dice tutto quello che c'è da fare

Nessuna funzione nuova: una messa in ordine. Marco ha chiesto di aggiornare la
roadmap con i task nuovi, e controllando è venuto fuori che **tre gruppi di
lavori erano stati proposti in chat e mai scritti da nessuna parte**.

È un difetto che si paga tardi e in silenzio: una proposta che vive solo in una
conversazione sparisce alla conversazione dopo. Chi riprende il lavoro — io fra
una settimana, o chiunque altro — legge la roadmap, non la chat.

### Che cosa mancava

**Le cinque voci del confronto con Visme (C1–C5)** stavano in una tabella
dell'analisi ma **non nella coda canonica**: quella che si legge per decidere
cosa fare dopo. Una voce in una tabella laterale è una voce che nessuno vede.

**Il seguito sul traffico del database.** La misura del 26/7 aveva trovato
ventisei selezioni che portano via tutte le colonne quando ne servono tre, e le
liste di progetti che se le tirano dietro. Risolte le cinque pagine pubbliche, il
resto era rimasto in una frase della consegna.

**Le rifiniture del timbro clone.** Tre cose emerse mentre lo si aggiustava —
scorciatoie da tastiera per raggio e durezza, una gomma sul livello di ritocco,
la pressione della penna grafica — proposte e mai messe in fila.

### Adesso stanno tutte nella coda numerata

Voci **15, 16 e 17**, con il dettaglio nelle tabelle C e D. La coda canonica è
l'unico posto che conta: se un lavoro non è lì, non esiste.

### E un documento era rimasto due release indietro

`docs/CONDIVIDERE-CON-CHATGPT.md` portava ancora la versione **24**: le consegne
25 e 26 lo avevano dimenticato, e nessun controllo se n'era accorto. È il
documento che dice a un assistente esterno che cosa esiste già — se resta
indietro, quell'assistente propone cose fatte, che è il modo più rapido di far
perdere tempo a tutti.

Adesso c'è un controllo che pretende la **stessa stringa di versione in tutti e
otto** i documenti. Non guarda il contenuto, guarda la versione: è meccanico
apposta, perché un controllo che richiede giudizio non si esegue da solo. Il
gate di coerenza passa da 49 a **57 verifiche**.

### Verifica

`tsc` pulito · eslint pulito · unit **581/581** · traffico DB: 0 pagine
pubbliche scoperte · contratto plugin 11/11 · **coerenza roadmap 57/57** ·
budget rispettati · `npm run staging` verde su tutte e **otto** le suite.

## ✅ RELEASE 2026.07.27-26 — Creative Cockpit, interventi 1 e 2

Primi due dei quattro interventi chiesti da Marco il 27/7, **nell'ordine dato da
lui**. La frase che regge tutto:

> **La dashboard non deve mostrare tutto ciò che l'utente ha fatto. Deve suggerirgli la cosa migliore da fare adesso.**

### 1 · Fuori il blocco viola, dentro «riprendi + crea»

`hero.tsx` — «Che cosa vuoi creare oggi?» — è stato **cancellato**, non
nascosto: era gradevole e non accompagnava nessuno. Al suo posto due colonne
(`src/app/(dashboard)/cockpit/`).

**A sinistra, «Riprendi da dove avevi lasciato»** (`resume-card.tsx`):
anteprima cliccabile dell'ultimo progetto, titolo, formato, misure, ultima
modifica, numero di pagine, e una **frase** di stato. Una frase e non un
pallino: «Il progetto è pronto per essere completato» dice cosa fare, un badge
grigio «bozza» no. Poi l'azione primaria — **Continua a modificare** — e le tre
secondarie: Anteprima, Duplica, Pubblica.

**A destra, «Crea qualcosa di nuovo»** (`create-card.tsx`): i tre percorsi
(*Crea con l'AI*, *Parti da un template*, *Crea un progetto vuoto*) e **sotto**
i formati rapidi. Prima la dashboard offriva solo la seconda metà: sei icone di
formato. Chi non sapeva ancora *come* cominciare doveva scegliere una misura in
pixel per scoprirlo.

Tre decisioni che vale la pena scrivere:

· **Senza progetti la scheda cambia mestiere.** Una scheda «riprendi» vuota
  sarebbe peggio del blocco viola che sostituisce: a chi si è appena registrato
  mostrerebbe un buco. Diventa un invito e manda a destra. È il caso che rompe
  tutte le testate di questo tipo, ed è coperto dal test.
· **I formati non sono spariti**, sono scesi: per chi torna sono la strada più
  rapida, e i loro `data-testid` sono contratto di test.
· **La ricerca è uscita dal blocco di creazione.** Stava dentro, col segnaposto
  «Cerca tra i tuoi progetti…»: sembrava servire a creare, e invece cercava. Ora
  è in cima, staccata. La ricerca dei **formati** (scrivi «biglietto», compaiono
  i formati pronti) continua a funzionare: cambia posto, non comportamento.

Il gradiente viola non è stato eliminato dal prodotto: è stato **ridotto a un
solo elemento**, il pulsante primario, come chiede il punto 12.

### 2 · Template sopra Quest, e Quest compressa

L'ordine della pagina era: testata → progetti → **Quest** → template. Cioè i
template arrivavano dopo un blocco di gradiente viola alto mezza pagina —
quando chi cercava un punto di partenza aveva già smesso di cercarlo. Ora è
testata → progetti → **template** → Quest.

E Quest è compressa: livello, XP, barra, «Vedi missioni». Misurato dal test:
**111 px da chiusa**, contro mezza pagina di prima.

**Niente è stato buttato.** Sfide della settimana, attestati verificabili e Sala
dei Trofei sono gli stessi, dietro un clic. Comprimere non è tagliare: buttare
le sfide avrebbe risolto il problema dello spazio creando quello di una funzione
sparita.

Conseguenza dichiarata: `test-quest-v2` e `test-dashboard-pages` ora aprono il
pannello prima di guardarci dentro. **Non è un test aggiustato per far passare
il codice** — è il flusso che è cambiato, e il test lo segue. In più
`test-dashboard-pages` verifica ora anche il contrario: che il pannello esteso
**non** sia aperto di suo.

### 3 · L'anteprima di sviluppo mostra il prodotto vero

`/dev/dashboard-preview` usava ancora il blocco viola. Lasciarlo lì avrebbe
tenuto verdi dei test su una schermata che non esiste più — la stessa famiglia
del difetto di ieri sull'audit SEO: un controllo che guarda il posto sbagliato
non è un controllo. Aggiornata insieme al prodotto.

### 4 · Un difetto trovato da un test unitario, prima di qualunque utente

`resumeStateKey` riconosceva il nome predefinito con
`/^(untitled|senza titolo)/i`. Sbagliato in **tutte e trentadue** le lingue
tranne l'inglese — e anche in italiano, perché la stringa è «**Progetto** senza
titolo» e l'ancora `^` non la prende; in tedesco è «Unbenanntes Projekt», che
non somiglia a nessuno dei due. Adesso la funzione riceve `t("dash.untitled")` e
confronta con quella: l'unico modo che non indovina.

### 5 · Il budget ha bloccato la consegna, e ha fatto bene

La miniatura del Cockpit è un `<img>` grezzo (le miniature sono `data:` URL o URL
di storage arbitrarie: i due casi che `next/image` non gestisce senza dichiarare
ogni host), quindi una soppressione ESLint in più — **48 su 47** — e `npm run
check` si è fermato.

Non ho alzato il tetto. Le tre soppressioni identiche — griglia progetti, lista
progetti, scheda «riprendi» — sono diventate **una** in
`app/(dashboard)/thumb-img.tsx`: 48 − 3 + 1 = **46**, e il tetto è **sceso** a
46 con loro. È la regola del progetto applicata a me: una funzione nuova paga il
suo posto invece di alzare il numero.

### Verifica

`tsc` pulito · eslint pulito · unit **581/581** (13 nuovi in
`tests/cockpit.test.ts`) · **Cockpit 19/19 in browser** (`e2e/test-cockpit.mjs`,
in CI e in `npm run staging`) · Quest V2 e Dashboard multipagina verdi col
flusso nuovo · pagine-strumento 47/47 · audit SEO · audit runtime 0
vulnerabilità · coerenza roadmap **49/49** · budget rispettati col tetto ESLint
**sceso** a 46 · `npm run staging` verde su tutte e otto le suite.

Il test del Cockpit segue il pulsante primario **fino al progetto giusto**: un
pulsante che apre l'editor generico sarebbe verde a un controllo sbadato e
sbagliato per chi lo usa.

### Cosa resta dei quattro interventi

| # | Intervento | Stato |
|---:|---|---|
| 1 | Testata «riprendi» + tre percorsi | ✅ **fatto** |
| 2 | Template sopra Quest, gamification compressa | ✅ **fatto** |
| 3 | Card, filtri in due menu, azioni rapide, sidebar espandibile | ✅ **fatto** (rel. 30, 33, 36, 37) |
| 4 | «Da completare», campagne, controllo qualità, barra Ctrl+K | 🟡 **due su quattro**: «Da completare» ✅ e il **widget** qualità ✅; restano le campagne multi-formato e Ctrl+K che esegue |

Dell'intervento 2 resta la parte che **ha bisogno di dati**: «Scelti per te»,
«Per il tuo brand» e «Continua la tua campagna». La prima si può fare dai
progetti recenti; le altre due aspettano il **Brand Kit**, che non esiste (era
la spunta falsa trovata ieri) ed è il blocco 5 della coda.

## ✅ RELEASE 2026.07.27-25 — gli strumenti hanno una porta d'ingresso

Punto **14** della coda autonoma del 26/7: *«pagine dedicate agli altri
strumenti (collage, sottotitoli, diagrammi), come si è fatto per il
generatore»*. Nel farlo sono usciti due difetti che valgono più delle pagine.

### 1 · Tre pagine, e il pulsante che porta davvero dentro lo strumento

`/collage`, `/diagrammi`, `/sottotitoli`. Lo schema è quello di
`/genera-immagini`: una pagina per strumento, con i **limiti scritti dentro**
invece che scoperti al terzo tentativo.

La parte che conta non è la pagina, è dove porta il pulsante. Collage e
diagrammi esistevano da giorni, ma per arrivarci bisognava creare un progetto,
poi indovinare quale dei ventiquattro pannelli aprire — il collage sta dentro
«Cornici», che nessuno cercherebbe. Ora il pulsante apre l'editor **con il
pannello già aperto**, e lo apre sulla **demo**: l'unica superficie dell'editor
che funziona senza account. Chi cerca «fare un collage online» vuole farlo, non
registrarsi prima di sapere se gli serve.

Il meccanismo è `?strumento=<id>` su `/demo` e su `/editor/<id>`
(`src/features/editor/plugins/editor-tool-link.ts`), con tre scelte:

· **L'elenco degli strumenti collegabili si deriva dal manifesto**, non si
  riscrive a mano: uno strumento nuovo entra o resta fuori da solo.
· **Gli strumenti che pretendono una selezione restano fuori.** Timbro,
  bacchetta, riempimento, filtro: `onClearSelection` li richiude nello stesso
  fotogramma in cui si aprono, perché senza niente selezionato non hanno su cosa
  lavorare. Un link a `?strumento=clone-stamp` sarebbe un link rotto **che non
  dà alcun errore** — la categoria di difetto che qui è già costata tre consegne.
· **Un valore inventato non è un errore**: si ignora e l'editor si apre
  normalmente. Una URL storpiata in una chat non deve lasciare una pagina bianca.

Lo strumento si applica passando da `onChangeActiveTool`, la stessa strada del
clic, così la modalità disegno si accende come deve invece di mostrare un
pannello su un foglio che non disegna. L'effetto si disarma dopo il primo colpo:
senza il fermo riaprirebbe il pannello che l'utente ha appena chiuso.

### 2 · Difetto: lo Studio Video era fuori dai motori di ricerca — e fuori dal gate

`/video` non aveva **niente**: nessun titolo, nessuna descrizione, nessun
canonical (quindi dichiarava la home come originale, che equivale a chiedere di
non essere indicizzata) e **nessuna riga in sitemap**. Una superficie intera del
prodotto, invisibile.

Non è sfuggita per caso, e questa è la parte che serve ricordare: **l'audit SEO
del 25/7 legge la sitemap** e controlla le URL che ci trova. `/video` non c'era,
quindi il controllo non l'ha mai guardata. Un gate vede solo dove lo si punta, e
l'elenco a cui lo si punta va riletto insieme al gate — non basta averne uno.

Corretto in tre punti: `src/app/video/layout.tsx` (titolo, descrizione,
canonical, og:image — lo Studio è un client component e non può esportare
`metadata`, come `/demo` e `/gallery`), la sitemap, e **`test:seo` che ora gira
anche in CI** invece che solo su `npm run staging`, cioè solo su richiesta.

### 3 · Difetto: venti schede di `docs/STATO.html` erano scolorite

L'HTML usava `warn` (20 volte), il CSS conosceva solo `wait` (4). Tutte le
schede ambra si vedevano come schede neutre e le loro etichette come testo in
grassetto senza pillola. Su una pagina che esiste **per dare lo stato a colpo
d'occhio**, tutto verde e nessun ambra è una pagina che mente. Nessun errore da
nessuna parte: il CSS ignora in silenzio una classe che non conosce.

### 4 · La coda pubblica non prometteva più il futuro: prometteva il passato

Quattro voci in «in programma» sulla roadmap pubblica erano **già live**:
Bacheca/Kanban, sottotitoli video, strumenti pro in stile Adobe e Quest V2.
Spostate fra le cose fatte. Una riga che resta aperta dopo che il lavoro è fatto
vale come una bugia — la stessa regola che il controllo di coerenza applica alla
coda autonoma.

### 5 · Difetto: `npm run staging` non si poteva lanciare due volte di fila

Alla seconda esecuzione si fermava con «c'è un altro server acceso su :3000» — e
il server acceso era il **suo**. `server.kill()` non basta: su Windows il server
parte con `shell: true`, quindi il figlio è `cmd.exe` e `kill()` chiude lui, non
il `next start` che tiene la porta. Il comando che `CLAUDE.md` indica come **la**
verifica canonica era usabile una volta per riavvio.

Ora `stopServer()` chiude tutto l'albero (`taskkill /T /F` su Windows), e il
`process.exit()` secco è diventato `process.exitCode`: su Windows quello tronca
stdout e può far morire libuv con `Assertion failed: !(handle->flags &
UV_HANDLE_CLOSING)`, restituendo un codice di uscita che non è quello vero.

### 6 · Difetto: una spunta falsa nell'analisi della concorrenza

`docs/ANALISI-CONCORRENZA-2026-07.md` dava **Brand Kit** come ✅. Non esiste:
nessun codice, nessuna chiave di traduzione. Quel documento entra nel controllo
di coerenza perché **dice al futuro quali funzioni esistono già**, e una spunta
sbagliata lì è peggio di una riga mancante: fa cancellare dalla coda un lavoro
che nessuno ha fatto. Corretta, ed entrata in coda come **blocco 5** — perché la
richiesta del 27/7 di Marco la dà per esistente.

### Verifica

`tsc` pulito · eslint pulito · unit **568/568** (11 nuovi in
`tests/editor-tool-link.test.ts`) · **pagine-strumento 47/47 in browser**
(`e2e/test-tool-pages.mjs`, in CI e in `npm run staging`) · audit SEO su
sitemap allargata · audit runtime **0 vulnerabilità** · contratto plugin ·
coerenza roadmap · budget rispettati.

Il test segue il pulsante **fino dentro l'editor** e guarda che il pannello sia
aperto sul foglio vivo. Controllare che la pagina risponda 200 avrebbe dato
verde anche con un pulsante che non apre niente: è precisamente l'errore del
timbro clone, e non si ripaga due volte.

### Cosa posso fare autonomamente adesso (coda riallineata il 29/7, rel. 49)

**La coda precedente è stata riscritta, non allungata.** Elencava quattordici
voci di cui **sei erano già consegnate** dalle release 18-25: cronologia del
generatore, inviti senza account, settimo split, timbro/bacchetta/cornici,
notifica in-app di invito e passaggio di stato, pagine-strumento. Una coda che
ripropone il lavoro fatto non è una coda, è rumore — e chi la legge non si fida
più nemmeno delle righe giuste.

> **Riallineata dalla release 49 (29/7), e la stessa cosa era tornata.** Otto
> voci su trentadue erano rimaste aperte dopo essere state consegnate dalle
> release 43-48: **2a** (lingua del documento), **2b** (il «+» che crea),
> **2c** (livelli col dito), **2d** (caricare una foto), **2e** («specchia»),
> **2g** (pacchetto dell'editor), **2h** (due sessioni), più le voci **2, 3, 4,
> 5** della numerazione vecchia (controllo qualità, Ctrl+K, campagne, Brand
> Kit), **14** (penna/mockup/animazioni) e **17** (rifiniture del timbro). Ora
> ognuna porta la release che l'ha chiusa: cancellarle avrebbe tolto la data,
> e la data è l'unica cosa che rende verificabile una chiusura.
>
> **Aggiornata dalla release 26:** gli interventi **1 e 2** del Cockpit sono
> chiusi. La voce 1 qui sotto è ora il resto — interventi 3 e 4.

| # | Blocco autonomo | Confine da non fingere completato |
|---:|---|---|
| ~~**1**~~ ✅ | ✅ **CHIUSA il 29/7** (rel. 50): le sezioni «Recenti · Condivisi · Pubblicati» raggruppano dentro «Tutti», un progetto sta in **una sola** sezione, le sezioni vuote non si disegnano e ciò che non entra da nessuna parte non viene buttato. Nel farlo è saltato fuori che le **cinque viste erano decorative** dal 27/7 — `view2` colorava la linguetta e nessun filtro lo leggeva. ~~**Sezioni dell'elenco progetti** come raggruppamenti e non come filtri~~. **Era rimasta aperta qui, in STATO.html e nella guida esterna per tre release**: è la stessa deriva che la rel. 49 aveva corretto, e il controllo al contrario che ora la impedisce è arrivato con la rel. 53 | — |
| ~~**1e**~~ | ✅ **CHIUSA il 28/7 da Marco: «tieni A, lascia l'hero com'è».** L'hero resta a **405px** e il bersaglio dei 320 è **ritirato**. Misurando si era visto che non erano le card di creazione a tenere alta la riga — schiacciarle vale 14px — ma la scheda «riprendi», il cui minimo senza perdere contenuto è 336px con l'anteprima del progetto ridotta da 182 a 127px. Lo scambio vero era **hero più bassa ⇄ anteprima più piccola del progetto che stai riprendendo**, e Marco ha scelto l'anteprima. Non è un lavoro rimandato: è una misura che non si insegue più | — |
| ~~**1f**~~ | ✅ **CHIUSA il 28/7**: montata nell'anteprima e guardata. Ha reso tre difetti — una miniatura mancante faceva sparire tutta la sezione, le anteprime venivano tagliate, e il titolo ripeteva il pulsante sopra di sé. Più un quarto: l'anteprima riproduceva la struttura vecchia della testata, quindi ci si verificava contro una pagina che in produzione non esiste più. Dieci prove nuove nella suite del Cockpit | — |
| **1g** | **Diff pixel automatico** contro il mockup (`pixelmatch`/`odiff`): chiesto e non consegnato. Il mockup l'ho come immagine in conversazione, non come file su disco, quindi non ho un originale da dare allo strumento | **Serve il PNG del mockup su disco.** Senza, non è un lavoro rimandato: è impossibile |
| **1h** | **Le tre spunte «Non verificato» del Controllo qualità.** ✅ **Il motore c'è dal 28/7**: «Testo leggibile», «Colori equilibrati» e «Brand applicato» si misurano davvero. Resta un dettaglio onesto: **un progetto mostra il verdetto solo dopo essere stato riaperto**, perché si calcola mentre si disegna. Finché non lo riapri, dice «Non verificato» — ed è vero | Nessuno: si chiude da sé man mano che i progetti vengono aperti |
| ~~**1i**~~ | ✅ **CHIUSA il 28/7**: non era instabilità. L'audit dichiarava `/support` ma quella pagina rimanda al login: stampava PASS su una schermata mai vista, e l'esito cambiava a seconda che il rimando portasse `?error=`. Sotto c'era un contrasto **4,32 contro 4,5** nel riquadro d'errore, ripetuto in cinque schermate. Corretto, e la suite ora fallisce se una pagina rimanda altrove. 5 corse su 5 deterministiche | — |
| ~~**1j**~~ | ✅ **CHIUSA il 28/7 con una misura, non con un cerotto**: l'ipotesi era la contesa di CPU, ed è falsa — 64 reload con otto browser in parallelo, zero fallimenti (mediana 310ms). Non riproducibile con un'occorrenza sola: al posto di alzare il timeout, il caricamento si ritenta una volta e stampa **le prove** (indirizzo, radice, idratazione, errori di console) perché la prossima volta il registro dica *perché* | — |
| ~~**2a**~~ ✅ | ✅ **CHIUSA il 29/7** (rel. 45/47): la lingua scelta finisce in `<html lang>` **dell'HTML servito**, non solo dopo l'idratazione — ed è quella la differenza, perché Chrome decide se offrire la traduzione prima che il nostro codice giri. ~~**Chrome traduce la pagina anche con l'italiano impostato**~~ (segnalato da Marco, 28/7). **Causa trovata**: `htmlLangFromPath` deriva la lingua dall'INDIRIZZO, e fuori dalle pagine di mercato (`/it_it`…) torna `DEFAULT_HTML_LANG = "en"`. Quindi su `/dashboard` e `/editor` il documento dichiara `lang="en"` mentre il testo è italiano, perché la lingua dell'interfaccia sta in `localStorage` — e Chrome mobile, che vede inglese dichiarato e italiano scritto, offre di tradurre. Va sincronizzato `document.documentElement.lang` con la lingua scelta | Nessuno |
| ~~**2b**~~ ✅ | ✅ **CHIUSA il 28/7** (rel. 43) **come ponte dichiarato**: il «+» adesso crea invece di navigare. Resta scritto che è un ponte — la testata definitiva col menu a tre percorsi torna quando la voce 2g libera il budget, e 2g è chiusa dal 29/7. ~~**Il «+» in alto non fa niente su telefono**~~ (segnalato da Marco, 28/7). **Causa trovata**: è un `<Link href="/dashboard">`. Se sei GIÀ sulla Dashboard, porta dove sei — cioè non succede niente. Su schermo largo la parola «Crea» accanto lo fa leggere come «vai alla Dashboard»; su telefono resta solo il «+», che promette di creare. Deve creare, non navigare | Nessuno |
| ~~**2c**~~ ✅ | ✅ **CHIUSA il 29/7** (rel. 45), e la prima consegna era falsa: committata il 28/7 come «scritta, non verificata», provata col dito vero il giorno dopo **non funzionava** (arrivava `pointercancel`, mai `pointerup`). Rifatta con una maniglia che dichiara `touch-action: none` dal primo contatto. `smoke-touch-layers` 4/4. ~~**Le schede non si trascinano su telefono**~~ (chiesto da Marco, 28/7). **Causa trovata**: il riordino dei livelli usa il trascinamento HTML5 (`draggable` + `onDragStart`), che sui dispositivi a tocco **non esiste** — non è un difetto nostro, è una lacuna dello standard. Serve riscriverlo con gli eventi puntatore | Nessuno |
| ~~**2d**~~ ✅ | ✅ **CHIUSA il 29/7** (rel. 46/47). Non era rotta: **rifiutava in silenzio**. Limite da 4 a **16 MB** (`MAX_UPLOAD_MB`), messaggio col peso reale, controllo prima di spedire. E la causa residua era un'altra ancora: le foto passavano da UploadThing, servite da un dominio senza CORS, e l'editor le legge con `crossOrigin` — fallimento muto. Ora si servono dal NOSTRO dominio. `smoke-upload-guard` 4/4. ~~**Le immagini non si importano**~~ (segnalato da Marco, 28/7). **Non ancora riprodotto**, ma due cose sono certe leggendo il codice: il limite è **4MB** (una foto di telefono spesso lo supera) e **non c'è nessun `onUploadError`** — quindi un caricamento fallito non dice niente e sembra che il pulsante sia morto. Da verificare anche che le chiavi di UploadThing siano configurate in produzione | Nessuno per il messaggio d'errore e il limite; **le chiavi in produzione le vede solo Marco** |
| ~~**2e**~~ ✅ | ✅ **CHIUSA il 29/7** (rel. 45/47), dopo che avevo risposto «funziona» **tre volte** portando prove verdi. Due difetti diversi: sui testi il pulsante non c'era proprio (`!isText`), e sulla barra flottante il menu era **ritagliato via** da `overflow-x-auto` — invisibile e non cliccabile. La prova ci passava sopra perché Playwright SCORRE i contenitori, cosa che un dito non fa. Ora chiede al browser chi c'è in quel punto. `smoke-flip` 7/7. ~~**«Specchia» non funziona sulle immagini**~~ (segnalato da Marco, 28/7). **Non riprodotto**: `flipHorizontal`/`flipVertical` esistono, cambiano `flipX`/`flipY`, ridisegnano e salvano, e sono cablati sia nella barra fluttuante sia nel pannello. Serve una prova nel browser su un'immagine vera prima di dire qualunque cosa — è esattamente il tipo di segnalazione in cui oggi ho sbagliato due diagnosi su due (1e, 1j) fidandomi del ragionamento invece di misurare | Nessuno |
| **2f** | **Generare musica con l'AI**: chiesto da Marco, e **non è mai entrato in roadmap**. Esiste solo la musica di **sottofondo** nello Studio Video (carichi un audio, si mixa in export) e una riga in `docs/immaginia-audit-canva.html` che segna «Genera audio con AI» come lacuna. Serve che Marco riporti le repository che aveva indicato | **Le repository le ha Marco** |
| ~~**2h**~~ ✅ | ✅ **CHIUSA il 29/7** (rel. 45): l'indirizzo nasce in `e2e/e2e-base.mjs` e viene passato alle suite da `staging.mjs`. Provata sul serio, con un server sulla 3100 mentre un altro occupava la 3000. Da qui `PORT=3100 npm run staging` è legittimo, e due sessioni sulla stessa macchina smettono di ammazzarsi a vicenda. ~~**104 prove hanno `http://localhost:3000` scritto dentro**~~ (28/7). Passare l'indirizzo alle suite era necessario ma non basta: su un'altra porta interrogano un server che non è il nostro, e il risultato non è un rosso onesto — nel caso peggiore è un **verde falso**. Finché non leggono `BASE_URL`, `npm run staging` **si rifiuta** di partire su una porta diversa dalla 3000. Sostituzione meccanica, ma va fatta con una prova che la copra | Nessuno |
| ~~**2g**~~ ✅ | ✅ **CHIUSA il 29/7** (rel. 45/47) con la **scelta B di Marco**: Fabric si carica dopo l'interfaccia. Misurato all'apertura dell'editor: **1 391 328 → 395 300 byte** (gzip 424 787 → 135 469), e i tetti sono **scesi** con la misura (raw 420 000, gzip 150 000) invece di restare dov'erano. Il prezzo è dichiarato: per un istante si vede la struttura col foglio vuoto. ~~**Dimagrire il pacchetto iniziale dell'editor**~~ (28/7, deciso da Marco: «fai B, e intanto A come ponte»). Il tetto è stato alzato di **305 byte** per far entrare il «+» che crea: è un **ponte con scadenza**, e quando questa voce è fatta il tetto torna a 1.398.000 e la testata riprende il menu con i tre percorsi. **Diagnosi già fatta**: `/editor` NON sta dentro `(dashboard)` — vive in `src/app/editor/[projectId]`; il budget somma **tutti i moduli client del manifesto dell'editor**, quindi il codice della testata lo paga l'editor attraverso i **chunk condivisi**, pur non mostrandola mai. Da capire: quali chunk condivisi pesano, e se il conteggio stia addebitando all'editor codice che non esegue | Nessuno |
| **2k** ✅ | ~~**I formati raggruppati per social**~~ **fatto il 29/7** (rel. 47) — (29/7, Marco): oggi «Post social» è una misura sola (1080×1080). Ma un post per Facebook, uno per TikTok, uno per Instagram e uno per LinkedIn non hanno le stesse proporzioni, e chi pubblica non deve saperlo a memoria. Serve un elenco per rete — Instagram quadrato e verticale, Facebook quadrato e orizzontale, TikTok verticale, LinkedIn — con le misure giuste già dentro. **Fattibile subito**: la scelta formato esiste già (`NewDesignDialog`) e la campagna multi-formato (rel. 46) ha già la struttura dei formati; qui si tratta di raggrupparli per destinazione invece che per forma. Attenzione alle misure: vanno verificate, non ricordate — cambiano, e una misura sbagliata si scopre a pubblicazione fatta | Nessuno |
| ~~**2i**~~ ✅ | ✅ **CHIUSA il 30/7** (rel. 55), in tre passi tutti a costo zero byte: la **misura** (MobileSAM in ONNX pesa 25-40 MB contro i 395 kB dell'intero editor: fuori discussione) · la **separazione** delle macchie della matte in più livelli · e **indicare l'oggetto col dito**, che è il caso di Marco — sul paesaggio con l'isola BiRefNet non produce nessuna matte, quindi non c'era niente da separare meglio: doveva scegliere la persona. Due guardie dichiarate (sotto lo 0,3% è rumore, sopra il 90% si è toccato lo sfondo). Unitari 13/13, browser 11/11 sui **pixel** | — |
| **2j** | **Il «+» da mobile**: nel demo, su schermo da telefono, sia «Nuovo» sia «Aggiungi pagina» sono presenti, visibili e raggiungibili col dito (verificato col controllo `elementFromPoint`, non col clic automatico). **Non riprodotto** nell'editor vero, che ha molti più pulsanti in testata e sotto `lg` li mette in una **striscia con `overflow-x-auto`** — lo stesso contenitore che tagliava i menu della barra flottante. I menu a tendina lì dentro sono portali e scappano al ritaglio, ma la striscia può comunque **portare il pulsante fuori vista**. Serve sapere da Marco cosa succede quando lo preme | **Serve un dettaglio da Marco** |
| **1b** | **Cockpit, intervento 4**: ~~«Da completare»~~ ✅ · ~~controllo qualità come widget~~ ✅ · ~~**il motore vero**~~ ✅ **fatto il 28/7** (rel. 42): apre il disegno, misura testo, colori, brand, margini e risoluzione. ~~campagne multi-formato~~ ✅ · ~~**Ctrl+K che esegue**~~ ✅ **chiuso il 29/7** (rel. 46) | Nessuno |
| ~~**1c**~~ | ✅ **CHIUSA il 28/7**: tabella `brand_kit` (migrazione v24), pagina `/brand-kit`, voce di menu accesa, e i colori nel selettore dell'editor — che è il punto: un kit che non si rilegge mentre si disegna sarebbe un modulo. ~~Resta fuori il **multi-brand**~~ ✅ **fatto il 30/7** (rel. 56, migrazione v26: chiave primaria spostata da `userId` a `id`, campo `attivo` per decidere quale kit vince). **Resta «Per il tuo brand» nei template**, e non è cominciato | — |
| ~~**1d**~~ | ✅ **CHIUSA il 28/7**: pagina `/analytics`, voce di menu accesa, periodo 7/30 giorni. Impressioni, aperture, riusi, cuori per ogni lavoro pubblicato — **compresi quelli che nessuno ha aperto**, che hanno un riquadro proprio sopra l'elenco. «Non disponibile» non diventa una pagina di zeri | — |
| ~~2~~ ✅ | ~~**Controllo qualità del progetto** con punteggio e correzione automatica~~ **motore fatto il 28/7** (rel. 42): apre il disegno e misura testo, contrasto WCAG sullo sfondo vero, tinte distinte, elementi fuori foglio, immagini ingrandite oltre i loro pixel. ~~**Resta la correzione automatica**~~ ✅ **fatta il 30/7** (rel. 55), col confine dichiarato invece che scoperto provando: si correggono **margini** e **risoluzione** (geometrici e reversibili), NON testo, colori e brand — e c'è una prova che lo fissa, così se un giorno qualcuno li «correggesse» diventa rossa. Un solo passo di annulla per tutta la correzione | — |
| ~~3~~ ✅ | ~~**Barra comandi Ctrl+K** che cerca **ed esegue**~~ **fatto il 29/7** (rel. 46): tredici comandi, zero chiavi di traduzione nuove (si riusano quelle dei pulsanti, così il comando si chiama qui come nella barra), tutto a caricamento differito. `smoke-command-palette` 7/7 | — |
| ~~4~~ ✅ | ~~**Pacchetti campagna** multi-formato in una card sola~~ **fatto il 29/7** (rel. 46): un disegno, quattro file scaricati insieme. Il ritorno alla misura di partenza sta in un `finally` ed è il controllo principale della prova — restare in formato storia sarebbe un danno peggiore del non avere la funzione. `smoke-campaign` 5/5 | — |
| ~~5~~ 🟡 | ~~**Brand Kit** (logo, colori, caratteri, contatti riusabili)~~ **fatto il 28/7** (rel. 40): tabella `brand_kit`, pagina `/brand-kit`, e i colori nel selettore dell'editor — che è il punto, un kit che non si rilegge mentre disegni è un modulo. **Restano fuori** il multi-brand (oggi un kit per persona) e «Per il tuo brand» nei template | Nessuno |
| 6 | Ricompense concrete per Quest: pacchetti template, elementi, badge verificato | Crediti AI e premi esterni sono una decisione commerciale tua |
| 7 | Calibrazione MUSA V2 su dati simulati, replay storico e confronto | La calibrazione **vincente** richiede dati beta reali nel tempo |
| 8 | Azioni di moderazione vere collegate alla coda antifrode | Le regole definitive sono una scelta di prodotto tua |
| 9 | Editoriale completo en/it/pt/ru; infrastruttura arabo/RTL e CJK | QA madrelingua finale è una validazione esterna |
| 10 | Voto/moderazione roadmap e ciclo ticket→rilascio | Regole editoriali definitive restano una scelta di prodotto |
| 11 | SDK plugin interno, permessi e sandbox preparatoria | Marketplace pubblico e firma terzi sono una fase successiva |
| 12 | Workflow n8n esportabili, SEO tecnico e monitoraggio release | Installazione remota/Search Console richiedono accessi proprietari |
| 13 | Adapter Redis/VPS del rate-limit già scritto: manca solo il collegamento | L'attivazione richiede l'infrastruttura, non altro sviluppo |
| ~~14~~ 🟡 | ~~Animazioni (entrata/uscita/ciclo, export **video**), mockup di prodotto, strumento penna con curve~~ **fatti il 27/7** (rel. 35). ~~**Resta l'export GIF**~~ ✅ **fatto il 30/7** (rel. 55): codificatore LZW e riduzione a 256 colori scritti da zero, zero dipendenze. La prova unitaria contiene un **decodificatore** e verifica il giro completo su 20.000 byte casuali; nel browser è **Chrome a decodificare** il file prodotto. Resta fuori anche la prova automatica della registrazione — manda in crash il guscio senza interfaccia con cui gira la CI, su un browser vero funziona | Nessuno |
| **64** | ~~**Dal confronto con Visme (C1–C5)**~~ **chiuso il 27/7**: maschere pronte, blocchi, «i miei blocchi», statistiche, ricolorazione | — |
| **65** | ~~**Traffico del database, seguito**~~ **fatto il 27/7**. Resta **D4**: gli avatar salvati come data URL nella colonna `image`, letti a ogni accesso | Nessuno |
| ~~**17**~~ ✅ | ~~**Timbro clone, rifiniture**: scorciatoie `[` e `]` per raggio e durezza, gomma sul livello di ritocco, pressione della penna grafica~~ **fatte il 27/7** (rel. 34). Il passo è **un ottavo del pennello che hai in mano**: due pixel su un pennello da 6 sono un terzo della misura, gli stessi due su uno da 120 sono impercettibili | — |

**Decisione di Marco, misurata e pronta (27/7):** nel riquadro d'errore
dell'accesso il testo su sfondo rosso chiaro ha un contrasto di **4,32** contro i
**4,5** richiesti — chi sbaglia la password legge il perché in un rosso troppo
tenue. Si sistema in una riga portando `--destructive` da `45%` a `40%` di
luminosità (contrasto **5,22**, stessa tinta, e i pulsanti rossi con testo
bianco migliorano invece di peggiorare). Non l'ho toccato da solo perché è un
colore del marchio.

**Serve Marco (non posso farlo io):** **premere «Esegui la migrazione» in
`/admin`** per accendere la colonna «Ultimo accesso» (migrazione v25, rel. 53 —
è un clic, e finché non lo fai la colonna dice «—» senza rompere niente) ·
certificato Let's Encrypt per
`mail.immaginia.com` in Plesk + «proteggi il server di posta» (oggi il TLS è
autofirmato e l'invio viene rifiutato) · DKIM nel «Pannello DNS» di ServerPlan ·
accesso SSH al VPS e autorizzazione Cloudflare per il cutover (guida in
`docs/MIGRAZIONE-PASSO-PASSO.md`) · account Apple/Google e Team ID per l'app ·
decisione sulla licenza dei contenuti pubblici · decisione su pagamenti e
contratti prima di qualunque marketplace o ricompensa a pagamento.

## 📌 RICHIESTA NUOVA DI MARCO (27/7) — «CREATIVE COCKPIT»: la Dashboard riprogettata

Marco ha mandato un'analisi completa della schermata iniziale, con mockup, e una
frase che è la specifica vera di tutto il resto:

> **La dashboard non deve mostrare tutto ciò che l'utente ha fatto. Deve suggerirgli la cosa migliore da fare adesso.**

Quella riga sta su una riga sola, e non per caso: il controllo di coerenza la
cerca così. Una specifica spezzata su due righe è una specifica che un gate non
può proteggere.

Stato: ⬜ **da fare, interamente autonomo** — non aspetta chiavi, accordi, dati
maturati nel tempo né hardware. È il **blocco 1 della coda**.

### L'ordine è quello dato da lui, non uno mio

> ⚠️ **Questa tabella era rimasta tutta a ⬜ fino al 27/7**, con tre interventi
> su quattro già consegnati. È lo stesso difetto che ho corretto due volte sulla
> roadmap pubblica: una riga che resta aperta dopo che il lavoro è fatto vale
> come una bugia, e qui era la tabella che dovrebbe dire lo stato. Aggiornata
> insieme al lavoro, non dopo.

| # | Intervento | Stato |
|---:|---|---|
| **66** | Ridurre il blocco iniziale: «Riprendi da dove avevi lasciato» + i tre percorsi (AI / template / progetto vuoto) | ✅ **fatto** (release 26) |
| **67** | Template **sopra** Quest, e gamification compressa in una scheda | ✅ **fatto** (release 26) |
| **68** | Card, filtri, azioni rapide, sidebar espandibile | ✅ **fatto**: filtri, anteprime e barra laterale (release 30); barra rapida, stato «Bozza» e «+ Crea» (release 33); la riga Tutti/Recenti/Preferiti/Condivisi/Pubblicati (release 37) e **le sezioni dell'elenco** (release 50, che ha anche scoperto che le cinque viste non filtravano niente) |
| **69** | «Da completare», campagne multi-formato, controllo qualità, barra Ctrl+K | 🟡 **quasi**: «Da completare» (release 31), campagne multi-formato e Ctrl+K che esegue (release 46), motore del Controllo qualità (release 42). **Resta il pulsante che CORREGGE**, ed è la metà con più valore |

### 1 · La testata

Fuori il blocco viola «Che cosa vuoi creare oggi?»: gradevole, ma occupa molto
spazio senza accompagnare nessuno. Al suo posto due colonne.

**Principale — «Buon pomeriggio, Marco. Riprendiamo da dove avevi lasciato?»**
Una scheda grande con anteprima dell'ultimo progetto, titolo, ultima modifica,
stato del lavoro, **Continua a modificare** come azione primaria, e Anteprima /
Duplica / Pubblica come secondarie.

**Laterale — «Crea qualcosa di nuovo»** con tre azioni: *Crea con l'AI*, *Parti
da un template*, *Crea un progetto vuoto*. Sotto, i formati più usati (Post
Instagram, Storia, Presentazione, Documento, Video).

Il punto: oggi si deve scegliere **prima il formato e poi capire cosa fare**.
Invertito, si scegli subito il proprio percorso.

### 2 · Template molto più in alto, e personalizzati

«Parti da un template» arriva dopo decine di progetti e un enorme blocco viola.
Va subito dopo i progetti recenti, o accanto alla creazione rapida. E non quattro
template generici, ma tre sezioni: **Scelti per te** (dai progetti recenti),
**Per il tuo brand** (logo, colori, caratteri, contatti già dentro),
**Continua la tua campagna** (hai fatto un post sulle piante → storia coordinata,
copertina, locandina, variante promozionale, carosello).

### 3 · Quest compresso

Oggi il blocco gamification è enorme e interrompe il flusso fra progetti e
template: sembra una seconda homepage dentro la dashboard. Diventa una scheda:
livello, XP, barra, «Vedi missioni» → pannello laterale o pagina dedicata.

E **le ricompense devono essere concrete** — pacchetti template sbloccati,
esportazioni premium, elementi nuovi, crediti AI, badge pubblico verificato:
«senza una ricompensa percepibile, gli XP rischiano di sembrare decorativi».

### 4 · Progetti recenti: meno peso uguale, più gerarchia

Sezioni: Continua a lavorare · Modificati di recente · Condivisi con te ·
Pubblicati · Da completare. Massimo quattro colonne su monitor grandi, tre su
schermi medi. Ogni card: anteprima più grande, **titolo modificabile sul posto**,
proprietario/collaboratori, ultima modifica, stato (Bozza/Pubblico/Programmato/
Template), numero di pagine, canale di pubblicazione. Al passaggio del mouse una
barra rapida: Modifica · Anteprima · Duplica · Ridimensiona · Condividi · •••

Oggi molte informazioni stanno sotto la miniatura in caratteri piccolissimi, e
le azioni importanti non emergono.

### 5 · Filtri: da dieci pulsanti a due menu

Riga principale: **Tutti · Recenti · Preferiti · Condivisi · Pubblicati**. A
destra: **Filtra** (tipo, stato, proprietario, data, dimensione, cartella),
**Ordina** (ultima modifica, creazione, nome, più usati), vista griglia/lista,
Nuova cartella. E la barra diventa **sticky** durante lo scorrimento.

### 6 · Sidebar espandibile

Chiusa: solo icone, come oggi. Aperta: Home · Progetti · Template · Crea con
l'AI · Elementi · Brand Kit · Pianificazione · Pubblicazioni · Analytics ·
Community · Cestino; in basso Assistenza · Feedback · Impostazioni. Più tooltip
immediati, evidenza forte della sezione attiva, badge numerici per notifiche e
ticket, e **+ Crea sempre visibile**.

### 7 · «Da fare» / «Da completare» — il pezzo che cambia natura al prodotto

Una dashboard produttiva non mostra soltanto file: mostra ciò che richiede
attenzione. *«Nuovo arrivo» non è ancora pubblicato · «Verde piante» è pubblico
ma manca il formato Storia · «Trapianto capelli» ha un numero di telefono vicino
al margine · hai 3 progetti senza titolo · 5 elementi nel cestino da oltre 30
giorni.* È il passaggio **da editor passivo a assistente creativo attivo**.

### 8 · Barra comandi universale (Ctrl+K)

Il placeholder «Cerca tra i tuoi progetti…» dentro il blocco di creazione è
ambiguo: sembra che serva a creare, e invece cerca. Diventa una barra sempre
visibile in testata che **cerca ed esegue**: «Apri il progetto DomoStaff», «Crea
una storia Instagram», «Mostrami i template per ristoranti», «Duplica Verde
piante», «Crea una cartella Clinic Autotrapianto».

*Nota mia, da scrivere adesso perché non se ne perda la traccia:* il
**command-layer serializzabile esiste già** ([P2], chiuso il 22/7) e l'editor ha
già un ponte MCP che esegue comandi. La barra Ctrl+K non parte da zero: parte da
lì, e il lavoro vero è l'interpretazione della frase in italiano e il catalogo
dei comandi sicuri.

### 9 · Controllo qualità del progetto

Prima dell'esportazione o dalla dashboard: punteggio e controlli — testo vicino
ai margini, contrasto insufficiente, font troppo piccoli, elementi non allineati,
immagini a bassa risoluzione, numero di telefono poco leggibile, formato non
ottimale per il canale, refusi, logo mancante, CTA poco evidente — con
**Correggi automaticamente**.

*Nota mia:* il **controllo di leggibilità WCAG sui disegni dell'utente esiste
già** (release `-18`), e sa anche **tacere sopra una fotografia** invece di dare
un giudizio finto. È la prima colonna del punteggio; le altre vanno costruite.
Sul «correggi automaticamente» va deciso caso per caso cosa è sicuro toccare da
soli: spostare un testo di 20px è innocuo, riscrivere un refuso non lo è.

### 10 · Pacchetti campagna

Invece di sei file scollegati: si descrive l'iniziativa (attività, offerta, data,
contatto, stile, immagini) e nasce **un progetto contenitore** con post, storia,
locandina, copertina, carosello, banner, variante WhatsApp e testo social. Nella
dashboard compare **una sola card** «Campagna Oktoberfest», espandibile.

Risolve anche il problema della griglia piena di progetti scollegati.

### 11 · Rifiniture visive

Meno gradiente viola (uno o due elementi), più contrasto sui testi secondari,
titoli e metadati delle card un po' più grandi, raggi/ombre/spaziature
uniformi, più spazio fra le sezioni e meno spazio verticale inutile, icone dei
formati più riconoscibili, skeleton in caricamento, animazioni leggere, un solo
colore dominante sul pulsante principale, **niente badge microscopici**.

Le ultime due combaciano con la regola permanente numero 4 di `CLAUDE.md`
(«testi UI GRANDI e leggibili, mai micro-testo»): non è una richiesta nuova, è
la stessa regola che sulla dashboard non è stata rispettata.

### Quello che va detto prima di cominciare

Due cose, perché mentirci sopra costerebbe una consegna:

· **La griglia di progetti che si vede oggi verrà ridisegnata, non cancellata.**
  Preferiti, cartelle, cestino, selezione multipla e filtro formato sono lavoro
  chiuso nella Fase 2: vanno *dentro* i due menu Filtra/Ordina, non buttati.
· **«Scelti per te» e «Per il tuo brand» hanno bisogno di dati.** La scelta dai
  progetti recenti si fa subito; il Brand Kit (logo, colori, caratteri, contatti)
  va prima costruito, ed è la voce che non compare nel piano di Marco ma che i
  suoi punti 2 e 6 danno per esistente.

## ✅ RELEASE 2026.07.26-24 — dove va il traffico di Neon, e come farlo scendere

Neon ha esaurito i 5 GB mensili di trasferimento del piano gratuito e ha
avvisato che il compute rischia la sospensione. Tre lavori, nell'ordine giusto:
prima **misurare**, poi togliere il peso, poi togliere le letture.

### 1 · Misurare — e perché la misura non interroga il database

`scripts/db-egress-audit.mjs`. Sembrerebbe naturale collegarsi a Neon e guardare
le tabelle: sarebbe sbagliato due volte. Interrogarlo **consuma altro traffico**
proprio mentre è esaurito, e il peso delle righe non dice quante volte vengono
lette. Il traffico è `peso × letture`, e le letture stanno nel codice.

Il rapporto ha risposto subito, e la risposta era netta:

| | |
|---|---|
| pagine e rotte che leggono il DB | 6 |
| **di queste, senza cache** | **5 — tutte pubbliche** |
| selezioni che portano via tutte le colonne | 26 |

Cinque pagine pubbliche che interrogavano Neon **a ogni singola visita**: la
scheda di ogni design, ogni profilo, le loro immagini di anteprima, le miniature
dei modelli. Sono le voci che crescono da sole — ogni visitatore, ogni crawler,
ogni anteprima di link incollato su WhatsApp è una lettura.

### 2 · Le immagini escono dal database

La miniatura era già stata spostata su storage a luglio. Restava il pezzo grosso:
le immagini **dentro** il disegno. Ogni foto incollata, ogni ritocco del timbro,
ogni pagina creata in blocco finisce nel JSON come base64 — e quel JSON viaggia
per intero **a ogni apertura e a ogni salvataggio automatico**. Un ritocco da
300 kB su un progetto aperto venti volte fa sei megabyte che non si vedono da
nessuna parte: la riga sembra una riga.

Adesso, al salvataggio, le immagini in linea vanno sullo storage e nel JSON resta
il link. Tre scelte che contano:

· **Si fa sul server**, non nell'editor: vale per chiunque scriva un progetto,
  non aggiunge un giro di rete prima di ogni salvataggio, e un progetto vecchio
  si ripulisce da solo al primo salvataggio — nessuna migrazione da lanciare.
· **Il nome del file deriva dal contenuto** (impronta sha256): la stessa foto
  usata in duecento pagine create in blocco diventa **un file solo**.
· **Sotto i 6 kB non si sposta niente.** Un'icona costerebbe una richiesta di
  rete e un file in più per un guadagno che non si misura.

Rete di sicurezza totale, come per le miniature: se qualcosa va storto il JSON
resta com'era. Un progetto pesante è un problema di costi; un progetto con un
buco al posto della foto è un lavoro perso.

### 3 · Le pagine pubbliche non interrogano più il DB a ogni visita

Tutte e cinque passano da `lib/server/cached-read.ts`. Le durate non sono uguali,
e la differenza ha una ragione: **cinque minuti** per profili e schede design —
cambiano di rado, li guardano in molti — e **un'ora** per le immagini di
anteprima, che cambiano solo insieme alla loro URL.

Il compromesso, detto invece che nascosto: un titolo appena cambiato comparirà
nelle anteprime dei link fino a cinque minuti dopo.

Il rapporto adesso dice **0 letture pubbliche senza cache**.

### La misura si è corretta da sola, e vale la pena dirlo

Applicata la cache, lo strumento continuava a segnare «nessuna cache»: cercava
`unstable_cache` nello stesso file, e la cache adesso passa da un helper. Uno
strumento che mente su un lavoro fatto porta a rifarlo e a non fidarsi del
rapporto dopo. Corretto prima di andare avanti.

### Verifica

`tsc` pulito · eslint pulito · unit **557/557** (14 nuovi) · traffico DB: 0
pagine pubbliche scoperte · contratto plugin 11/11 · coerenza roadmap · budget
rispettati · `npm run staging` verde su tutte e sei le suite.

## ✅ RELEASE 2026.07.26-23 — «il timbro non funziona»: aveva ragione, e i colpevoli erano due

Marco, netto: **«il timbro non funziona, cazzo provalo prima di dire che
funzioni.»**

Aveva ragione su tutto, compreso il rimprovero. La prova in browser scritta
poche ore prima diceva 8/8 mentre da lui lo strumento non dipingeva: **un test
che dice verde mentre l'utente dice rotto è peggio di nessun test**, perché
sposta la fiducia sul posto sbagliato.

Il test controllava che il livello di ritocco **nascesse**, non che ci fosse
dentro qualcosa. E faceva **una sola pennellata**. Riscritto per guardare i
pixel, ha bocciato subito: *zero* dipinti.

### Colpevole 1 · Lo stato del tratto viveva in una chiusura che si azzerava

`createStampTools` viene chiamata dentro `buildEditor`, e **`buildEditor` gira a
ogni ricostruzione dell'oggetto editor** — `canUndo`/`canRedo` sono fra le
dipendenze del suo `useMemo`. La sequenza era questa:

1. si preme e comincia il tratto;
2. la prima pennellata crea il livello di ritocco;
3. creare un livello chiama `save()`;
4. `save()` fa passare «si può annullare» da falso a vero;
5. l'editor viene ricostruito, e con lui `sessione`, `dipingendo`, `ultimo`
   **tornano a zero — nel mezzo del tratto**.

Da fuori: si trascina e non compare niente. Nessun errore, nessuna eccezione,
`tsc` pulito, unitari verdi. Adesso lo stato sta in una `WeakMap` legata al
**canvas**, che di ricostruzioni non ne ha.

### Colpevole 2 · Il livello di ritocco rubava i clic

Il ritocco sta **sopra** la foto. Dalla seconda pennellata in poi il clic
trovava lui, Fabric lo rendeva l'oggetto attivo, e lo strumento — che
giustamente lavora solo sulle foto — non partiva più. Ecco perché la prima
sembrava funzionare e le altre no.

Il livello nasce `selectable: false, evented: false`, e in più, se per qualunque
strada l'oggetto attivo fosse un ritocco, si risale alla sua foto invece di
arrendersi. Due difese, perché una sola non basta: questo difetto ha attraversato
tre consegne.

### Come sono stati trovati

Non ragionando: **misurando**. Chiamando le funzioni del timbro a mano dipingeva
(1627 pixel), quindi il motore era sano e il guasto stava nel percorso del
mouse. Una sonda ha contato gli eventi: Fabric ne emetteva quattordici, il
pannello li riceveva tutti, `moveStamp` non veniva mai raggiunta. Da lì
l'identità dell'oggetto editor, che cambiava a metà tratto.

Le prime tre ipotesi — cleanup dell'effetto, `setSrc` che orfanava il canvas,
sovrapposizione dei tratti — erano **sbagliate**. Sono state scartate una per
una, e ognuna è costata una build. È il modo lento; è anche l'unico che porta
alla causa invece che a una toppa.

### La prova, riscritta perché servisse

`e2e/smoke-clone-stamp.mjs` adesso fa **quindici** verifiche su una foto metà
blu e metà arancione, e guarda i pixel:

· il tondo del pennello si vede, anche prima di scegliere la sorgente;
· la prima pennellata dipinge davvero — e di che colore;
· **la seconda e la terza dipingono come la prima** (era «dalla seconda in poi»);
· nasce **un** livello, non uno per pennellata;
· **la foto di partenza non viene toccata**;
· il ritocco finisce nel progetto salvato, coi suoi pixel;
· spostando la foto, il ritocco la segue.

La taratura di questa prova ha sbagliato in **entrambe** le direzioni prima di
funzionare: tratti troppo vicini si ridipingono sopra e il conto non cresce;
troppo lontani e la sorgente esce dalla foto. Sta scritto nel file, perché il
prossimo che lo tocca non ci perda un'ora.

### Le tre trappole sono ora in CLAUDE.md

Niente stato dentro `buildEditor`. Un livello sovrapposto va creato non
cliccabile. Un pannello che si aggancia a `editor` si rismonta a ogni
salvataggio. Sono costate tre consegne: adesso le legge chiunque riprenda il
lavoro, prima di ripagarle.

### Verifica

`tsc` pulito · eslint pulito · unit **543/543** · **timbro clone 15/15 in
browser** · contratto plugin 11/11 · coerenza roadmap · budget rispettati ·
`npm run staging` verde su tutte e sei le suite.

## ✅ RELEASE 2026.07.26-22 — il timbro provato da un browser, non solo dai test

Marco ha rifatto le tre domande, e ha fatto bene:

> «Quando faccio un clone con il timbro, devi creare un livello nuovo, senza
> modificare il livello sorgente. · Devo poter vedere il tondo del timbro, della
> grandezza che ho selezionato. · Devo poter vedere la diretta del timbro clone,
> cosa sta andando a clonare. Si può fare?»

Le tre cose erano state consegnate nella release 21. Ma andandole a ricontrollare
riga per riga sono usciti **tre difetti** che gliele avrebbero fatte vedere
esattamente come non funzionanti.

### 1 · Il tondo non compariva finché non sceglievi la sorgente

L'anteprima usciva subito se mancava l'ancoraggio: si apriva il timbro, si
muoveva il mouse e non compariva **niente**. Ma il pennello esiste da prima di
scegliere da dove copiare, e vederne la misura è ciò che serve per decidere il
raggio — cioè *prima* di cominciare. Ora il tondo si vede sempre: sulla foto in
coordinate della foto, fuori dalla foto nello spazio dello schermo.

### 2 · Leggevo i pixel senza i filtri

`_originalElement` è il file come è stato caricato; `_element` è quello che si
**vede**, con filtri e ritocchi colore già applicati. Leggevo il primo: su una
foto con un filtro, la toppa sarebbe venuta di un altro colore — e sia la diretta
sia il risultato avrebbero mostrato pixel diversi da quelli sullo schermo.
Nessun errore, solo un risultato che non torna.

### 3 · Il tondo non seguiva il cursore del raggio

Cambiando la dimensione del pennello, la misura nuova si vedeva solo dopo aver
mosso il mouse: cioè proprio mentre si guarda il cursore e non il foglio.

E una quarta, trovata leggendo: l'anteprima veniva disegnata **prima** del
ridisegno del foglio. Il velo su cui vive è lo stesso che Fabric usa per il
riquadro di selezione, e può ripulirlo durante un ridisegno: i due tondi
sarebbero spariti a intermittenza proprio mentre si dipinge. Adesso si disegnano
dentro il fotogramma, subito dopo il foglio.

### La cosa che conta più delle correzioni

**Il timbro è stato consegnato tre volte e tre volte Marco ha trovato qualcosa.**
Ogni volta `tsc` era pulito, i test unitari verdi, il contratto dei plugin al
completo. Perché nessuno di quei controlli guarda la sola cosa che conta: **che
lo strumento faccia qualcosa di visibile, e che non rompa quello che c'era.**

Da questa release c'è `e2e/smoke-clone-stamp.mjs`, che apre l'editor vero in un
browser, mette una foto, timbra, e verifica otto cose — fra cui le tre che Marco
ha chiesto:

· il pulsante nella barra apre il pannello *(sarebbe bastato alla prima consegna)*;
· il tondo del pennello **si vede**, anche prima di scegliere la sorgente;
· timbrando nasce **un** livello di ritocco, non uno per pennellata;
· **la foto di partenza non viene toccata** — la promessa scritta in sei
  documenti, adesso anche verificata da una macchina;
· spostando la foto, il ritocco la segue.

Gira dentro `test:e2e:smoke`, quindi in CI a ogni push.

### Verifica

`tsc` pulito · eslint pulito · unit **543/543** · **timbro clone 8/8 in browser**
· contratto plugin 11/11 · coerenza roadmap · budget rispettati · `npm run
staging` verde su tutte e sei le suite.

## ✅ RELEASE 2026.07.26-21 — il timbro rifatto: livello separato, anteprima, fluidità

Seconda prova di Marco sul timbro, e quattro difetti in una riga sola:

> «Non va bene così. Sarebbe opportuno che creassi un livello sovrapposto per le
> modifiche, non che modificassi l'immagine sorgente. Anche il movimento
> dovrebbe essere un po' più fluido e devo vedere cosa sto clonando in tempo
> reale. Se togli il dito dal click, perdi il sorgente del clone.»

E poi, preciso: **«devo vedere il cerchio del pixel sorgente, la grandezza reale,
non il crocino»**.

Tre di questi erano di impostazione, non dettagli. Uno per uno.

### 1 · Il ritocco va su un livello suo

La versione precedente finiva con `setSrc`: **l'immagine originale veniva
riscritta**. Da fuori sembrava funzionare — c'era pure l'annulla — ma salvato e
riaperto il progetto la foto di partenza era persa per sempre. Un ritocco che non
si può togliere non è un ritocco, è un danno.

Adesso le pennellate vanno su un livello trasparente appoggiato esattamente
sopra: si nasconde, si schiarisce con un cursore, si butta via. Sotto, la foto è
rimasta quella. È la stessa idea delle maschere di ieri — non distruggere mai
quello che si può coprire.

Il livello nasce alla **prima pennellata**, non all'apertura del pannello: un
livello vuoto che compare fra i Livelli solo perché ci si è passati col mouse
sopra è un oggetto che l'utente non ha chiesto e non sa da dove arrivi.

E segue la sua foto anche a pannello chiuso: se la foto si sposta e il ritocco
resta indietro, si ottiene un alone che galleggia in mezzo al disegno. Quindici
campi di geometria copiati uno per uno — posizione, scala, rotazione,
specchiature, inclinazioni, ritaglio — con un test che li confronta tutti,
perché **dimenticarne uno non dà errore: dà un ritocco che scivola**.

### 2 · La fluidità aveva una causa misurabile

`stampOnce` **ricopiava l'intera immagine a ogni passo del tratto**. Su una foto
da tre megapixel sono ventiquattro megabyte copiati decine di volte al secondo, e
il passo è un quarto del raggio — con un pennello da 24 px e una mano veloce,
sono decine di copie per singolo evento del mouse.

Adesso disegna il canvas del browser, con un pennello a gradiente radiale:
lavora **solo sull'area del pennello** ed è accelerato dalla scheda grafica. Il
canvas di lavoro *è* l'elemento del livello Fabric, quindi durante il tratto non
si passa mai da un PNG — era l'altra metà della lentezza. E si chiede un
ridisegno **una volta per fotogramma**, non a ogni evento: gli eventi del mouse
arrivano più fitti dei fotogrammi, e il resto è lavoro che nessuno vedrà.

`stampOnce` è stata **tolta**, non lasciata accanto alla nuova: codice morto con
i test è comunque codice morto. Al suo posto `brushGradientStops`, che ricava le
fermate del gradiente da `brushWeight` — così la forma del pennello resta **una
sola**, definita in un punto solo, e non due che col tempo divergono.

### 3 · Vedere cosa si sta clonando

Due cerchi **della stessa misura**, disegnati sul velo sopra il foglio:

· quello **viola** segue il puntatore e mostra dentro **i pixel veri** che stanno
  per essere copiati;
· quello **verde** sta sulla sorgente e mostra l'area esatta da cui vengono;
· una linea tratteggiata li unisce, e rende visibile lo scarto — che governa
  tutto e altrimenti resta invisibile.

Alla sorgente un cerchio a grandezza reale e non un crocino, come chiesto: il
crocino dice *dove*, il cerchio dice **quanto**.

L'anteprima si disegna nello spazio dell'oggetto, applicando la vista del foglio
e poi la matrice dell'immagine: così i cerchi restano incollati alla foto anche
se è ruotata, scalata o specchiata. Calcolata a mano nello spazio dello schermo
sarebbe andata fuori posto alla prima foto ruotata.

### 4 · La sorgente che si perdeva alzando il dito

Difetto mio, e preciso: ogni nuovo tratto **ricalcolava lo scarto
dall'ancoraggio**. Alzato il dito e ripreso altrove, la sorgente saltava indietro
al punto iniziale. In pratica si poteva fare **una pennellata sola**.

Adesso lo scarto sopravvive fra un tratto e l'altro — in Photoshop la chiamano
*allineato* ed è normalmente accesa — e c'è l'interruttore per spegnerla, che
serve davvero quando si vuole ripetere lo stesso elemento più volte partendo
sempre dallo stesso punto.

### Verifica

`tsc` pulito · eslint pulito · unit **543/543** (18 nuovi) · contratto plugin
11/11 · coerenza roadmap · budget rispettati · `npm run staging` verde su tutte e
sei le suite.

## ✅ RELEASE 2026.07.26-20 — il timbro che non si poteva usare, le maschere, il blocco

Segnalazione di Marco, netta: **«Ho provato il timbro clone, ma è inutilizzabile
perché non riesci a selezionare nulla nell'immagine. Rimane sempre attiva
l'opzione che fa spostare l'immagine quando la tocchi.»**

Aveva ragione, ed è la seconda volta in due consegne che uno strumento nuovo
risulta *dichiarato ovunque e inservibile*. Vale la pena scrivere perché.

### La causa, e perché nessun test la vedeva

Sul foglio, per Fabric un `mouse:down` su un oggetto significa **«comincia a
trascinarlo»**. È il comportamento giusto per il novanta per cento del tempo e
quello sbagliato per un attrezzo che dipinge. I nostri ascoltatori ricevevano il
clic — quindi il codice «funzionava», e il contratto dei plugin era verde — ma
sotto il dito l'immagine scivolava via e la pennellata finiva altrove.

La gomma magica non l'ha mai avuto perché dipinge su un canvas suo dentro il
pannello. Bacchetta e timbro lavorano sul foglio vero, e nessuno dei due aveva
mai spento il trascinamento.

Ora c'è una **modalità pennello**: finché l'attrezzo è aperto, gli oggetti sono
immobili, le maniglie spariscono (stanno proprio dove si dipinge) e il puntatore
diventa un mirino. Alla chiusura si rimette **com'era**, non a «falso»: un
elemento che l'utente aveva bloccato apposta deve restare bloccato, e rimettere
tutto a falso sarebbe una perdita silenziosa di una sua scelta. Sette test
in `pixel-tool-mode.ts` chiedono esattamente questo.

### B1 · Maschere vere sui livelli

Il mattone che mancava sotto molte altre cose. Nascondere una parte di un
livello **senza cancellarla**: come coprire una foto con un cartoncino invece di
ritagliarla — il cartoncino si sposta, si allarga, si toglie, e sotto la foto è
rimasta intera.

· si aggiunge una maschera nuova, oppure **si usa una forma già disegnata**;
· si modifica spostando la forma vera sul foglio, non con dei numeri;
· si **rovescia** (nasconde il dentro invece del fuori): è metà delle volte
  quello che serve, e disegnare a mano la forma complementare non è realistico;
· si toglie, e il livello torna intero.

La scelta che sembra un dettaglio: una maschera creata dal nulla nasce **all'80%
e centrata**, non a copertura totale. Una che copre tutto non nasconderebbe
niente, e sarebbe il modo più rapido di far credere che il comando non abbia
funzionato.

### B2 · Creazione in blocco da un foglio di calcolo

Un elenco di prodotti diventa un mucchio di grafiche. Si scrivono `{{nome}}` e
`{{prezzo}}` nel disegno, si carica un CSV, e ogni riga diventa una grafica.

**Due modi, detti chiaramente invece di scegliere per l'utente.** Un progetto sta
in un solo campo del database e regge trenta pagine: duecento non ci stanno, e
fingere di sì significherebbe consegnare progetti che a un certo punto non si
salvano più. Quindi: **pagine** fino ai posti liberi, per le dieci varianti da
modificare a mano; oppure **uno zip di PNG** che non tocca il progetto, per i
duecento prodotti che si mandano in stampa.

Il lettore del CSV ha ventinove test, e coprono i quattro modi di sbagliarlo che
nessuno segnala mai: il **punto e virgola** (è così che esporta Excel in
italiano — un lettore che accetta solo la virgola legge il file di mezza Europa
come una colonna sola); le **virgolette** (`"Rossi, Mario"` è un campo, e
spezzarlo sfalsa tutta la riga); gli **a capo dentro un campo**; il **BOM** di
Excel, per cui l'unica colonna che non funziona è sempre la prima e sembra una
maledizione.

E un segnaposto senza colonna **resta visibile**, non diventa vuoto: sparire in
silenzio produrrebbe duecento grafiche col buco e nessuno saprebbe perché.

### Il debito è sceso mentre le funzioni salivano

`use-editor.ts` **2.405 → 2.310**. Per far entrare due funzioni nuove — quattro
righe di solo montaggio — sono uscite le composizioni QR
(`editor-qr-composition.ts`, 99 righe di geometria di disegno). È lo scambio che
il tetto esiste per provocare: una funzione nuova non alza il limite, **paga il
suo posto**.

Una dipendenza nuova: `jszip` (MIT), che era già nell'albero come dipendenza di
`pptxgenjs` ed è stata **dichiarata esplicitamente** invece di essere usata di
straforo — una libreria presa in prestito da un'altra sparisce senza preavviso
al primo aggiornamento. Si carica solo quando si usa la creazione in blocco.

### Verifica

`tsc` pulito · eslint pulito · unit **525/525** (57 nuovi) · contratto plugin
11/11 (28 strumenti, 27 pannelli) · coerenza roadmap · budget rispettati ·
`npm run staging` verde su tutte e sei le suite.

## ✅ RELEASE 2026.07.26-19 — punto 4 chiuso: timbro, cornici e una funzione che nessuno poteva aprire

Il **punto 4 è completo**. E aprendolo è saltato fuori un difetto della consegna
precedente che vale più delle funzioni nuove.

### La bacchetta magica esisteva e non si poteva usare

Registrata nel manifesto, nel contratto dei plugin, nella lista dei pannelli
dipendenti dalla selezione. Undici verifiche verdi. **E nessun pulsante che la
aprisse.** Il contratto controlla che ogni pannello sia dichiarato ovunque
serve; non controlla che esista un modo, per una persona, di arrivarci. Ora
bacchetta e timbro hanno il loro pulsante nella barra dell'immagine, accanto
alla gomma magica.

Nello stesso controllo è venuto fuori il secondo: erano gli **unici due pannelli
su ventiquattro senza traduzione**, scritti in italiano fisso. Per trentuno
lingue su trentadue erano una funzione rotta. Trentatré chiavi nuove in tutti e
32 i dizionari.

### Quello che si vede

· **Timbro clone** — si sceglie un punto da cui prendere e si dipinge altrove:
  serve a togliere un lampione, allungare un muro, coprire una data. La sorgente
  **segue** il pennello, o sarebbe un francobollo ripetuto. Il tratto è **un solo
  annulla**. E la sorgente si prende con un **pulsante**, non solo con Alt+clic:
  una scorciatoia che non si può scoprire è, per metà delle persone, una
  funzione che non esiste.
· **Cornici in stile Adobe** — si disegna un **contenitore vuoto** della misura
  che serve, ci si mette dentro una foto, e la foto si sposta **dentro** con un
  doppio clic e il mouse. Ridimensionando la cornice la foto viene **tagliata,
  non tirata**: è la differenza fra un contenitore e una gomma da tirare, ed è
  ciò che finora mancava.
· **La foto non lascia mai un buco** — spostamento e ingrandimento sono limitati
  perché un angolo scoperto non è un'opzione, è un difetto. Quindici test
  chiedono questa sola cosa, da quindici direzioni diverse.
· **Dove sta la foto ora si salva** — la vecchia funzione faceva i conti giusti
  ma non salvava dove la foto fosse finita: al ricaricamento tornava centrata, e
  chi aveva inquadrato un viso ritrovava il centro della fotografia. Lavoro perso
  senza un errore che lo dicesse.

### Il debito è sceso mentre le funzioni salivano

`use-editor.ts` **2.443 → 2.405**: due funzioni sulle cornici sono uscite dal
file mentre lo strumento diventava più capace, e il tetto è sceso con loro. Due
porte nuove — `editor-pixel-tools.ts` e `editor-frames.ts` — fanno sì che il
prossimo attrezzo di quelle famiglie costi **zero righe** al file grande invece
di due.

### Verifica

`tsc` pulito · eslint pulito · unit **468/468** (21 nuovi) · contratto plugin
11/11 (26 strumenti, 25 pannelli) · coerenza roadmap 31/31 · budget rispettati ·
`npm run staging` verde su tutte e sei le suite.

## ✅ RELEASE 2026.07.26-18 — bacchetta, fusione, WebP e inviti che funzionano

Coda autonoma: chiusi i punti **1, 2, 3, 5** e il **pacchetto da una giornata**
dell'analisi concorrenza. Del punto 4 sono pronti bacchetta magica (completa) e
il motore del timbro clone.

### Quello che si vede

· **Bacchetta magica** — si clicca una zona e si prende tutto ciò che le
  somiglia. `magic-wand.ts` puro (17 test) + `editor-wand.ts` per la parte
  Fabric. Il pezzo difficile è tradurre il clic nel pixel sorgente attraverso
  posizione, scala, rotazione, specchiatura e ritaglio: sbagliarlo non dà
  errore, dà un attrezzo che sembra rotto senza dire perché.
· **Fusione fra livelli** — otto modalità su 26, ognuna col nome italiano e la
  riga che dice *a cosa serve*. Le leggevamo dai PSD e non si potevano scegliere.
· **WebP** — ~30% di peso in meno. E nel farlo è saltato fuori che «Salva JPG»
  scaricava **un PNG rinominato**: `format: "png"` era fisso, e `image/jpg` non
  esiste come tipo MIME.
· **Leggibilità** — soglie WCAG vere sui design dell'utente, e **silenzio sopra
  una foto**: su mille colori un giudizio unico sarebbe finto.
· **Inviti senza account** — token HMAC di sette giorni, **legato all'email**,
  senza tabelle nuove.
· **Notifiche in-app** per invito e passaggio di stato: email e campanella
  raggiungono due persone diverse nello stesso momento.
· **Generatore** — cronologia delle richieste (le ricette, non le immagini),
  «rigenera», «apri nell'editor».
· **Pannello Livelli** — prezzi non più tagliati, linee non più riquadri vuoti.

### Il debito è sceso mentre le funzioni salivano

`use-editor.ts` **3.095 → 2.443** in giornata (settimo split: la scomposizione
in livelli). `as any` **265 → 238**. Le ultime tre funzioni sono entrate a
**due righe** di solo montaggio: è il segno che l'impalcatura sta al posto
giusto.

### Verifica

`tsc` pulito · eslint pulito · unit **447/447** · contratto plugin 11/11 ·
budget rispettati · `npm run staging` verde su tutte e sei le suite.

---

## 🔧 CORREZIONE 2026.07.26-17b — «salvato» e «nessun server configurato» insieme

Segnalazione di Marco, con schermata: il pannello SMTP mostrava la conferma
verde *«Impostazioni salvate»* e due centimetri sotto *«Nessun server di posta
configurato: salva prima le impostazioni»*. Due affermazioni opposte nella
stessa pagina.

### La causa

`readSettings` filtrava così:

```ts
WHERE "key" = ANY(${keys})
```

Drizzle **non** manda un array a Postgres: espande l'array in una lista di
parametri, e la query che parte è

```sql
WHERE "key" = ANY(($1, $2))
```

cioè un **costruttore di riga**, non un array. Postgres la rifiuta, sempre. Il
`catch` la trasformava in una mappa vuota, si ripiegava sulle variabili
d'ambiente, e da lì «nessun server configurato».

Era l'unica occorrenza di quel costrutto in tutto il progetto: nessun altro
codice l'aveva mai esercitato, quindi non era mai stata provata.

### Perché nessun test l'ha preso

Due errori miei, che contano più del refuso SQL:

1. **Il `catch` restituiva un valore plausibile.** Mappa vuota per «non c'è
   niente» e mappa vuota per «la query è rotta»: indistinguibili. Un errore
   travestito da risposta valida è peggio di un errore.
2. **La rotta dichiarava `source: "database"` senza averlo verificato**, e il
   test e2e faceva lo stesso: il mock rispondeva sempre bene al salvataggio, e
   lo scenario «scrittura riuscita, rilettura fallita» non esisteva.

### Che cosa è cambiato

· `readSettings` legge la tabella intera (poche righe di configurazione) e
  filtra in JavaScript: nessun filtro SQL, nessun modo di sbagliarlo.
· Torna `{values, stato}` con `stato` fra `ok`, `tabella-assente`, `errore`, e
  il messaggio del database. Il vuoto e il rotto non si confondono più.
· `POST /api/admin/smtp` **rilegge dopo aver scritto** e risponde 503 se non
  ritrova la configurazione. Il verde compare solo dopo una rilettura riuscita,
  e dice «salvate **e rilette dal database**».
· `POST /api/admin/smtp/test` distingue «non l'hai ancora salvata» da «non
  riesco a rileggerla» da «manca la tabella»: tre problemi, tre gesti diversi.
· Budget bloccante nuovo: nessun `= ANY(${...})` nell'SQL grezzo di `src/`.
· `e2e/test-admin-smtp` ha ora lo scenario mancante — scrittura ok, rilettura
  no — e verifica che **non** compaia la conferma verde.

### Il server di posta di Marco: verificato dal vivo

· `smtp.immaginia.com` **non esiste** nel DNS (`NXDOMAIN`).
· Il record MX di immaginia.com è **`mail.immaginia.com`** → 77.39.213.118.
· Porta **465 aperta**; 587 e 25 chiuse.
· Banner: `220 v02mup-primosugoogl.sphostserver.com ESMTP Postfix`, con
  `AUTH PLAIN LOGIN`.
· ⚠️ Il certificato TLS è **quello autofirmato di Plesk** (`CN=Plesk`), non uno
  valido per `mail.immaginia.com`. Nodemailer rifiuta un certificato non
  verificabile: finché non si genera un Let's Encrypt in Plesk e non si attiva
  «proteggi il server di posta», l'invio fallirà.
  **Non ho disattivato la verifica del certificato**: renderebbe la connessione
  che trasporta la password non autenticata, ed è una scelta che spetta a
  Marco, non un ripiego da prendere di nascosto.
· La prova di invio ora **spiega** questi casi: certificato non valido, nome
  inesistente, porta chiusa, credenziali rifiutate.

### Confermato in produzione (26/7, schermate di Marco)

· «Esegui la migrazione» → **37 tabelle**, `app_setting` inclusa.
· Salvataggio SMTP con `mail.immaginia.com:465` → riuscito, e la
  configurazione risulta «impostata da qui»: la rilettura funziona.
· «Invia prova» → `self-signed certificate`, con la diagnosi del certificato
  Plesk allegata al messaggio. È il comportamento voluto: il problema che
  resta è **fuori** dall'applicazione, e viene detto con parole invece che
  con un errore in inglese.

### La deroga sul certificato (26/7, decisione di Marco)

Il certificato è **sul suo server**, non nel nostro codice: senza accesso a
Plesk non lo posso sistemare io, e le email restavano ferme. Marco ha chiesto
di sbloccare l'invio subito. Non l'avevo fatto di mia iniziativa perché
abbassa una difesa; chiesto esplicitamente, è la sua chiamata e si fa — ma si
fa **bene**, non di nascosto:

· Spunta esplicita nel pannello, **spenta per default**, con accanto scritto
  che cosa comporta: la connessione resta *cifrata* ma non più *autenticata*,
  e su quella connessione viaggia la password della casella.
· `allowSelfSigned` vive in `SmtpConfig`, si salva nel database e vale sia per
  la prova d'invio sia per **le email vere** — altrimenti «la prova funziona»
  sarebbe stata una promessa falsa.
· Si accende solo con un `true` booleano: `"true"`, `1`, `"1"`, `"si"` non
  bastano. Cinque test unitari lo verificano, e devono restare severi anche se
  un domani danno fastidio.
· Quando è accesa, l'avviso compare nel pannello **e** in coda a ogni esito
  della prova d'invio. Una difesa abbassata non deve mai diventare silenziosa.

**Resta comunque a Marco, ed è la soluzione vera:** generare il Let's Encrypt
in Plesk includendo il sottodominio `mail`, assegnarlo al server di posta in
«Strumenti e impostazioni → Certificati SSL/TLS → Certificato per la
protezione della posta», e poi **togliere la spunta**.

### «Accettata» non è «consegnata» — SPF e DKIM (26/7)

Con la spunta l'invio è partito e il pannello ha detto «Email inviata». Non è
arrivata niente, nemmeno nello spam. Il rimbalzo è finito su
`info@immaginia.com`, una casella che nessuno guarda, e diceva:

```
550-5.7.26 Your email has been blocked because the sender is unauthenticated.
Gmail requires all senders to authenticate with either SPF or DKIM.
DKIM = did not pass · SPF [immaginia.com] with ip:[77.39.213.118] = did not pass
```

Verificato: `immaginia.com` non ha **né SPF né DKIM né DMARC**. L'unico TXT è
la verifica di Google Search Console. Dal 2024 Gmail non li mette nello spam:
li **scarta**.

**Anche qui l'errore era mio, non solo di configurazione.** Avevo scritto
«finiranno nello spam»: è falso, e ha mandato Marco a cercare in una casella
vuota invece che a sistemare il DNS. E il pannello diceva «Email inviata»
quando poteva sapere solo che il server l'aveva **accettata**.

Cambiato:
· `lib/mail-dns.ts` — modulo puro che legge i fatti DNS e dice che cosa manca,
  con il record da incollare. Distingue «né SPF né DKIM» (non arriva niente)
  da «uno dei due manca» (finisce nello spam): sono due situazioni diverse e
  mandano a cercare il guasto in posti diversi. Unit **17/17**.
· `GET /api/admin/smtp/dns` interroga SPF, DMARC e nove selettori DKIM.
· Sezione nuova nel pannello: «Perché un'email accettata può non arrivare»,
  con il verdetto in una frase e le tre voci, ciascuna col suo valore da
  scrivere **nel «Pannello DNS» di ServerPlan** — che è la zona autoritativa,
  non Plesk (errore già pagato il 25/7).
· Il messaggio di esito dice ora «il server ha **accettato** il messaggio»,
  non «inviata».
· L'SPF suggerito finisce sempre con `~all` e mai `-all`, e c'è un test che lo
  verifica: con `-all` una dimenticanza fa sparire la posta senza appello.

**Serve Marco:** SPF e DKIM nel «Pannello DNS» di ServerPlan. Finché non ci
sono, nessuna email di Immaginia raggiunge un indirizzo Gmail.

### La trappola del pannello di controllo — trovata alle 15:05 (26/7)

Marco ha continuato a ricevere rimbalzi per due ore. Il motivo non era che
mancasse il record: **c'era**, e nel posto sbagliato.

Interrogando il server di posta come nameserver:

```
Plesk  (77.39.213.118)   → v=spf1 +a +mx +a:v02mup-…sphostserver.com -all   ← c'è
ns1/ns2/ns3.dns4userver  → solo google-site-verification                     ← non c'è
```

Plesk tiene una **sua copia** della zona DNS e ci scrive l'SPF, spesso da solo.
Ma i nameserver autoritativi di `immaginia.com` sono quelli di ServerPlan
(`dns4userver.com`): il mondo interroga loro, e lì il record non esisteva.
Risultato: un SPF visibile nel pannello, corretto nel contenuto, e **invisibile
a Gmail**. Chi lo ha scritto lo dà per fatto — ed è la ragione per cui questa
cosa costa sempre un pomeriggio.

Il pannello ora la riconosce da sé: `leggiDnsPosta` interroga **anche il server
di posta come nameserver** e confronta. Se il record c'è là e non nella zona
autoritativa, il messaggio non è «manca, scrivilo» ma **«esiste, spostalo»** —
sono due azioni diverse, e dire quella sbagliata fa perdere un altro
pomeriggio. Il valore proposto è **quello già scritto**, con `-all` ammorbidito
in `~all`. Cinque test unitari coprono il caso, con i valori veri.

Questa è la seconda volta che la zona non autoritativa ci frega: era già
successa il 25/7 con SPF e DKIM in Plesk. Allora l'ho scritto in un documento;
adesso lo dice il programma, che è l'unico posto dove non si dimentica.

### ✅ SPF pubblicato e verificato — 15:38 (26/7)

Marco ha aggiunto il record nella zona ServerPlan (`immaginia.com`, TXT, id
1417161). Verificato sui resolver che contano:

| Resolver | SPF |
|---|---|
| `8.8.8.8` e `8.8.4.4` — quelli che usa Gmail | ✅ |
| `1.1.1.1` (Cloudflare), `9.9.9.9` (Quad9) | ✅ |

```
v=spf1 +a +mx +a:v02mup-primosugoogl.sphostserver.com ~all
```

E la valutazione torna: `+mx` → `mail.immaginia.com` → **77.39.213.118**, che è
esattamente l'IP da cui parte la posta. SPF **passa**.

> ✅ **Confermato da Marco: «la mail arriva».** Catena completa verificata dal
> vivo — pannello → SMTP ServerPlan → SPF → consegna in casella Gmail. Le email
> di Immaginia (recupero password, conferma indirizzo, inviti, passaggi di
> stato) funzionano.

Nota per il futuro, costata mezz'ora: interrogare direttamente
`ns1/ns2/ns3.dns4userver.com` (i record NS scritti *dentro* la zona) diceva
ancora «assente» mentre tutti i resolver pubblici avevano già il record. Quei
nomi **non sono** i server realmente delegati. La verifica va fatta sui resolver
pubblici — è quello che vede Gmail — non sui nomi che si leggono nella zona.

**Resta a Marco, ma non è più bloccante:** il DKIM (Plesk → Impostazioni posta
→ protezione DKIM in uscita, poi il record `default._domainkey` nella zona
ServerPlan) e il certificato Let's Encrypt per togliere la spunta. Con il solo
SPF Gmail accetta già.

### Pannello Livelli: tre difetti da una scelta sola (26/7)

Schermata di Marco su un menù bar. Il pannello rasterizzava **ogni** livello
con `toDataURL`. Sembra la scelta più uniforme, e produceva tre guasti insieme:

1. **I prezzi arrivavano tagliati.** «€4.50» diventava «€4.5C», «€4.00»
   «€4.0(». La rasterizzazione ritaglia sulla larghezza dichiarata
   dell'oggetto e i glifi sporgono: l'ultimo carattere veniva mangiato a metà.
   Un pannello che mostra prezzi sbagliati è peggio di un pannello senza
   anteprime.
2. **Le linee di separazione davano riquadri grigi vuoti.** Una linea è alta
   un pixel: l'anteprima è un'immagine 220×1, invisibile. Tre righe sembravano
   guaste ed erano solo linee.
3. Il testo rasterizzato era comunque **meno leggibile** di quello vero.

La regola giusta non è «tutto uguale», è **ogni cosa come si legge meglio**:
`utils/layer-preview.ts` (puro, 12 test) decide fra testo, immagine e icona.
Un testo si scrive — non si taglia mai e resta nitido a ogni zoom; una foto
resta un'anteprima, dove serve davvero; una linea mostra icona e nome.

Il troncamento è **nostro e con i puntini**, non lasciato al CSS: così si vede
che manca qualcosa, invece di scambiare un titolo tagliato per un titolo corto.

`test-layers` ha ora nella scena un prezzo e una linea — i due casi della
schermata — e verifica il **contenuto** («€4.50» si legge intero), non
l'aspetto.

### Corsa nel test dell'attività, trovata dalla CI (26/7)

`test-attivita` leggeva il parametro `limit` della richiesta **subito dopo**
che il contenitore era comparso, ma la fetch parte un istante dopo il
montaggio. In locale la differenza non si vede, sulla CI sì: due tentativi
rossi con `asked` a `null`, senza alcun difetto del prodotto. Ora si aspetta
che la richiesta parta. È la stessa classe di errore già corretta su
`test-board` il 25/7: il contenitore che compare non è il dato che arriva.

---

## ✅ RELEASE 2026.07.26-17 — generatore, critica, email e sesto split

Marco: «procedi fino a portare al completamento i punti da 1 a 8» — la coda
autonoma pubblicata con la release precedente. Chiusi tutti e otto, più le
impostazioni SMTP che aveva chiesto a parte.

### 1 · Le sezioni **già esistenti** della homepage si modificano

L'editor pagine sapeva **aggiungere** blocchi in fondo, non toccare l'esistente:
per cambiare il titolo dell'eroe bisognava ancora aspettare un rilascio. Ora
`lib/page-content.ts` conosce le cinque sezioni storiche (`hero`, `gratis`,
`how`, `prezzi`, `close`) e `applySectionOverrides` riscrive **solo il testo**
dentro il primo `<h1>/<h2>` e il primo `<p>` della sezione, lasciando intatto
il markup curato a mano.

Se la sezione non c'è o non ha quei tag, l'HTML torna **immutato**: meglio una
riscrittura che non si applica di una pagina rotta. Unit **20/20**.

### 2 · Collage: riempimento in blocco e scambio fra celle

`fillEmptyFrames` riempie tutte le celle vuote in **ordine di lettura** (righe
con tolleranza di 8 px, poi da sinistra a destra: è l'ordine in cui una persona
guarda un collage) con un solo salvataggio alla fine, invece di uno per foto.
`swapFrameImages` scambia due celle.

Il codice è nato dentro `use-editor.ts` ed è **uscito appena il budget ha
segnalato la crescita** → `utils/editor-frame-fill.ts`.

### 3 · Il modello dei sottotitoli è servito da noi

Prima esecuzione della trascrizione: i pesi arrivavano dall'hub di Hugging
Face. Funzionava, ma significava far aspettare l'utente su un dominio che non
ha scelto e comunicargli il suo indirizzo IP.

`scripts/fetch-remove-bg-model.mjs` è diventato **`scripts/fetch-models.mjs`**:
un elenco e una sola procedura, invece di un secondo script copiaincollato che
sarebbe divergito. Scarica BiRefNet **e** Whisper tiny (~43 MB, pesi ONNX più
i file di configurazione) in `public/models/`. Il build **non si ferma mai** se
un download fallisce: a runtime transformers.js ripiega sull'hub.

I **pesi** restano fuori da Git; le **configurazioni** sì, sono piccole e senza
di loro il self-host non farebbe nulla — c'è un budget che lo verifica, perché
cancellarle non romperebbe niente in modo visibile e nessuno se ne accorgerebbe.

### 4 · Diagrammi: etichette sui connettori

`setConnectorLabel` aggiunge una scritta a un collegamento; `midpointOf` calcola
il punto di mezzo **lungo la linea** e non fra i due estremi — su un connettore
a gomito la differenza è tutta, perché la media dei capi cade fuori dal
percorso. Il link fra oggetti conosce ora tre parti (`line`, `head`, `label`),
così spostando una casella si muove anche l'etichetta. Unit **29/29**.

Il testo dentro la forma esisteva già (`utils/shape-text.ts`): verificato,
non riscritto.

### 5 · Sesto split e debito TypeScript

`utils/editor-shape-image.ts`: **300 righe** — foto dentro la sagoma, pan e
zoom lì dentro, propagazione sui figli di un gruppo. Era il blocco più denso
rimasto nell'hook ed era anche il punto con più `as any` del progetto: ora sono
quattro tipi con un nome (`PatternFill`, `FillableObject`, `ShiftState`,
`ShiftCanvas`).

`use-editor.ts`: **3.095 → 2.686 righe** in giornata, con tre estrazioni. Il
tetto è sceso ogni volta insieme al file. `as any` nel progetto: **260 → 247**.

### 6 · «Chiedo una critica» dove il lavoro si guarda

Le regole stavano in `lib/critique.ts` e le rotte in `api/portfolio`, ma non
c'era **nessun posto dove scriverne una**: la critica esisteva solo come elenco
su `/reputazione`, cioè dopo. Ora il modulo è su `/d/[id]`, sotto il lavoro.

L'autore non critica sé stesso, chi non è entrato legge ma non scrive, e un
voto senza spiegazione viene rifiutato con una frase — non con un codice.

Un difetto vero trovato dalle verifiche: il modulo leggeva il login da
`useSession` nel browser, e per un istante mostrava «accedi per scrivere una
critica» **a chi era già dentro**. Ora `signedIn` viaggia con il disegno,
dal server che lo sa già — un dato solo, nessun secondo indovino.

### 7 · Email di invito e di passaggio di stato

`sendTeamInviteEmail` e `sendStageEmail` con un involucro grafico condiviso.
`getStageRecipients` **esclude chi ha fatto la mossa**: avvisare qualcuno di
ciò che ha appena fatto lui è il modo più veloce per far ignorare le notifiche.

L'invio è *fire-and-forget*: un server di posta lento non deve mai far
attendere chi ha premuto «invita».

### 8 · Generatore di immagini con pagina propria

Esisteva solo in un pannello laterale dell'editor: per provarlo bisognava
creare un progetto. Chi cerca «generatore immagini AI gratis» non farà mai quei
passi. Ora c'è **`/genera-immagini`**, come `/rimuovi-sfondo`.

Le **proporzioni arrivano al modello** (`ratio` sulla rotta `generate-image`,
lati multipli di 16): un 16:9 generato è composto diversamente da un quadrato
ritagliato dopo. Gli **stili non sono filtri** ma frasi in inglese aggiunte in
coda al testo — mai in testa, perché il soggetto scelto dalla persona deve
contare più di una nostra preferenza estetica.

I **limiti sono in pagina**: coda condivisa, 8 immagini al minuto, «schnell»
significa pochi passi di calcolo, e le immagini non vengono salvate da nessuna
parte. Unit **16/16**.

Stessa correzione della critica, trovata dalla stessa verifica: il login lo
legge il **server** e scende come proprietà. Il ramo «già entrato» si prova su
`/dev/genera-preview`, perché con la sessione decisa dal server una sessione
finta nel browser non verrebbe nemmeno guardata — e un test che finge di
provare qualcosa è peggio di un test che manca.

### Extra · SMTP dal pannello Admin (chiesto da Marco a parte)

Prima l'invio si configurava solo con le variabili su Vercel, e `SMTP_PASS` è
marcata «Sensitive»: **non era più rileggibile nemmeno dal proprietario**.

`/admin` → «Email in uscita (SMTP)». La password si salva **cifrata**
(AES-256-GCM, chiave derivata da `AUTH_SECRET`) e **non torna mai indietro**:
campo vuoto significa «lascia quella che c'è», non «cancellala». C'è una
**prova di invio vera**, perché «salvato» e «funziona» sono due cose diverse, e
quando il server rifiuta si riporta **il suo messaggio** — è la cosa più utile
che abbiamo. Solo superuser. Migrazione `v24`, tabella `app_setting`. Unit
**20/20**.

### Verifica

`tsc` pulito · eslint pulito · unit **323/323** · budget rispettati (tetto di
`use-editor.ts` **abbassato** a 2.686) · `npm run staging` verde · tre suite
e2e nuove (`test-critica`, `test-admin-smtp`, `test-genera-immagini`)
registrate in `test:e2e:social`.

---

## ✅ RELEASE 2026.07.26-16 — otto cantieri, changelog e guida di migrazione

Marco: «procedi fino a portare al completamento i punti da 1 a 8». Fatti tutti.

### 1 · «La tua attività» ha una pagina sua

Era un accordion chiuso in fondo alla Dashboard: competeva con progetti e
modelli, allungava la pagina che si apre più spesso, e per vederlo bisognava
sapere che c'era. Ora è `/attivita`, dal menu sotto l'avatar.

Non è un semplice spostamento: la cronologia è **raggruppata per giorno** —
«che cosa ho fatto martedì» è la domanda vera, e un elenco piatto non la lascia
rispondere — con oggi e ieri riconosciuti, un riepilogo in cima (quante azioni,
giorno più intenso, tipi più frequenti) e la riga che dice **a che serve quel
dato e chi lo legge**, scritta dove sta il dato e non solo nell'informativa.

`lib/activity-view.ts` puro, con l'istante «adesso» passato da fuori così i
test non cambiano risultato col passare dei giorni. Unit **12/12**.

### 2 · Collage fotografico

Otto disposizioni (due affiancate, griglie 2×2 e 3×3, una grande e due piccole,
striscia, storia…), quattro formati e lo spazio fra le foto regolabile.

La scelta che conta: **ogni cella è una cornice porta-immagine vera**, non un
oggetto nuovo. Ci si trascina dentro una foto come in qualunque altra cornice,
si sposta e si ridimensiona da sola. Un tipo di oggetto in meno da mantenere, e
niente di nuovo da imparare per chi usa Immaginia.

Le griglie sono descritte a celle proporzionali, non a pixel: la stessa
disposizione funziona su un quadrato Instagram e su un A4. Il margine si toglie
dopo, così **due celle adiacenti hanno sempre lo stesso spazio in mezzo** —
l'errore classico è dimezzare i margini interni e ritrovarsi una griglia che
respira in modo diverso al centro e ai bordi. Unit **16/16**.

### 3 · Esc deseleziona, e i suggerimenti coprono anche gli Effetti

`Esc` mancava, ed è la scorciatoia che chiunque arrivi da un altro editor prova
per prima. Se un testo è in modifica non ci mettiamo in mezzo: lì Fabric la usa
già per uscire dal testo, e un solo Esc non deve fare due cose.

I coach-mark coprivano tre magie su quattro: gli **Effetti immagine** erano
l'unica senza presentazione. Ora sono quattro, e l'ordine è voluto — gli
Effetti vanno per ultimi perché sono i più facili da scoprire da soli.

### 4 · Quinto split e debito TypeScript

`use-editor.ts` da **3.095 a 2.960 righe**: pennello formato e ritaglio forma
sono usciti in `utils/editor-style-crop.ts`, che riceve canvas e save in modo
esplicito invece di leggerli dalla chiusura del hook — è ciò che li rende
leggibili senza avere in testa tremila righe di contesto.

Il modulo è nato **tipizzato**: `as any` da **265 a 260**. Tutti e due i tetti
sono scesi con i file. Un debito che cala e un tetto che resta fermo non
misurano niente.

### 6 · Le sezioni pubblicate compaiono davvero sulla homepage

L'editor pagine esisteva dal 25/7 e salvava contenuti, ma **nessuna pagina li
leggeva**: si poteva pubblicare e non cambiava niente. Adesso la landing legge
i blocchi pubblicati e applica il tema.

Il markup **non** viene salvato nel database: si salvano contenuti (titolo,
testo, pulsante) e l'HTML nasce ogni volta da noi. È la stessa ragione per cui
l'editor non ha un campo HTML libero — se il markup arrivasse dal database,
chiunque ottenga l'accesso admin lascerebbe uno script nel browser di ogni
visitatore. Doppia porta: `sanitizePageContent` in ingresso, escape completo in
uscita. Se il segnaposto non c'è, l'HTML resta **immutato**: meglio una landing
senza le sezioni nuove che una landing rotta. Unit **13/13**.

### 7 · Trascrizione automatica dei sottotitoli, in locale

**L'audio non esce dal browser.** È la ragione per cui questa funzione esiste
così e non chiamando un servizio: una traccia audio è fra le cose più personali
che si possano caricare, e mandarla a un fornitore per ottenere dei sottotitoli
sarebbe un prezzo sproporzionato.

ffmpeg (già lì) estrae una traccia WAV mono a 16 kHz dell'**intero montaggio**
— i tempi devono riferirsi al video finale, non alla singola clip, e le
immagini contribuiscono silenzio della loro durata perché i tempi non slittino.
Poi Whisper tiny gira nel browser con lo stesso runtime di rimuovi-sfondo.

Il pannello **dichiara l'attesa prima di cominciare** (quanto scarica, quanto
può volerci) e dice che i sottotitoli vanno **riletti**: «tiny» capisce bene un
parlato pulito e fatica con rumore, accenti marcati e voci sovrapposte.
Prometterlo infallibile sarebbe una bugia. Se fallisce, i sottotitoli già
scritti **restano dove sono**. Unit **14/14**.

### 8 · Diagrammi che si sistemano da soli

«Sistema il diagramma» dispone le caselle a livelli seguendo le frecce: chi non
ha frecce entranti è un inizio, e nessuna casella finisce mai *prima* di
qualcosa da cui dipende. I livelli sono **centrati** fra loro — è ciò che fa
sembrare un diagramma costruito e non buttato lì. Gli anelli non mandano in
tilt il calcolo: un processo che ricomincia è legittimo, non un errore.

E le linee che attraversano una casella la **scavalcano**, spostando il tratto
centrale. Non è un routing completo, ed è una scelta: un A* su griglia darebbe
percorsi migliori ma imprevedibili, e in un diagramma la sorpresa è il difetto
peggiore. Quando non c'è via d'uscita si tiene il tracciato diretto — una linea
brutta è meglio di una linea che sparisce. Unit **24/24**.

### 📖 Changelog pubblico — «dove trovo la changelog?»

Non c'era. Le release erano scritte in `ROADMAP.md` e `CONTINUA.md`, cioè in
due documenti di lavoro che nessun utente aprirà mai.

Ora c'è **`/changelog`**: le versioni con data, titolo e voci marcate Nuovo ·
Migliorato · Corretto, scritte per chi usa Immaginia — niente nomi di file,
niente sigle. Raggiungibile dal footer della homepage e dalla roadmap, ed è
nella sitemap. L'elenco vive in `lib/changelog.ts` così è leggibile anche dai
controlli di coerenza senza duplicarlo.

### 🚚 Guida di migrazione passo passo

`docs/MIGRAZIONE-PASSO-PASSO.md`: otto passi, ogni comando da incollare e la
risposta attesa. `CUTOVER-SERVERPLAN.md` spiega **perché**; questo spiega
**cosa digitare**.

I passi 0–4 **non toccano la produzione** e si possono fare in giorni diversi.
Il passo 0 è la verifica del backup, ed è il più importante: un backup non
verificato non è un backup, è una speranza. Solo il passo 6 cambia i DNS, ed è
reversibile in cinque minuti grazie al TTL abbassato prima.

### 📄 `CONDIVIDERE-CON-CHATGPT.md` riscritto

Il prompt-tipo diceva ancora «repo pubblico» e «Next.js 14». Ora dichiara che
il repository è **privato**, riporta le regole vere (i18n su 32 dizionari,
testi grandi, migrazioni idempotenti, modelli che girano nel browser) e
aggiunge una tabella su **che cosa incollare** in pratica: l'errore più comune
è incollare troppo, perché un assistente che riceve trenta file deve indovinare
quali contano.

**Verifica della release:** unit **275/275**, staging completo verde su tutte e
sei le suite, `npx tsc --noEmit` pulito, lint a zero avvisi, budget rispettati
con **due tetti abbassati** (use-editor e `as any`).

## 📌 RICHIESTE NUOVE DI MARCO (26/7) — da fare

### 1 · «Attività recente» esce dalla Dashboard e diventa una pagina sua

Oggi `ActivitySection` è incollata in fondo alla Dashboard
(`app/(dashboard)/dashboard-client.tsx`), dove compete con progetti e modelli
per l'attenzione e allunga la pagina che si apre più spesso.

**✅ Fatto (26/7):** pagina dedicata (`/attivita`) raggiungibile dal **menu sotto
l'avatar** (`features/auth/components/user-button.tsx`), con la cronologia
completa e non solo le ultime righe. La Dashboard resta per creare, non per
guardarsi indietro.
Stato: ✅ **fatto** nella release 2026.07.26-16.

### 2 · Funzioni da studiare guardando Pixlr

Marco ha segnalato `pixlr.com/it`. Le voci che ha elencato, con lo stato
onesto di ciascuna da noi:

| Funzione Pixlr | Da noi oggi | Nota |
|---|---|---|
| Editor immagini | ✅ c'è (editor + Effetti V2 + livelli magici) | il nostro è il cuore del prodotto |
| Generatore immagini | 🟡 c'è via provider gratuiti nell'AI sidebar | manca una pagina dedicata come la loro |
| Creatore collage fotografico | ✅ **fatto (26/7)** | otto disposizioni, quattro formati, spazio regolabile; ogni cella è una cornice vera |
| Generatore video | ⬜ da valutare | costoso e senza provider gratuiti seri: rischio promessa non mantenuta |
| Generatore suoni | ⬜ da valutare | idem; utile solo se legato ai video |
| AI face swap | 🛑 **da non fare** | è la funzione con cui si fabbricano volti falsi di persone vere: nessun beneficio che giustifichi quel danno |
| Community | 🟡 già nostra e più avanti della loro | galleria, profili, follow, critica e reputazione |

**Priorità suggerita:** collage → pagina dedicata al generatore immagini →
il resto solo se emerge una richiesta vera.
Stato: ⬜ **da decidere insieme** (il face swap resta escluso per scelta).

### 3 · Correzioni fatte il 26/7 su segnalazione di Marco

- **«Diagnostica storage R2» si chiamava male.** Il nome faceva credere che
  servisse configurare Cloudflare R2, quando la decisione presa il 24/7 è
  l'opposto: lo storage sarà **SeaweedFS sul VPS**. Ora il pannello si chiama
  **«Diagnostica storage (S3)»**, dice che *oggi non c'è niente da
  configurare* e spiega che la `STORAGE_SECRET_KEY` mancante conterrà il
  segreto di SeaweedFS al cutover. Il pannello resta perché **al cutover
  servirà**: è lo strumento con cui si verifica che SeaweedFS risponda
  davvero. ✅ **Fatto**
- **`docs/CONDIVIDERE-CON-CHATGPT.md` era sbagliato.** Diceva «il repository è
  già pubblico»: è **privato** (verificato). Era scritto il 19/7 e mai
  ricontrollato. Corretto, insieme al consiglio di incollare link a GitHub,
  che con un repo privato non funziona. ✅ **Fatto**

### 4 · Migrazione senza chiave per il superuser (26/7) — sbloccato Marco

Marco non riusciva a eseguire la migrazione. La colpa non era sua: su Vercel
`ADMIN_SETUP_KEY` è marcata **«Sensitive»**, e Vercel le variabili sensibili
**non le mostra mai più** dopo il salvataggio — nemmeno al proprietario. Gli
avevo scritto «clicca l'occhio per vederla»: quell'occhio non esiste. Il
risultato era che l'unica persona autorizzata non poteva migrare.

**Correzione:** `GET /api/admin/migrate` ora accetta **la chiave oppure la
sessione superuser**. Dal pannello basta premere il pulsante.

Perché non indebolisce niente: una sessione superuser può già cambiare i ruoli
e leggere tutto il pannello, e la migrazione è idempotente e non tocca i dati.
La chiave resta indispensabile per il **bootstrap** — a database vuoto la
colonna `role` non esiste ancora, quindi nessun superuser esiste e solo la
chiave apre la porta. Il campo per digitarla compare **solo** quando il server
risponde davvero 401, non più a ogni accesso dalla sessione.

Gate aggiornato in `test-abuse-console.mjs`: due percorsi distinti — superuser
che migra **senza** header (e senza vedere il campo chiave), e database appena
creato che risponde 401 e allora sì chiede la chiave. ✅ **Fatto**

### 5 · Diagnostica storage: tre esiti invece di due, e pannello estratto (26/7)

Il pannello diceva «oggi non devi configurare niente» e subito sotto mostrava
un **❌ rosso**. Le due cose non possono stare insieme: un rosso su uno stato
previsto insegna a ignorare i rossi, ed è così che poi si ignora quello vero.

Ora gli esiti sono **tre**:
- 🟢 **verde** — scrittura, rilettura e cancellazione riuscite;
- ⏳ **grigio** — storage non ancora configurato: **previsto**, le miniature
  restano nel database e il sito funziona;
- ❌ **rosso** — storage configurato che **non risponde**: quello sì è un guasto.

Nello stesso giro ho **restituito il debito** dichiarato poche ore prima: la
diagnostica è uscita da `admin/page.tsx` in `admin-storage-panel.tsx`, il file
è sceso da **1.208 a 1.059 righe** (sotto anche al tetto storico di 1.190) e il
tetto è stato **riabbassato con lui**, non lasciato alto. Un budget che si alza
e non torna mai giù smette di significare qualcosa. ✅ **Fatto**

## ✅ RELEASE 2026.07.25-15 — team e Kanban, sottotitoli, app, reputazione, diagrammi

Cinque blocchi chiesti da Marco, tutti portati a termine.

### 1 · Team, ruoli, Kanban, revisione e approvazioni

Nuova **Bacheca** (`/board`): i progetti attraversano quattro colonne — Bozza,
In lavorazione, In revisione, Approvato — e ogni progetto ha un team con ruoli.

Il principio che regge tutto: **chi approva non è chi esegue**. Il ruolo
`Redattore` può lavorare e mandare in revisione, ma **non** approvare. Un flusso
in cui l'autore approva il proprio lavoro non è un flusso di approvazione, è un
pulsante.

- I passaggi ammessi sono un elenco chiuso: da Bozza **non** si salta ad
  Approvato — se si potesse, la revisione sarebbe facoltativa e quindi inutile.
  Da Approvato si torna solo In lavorazione: riaprire significa rimetterci le
  mani, non rimettere in coda.
- **Le colonne raggiungibili le calcola il server** e le manda al client
  (`canMoveTo`): così un pulsante non può promettere qualcosa che verrà poi
  rifiutato. Il permesso viene comunque ricontrollato al momento dell'azione.
- Ogni rifiuto arriva **già scritto in italiano** dal server: l'interfaccia lo
  mostra, non lo inventa.
- Il **proprietario non è una riga** di `project_member`: è già `project.userId`.
  Duplicarlo creerebbe due verità sullo stesso fatto, e prima o poi
  divergerebbero. La proprietà non si assegna dal menu dei ruoli.
- Si invita chi ha **già un account**: mandare inviti per email è un altro
  lavoro (SMTP) e fingerlo sarebbe peggio che non averlo — infatti lo diciamo.

Unit **19/19** su permessi e transizioni, e2e `e2e/test-board.mjs` **22/22**.

### 2 · Sottotitoli video temporizzati, SRT/VTT, burn-in

Lo Studio Video aveva già un testo per clip. Non basta: **il testo segue il
montaggio, il sottotitolo segue la voce**. Deve poter comparire a metà clip,
finire prima, e uscire in un file che altri programmi aprono.

- `lib/subtitles.ts` (puro): legge e scrive **SRT e WebVTT**, con i due formati
  di tempo (virgola e punto), ritorni a capo di Windows compresi. Una riga
  rovinata viene saltata: un file quasi buono deve restare utile.
- **Controlli di leggibilità** che segnalano senza bloccare: sotto 0,7s non si
  fa in tempo a leggere, oltre 21 caratteri al secondo si legge a fatica, più di
  due righe coprono l'immagine.
- **Sovrapposizioni tolte da sole**: due sottotitoli insieme sullo schermo si
  coprono a vicenda, meglio accorciare il primo di un decimo di secondo.
- **Copione distribuito**: si incolla il testo e viene diviso sul video con
  tempi proporzionali. Non è trascrizione automatica (serve un modello): è il
  caso vero di chi ha già il copione e non vuole scrivere quaranta tempi a mano.
- **Burn-in**: i sottotitoli si imprimono nell'immagine con un PNG trasparente
  per sottotitolo, sovrapposto solo nel suo intervallo. Niente `drawtext` né
  `subtitles`: il core ffmpeg.wasm non porta font né libass, e un filtro assente
  fallirebbe **in silenzio** lasciando il video senza sottotitoli. Se
  l'impressione non riesce, **lo diciamo** invece di consegnare un file muto.
- Dettaglio d'insieme: se in quel tratto c'è un sottotitolo, il titolo di clip
  in basso **sale**, sia nell'anteprima sia nell'export. Due testi sovrapposti
  non si leggono né l'uno né l'altro.

Unit **31/31**, e2e `e2e/test-video-subtitles.mjs` **16/16**.

### 3 · Preparazione Capacitor: deep-link, icone, splash, checklist store

Tutto ciò che si poteva fare **senza gli account** è fatto (`docs/CAPACITOR.md`).

- `lib/deep-links.ts` (puro): decide quali link aprono l'app. Il punto è di
  sicurezza, non di comodità — se l'app aprisse nel proprio webview qualunque
  indirizzo le venga passato, una pagina straniera comparirebbe dentro la
  cornice di Immaginia, con la sessione dell'utente intorno. Fuori dal nostro
  dominio si esce nel **browser di sistema**, dove la barra degli indirizzi si
  vede. Respinti: `javascript:`, `data:`, `file:`, gli indirizzi con credenziali
  dentro (`https://www.immaginia.com@evil.example`) e i domini che ci somigliano.
- `scripts/gen-app-icons.mjs`: icone e schermate di avvio dal marchio vero, con
  i vincoli veri dei negozi (1024 senza trasparenza per iOS, primo piano entro
  il 66% per l'icona adattiva Android, avvio quadrato 2732).
- `scripts/gen-app-links.ts`: genera `apple-app-site-association` e
  `assetlinks.json` **dalla stessa lista** di percorsi che usa l'app. Senza Team
  ID e impronta di firma restano **modelli** in `mobile/well-known/`: iOS mette
  in cache l'AASA per giorni, pubblicarne uno finto rompe i collegamenti anche
  dopo averlo corretto.
- Nella checklist è scritto anche ciò che è scomodo: Apple respinge le app che
  sono solo un sito in una cornice (**linea guida 4.2**), servono fotocamera,
  condivisione di sistema e salvataggio nel rullino; Google Play chiede **12
  tester per 14 giorni** ai nuovi account, ed è il vincolo che allunga di più i
  tempi.

Unit **18/18** sui collegamenti profondi.

### 4 · Portfolio, critica strutturata, reputazione e opportunità

Nuova pagina **Reputazione e opportunità** (`/reputazione`).

- **Critica strutturata**: cinque assi con voto da 1 a 5, più due campi
  obbligatori — che cosa funziona e che cosa cambieresti. **Niente numeri senza
  parole**: un 2 su 5 senza spiegazione non insegna nulla, ferisce e basta. E
  serve sempre almeno un pregio, non per gentilezza obbligata ma perché chi deve
  trovare la cosa riuscita guarda il lavoro davvero. Copiare la stessa frase nei
  due campi non aggira la regola.
- **Reputazione da fatti verificati, non da like**: critiche dichiarate utili da
  chi le ha ricevute, progetti approvati **da un altro**, lavori pubblicati,
  remix ricevuti, livello Quest. Ogni fonte ha un tetto — nessuna si coltiva
  all'infinito — e **ogni punto ha una riga che dice da dove viene**: un
  punteggio che non si può spiegare non si può nemmeno contestare.
- Chi è appena arrivato **non è «poco affidabile», è senza dati**: sono due cose
  diverse, e il numero da solo non le distingue. Sotto la soglia di prove il
  livello resta «Nuovo» e la pagina lo scrive.
- **Disponibilità e richieste**: si dichiara se si è disponibili e che cosa si sa
  fare; ogni abbinamento porta con sé **il perché**, e chi è escluso sa perché lo
  è. **Nessun prezzo, da nessuna parte**: pagamenti e contratti sono una
  decisione commerciale che Marco non ha ancora preso, e un mezzo marketplace
  nascosto sarebbe la cosa più difficile da smontare dopo.
- Effetto collaterale utile: le metriche Quest sono state estratte in
  `lib/server/quest-metrics.ts` e ora hanno **una fonte sola** — calcolarle due
  volte avrebbe prodotto due Quest diverse.

Unit **30/30**, e2e `e2e/test-reputation.mjs` **21/21**.

### 5 · Diagrammi con connettori e strumenti pro

Nuovo strumento **Diagramma** nell'editor.

Un connettore non è una linea fra due punti: è un **legame fra due oggetti**. Se
una casella si sposta, la linea la segue; se si ingrandisce, si riattacca al
bordo nuovo. È questa la differenza fra un disegno e un diagramma — ed è il
motivo per cui non salviamo coordinate, ma le ricalcoliamo dai due riquadri.

- Sei forme di flusso originali (processo, decisione, inizio/fine, dati,
  documento, archivio), ognuna con la spiegazione di **a che cosa serve**.
- Tre forme di connettore: dritto, squadrato ad angolo retto, curvo con uscita
  perpendicolare al lato. Il lato di aggancio lo sceglie la geometria, come
  farebbe l'occhio.
- Il connettore **non si può trascinare**: trascinarlo lo staccherebbe dalle
  caselle, cioè esattamente ciò che un connettore non deve poter fare. E sta
  **sotto** le caselle: una linea sopra il testo rende il diagramma illeggibile.
- Se una casella viene eliminata, il connettore orfano **sparisce con lei**: una
  freccia appesa al vuoto è peggio di nessuna freccia.
- **Strumenti pro sul foglio**: allineamento (sinistra, centro, alto, metà) e
  spazi uguali in orizzontale e verticale, presi dall'editor e messi dove
  servono. In un diagramma contano più che altrove: caselle storte si leggono
  come un errore, non come uno stile.
- Il ridisegno passa da `requestAnimationFrame`: durante un trascinamento
  l'evento arriva decine di volte al secondo, e ricalcolare a ogni evento
  farebbe scattare il movimento.

Unit **19/19**, e2e `e2e/test-diagram.mjs` **17/17**, contratto plugin **11/11**
e barra strumenti **10/10** (24 strumenti registrati).

**Serve da Marco:** eseguire la **migrazione** da `/admin` — questa release
aggiunge `project_member`, `project.stage`, `critique`, `creator_profile` e
`brief`. Finché non gira, Bacheca e Reputazione restano vuote **senza errori**,
come previsto.


**Verifica della release:** unit **196/196**, staging completo verde su tutte e
sei le suite (social 22/22, editor 31/31, smoke 10/10, prodotto, accessibilità,
SEO 26/26 pagine pulite), `npx tsc --noEmit` pulito, lint a zero avvisi e budget
di qualità rispettati.

### Due test resi affidabili, non silenziati (25/7)

La CI ha segnato rosso su due prove che in locale erano verdi. Nessuna delle
due era un difetto del prodotto: erano **controlli istantanei su cose che
arrivano dopo**.

- `test-board`: aspettava il contenitore della bacheca, che compare subito, e
  poi contava le colonne, che compaiono quando risponde il server. Su una
  macchina lenta misurava il momento sbagliato. Ora aspetta il contenuto.
- `test-mobile-recovery`: `isVisible()` non aspetta nulla, e la pagina dei
  messaggi si ridisegna quando arriva la conversazione. Ora si aspetta che
  composer e ritorno all'elenco compaiano, e **l'attesa riuscita è la
  verifica**. Verificato con sette esecuzioni consecutive verdi (prima
  falliva 2 volte su 5).

- **La lingua dei test va fissata.** L'ultimo rosso della CI non era un difetto
  del prodotto: la macchina di GitHub ha il browser in inglese, l'interfaccia
  rispondeva «Editor» e il controllo cercava «Redattore». Le quattro prove
  nuove ora impostano `immaginia.lang = "it"` all'avvio, come già faceva
  `test-mobile-recovery`.

Le attese non nascondono nulla: se l'elemento non arriva, il test fallisce lo
stesso — solo per il motivo vero.

### Trappola operativa trovata e chiusa (25/7)

Due giri di verifiche sono risultati rossi **per niente**: sulla porta 3000 era
rimasto acceso un `next start` di una sessione precedente. `npm run staging`
avviava il proprio server, quello falliva in silenzio, e le suite giravano
contro una **build vecchia** — con fallimenti in pagine che non avevo toccato.

Ora `scripts/staging.mjs` **si ferma prima di partire** se qualcosa risponde già
su quella porta, e dice come chiuderlo. Un verdetto falso costa più di un
verdetto mancato.

### Cosa posso fare autonomamente adesso (coda aggiornata al 26/7, dopo la v17)

Gli otto punti della coda precedente sono chiusi da questa release, più le
impostazioni SMTP. Quello che resta, in ordine di utilità:

> **Punto 1 chiuso il 26/7.** Cronologia locale, «rigenera» e «apri
> nell'editor» sono live: `lib/generation-history.ts` (si conservano le
> **ricette**, non le immagini — un data URL da un megabyte riempirebbe lo
> spazio del browser in due generazioni) e `lib/image-to-project.ts`. Unit
> 16/16, e2e 24/24, staging verde.
>
> **Punto 2 chiuso il 26/7.** Inviti per chi non ha ancora un account:
> `lib/team-invite.ts`, token HMAC firmato con progetto, email, ruolo e
> scadenza a sette giorni. **Nessuna tabella nuova** — una tabella di inviti
> andrebbe migrata, ripulita dagli scaduti e tenuta in sincronia con le
> rimozioni: costo permanente per un dato che vive una settimana.
>
> Tre difese che valgono più della funzione: il token è **legato all'email**
> (un link finito in una chat di gruppo non apre il progetto a chi lo trova);
> il ruolo `owner` **non passa mai**, nemmeno con firma valida; la firma si
> verifica **prima** della scadenza, così a un token inventato non si conferma
> di aver indovinato il formato. E il link torna **sempre** al pannello, anche
> quando l'email è partita: se il server di posta è lento, chi invita lo manda
> a mano invece di restare bloccato.
>
> Unit 16/16, e2e 13/13, staging verde. Difetto trovato dai test e corretto: la
> pagina legge la sessione dal server — giusto — quindi i rami «entrato» non
> erano provabili con una sessione finta; spostati su `/dev/invito-preview`,
> come già fatto per il generatore.
>
> **Punto 3 chiuso il 26/7 — settimo split.** `utils/editor-decompose.ts`:
> la scomposizione di una foto in livelli (sfondo ricostruito, soggetto
> scontornato, ogni scritta come casella modificabile). Erano **tre funzioni in
> punti distanti** dell'hook che ricopiavano, ognuna a modo suo, le stesse due
> idee difficili:
>
> · **la geometria si eredita, non si ricalcola** — ereditando
>   `width/height/cropX/cropY` i livelli nuovi mostrano esattamente la stessa
>   regione, allineati pixel per pixel; è il motivo per cui funziona anche su
>   un'immagine ritagliata;
> · **una sola transazione, un solo annulla** — aggiungere oggetti fa scattare i
>   salvataggi automatici, e senza sopprimerli scomporre una foto in cinque
>   livelli diventerebbe cinque passi di Ctrl+Z.
>
> Ora si leggono vicine e le idee si spiegano una volta. `use-editor.ts`
> **2.686 → 2.447**; `as any` **265 → 238**, perché il blocco è uscito
> **tipizzato** e non solo spostato. Entrambi i tetti abbassati al valore esatto.
>
> **Punto 5 chiuso il 26/7 — notifiche in-app.** Due tipi nuovi
> (`project_invite`, `project_stage`) innestati sulla campanella che c'era già:
> nessuna infrastruttura nuova, solo due punti in cui `notify()` non veniva
> chiamato.
>
> Il perché: **l'email e la campanella raggiungono due persone diverse nello
> stesso momento.** Chi sta lavorando adesso vede il pallino rosso; chi tornerà
> domani trova l'email. Mandarne uno solo lascia scoperta metà delle persone —
> e un passaggio in revisione accade proprio mentre l'altro non sta guardando.
>
> `meta` porta il nome del progetto e la colonna d'arrivo: un avviso che dice
> «un progetto è cambiato» costringe ad aprire la bacheca per sapere quale. Il
> clic porta a `/board`, che è il posto da cui si agisce — al profilo di chi ti
> ha invitato non si fa niente. Chiavi in tutti e 32 i dizionari.
>
> **Analisi della concorrenza pronta e NON in roadmap:**
> `docs/ANALISI-CONCORRENZA-2026-07.md`. Nove voci con costo e confine,
> verificate nel codice prima di dichiararle mancanti. Aspetta la decisione di
> Marco su quali attivare: le tre che consiglio sono blend mode (mezza
> giornata), animazioni con export GIF/MP4, creazione in blocco da CSV.

| # | Blocco autonomo | Confine da non fingere completato |
|---:|---|---|
| 1 | ~~Generatore immagini: cronologia, «rigenera», «apri nell'editor»~~ **fatto il 26/7** | — |
| 2 | ~~Inviti al team per chi non ha ancora un account~~ **fatto il 26/7** | — |
| 3 | ~~Settimo split e riduzione degli `as any`~~ **fatto il 26/7** | — |
| 4 | ~~Timbro clone, bacchetta magica e cornici trascinabili in stile Adobe~~ **fatto il 26/7** | — |
| 5 | ~~Notifica in-app per invito e passaggio di stato~~ **fatto il 26/7** | — |
| 6 | Calibrazione MUSA V2 su dati simulati, replay storico e confronto | La calibrazione **vincente** richiede dati beta reali nel tempo |
| 7 | Azioni di moderazione vere collegate alla coda antifrode | Le regole definitive sono una scelta di prodotto tua |
| 8 | Editoriale completo en/it/pt/ru; infrastruttura arabo/RTL e CJK | QA madrelingua finale è una validazione esterna |
| 9 | Attestati condivisibili come immagine e pagina profilo dei traguardi | Nessuno |
| 10 | Voto/moderazione roadmap e ciclo ticket→rilascio | Regole editoriali definitive restano una scelta di prodotto |
| 11 | SDK plugin interno, permessi e sandbox preparatoria | Marketplace pubblico e firma terzi sono una fase successiva |
| 12 | Workflow n8n esportabili, SEO tecnico e monitoraggio release | Installazione remota/Search Console richiedono accessi proprietari |
| 13 | Adapter Redis/VPS del rate-limit già scritto: manca solo il collegamento | L'attivazione richiede l'infrastruttura, non altro sviluppo |
| 14 | Pagine dedicate agli altri strumenti (collage, sottotitoli, diagrammi), come si è fatto per il generatore | Nessuno |

---

## 🆕 DALL'ANALISI DELLA CONCORRENZA — approvata da Marco il 26/7

Le voci di `docs/ANALISI-CONCORRENZA-2026-07.md` entrano in roadmap.
**Marco ha accettato la proposta** («pacchetto da una giornata», poi le
animazioni) e ha aggiunto: *«puoi aggiungerli se li reputi interessanti, come
li reputo io»* — riferito ad A2, A4, B2, lavagna, calendario e verifica
contrasto. Quindi entrano **tutte**, in ordine di priorità, non solo le tre.

⚠️ La numerazione è quella dell'analisi **rifatta** sulle fonti primarie: `B3`
è l'export WebP, la lavagna è `B6`, il calendario `B7`. Nella prima stesura
erano diversi.

### Blocco A — il pacchetto da una giornata (approvato, primo da fare)

| # | Voce | Costo | Perché per prima |
|---|---|---|---|
| **B3** | ~~Export WebP~~ **fatto il 26/7** | — | — |
| **A3** | ~~Blend mode nell'editor~~ **fatto il 26/7** | — | — |
| **B5** | ~~Verifica contrasto sui design~~ **fatto il 26/7** | — | — |

> ### ✅ Pacchetto da una giornata — chiuso il 26/7
>
> **B3 · WebP.** E nel farlo è saltato fuori un difetto vero: `generateSaveOptions`
> aveva `format: "png"` **fisso**, quindi «Salva JPG» scaricava un **PNG chiamato
> `.jpg`** — file tre-cinque volte più pesanti del dovuto e rifiutati da chi legge
> l'intestazione invece dell'estensione. Il motivo è che `jpg` non esiste come
> tipo MIME: si scrive `jpeg`, e un canvas a cui si chiede «image/jpg» non dà
> errore, dà silenziosamente un PNG. Ora i formati sono una tabella sola con il
> nome MIME e la qualità giusti. Il WebP controlla il tipo del data URL prima di
> scaricare: se il browser non lo sapesse produrre lo **diciamo**, invece di
> ripetere lo stesso errore.
>
> **A3 · Fusione fra livelli.** `blend-modes.ts` (puro, 10 test) tiene le otto
> modalità che si usano davvero — il canvas ne offre 26, comprese cose che
> servono ai programmatori e a nessun altro — ognuna col **nome in italiano e
> una riga che dice a cosa serve**, non cosa fa: «Moltiplica» da solo non
> significa niente per chi non viene da Photoshop, ed è il nostro pubblico.
> Se un PSD porta una fusione che non offriamo, il valore **non si tocca** e si
> avvisa: cambiare in silenzio l'aspetto del file di qualcun altro è peggio che
> ammettere di non avere quella voce.
>
> **B5 · Leggibilità.** `contrast-check.ts` (puro, 14 test) applica le soglie
> WCAG vere — 4,5 per il testo normale, 3 per quello grande (24px, o 19 in
> grassetto) — e **quando il testo sta sopra una foto tace**: su mille colori un
> giudizio unico sarebbe finto. Il messaggio dice sempre cosa fare, compreso
> «ingrandiscilo a 24px, la soglia scende a 3:1».
>
> **Il tetto ha lavorato tre volte.** WebP costava 2 righe di impalcatura in
> `use-editor`: invece di alzarlo si è tolta l'impalcatura (`...exporters`), e
> ora **un formato nuovo costa zero righe** — il file è **sceso** aggiungendo
> una funzione. Per fusione e leggibilità sono nati `editor-blend.ts` e due
> sezioni che **tengono il proprio stato**; il tetto è salito solo delle 2+2
> righe di import e montaggio, che sono il costo minimo perché una funzione
> esista. Bilancio della giornata su `use-editor.ts`: **3.095 → 2.441**.

### Blocco B — la cosa che manca davvero

| # | Voce | Costo | Nota |
|---|---|---|---|
| **A1** | **Animazioni ed export animato (GIF/MP4)** | alto, 3–4 gg | **Non è «una dissolvenza»**: la documentazione di Polotno mostra un modello temporale sul documento — entrata/uscita/ciclo per elemento, i gruppi che compongono sopra i figli, durata per pagina, timeline globale |
| **C** | **Valutare WebCodecs al posto di ffmpeg.wasm** | medio | Da decidere **insieme ad A1, non dopo**: OpenVideo (1.749★) esporta MP4 nel browser con accelerazione hardware. Costruire le animazioni sopra ffmpeg.wasm significa un export lento proprio nel formato che il mercato chiede |

### Blocco C — lavoro utile, senza fretta

| # | Voce | Costo | Confine |
|---|---|---|---|
| **C1** | ~~Libreria di maschere pronte~~ ✅ **fatto (27/7)** | — | Nessuno. Abbiamo il meccanismo, manca il catalogo: si appoggia a maschere e cornici gia' fatte |
| **C2** | ~~Blocchi di contenuto~~ ✅ **fatto (27/7)**: intestazione, invito all'azione, citazione, piè di pagina | — |
| **C3** | ~~«I miei blocchi»~~ ✅ **fatto (27/7)**: nel browser, con il limite dichiarato nel pannello | — |
| **C4** | ~~Numeri e statistiche animati~~ ✅ **fatto (27/7)** | — | Nessuno |
| **C5** | ~~Ricolorare tutto il disegno in un clic~~ ✅ **fatto (27/7)** | — | Nessuno |

### Tabella D — il seguito sul traffico del database (27/7)

La misura del 26/7 (`scripts/db-egress-audit.mjs`) ha chiuso il problema più
grave — cinque pagine pubbliche che leggevano Neon a ogni visita — e ne ha
lasciati tre più piccoli, che finora erano rimasti in una frase invece che in
una riga di coda.

| # | Cosa | Perché conta | Costo |
|---|---|---|---|
| **D1** | ~~**Selezioni ridotte alle colonne che servono**~~ ✅ **fatto (27/7)**: pesate invece che contate, 4 pesanti → 0 | `.select()` senza argomenti porta via TUTTE le colonne. Su `project` questo significa portarsi dietro il JSON del disegno — che può pesare megabyte — anche quando alla lista serve solo il nome | **basso**, mezza giornata |
| **D2** | ~~**Liste di progetti alleggerite**~~ ✅ **fatto (27/7)** | È il caso peggiore di D1, e il più frequente: la dashboard le carica a ogni apertura | **basso** |
| **D3** | ~~**Stima del peso dei progetti**~~ ✅ **fatto (27/7)**: `scripts/project-weight.mjs` | Dal 26/7 il server toglie le immagini dal progetto al salvataggio, ma **nessuno sa di quanto sia sceso**. Un numero prima e dopo dice se il lavoro è servito, invece di lasciarlo credere | **basso** |

Nessuno dei tre richiede il tuo intervento, e nessuno tocca il database in
produzione per misurare: la lettura resta statica, per la stessa ragione del
26/7 — misurare consumando la quota che si sta cercando di salvare non ha senso.

| **B2** | ~~Creazione in blocco da CSV~~ ✅ **fatto (26/7)** | — | `csv-bulk.ts` (puro, 29 test) + `editor-bulk.ts`: segnaposto `{{nome}}`, lettore che regge punto e virgola, virgolette, a capo e BOM. Due modi: pagine fino ai posti liberi, o uno zip di PNG che non tocca il progetto |
| **B1** | ~~**Maschere vere sui livelli**~~ ✅ **fatto (26/7)** | — | `layer-mask.ts` (puro, 21 test) + `editor-mask.ts`: maschera nuova o da una forma già disegnata, si modifica spostando la forma vera, si rovescia, si toglie. Sbloccato A4 |
| **B4** | ~~Mockup di prodotto~~ ✅ **fatto (27/7)** | — | `product-mockups.ts` (puro, 11 test) + `editor-mockup.ts`: cinque prodotti disegnati in vettoriale DA NOI, quindi zero vincoli di licenza. Area di stampa a parallelogramma (affine esatta), ombre in `multiply` dopo la stampa |
| **A4** | ~~Penna / curve di Bézier~~ ✅ **fatto (27/7)** | — | `bezier-pen.ts` (puro, 21 test) + `editor-pen.ts`: clic angolo, trascina curva, maniglie speculari, chiusura sul primo punto. Motore a caricamento differito |

### Blocco D — dopo il cutover ServerPlan

| # | Voce | Costo | Confine |
|---|---|---|---|
| **A2** | Modifica simultanea in tempo reale | 1–2 sett. | **Richiede il VPS**: su Vercel Hobby un websocket non si tiene. Farla ora significa farla due volte |
| **B6** | Lavagna collaborativa | medio | **Dipende da A2**: senza modifica simultanea una lavagna serve a poco |
| **B7** | Calendario editoriale + social | medio | ⚠️ Calendario ed esportazione sì; la **pubblicazione automatica non è codice**: richiede approvazioni delle piattaforme e in alcuni casi società verificate |

### Nove voci che consiglio di NON inseguire

Livelli di regolazione, canali, Puppet Warp, Smart Object (Photopea è un clone
di Photoshop, non di Canva) · 40 formati file · documenti · costruttore di siti
· stampa e spedizione · avatar parlanti · video AI 4K · marketplace plugin ·
CMYK. Motivi nel documento.

### La lezione legale, scritta dove non si dimentica

**OpenPolotno è stato rimosso da GitHub il 7 luglio 2026 con una DMCA di
Polotno.** Era il clone open-source che tutte le liste citavano per primo.

Non ci riguarda direttamente — siamo nati da un template a licenza aperta e
abbiamo scritto un prodotto diverso — ma la regola va tenuta: **le funzioni si
rifanno, il codice no**. Dichiararsi «compatibile con le API di X», come faceva
OpenPolotno, è ciò che attira una richiesta. La regola 7 di `CLAUDE.md`
(MIT/Apache/BSD riusabile, GPL/AGPL/CC-NC solo ispirazione) ci protegge già.

**Serve Marco (non posso farlo io):** ~~SPF~~ **fatto il 26/7** · DKIM nel
«Pannello DNS» di ServerPlan (la chiave la genera Plesk) · certificato Let's
Encrypt per il server di posta, per togliere la spunta sul certificato ·
~~credenziali SMTP~~ **fatto il 26/7** · accesso SSH al VPS e
autorizzazione Cloudflare per il cutover (guida passo passo pronta in
`docs/MIGRAZIONE-PASSO-PASSO.md`) · account Apple/Google e Team ID per l'app ·
decisione sulla licenza dei contenuti pubblici · decisione su pagamenti e
contratti prima di qualunque marketplace.

### Coda della v16 (chiusa dalla v17, conservata per la cronologia)

Gli otto punti chiesti da Marco sono chiusi. Quello che resta, in ordine di
utilità:

| # | Blocco autonomo | Confine da non fingere completato |
|---:|---|---|
| 1 | Portare **le sezioni esistenti** della homepage dentro l'editor pagine (oggi si aggiungono blocchi nuovi, non si modificano quelli storici) | Nessuno: interamente nel repository |
| 2 | Collage: riempimento con più foto in un colpo solo e trascinamento fra celle | Nessuno |
| 3 | Sottotitoli: self-hostare il modello di trascrizione in `/models` per non dipendere dall'hub alla prima esecuzione | Nessuno; allunga la build di qualche minuto |
| 4 | Diagrammi: testo dentro la forma che si adatta, ed etichette sui connettori | Nessuno |
| 5 | Sesto split e altra riduzione dei 260 `as any` | Nessuno |
| 6 | «Chiedo una critica» sulla pagina pubblica del lavoro, con notifica a chi risponde | Nessuno |
| 7 | Inviti al team via email e avvisi di passaggio in revisione | L'invio vero usa le credenziali SMTP già in tuo possesso |
| 8 | Pagina dedicata al generatore immagini, in stile Pixlr | I provider gratuiti hanno limiti da dichiarare onestamente |
| 9 | Calibrazione MUSA V2 su dati simulati, replay storico e confronto | La calibrazione **vincente** richiede dati beta reali nel tempo |
| 10 | Azioni di moderazione vere collegate alla coda antifrode | Le regole definitive sono una scelta di prodotto tua |
| 11 | Editoriale completo en/it/pt/ru; infrastruttura arabo/RTL e CJK | QA madrelingua finale è una validazione esterna |
| 12 | Timbro clone, bacchetta magica e cornici trascinabili in stile Adobe | Nessuno per la V1 locale |
| 13 | Attestati condivisibili come immagine e pagina profilo dei traguardi | Nessuno |
| 14 | Voto/moderazione roadmap e ciclo ticket→rilascio | Regole editoriali definitive restano una scelta di prodotto |
| 15 | SDK plugin interno, permessi e sandbox preparatoria | Marketplace pubblico e firma terzi sono una fase successiva |
| 16 | Workflow n8n esportabili, SEO tecnico e monitoraggio release | Installazione remota/Search Console richiedono accessi proprietari |
| 17 | Adapter Redis/VPS del rate-limit già scritto: manca solo il collegamento | L'attivazione richiede l'infrastruttura, non altro sviluppo |

**Serve Marco (non posso farlo io):** SPF e DKIM nel «Pannello DNS» di
ServerPlan · accesso SSH al VPS e autorizzazione Cloudflare per il cutover
(guida passo passo pronta in `docs/MIGRAZIONE-PASSO-PASSO.md`) · account
Apple/Google e Team ID per l'app · decisione sulla licenza dei contenuti
pubblici · decisione su pagamenti e contratti prima di qualunque marketplace.

### Cosa posso fare autonomamente adesso (coda aggiornata al 25/7, dopo la v15)

I cinque blocchi 5-9 della coda precedente sono chiusi da questa release. Quello
che resta, in ordine di utilità:

| # | Blocco autonomo | Confine da non fingere completato |
|---:|---|---|
| 1 | Quinto split (`use-editor` 3.095 righe, sezioni Editor rimaste) e altra riduzione dei 265 `as any` | Nessuno: interamente nel repository |
| 2 | Portare i contenuti veri di homepage e landing dentro l'editor pagine, così ogni sezione diventa modificabile | Nessuno: interamente nel repository |
| 3 | Trascrizione automatica dei sottotitoli con Whisper **locale** (WASM), sull'onda del lavoro appena fatto | Nessuno per la V1 locale; i modelli cloud richiederebbero una chiave |
| 4 | Diagrammi: disposizione automatica delle caselle, connettori che evitano gli ostacoli, testo dentro la forma | Nessuno: geometria, tutta verificabile |
| 5 | Inviti al team via email (il ciclo SMTP esiste già per i ticket) e notifiche di passaggio in revisione | L'invio vero dipende dalle credenziali SMTP già in tuo possesso |
| 6 | Critica: pulsante «Chiedo una critica» sulla pagina pubblica del lavoro e notifica a chi risponde | Nessuno: interamente nel repository |
| 7 | Calibrazione MUSA V2 su dati simulati, replay storico e pannello di confronto | La calibrazione **vincente** richiede dati beta reali nel tempo |
| 8 | Azioni di moderazione vere (sospensione temporanea, limitazione) collegate alla coda antifrode | Le regole definitive sono una scelta di prodotto tua |
| 9 | Editoriale completo en/it/pt/ru; infrastruttura arabo/RTL e CJK | QA madrelingua finale è una validazione esterna |
| 10 | Timbro clone, bacchetta magica e cornici trascinabili in stile Adobe | Nessuno per la V1 locale |
| 11 | Attestati condivisibili come immagine e pagina profilo dei traguardi | Nessuno: interamente nel repository |
| 12 | Voto/moderazione roadmap, notifiche e ciclo ticket→rilascio | Regole editoriali definitive restano una scelta di prodotto |
| 13 | SDK plugin interno, permessi e sandbox preparatoria | Marketplace pubblico e firma terzi sono una fase successiva |
| 14 | Workflow n8n esportabili, SEO tecnico e monitoraggio release | Installazione remota/Search Console richiedono accessi proprietari |
| 15 | Adapter Redis/VPS del rate-limit già scritto: manca solo il collegamento | L'attivazione richiede l'infrastruttura, non altro sviluppo |

**Serve Marco (non posso farlo io):** migrazione da `/admin` dopo il deploy ·
SPF e DKIM nel «Pannello DNS» di ServerPlan · accesso SSH al VPS e
autorizzazione Cloudflare per il cutover · account Apple/Google e Team ID per
l'app · decisione sulla licenza dei contenuti pubblici · decisione su pagamenti
e contratti prima di qualunque marketplace.

## ✅ RELEASE 2026.07.25-14 — SEO, editor pagine e cutover pronto

Tre blocchi chiesti da Marco, tutti portati a termine.

### 1 · Audit SEO del sito live — da 2 errori e 100 avvisi a **zero**

Scritto `scripts/seo-audit.mjs`: legge la sitemap, scarica ogni pagina e
verifica ciò che i motori leggono davvero. Sul sito in produzione ha trovato
problemi **sistematici**, non sporadici:

| Problema | Che cosa comportava |
|---|---|
| `/gallery`, `/demo`, `/sign-up` con **lo stesso titolo** e canonical verso la home | Tre pagine diverse chiedevano a Google di non essere indicizzate come pagine proprie |
| Due modelli omonimi con titolo identico | Le due pagine competevano fra loro nei risultati |
| Titoli 62-75 e descrizioni 164-182 su **tutte** le pagine modello | Google li tronca a 60/160: nei risultati apparivano mozzati a metà parola |
| `og:image` assente su 6 pagine | Condividerle su WhatsApp o LinkedIn non mostrava alcuna anteprima |
| Nessun H1 su galleria, demo e registrazione | La pagina non dichiarava il proprio argomento |

Correzioni **alla radice**, non pagina per pagina: `lib/seo-meta.ts` accorcia
sul confine di parola solo quando serve; il catalogo numera i nomi duplicati
(`metaName`) senza toccare il nome vero del progetto; le pagine client hanno
ora un `layout.tsx` con metadati propri. Nota tecnica utile: **Next non eredita
`og:image` dal layout radice** quando la pagina definisce il proprio
`openGraph` — era la causa delle sei anteprime mancanti.

Sul build finale: **26/26 pagine pulite, zero errori e zero avvisi.** L'audit
entra in `npm run staging` come gate (`npm run test:seo`).

### 2 · Editor delle pagine statiche — variante **B+A**

Marco mi ha lasciato la scelta. Ho preso **B+A**: contenuti a blocchi più tema
a token. **Non** l'HTML libero, e il motivo è concreto: markup arbitrario
salvato e reso su pagine pubbliche è **XSS permanente** — chiunque ottenga
l'accesso admin anche per un minuto lascia uno script nel browser di ogni
visitatore, per sempre; e un tag non chiuso rompe la home per tutti.

Che cosa si può fare da `/admin` → **Pagine del sito**: cambiare titoli, testi,
pulsanti, immagini, **ordine** e **visibilità** delle sezioni; colore
principale, sfondo, raggio degli angoli e densità.

Scelte che contano più delle funzioni:
- **la homepage non dipende mai dal database**: se la tabella non c'è, il JSON
  è illeggibile o i blocchi sono zero, la pagina usa i suoi testi predefiniti;
- **niente salvataggio automatico**: queste pagine le vedono tutti, pubblicare
  dev'essere deliberato;
- **nascondi invece di cancellare**: `visible:false` conserva il testo;
- **ogni salvataggio è una versione nuova**, non una sovrascrittura;
- **le destinazioni dei pulsanti sono solo interne**: `javascript:`, `data:` e
  i link esterni vengono scartati — e il pannello mostra il campo svuotato
  invece di far credere che siano stati salvati;
- solo **superuser** può pubblicare.

Unit **15/15** (la metà sono tentativi di iniezione), e2e **21/21**. I gate
hanno trovato **due difetti veri**, entrambi corretti:

1. dopo «Pubblica» il messaggio di conferma spariva subito, perché il
   ricaricamento successivo lo azzerava — sembrava non fosse successo nulla;
2. **più grave**, trovato solo dallo staging completo: una risposta dell'API
   di forma inattesa (`history` assente) faceva **crollare l'intero pannello
   Admin**, portandosi via coda antifrode e migrazione. Un componente che vive
   dentro una pagina condivisa non può fidarsi della forma di ciò che riceve:
   ora il payload viene normalizzato, e un test verifica che con una risposta
   malformata il resto del pannello resti in piedi.

### 3 · Cutover ServerPlan — pronto da eseguire

- `docs/CUTOVER-SERVERPLAN.md`: configurazione SeaweedFS con **endpoint S3 solo
  su loopback** (un endpoint pubblico è superficie d'attacco inutile), sequenza
  reversibile a ogni passo, TTL abbassato a 300s prima di toccare i DNS —
  è ciò che rende il ritorno indietro questione di minuti.
- `scripts/migrate-thumbnails.mjs`: sposta le miniature dal database allo
  storage. **Prova a vuoto per difetto**, non cancella nulla, aggiorna la riga
  solo dopo aver **riletto** l'oggetto, riprendibile, a lotti con pausa.
- **Checklist di restore da provare PRIMA del cutover**, con tabella dei tempi
  misurati: un backup non verificato non è un backup, è una speranza.

Il codice non cambia al cutover: il provider è già S3-compatibile, cambia solo
`STORAGE_ENDPOINT`. È esattamente il motivo per cui non abbiamo configurato R2.

**Serve da Marco:** accesso SSH al VPS e autorizzazione Cloudflare. Nient'altro.

Verifica della release: `npm run check` verde (unit **79/79**), audit SEO
**26/26 pulite**, editor pagine **18/18**, notifica ticket **13/13**.

## ✅ RELEASE 2026.07.24-13 — notifica ticket e piano editor pagine

Due richieste nuove di Marco. La prima è **fatta e verificata**; la seconda è
**scritta come piano** perché prima serve una sua decisione.

### ✅ Notifica ticket nel pannello (fatta)

Il link **Ticket** in `/admin` porta ora il numero di ticket **aperti**.

- `GET /api/admin/tickets/count`: due COUNT e nulla più — nessun join, nessun
  elenco. Il badge la interroga ogni minuto, quindi doveva costare poco.
- **Zero aperti → nessun pallino.** Un badge che segna "0" è rumore, non
  informazione.
- **Priorità alta → rosso**, non un secondo numero da interpretare.
- Oltre 99 mostra "99+" invece di sfondare il bottone.
- **Se l'API fallisce il badge non inventa uno zero**: tiene l'ultimo valore
  buono, e se non ne ha mai avuto uno semplicemente non compare. Meglio
  nessuna informazione che un'informazione falsa che dice "nessuno ti scrive".
- Si aggiorna da solo ogni minuto **solo a scheda visibile**, e si riallinea
  subito quando torni sulla scheda.
- Gate `e2e/test-ticket-badge.mjs`: **13/13**, incluso il caso API rotta.

### ⬜ Editor delle pagine statiche (piano, serve una tua decisione)

Cambiare contenuti e tema di homepage e landing dal pannello, senza rilascio.
Tre varianti possibili con rischi molto diversi — **A solo tema**, **B blocchi
di contenuto** (consigliata), **C HTML libero** (XSS permanente su pagine
pubbliche). Tabella comparativa, raccomandazione e piano in tre fasi nella
sezione "Editor delle pagine statiche in Admin" più sotto.

Verifica della release: `npm run check` verde, notifica ticket **13/13**.

## ✅ RELEASE 2026.07.24-12 — cinque blocchi autonomi completati

Marco ha chiesto i punti **1–5 della coda, portati a termine senza fermarsi**.
Sono tutti chiusi e verificati. Nessuno dei cinque è stato "abbozzato": ognuno
ha codice, prove automatiche e un confine dichiarato di ciò che resta fuori.

### 1 · Quarto split — i file grandi continuano a scendere

| Da | A | Righe |
|---|---|---:|
| `app/admin/page.tsx` | `admin-sections.tsx` (le 5 sezioni analitiche) | 1.592 → **1.163** |
| `api/social.ts` | `social-collections.ts` + `social-messages.ts` | 1.454 → **1.117** |
| `properties-panel.tsx` | `properties/property-labels.ts` + `properties/use-image-shadow.ts` | 1.177 → **1.102** |

`as any` **279 → 265**: in `grid-guides.ts` dieci asserzioni sparse sono
sparite insieme alla loro causa — `closestSnap()` usa `for…of` invece di
`forEach`, così TypeScript non restringe più il risultato a `never`.

### 2 · Test, accessibilità, resilienza e staging riproducibile

- **`npm run staging`**: un comando che rifà *esattamente* GitHub Quality —
  build con `NEXT_PUBLIC_E2E`, server di produzione, le cinque suite nel loro
  ordine. Nato da un problema vero: su `npm run dev` React monta due volte e
  `test-analytics` falliva **senza alcuna regressione**. Documentato in
  `docs/STAGING.md`.
- **Nuovo gate `npm run test:resilience`** (20 controlli, bloccante): ogni
  modulo che parla in SQL raw deve degradare invece di rispondere 500, e chi
  propaga di proposito deve essere in un elenco motivato **e** davvero avvolto
  dal chiamante. Il gate ha trovato un difetto reale: i KPI prodotto facevano
  cadere l'intera sezione Admin per una sola query storta — ora ogni blocco
  degrada da solo.
- **Accessibilità 4 → 20 controlli di pagina**: dieci pagine raggiungibili
  senza account, su desktop **e** su telefono, con focus da tastiera e nessuno
  scorrimento orizzontale. Ha trovato **tre difetti reali mai coperti prima**,
  tutti corretti nella stessa release:
  · `/sign-up` — i link a Termini e Privacy dentro il paragrafo erano
    distinguibili **solo dal colore**: chi non percepisce quel contrasto non
    vedeva che fossero cliccabili. Ora sottolineati sempre, e il testo passa da
    11px a 13px (11px violava la regola UX del progetto).
  · `/termini` e `/privacy` — la nota finale era `slate-400` a 13px, sotto il
    rapporto 4.5:1. Ora `slate-600` a 14px.
  Sono difetti che vivevano da mesi su pagine legali e di registrazione: le
  quattro pagine dell'audit precedente non le toccavano.
- **Coverage estesa** da un modulo a sei (ranking, antifrode, segnali canvas,
  challenge, attestati, rate-limit) con soglie 95/90/85.
- Unit test **11 → 55**.

### 3 · Console antifrode e rate-limit distribuito

- `lib/abuse-detection.ts`: punteggio **puro** e spiegabile su sei segnali
  (like ripetuti dallo stesso account, account appena nati, self-like,
  commenti duplicati, raffiche, follow reciproci istantanei). Non blocca
  nessuno: produce un livello e ragioni in italiano.
- **I falsi positivi sono di prima classe.** Un'assoluzione non fa solo sparire
  il caso: alza l'asticella del 25% per quell'account (fino al doppio), così
  l'insegnante con trenta studenti che mettono like non torna in coda ogni
  giorno. Un caso grave resta grave anche dopo dieci assoluzioni.
- `GET /api/admin/abuse` + `POST /api/admin/abuse/review` (solo superuser),
  tabella `abuse_review`, console nel pannello con coda ordinata e motivi.
- `lib/rate-limit-store.ts`: il contratto è separato dall'implementazione e
  sostituibile con `setRateLimitStore()`. La diagnostica **dichiara** di essere
  per-istanza invece di millantare protezione che non c'è.

### 4 · MUSA V2 — segnali visuali, affinità, diversità, guardrail

- `lib/canvas-signals.ts`: la **cura** di un progetto letta dal suo JSON
  Fabric — elementi, respiro, baricentro, palette, caratteri. Locale,
  deterministica, zero costi, zero modelli. Non dice se un disegno è bello:
  dice se è composto.
- Calcolata **una volta alla pubblicazione** e salvata in
  `public_design.canvasSignals`; se la colonna non è ancora migrata, pubblicare
  funziona lo stesso.
- **Affinità personale** da comportamenti espliciti (segui l'autore, apri quel
  formato). Chi non è loggato ha affinità zero e vede MUSA V2 col suo solo
  nucleo comportamentale.
- **Guardrail scritti, non impliciti**: la cura vale al massimo 1,1 punti e
  pesa meno man mano che arrivano dati reali; l'affinità al massimo 0,9; la
  diversità di formato satura dopo quattro ripetizioni.
- Esperimento a **tre bracci** (beauty · MUSA V1 · MUSA V2): tenere V1 in gara
  è ciò che permette di attribuire un miglioramento ai segnali nuovi e non al
  solo cambiamento. Replay Admin a tre colonne.

### 5 · Quest V2 — challenge, notifiche sobrie, attestati

- **Tre sfide a settimana**, uguali per tutti, scelte in modo deterministico
  dalla settimana ISO: nessun cron, nessuna tabella, chiunque può ricalcolare
  quali erano le sfide di una settimana passata.
- Nessuna sfida premia il **tempo passato** dentro l'app — è un controllo
  automatico, non una promessa.
- **Notifiche sobrie per costruzione**: chiave del traguardo + indice UNICO su
  `quest_notice`; la notifica parte solo se l'inserimento è nuovo. Nessun
  promemoria, nessun "ti manca poco".
- **Attestati verificabili**: token firmati HMAC su `/attestato/<token>`,
  pubblici, senza login e senza database. Non scadono (certificano un fatto) e
  non portano mai l'email, solo l'@handle. Un token manomesso produce una
  pagina che dice chiaramente "non è valido".

### Cosa posso fare autonomamente adesso

| # | Blocco autonomo | Confine da non fingere completato |
|---:|---|---|
| 1 | Quinto split (`use-editor` 3.095, sezioni Editor rimaste) e altra riduzione dei 265 `as any` | Nessuno: interamente nel repository |
| 2 | Calibrazione MUSA V2 su dati simulati, replay storico e pannello di confronto | La calibrazione **vincente** richiede dati beta reali nel tempo |
| 3 | Azioni di moderazione vere (sospensione temporanea, limitazione) collegate alla coda antifrode | Le regole definitive sono una scelta di prodotto tua |
| 4 | Editoriale completo en/it/pt/ru; infrastruttura arabo/RTL e CJK | QA madrelingua finale è una validazione esterna |
| 5 | ✅ Team, ruoli progetto, Kanban, revisione e approvazioni — **fatto nella v15** | Restano gli inviti via email |
| 6 | ✅ Sottotitoli temporizzati, SRT/VTT e burn-in — **fatto nella v15** | Resta la trascrizione automatica con Whisper locale |
| 7 | ✅ Preparazione Capacitor: deep-link, icone, splash e checklist — **fatto nella v15** | Firma e pubblicazione store richiedono account intestati a te |
| 8 | ✅ Portfolio, critica, reputazione, disponibilità e opportunità — **fatto nella v15** | Pagamenti e contratti restano una decisione commerciale |
| 9 | ✅ Connettori e diagrammi di flusso — **fatto nella v15** | Restano disposizione automatica e generazione assistita |
| 10 | Timbro clone, bacchetta magica e cornici trascinabili in stile Adobe | Nessuno per la V1 locale |
| 11 | Voto/moderazione roadmap, notifiche e ciclo ticket→rilascio | Regole editoriali definitive restano una scelta di prodotto |
| 12 | SDK plugin interno, permessi e sandbox preparatoria | Marketplace pubblico e firma terzi sono una fase successiva |
| 13 | Workflow n8n esportabili, SEO tecnico e monitoraggio release | Installazione remota/Search Console richiedono accessi proprietari |
| 14 | Attestati condivisibili come immagine e pagina profilo dei traguardi | Nessuno: interamente nel repository |
| 15 | Adapter Redis/VPS del rate-limit già scritto: manca solo il collegamento | L'attivazione richiede l'infrastruttura, non altro sviluppo |

**Da fare dopo il deploy:** in `/admin`, pulsante **"Esegui la migrazione"**;
`tables` deve contenere `abuse_review`, `public_design.canvasSignals` e
`quest_notice`.

> ⚠️ **Il pulsante era inutilizzabile da sessione (24/7):** chi entra come
> superuser non ha la chiave in memoria e il pannello non offriva alcun modo
> per inserirla. Ora il riquadro la chiede, dice dove trovarla e la ricorda.
> La migrate continua a pretendere `ADMIN_SETUP_KEY` perché è il percorso di
> bootstrap: deve funzionare anche a database vuoto.
>
> ⚠️ **Diagnostica R2 (24/7):** `STORAGE_PUBLIC_URL` compariva in rosso fra le
> "chiavi indispensabili" pur essendo facoltativa: sembravano mancare due
> bloccanti invece di una. Ora la rotta distingue obbligatorie e facoltative e
> nomina la variabile esatta. Manca solo `STORAGE_SECRET_KEY` — finché non
> c'è, le miniature restano nel database: è il comportamento previsto, non un
> guasto.
>
> 🛑 **Non configurare R2 adesso (correzione Marco, 24/7).** Il piano
> infrastruttura ha già deciso: lo storage di produzione sarà **SeaweedFS sul
> VPS ServerPlan**, e «Cloudflare R2 resta soltanto un'eventuale destinazione
> off-site, **non un requisito di produzione**»
> (`docs/PIANO-INFRASTRUTTURA-ZERO-COSTI.md`). Le `STORAGE_*` non sono
> specifiche di R2: sono lo standard S3, quindi la stessa
> `STORAGE_SECRET_KEY` conterrà il segreto di SeaweedFS al cutover. Chiedere
> ora la chiave R2 era un residuo di prima di quella decisione: rimosso dalle
> cose da fare.
>
> ⚠️ **Correzione del 24/7:** la chiave della migrate si legge **solo**
> dall'intestazione `x-admin-key`. `/api/admin/migrate?key=…` aperto dal
> browser risponde **sempre 401** — `CLAUDE.md` lo documentava male e Marco ci
> è cascato al primo tentativo. Ora c'è il pulsante nel pannello (usa la chiave
> già in localStorage) e `CLAUDE.md` è corretto. Essere superuser non basta:
> la migrate richiede la chiave.

Verifica locale della release: `npm run check` verde (typecheck, lint, audit
runtime **0 vulnerabilità**, unit **55/55**, coverage 6 moduli, resilienza
**20/20**, coerenza roadmap, contratti, MCP, build e budget) e `npm run
staging` con tutte e cinque le suite del browser verdi.

## ✅ RELEASE 2026.07.24-11 — terzo refactoring e tipi di dominio

Primo blocco della coda autonoma della release precedente, eseguito per intero:
i quattro file più grandi del repository non contengono più il codice che li
faceva crescere, e i moduli estratti sono difesi da un budget bloccante.

### Che cosa è stato estratto (e dove vive adesso)

| Da | A | Righe |
|---|---|---:|
| `hooks/use-editor.ts` | `utils/editor-shape-factories.ts` — primitive, catalogo forme, bottoni, decori, frecce, linee stilizzate, cornici | 3.586 → **3.094** |
| `api/[[...route]]/admin.ts` | `lib/server/admin-migrations.ts` — l'intero DDL idempotente + `MIGRATED_TABLES` | 1.475 → **1.060** |
| `api/[[...route]]/social.ts` | `lib/server/social-graph.ts` — blocchi/silenzi, cuori, hashtag, amicizie, notifiche, profilo | 1.732 → **1.454** |
| `app/admin/page.tsx` | `admin-types.ts`, `admin-charts.tsx`, `admin-project-list.tsx` | 1.899 → **1.592** |

`createShapeFactories(...)` segue lo stesso schema già collaudato di
`createExporters(...)` e `createLayerImporters(...)`: dipendenze esplicite in
ingresso, risultato riversato nell'oggetto `Editor` con lo spread. Nessun
comportamento è cambiato: è puro spostamento più tipi.

### Tipi di dominio al posto delle asserzioni

- `lib/server/sql-rows.ts`: `rowsOf<T>()` e `SqlRow` in un solo posto, riusati
  ora anche dalle rotte admin (prima ognuna si risolveva `r?.rows ?? r ?? []`
  con un'asserzione).
- `social-graph.ts` è **generico**: `markLiked`, `withTags`, `filterHiddenAuthors`
  e `lightThumbs` conservano il tipo della riga del chiamante e dichiarano i
  campi che aggiungono (`liked`, `tags`), al posto del vecchio `any[] → any[]`.
- Tipi nominati per il grafo: `SocialSafety`, `PublicDesignOwner`, `FollowStats`,
  `FriendStatus`, `FriendInfo`, `NotificationKind`.
- Editor: le cornici porta-immagine hanno un tipo `FrameMarks` dichiarato al
  posto delle quattro asserzioni generiche su `isFrame`/`frameId`.
- Debito: `as any` **287 → 279**, `@ts-ignore` resta **0**, eslint-disable **46**.

### Nuovi limiti bloccanti

`check-quality-budgets.mjs` blocca le nuove dimensioni (use-editor 3.095,
social 1.455, admin 1.061) e per la prima volta anche **il pannello Admin
(1.593 righe)**, che era il file client più grande e non aveva un tetto.
Aggiunto inoltre un controllo strutturale: ogni modulo estratto deve esistere
**e** restare quello che il file grande importa — lo split non può essere
annullato in silenzio.

### Cosa posso fare autonomamente adesso

| # | Blocco autonomo | Confine da non fingere completato |
|---:|---|---|
| 1 | Quarto split: sezioni del pannello Admin, Properties e rotte social rimaste | Nessuno: interamente nel repository |
| 2 | Ampliare test, accessibilità, performance, resilienza e staging riproducibile | Smoke sul live e cutover VPS richiedono accesso controllato |
| 3 | Console antifrode/moderazione, soglie, falsi positivi e adapter rate-limit distribuito | Attivazione Redis/VPS richiede accesso infrastrutturale |
| 4 | MUSA V2: segnali visuali locali, affinità, replay, diversità e guardrail | La calibrazione vincente richiede dati beta reali nel tempo |
| 5 | Quest V2: challenge, notifiche, attestati e premi utili | Eventuali premi esterni richiedono accordi successivi |
| 6 | Editoriale completo en/it/pt/ru; infrastruttura arabo/RTL e CJK | QA madrelingua finale è una validazione esterna |
| 7 | Team, ruoli progetto, Kanban, revisione e approvazioni professionali | Invio email live dipende dall'accesso SMTP già posseduto |
| 8 | Sottotitoli Video manuali/temporizzati, SRT/VTT, burn-in e Whisper locale | Modelli cloud opzionali richiederebbero una chiave |
| 9 | Preparazione Capacitor: progetto, deep-link, icone, splash e checklist | Firma e pubblicazione store richiedono account intestati a Marco |
| 10 | Portfolio, critica strutturata, reputazione, disponibilità e opportunità | Pagamenti/contratti futuri richiederanno decisioni commerciali |
| 11 | Connettori intelligenti, diagrammi/flowchart e generazione assistita | Generazione cloud avanzata può richiedere provider |
| 12 | Timbro clone, bacchetta magica e cornici trascinabili in stile Adobe | Nessuno per la V1 locale |
| 13 | Voto/moderazione roadmap, notifiche e ciclo ticket→rilascio | Regole editoriali definitive restano una scelta di prodotto |
| 14 | SDK plugin interno, permessi e sandbox preparatoria | Marketplace pubblico e firma terzi sono una fase successiva |
| 15 | Workflow n8n esportabili, SEO tecnico e monitoraggio release | Installazione remota/Search Console richiedono accessi proprietari |

Verifica locale della release: `npm run check` verde (typecheck, lint, audit
runtime **0 vulnerabilità**, unit/coverage, contratti, MCP, build e budget),
coerenza roadmap **16/16**, roadmap browser **8/8**.

## ✅ RELEASE 2026.07.24-10 — protocollo permanente e coda autonoma

### Regola permanente di consegna richiesta da Marco

Dopo ogni blocco di lavoro completato, chi opera sul progetto deve:

1. verificare il risultato con test proporzionati al rischio e build;
2. aggiornare `ROADMAP.md`, `CONTINUA.md`, `docs/STATO.html`, gli archivi che
   rinviano allo stato corrente e la route pubblica `/roadmap`;
3. aggiornare ogni passo toccato: **fatto**, **parziale** e **residuo aperto**
   devono essere distinti, senza cancellare le idee future;
4. incrementare e allineare la versione pubblica;
5. eseguire il controllo di coerenza, pubblicare su `main`, attendere GitHub
   Quality e verificare versione/revisione/health in produzione;
6. terminare sempre la consegna con **“Cosa posso fare autonomamente”**,
   separando chiaramente ciò che richiede credenziali, proprietà esterne,
   decisioni legali, dati maturati nel tempo o hardware fisico.

### Cosa posso fare autonomamente adesso

| # | Blocco autonomo | Confine da non fingere completato |
|---:|---|---|
| 1 | Terzo refactoring Editor/Social/Admin, tipi di dominio e riduzione del debito | Nessuno: interamente nel repository |
| 2 | Ampliare test, accessibilità, performance, resilienza e staging riproducibile | Smoke sul live e cutover VPS richiedono accesso controllato |
| 3 | Console antifrode/moderazione, soglie, falsi positivi e adapter rate-limit distribuito | Attivazione Redis/VPS richiede accesso infrastrutturale |
| 4 | MUSA V2: segnali visuali locali, affinità, replay, diversità e guardrail | La calibrazione vincente richiede dati beta reali nel tempo |
| 5 | Quest V2: challenge, notifiche, attestati e premi utili | Eventuali premi esterni richiedono accordi successivi |
| 6 | Editoriale completo en/it/pt/ru; infrastruttura arabo/RTL e CJK | QA madrelingua finale è una validazione esterna |
| 7 | Team, ruoli progetto, Kanban, revisione e approvazioni professionali | Invio email live dipende dall’accesso SMTP già posseduto |
| 8 | Sottotitoli Video manuali/temporizzati, SRT/VTT, burn-in e Whisper locale | Modelli cloud opzionali richiederebbero una chiave |
| 9 | Preparazione Capacitor: progetto, deep-link, icone, splash e checklist | Firma e pubblicazione store richiedono account intestati a Marco |
| 10 | Portfolio, critica strutturata, reputazione, disponibilità e opportunità | Pagamenti/contratti futuri richiederanno decisioni commerciali |
| 11 | Connettori intelligenti, diagrammi/flowchart e generazione assistita | Generazione cloud avanzata può richiedere provider |
| 12 | Timbro clone, bacchetta magica e cornici trascinabili in stile Adobe | Nessuno per la V1 locale |
| 13 | Voto/moderazione roadmap, notifiche e ciclo ticket→rilascio | Regole editoriali definitive restano una scelta di prodotto |
| 14 | SDK plugin interno, permessi e sandbox preparatoria | Marketplace pubblico e firma terzi sono una fase successiva |
| 15 | Workflow n8n esportabili, SEO tecnico e monitoraggio release | Installazione remota/Search Console richiedono accessi proprietari |

Verifica locale della release: `npm run check` verde, audit runtime
**0 vulnerabilità**, coerenza roadmap **15/15**, build e budget verdi;
roadmap browser mobile **8/8**.

## ✅ RELEASE 2026.07.24-9 — audit degli stati e clipboard cross-project

Il confronto tra roadmap, memoria, cronologia Git, codice e test ha confermato
che **“Copia e incolla di elementi tra progetti differenti” era già registrato
correttamente come completato**. L’implementazione è nel commit `920275f`:
clipboard Fabric serializzata in `localStorage` versionato, condivisa tra
schede/progetti e reidratata da una nuova istanza dell’editor.

La vecchia prova browser era descritta nel commit ma non esisteva come
regressione automatica durevole. Ora `test-clipboard-cross-project.mjs` apre
due editor distinti, copia nel primo, incolla nel secondo e verifica
serializzazione, forma, colore, accessibilità, link, proprietà custom e offset:
**6/6**. Il test entra nella suite Editor della CI.

### Riallineamento dei task che risultavano ancora aperti in blocchi storici

| Task | Stato corretto verificato | Residuo realmente aperto |
|---|---|---|
| Copia/incolla fra progetti | ✅ V1 completa + regressione 6/6 | Estensioni future multi-device/cloud, non richieste dal task |
| Auth.js, coverage e smoke CI | ✅ Completati | DB staging e smoke live non mutanti |
| Payload lista Dashboard | ✅ Non legge più JSON/miniature base64 | Attivazione/migrazione storage esterno |
| Root autenticata e homepage locali | 🟡 Root e nucleo di 4 mercati completati, con fallback, canonical/hreflang/sitemap | Traduzione editoriale integrale; arabo/RTL e CJK |
| Telemetria/KPI/ranking A/B | 🟡 Nucleo S5.0 operativo | Feedback esplicito, lineage e calibrazione con dati beta |
| MUSA | ✅ V1 (`musa-v1.0`) | MUSA V2 con comprensione visuale/affinità |
| Immaginia Quest | ✅ V1, 37 traguardi | Challenge, attestati e notifiche V2 |
| Snapping/guide/history | ✅ Confronto e hardening editor completati | Command-history V2 e confronto visuale versioni |
| Modello plugin interno | ✅ Fondazione tipizzata e gate | SDK/marketplace terzi dopo sandbox e firma |
| Pannelli Stili e Sfondi | ✅ Entrambi completati | Espansioni editoriali, non il pannello base |
| Collaborazione asincrona/versioni | ✅ C1–C3 con restore | Team, inviti nominativi, Kanban e realtime C4 |
| Secondo refactoring Editor/Properties | ✅ Completato | Terzo split ✅ fatto nella `-11`; resta il quarto split progressivo |

Il dettaglio con prove e motivazione di ogni correzione è conservato in
`docs/AUDIT-ROADMAP-2026-07-24.md`.

Verifica finale: `npm run check` verde (typecheck, lint, audit runtime
**0 vulnerabilità**, unit/coverage, contratti, build e budget); clipboard
cross-project **6/6**, coerenza roadmap **14/14**, roadmap browser **8/8**.

## ✅ RELEASE 2026.07.24-8 — hotfix caricamento progetti

- Confermato nei log Vercel il `500` di `/api/projects`: PostgreSQL `22P02`
  durante il cast a `jsonb` di un progetto appena creato con `json: ""`.
- Il JSON vuoto è uno stato valido prima del primo autosalvataggio; un
  documento beta incompleto non deve mai rendere invisibili tutti gli altri.
- Il conteggio pagine valida ora ogni stringa con `pg_input_is_valid` prima
  del cast. JSON vuoto o storico non valido riceve un conteggio prudente di
  una pagina, mentre i documenti multipagina sani conservano il valore esatto.
- Il quality gate individua finalmente la vera route della lista e blocca sia
  una selezione completa sia la rimozione della protezione prima del cast.
- Nessun progetto è stato cancellato o riscritto.

## ✅ RELEASE 2026.07.24-7 — MUSA V1, Quest, mercati locali e anteprime vere

I quattro blocchi richiesti da Marco sono completati nel codice e verificati
su build di produzione:

1. **Anteprime Admin:** le card caricano una miniatura privata lazy; quando non
   esiste, ricostruiscono la prima pagina dal JSON Fabric. Il clic continua ad
   aprire il progetto multipagina a schermo intero. Test Admin **27/27**,
   compreso il fallback senza miniatura.
2. **Secondo refactoring:** import SVG/PSD estratti da `use-editor`; sezioni,
   campi, bordo, regolazioni e preview FX estratti da Properties. `use-editor`
   scende da 3.723 a **3.587 righe**, Properties da 1.579 a **1.178**,
   `as any` da 290 a **287** ed eslint-disable da 48 a **46**. I nuovi limiti
   sono bloccanti nel quality gate.
3. **Integrità e sperimentazione:** rate limit per utente su like, follow,
   commenti, remix e segnalazioni; duplicati commento NFKC bloccati; self-like
   esclusi e segnali di account sotto 24 ore ridotti. Il feed qualità assegna
   stabilmente Beauty/MUSA, espone esperimento e versione e registra la
   variante nelle impression. Admin mostra il replay comparativo top 10.
4. **MUSA V1:** formula versionata `musa-v1.0` basata su interesse osservato,
   attrazione, trasformazione/remix, utilità, freschezza, opportunità equa,
   serendipità e diversità autore. Non finge ancora embedding o comprensione
   visuale del canvas: questi restano MUSA V2.
5. **Immaginia Quest V1:** **37 traguardi verificabili**, sette livelli,
   quattro percorsi (Crea, Esplora, Contribuisci, Lavora), XP, prossimo
   obiettivo e Sala dei Trofei nella Dashboard. I conteggi vengono calcolati
   dal server, non accettati dal browser.
6. **Root e localizzazione:** `/` porta gli autenticati a `/dashboard`; gli
   ospiti vengono indirizzati a `en_us`, `it_it`, `pt_pt` o `ru_ru` usando
   preferenza e `Accept-Language`, con inglese fallback. Canonical, hreflang,
   `x-default`, sitemap e contenuto commerciale centrale sono coerenti; la
   beta non mostra un listino e dichiara tutte le funzioni disponibili.

Verifiche pertinenti già verdi: unit **11/11**, coverage ranking 100% righe,
Admin **27/27**, landing/locali **14/14**, Dashboard/Quest **13/13**,
Properties **11/11**, PSD **19/19**, SVG **10/10**, FX **35/35**, MUSA e
telemetria A/B, ricerca/classifica social e roadmap pubblica **8/8**. La prova
finale completa e la revisione live vengono registrate in `CONTINUA.md`.

## ✅ RELEASE 2026.07.24-6 — anteprima Admin a schermo intero

- Ogni progetto negli elenchi Admin è cliccabile e apre una visualizzazione a
  schermo intero del contenuto reale.
- L’anteprima ricostruisce il canvas dal JSON Fabric e funziona anche quando
  R2/SeaweedFS non è configurato o la miniatura non esiste.
- I progetti multipagina hanno frecce, tastiera, contatore e rendering su
  richiesta della pagina corrente.
- Il catalogo resta leggero: il JSON completo non viene letto né trasferito
  finché un amministratore non apre esplicitamente un progetto.
- La nuova rotta è protetta da chiave Admin o ruolo admin/superuser e non
  consente accesso anonimo.

Verifica browser: analitica Admin **26/26**, inclusi rendering della pagina
reale, navigazione multipagina, caricamento lazy e chiusura.

## ✅ RELEASE 2026.07.24-5 — progetti amministrabili per proprietario

Nel pannello Admin i conteggi dei progetti non sono più numeri isolati:

- nella card **Progetti** il catalogo è raggruppato per proprietario; ogni
  gruppo mostra nome, email, totale e si apre sull’elenco dei relativi progetti;
- nella tabella **Utenti registrati** il numero nella colonna Progetti è ora un
  controllo espandibile che mostra i titoli appartenenti a quell’utente;
- ogni riga progetto espone solo metadati amministrativi leggeri (titolo,
  formato, ultimo aggiornamento e ID breve), mai il JSON del canvas o i byte
  della miniatura;
- l’API mantiene il conteggio aggregato e carica il catalogo soltanto quando
  l’amministratore apre una delle due sezioni analitiche;
- il test browser Admin è entrato nel gate social della CI e verifica sia
  l’apertura sia l’isolamento dei progetti tra proprietari.

Verifica locale della release: typecheck, lint e build di produzione verdi;
test analitica Admin **20/20** senza retry/flaky.

## 🆕 DECISIONE 2026.07.24-4 — infrastruttura reale consolidata

Informazioni operative confermate da Marco e da conservare:

- n8n è su una macchina Linux separata in casa:
  `https://n8n.primisugoogle.com/`;
- il VPS ServerPlan ospita circa 70–80 siti ma usa normalmente circa il 20%
  della propria capacità; Immaginia deve comunque avere container, quote e
  monitoraggio isolati per non danneggiare gli altri siti;
- SMTP ServerPlan è già incluso nel contratto;
- è presente un backup continuativo ServerPlan indicato come circa 1.000 GB,
  da confermare nel pannello/contratto prima di considerarlo una garanzia;
- Marco possiede 5 TB Google Drive: destinazione disponibile per backup
  cifrati off-site e prove di ripristino;
- se il carico crescerà, è accettabile un secondo server dedicato;
- una nuova macchina domestica o un QNAP possono diventare nodo backup/worker,
  sostituendo o affiancando l’attuale macchina n8n.

Questa topologia rende realistica la beta senza nuovi canoni. n8n e il nodo
domestico restano asincroni: un guasto della connessione di casa non deve
bloccare login, salvataggi, export o apertura dei progetti.

## DECISIONE 2026.07.24-3 — ServerPlan, nessun nuovo canone

Marco ha stabilito che Immaginia non deve acquistare Vercel Pro o altro
hosting/storage finché il VPS ServerPlan già disponibile può svolgere il
lavoro. L’avviso Vercel segnala il **75% dei 10 GB Fast Origin Transfer** già
consumato; inoltre Hobby è dichiarato per uso personale/non commerciale.

Direzione approvata e registrata:

1. **Cloudflare Free** per DNS, CDN, TLS, DDoS e tunnel cifrato.
2. **VPS ServerPlan** come origine Next.js, isolato dagli altri siti con
   limiti CPU/RAM/disco; n8n è su un nodo domestico separato.
3. **SeaweedFS self-hosted** come storage S3 compatibile; R2 non è più un
   blocco e resta solo backup opzionale entro quote gratuite.
4. **Neon come ponte**, poi PostgreSQL sul VPS con dump, restore e rollback.
5. **GitHub Actions/GHCR** per CI e immagini pubbliche senza costi aggiuntivi.
6. **SMTP ServerPlan incluso e confermato**; Brevo Free solo come fallback.
7. **PWA installabile**, senza pagare gli store nella beta.
8. Backup cifrato off-site sui 5 TB Google Drive già posseduti, oltre al backup
   ServerPlan da verificare; un solo VPS non è un backup di sé stesso.

Nessuna migrazione viene improvvisata direttamente sul live. Prima: audit
server, staging, prova storage, backup/restore, smoke e rollback; poi cambio DNS
reversibile. Piano tecnico:
`docs/PIANO-INFRASTRUTTURA-ZERO-COSTI.md`.

## ✅ RELEASE 2026.07.24-2 — punti autonomi 1–10 completati

Questa è la fotografia corrente e sostituisce l’audit pre-release conservato
subito sotto. Il lavoro è stato verificato sul build di produzione con
`npm run check`, 15 suite social/operative, 28 suite editor, 10 smoke storici,
telemetria E2E, audit WCAG e Mobile Recovery **100/100**, tutti verdi e senza
flaky.

**Pubblicazione verificata:** il blocco applicativo `bfd0057` è su `main`,
la GitHub Action Quality `30088446020` è verde e Vercel serve la release
`2026.07.24-2`; `/api/health` risponde `ok` con database `ok`. La roadmap
pubblica contiene la stessa versione e il ranking `beauty-v1.0`.

| # | Lavoro | Stato verificato |
|---:|---|---|
| 1 | Patch Auth.js | ✅ `@auth/core` 0.41.3, adapter 1.11.3, NextAuth beta.32; audit runtime **0 vulnerabilità** |
| 2 | Telemetria prodotto/social | ✅ eventi privacy-first pseudonimi, batch, allowlist, errori e prestazioni |
| 3 | KPI attivazione/ritorno | ✅ DAU/WAU/MAU, sessioni, attivazione e D1/D7/D30 nel pannello admin |
| 4 | Ranking “per gli amanti del bello” | ✅ `beauty-v1.0`: utilità, conversazione, CTR bayesiano, freschezza e diversità autore |
| 5 | Smoke recenti nella CI | ✅ dieci smoke resi portabili e collegati al workflow Quality |
| 6 | Coverage e budget | ✅ coverage iniziale del ranking, audit runtime, budget bundle/payload/debito bloccanti |
| 7 | Dashboard/storage | ✅ lista progetti senza JSON/byte miniature e endpoint miniatura privato; provider S3 pronto per SeaweedFS sul VPS |
| 8 | Refactoring | ✅ KPI prodotto e query feed estratti da API Admin/Social in moduli server |
| 9 | Debito TypeScript | ✅ `as any` **304→290**, `@ts-ignore` **45→0**; limiti anti-regressione in CI |
| 10 | Accessibilità | ✅ zero violazioni serie/critiche su home, gallery, sign-in e roadmap; focus tastiera verificato |

### Valutazione aggiornata

| Area | Prima | Ora | Cosa manca per un 10 reale |
|---|---:|---:|---|
| Visione e potenziale | 9,1 | **9,2** | Dati reali che colleghino creazione, social e lavoro |
| Ampiezza funzionale | 9,2 | **9,2** | Rifinitura continua dei flussi centrali |
| UX e coerenza | 8,4 | **8,7** | QA su dispositivi fisici e screen reader reali |
| Architettura applicativa | 7,8 | **8,3** | Ulteriore split editor/proprietà e DB staging |
| Qualità del codice | 7,6 | **8,2** | Ridurre ancora `as any` e disabilitazioni lint |
| Test e affidabilità | 8,4 | **9,2** | DB di staging e smoke non mutanti sul live |
| Sicurezza | 5,8 | **8,7** | OAuth/SMTP reali, rate-limit distribuito, pentest |
| Scalabilità operativa | 5,8 | **7,7** | Secret R2, migrazione degli asset e prove di carico |
| Prontezza commerciale | 6,4 | **7,5** | Dati beta, Search Console, provider esterni e licenza |
| Mobile/PWA | 8,2 | **8,3** | Hardware reale e account store |

**Valutazione complessiva aggiornata: 8,5/10.** Non dichiaro 10/10 senza
evidenza: i blocchi rimasti dipendono da credenziali/account esterni, dati
raccolti nel tempo o prove su hardware reale. Nessuna idea è stata cancellata.

### Prossima coda autonoma dopo questa release

1. Test DB di staging isolato e smoke live non mutanti.
2. ✅ Terzo split dei moduli Editor/Social/Admin **fatto nella `-11`** (287 →
   279 `as any`); resta il quarto split e la sostituzione progressiva dei
   restanti con tipi di dominio.
3. Rate-limit distribuito sul VPS/Redis compatibile e dashboard antifrode con
   soglie, falsi positivi e coda di revisione.
4. Calibrazione A/B con dati beta reali; MUSA V2 con segnali visuali del canvas,
   affinità personale e guardrail di varietà.
5. Quest V2: challenge periodiche, notifiche, attestati verificabili e premi
   utili senza ricompense per il solo tempo trascorso.
6. Traduzione editoriale completa delle quattro homepage; poi arabo/RTL,
   cinese, giapponese e coreano con font e QA tipografica.
7. Kanban professionale collegato ad approvazioni e collaborazione.
8. Sottotitoli temporizzati nello Studio Video.
9. Preparazione Capacitor, deep-link, icone/splash e checklist store.
10. Portfolio, critica strutturata, opportunità professionali e fabbrica n8n.

### Confine esterno rimasto

🔑 Serve Marco soltanto per autorizzare risorse che legalmente o tecnicamente
devono appartenergli: accesso limitato ServerPlan/DNS, destinazione backup,
client OAuth, proprietà Search Console e decisione legale finale sulla licenza
dei contenuti pubblici. Gli account store non sono richiesti durante la beta:
restiamo sulla PWA gratuita. Codice, test, deploy e verifica restano autonomi.
Istruzioni operative: `docs/CONFIGURAZIONE-SERVIZI-ESTERNI.md`.

## 📐 AUDIT STORICO PRE-RELEASE 24/7 — conservato per tracciabilità

> **Snapshot superato:** numeri e stati di questa sezione fotografano il
> progetto prima delle release 2–9. Non costituiscono la coda attuale e non
> riaprono Auth.js, coverage, smoke, telemetria, MUSA, Quest, root o clipboard.

L'idea è forte e il prodotto è già molto più ampio di una normale beta, ma
**ampiezza non significa ancora affidabilità 10/10**. Il repository conta oltre
**953 file tracciati**, circa **95 mila righe applicative** e **10.708 righe E2E**
distribuite in 91 file di test. Il gate GitHub del commit live `4a84520` è verde,
il database risponde e la PWA è stata provata anche offline. Il nuovo audit ha
però corretto due dichiarazioni troppo ottimistiche: il controllo dipendenze
segnala oggi **3 vulnerabilità runtime Auth.js** (2 critical, 1 high, patch
compatibili già disponibili) e lo storage R2 **non è configurato completamente
in produzione** perché manca `STORAGE_SECRET_KEY`.

| Area | 24/7 | Per arrivare verso 10/10 |
|---|---:|---|
| Visione e potenziale | **9,1/10** | Dimostrare con dati che creazione, social e opportunità si alimentano davvero |
| Ampiezza funzionale | **9,2/10** | Rifinire i flussi centrali prima di moltiplicare altra superficie |
| UX e coerenza | **8,4/10** | Consolidare gesti, tastiera e stati di caricamento su dispositivi fisici |
| Architettura applicativa | **7,8/10** | Gli split hanno aiutato; restano moduli da 1.400–3.554 righe e responsabilità troppo larghe |
| Qualità del codice | **7,6/10** | Ridurre 304 `as any`, 45 `@ts-ignore`, 48 disabilitazioni lint e moduli giganti |
| Test e affidabilità | **8,4/10** | CI e mobile forti; mancano DB di staging, coverage e vari smoke recenti nel gate |
| Sicurezza | **5,8/10** | CSP/header e Next/Sharp sono corretti; patchare subito Auth.js e introdurre rate limit distribuito |
| Scalabilità operativa | **5,8/10** | R2 è pronto nel codice ma non attivo; la lista progetti legge ancora il JSON completo |
| Prontezza commerciale | **6,4/10** | Telemetria prodotto, indicizzazione verificata, OAuth/SMTP e licenze coerenti |
| Mobile/PWA | **8,2/10** | Recovery, manifest, SW e offline verificati; restano hardware reale e wrapper store |

**Valutazione complessiva attuale: 7,7/10.** Non è un verdetto insufficiente:
è una beta viva, originale e promettente. Il salto non si ottiene cancellando
idee; si ottiene costruendo fondamenta che permettano alle idee già registrate
— MUSA, Quest, opportunità professionali, app, Business, Video — di reggere.

### Ordine operativo deciso dall'audit

1. **P0 · Patch Auth.js:** aggiornare `@auth/core` 0.41.2→0.41.3,
   `@auth/drizzle-adapter` 1.11.1→1.11.3 e `next-auth`
   5.0.0-beta.31→beta.32; poi audit, regressione login/sessione e smoke live.
   Le advisory su email magic-link e OAuth non coincidono tutte con la
   configurazione oggi attiva, ma il grafo vulnerabile non va lasciato online.
2. **P0 · Rendere R2 realmente operativo:** la produzione conferma endpoint,
   regione, bucket e access key, ma **non** `STORAGE_SECRET_KEY` e non
   `STORAGE_PUBLIC_URL`. Dopo il completamento/rotazione delle credenziali:
   round-trip admin, salvataggio reale e verifica oggetto; soltanto dopo,
   togliere JSON e miniature pesanti dalle liste Dashboard.
3. ✅ **P0 · Mobile Recovery completata nel prodotto e nel gate automatico:**
   shell, Dashboard, Editor e superfici secondarie sono adattive; il gate copre
   11 aree e 6 viewport da 320 px al tablet, incluso landscape, con **100/100**
   controlli verdi. La QA su iOS/Android fisici, tastiera virtuale e pinch resta
   un hardening P1 distinto; la PWA offline software è invece già verificata.
4. **P0 · Misurazione prima dell'algoritmo:** registrare impression, posizione,
   versione ranking, aperture, remix, pubblicazioni, errori e tempi; misurare
   attivazione, D1/D7/D30 e qualità delle sessioni. Senza questi dati MUSA non
   può imparare né essere giudicato.
5. **P0 · Regola del contenuto pubblico:** allineare prodotto e Termini. Oggi
   “Usa come modello” esiste, ma i Termini consentono agli altri solo di vedere.
   Va scelta e salvata sullo snapshot una licenza adatta ai design (proposta
   **CC BY 4.0** o **CC0**; MIT resta appropriata al software, non ai contenuti),
   con lineage e regole per asset di terzi.
6. **P1 · Affidabilità reale:** suite d'integrazione contro un DB di staging,
   smoke produzione non mutanti e coverage iniziale. Il runner retry/flaky è
   fatto, ma i nuovi smoke per CSP, font, split, export, bottoni, menu elementi,
   colori progetto, admin-roadmap, storage e rotazione non sono ancora tutti
   collegati al gate GitHub.
7. **P1 · Editor sostenibile:** ✅ montaggio del solo pannello attivo (DOM su
   tela vuota: da ~2.554 a **326 nodi**) **+ code-split dei 22 pannelli** in
   chunk lazy (`next/dynamic`): First Load JS della route editor **813 → 596 kB**
   (−217 kB, `commit 0bc84ed`). ⬜ Prossimo: spezzare `use-editor.ts` (file
   gigante) e i moduli AI/video più pesanti.
8. **P1 · PWA prima degli store:** ✅ **service worker + offline minimo fatti
   (23/7, `commit 920275f`)**: `public/sw.js` (cache-first solo asset immutabili,
   navigazioni con fallback `/offline.html`, resto rete pura → mai dati stale),
   registrazione solo in produzione. Il 24/7 sono stati verificati dal browser
   live: manifest presente, SW registrato/controllante e fallback offline reale.
   Restano: gesti/tastiera su device fisico e poi involucro Capacitor.
9. ✅ **P1 · MUSA/Quest V1 completate nelle release successive:** telemetria,
   anti-frode, `musa-v1.0` A/B e 37 traguardi server-side. Restano MUSA V2 e
   Quest V2; gamification legata a creazione, apprendimento, reputazione e
   opportunità, mai al puro tempo trascorso.

### Nuove richieste registrate il 23/7

| Richiesta | Stato reale | Lavoro registrato |
|---|---|---|
| Roadmap pubblica verificabile | ✅ **Costruita** su `/roadmap` | Data, versione, revisione Vercel, link health, sitemap e smoke mobile |
| Ripristino mobile completo | ✅ **P0 completata e verificata** | Dashboard, Editor, Gallery, Video, Social, Messaggi, Collaborazione, Account, Supporto e Auth; safe-area, zero overflow globale e gate E2E 100/100 su 6 viewport |
| Homepage diversa per lingua/mercato | 🟡 **Nucleo completato** | ✅ route `en_us`/`it_it`/`pt_pt`/`ru_ru`, copy centrale distinto, metadata/canonical/hreflang e sitemap; resta l’editoriale integrale di tutte le sezioni |
| Rilevamento lingua con fallback inglese | ✅ **Fatto server-side** | Preferenza/cookie → `Accept-Language` → inglese, con redirect stabile e fallback |
| `immaginia.com` come dashboard del loggato | ✅ **Fatto** | Utente autenticato: `/` → `/dashboard`; ospite: `/` → homepage locale |
| Tradurre tutte le pagine pubbliche | ⬜ **Da fare** | Dopo la stabilizzazione dei contenuti, tradurre homepage, Modelli, legali, SEO e pagine marketing; ogni mercato può avere blocchi diversi |
| Arabo, cinese, giapponese, coreano | ⬜ **Non presenti** | Aggiungere `ar`, cinese semplificato/tradizionale, `ja`, `ko`; `dir=rtl` per arabo, segmentazione/font CJK e QA tipografica |
| **Campo ricerca tra i font** (Marco 23/7) | ✅ **Fatto (23/7)** | Filtro live accent-insensitive in cima a `font-sidebar.tsx` + stato "nessun risultato"; stringhe in 32 lingue. Verificato in browser: 90→3 su "garam"→0. `commit 920275f` |
| Altri Google Fonts gratuiti (Marco 23/7) | ✅ **Fatto (23/7)** + crescita | **156 famiglie** dopo le ondate #F3–#F5; **ricerca + preferiti + recenti** in `font-sidebar.tsx`. **Caricamento pigro fatto**: i font di design escono da `fonts.css` globale → `fonts-design.css`, caricato solo in editor+dashboard (landing −149 KB CSS). Restano: altre famiglie a ondate, famiglie Arabic/CJK. |
| Pipeline stile Trello | ✅ **Costruita dal 25/7** — verificato il 4/8 | Kanban Bozza → Lavorazione → Revisione → Controllo testi → Approvato, collegato a team e approvazioni |
| Copia/incolla elementi tra progetti | ✅ **Fatto (23/7), gate aggiunto 24/7** | `use-clipboard.ts`: oltre al ref in memoria, serializza in `localStorage` versionato (con `JSON_KEYS`: immagini/gruppi/gradienti/fx/metadati), reidratazione al paste via `enlivenObjects`. Commit `920275f`; regressione automatica cross-project/cross-tab **6/6**. |
| **Roadmap pubblica dai ticket utenti** (Marco 23/7; Federico 10/8) | ✅ **Ciclo completo (10/8)** | Il pannello usa **Roadmap e chiudi**: titolo pubblico riscritto, stato proposto/in arrivo, messaggio finale e chiusura sono atomici. Il vecchio toggle resta solo sui ticket già pubblicati per gestirne avanzamento/rimozione. L'utente può chiudere e valutare facoltativamente; archivio e cestino rifiutano ticket aperti. |
| Cross Cut, Linocut, Outliner, Liquid, Shifter | ✅ **Completati** | Algoritmi originali, UI, persistenza, 32 traduzioni e test E2E; non sono più “prossimi” |
| **Lingua del documento sulle pagine locali** (25/7) | ✅ **Corretto** | Difetto trovato ispezionando la produzione dopo la verifica Search Console: **tutte** le pagine servivano `<html lang="en">`, anche `/it_it` e `/ru_ru` con testo tradotto. Gli screen reader leggevano l'italiano con fonetica inglese (**WCAG 3.1.1**) e il segnale contraddiceva hreflang. Il middleware passa ora il percorso al layout radice (`lib/request-locale.ts`), che usa la stessa tabella di titoli e hreflang — non possono più divergere. Unit **5/5**, landing **15/15**. **L'audit axe non poteva prenderlo**: verifica che `lang` esista e sia valido, non che corrisponda al testo. |
| **Verifica Search Console** (Marco 24/7) | ✅ **Fatta (25/7)** — SEO tecnico sbloccato | Il DNS autoritativo era su **ServerPlan** (`ns1-3.dns4userver.com`), non su Plesk: il record aggiunto in Plesk sarebbe rimasto invisibile. Marco l'ha rimesso nel pannello giusto. **Verificato dall'esterno il 25/7** su 8.8.8.8 e 1.1.1.1: TXT propagato, sitemap 200 con **57 URL tutte 200**, robots corretto. Percorso e trappole in `docs/DNS-immaginia-com.md`. Restano da pubblicare **SPF e DKIM**, presenti solo in Plesk: senza, le email da `@immaginia.com` rischiano lo spam. |
| **Notifica ticket nel pannello** (Marco 24/7) | ✅ **Fatto (24/7)** | Il link "Ticket" porta il numero di ticket **aperti**, si aggiorna da solo ogni minuto e al rientro sulla scheda. Zero aperti = nessun pallino; priorità alta = rosso (non un secondo numero); >99 = "99+"; API in errore = nessuno zero inventato. `GET /api/admin/tickets/count` costa due COUNT. Gate `test-ticket-badge.mjs` **13/13**. |
| **Editor pagine statiche in Admin** (Marco 24/7) | ✅ **Fatto (25/7)** — variante B+A | Contenuti a blocchi + tema a token, mai markup libero. Fallback ai testi predefiniti se il database tace, niente salvataggio automatico, versioni ripristinabili, destinazioni solo interne, solo superuser. Unit 15/15, e2e 18/18. |
| **Audit SEO del sito live** (25/7) | ✅ **Fatto** — 26/26 pulite | Da 2 errori e 100 avvisi a zero. Titoli duplicati, canonical verso la home, testi troncati da Google, `og:image` mancanti e H1 assenti: corretti alla radice. `npm run test:seo` è ora un gate dello staging. |
| **Cutover ServerPlan** (25/7) | 🔑 **Pronto — serve accesso al VPS** | `docs/CUTOVER-SERVERPLAN.md` + `scripts/migrate-thumbnails.mjs` (prova a vuoto per difetto, non cancella nulla, riprendibile) + checklist di restore da provare prima. Manca solo SSH e autorizzazione Cloudflare. |
| Sottotitoli video | ⬜ **Prossimo giro Video** | Il testo unico per clip è già fatto; mancano traccia con segmenti temporizzati, editor, burn-in/export e poi trascrizione automatica Whisper |

### ⬜ Editor delle pagine statiche in Admin (Marco 24/7) — piano

**La richiesta:** dal pannello `/admin`, poter cambiare l'HTML delle pagine
statiche (homepage, landing) o almeno il loro **tema**, senza un rilascio.

**Perché non l'ho costruito subito.** Ci sono tre modi molto diversi di farlo e
la scelta cambia sicurezza, costi e chi potrà usarlo. Costruire quello sbagliato
significherebbe buttare il lavoro:

| Variante | Che cosa permette | Rischio | Sforzo |
|---|---|---|---|
| **A · Solo tema** | Colori, font, arrotondamenti, chiaro/scuro delle pagine pubbliche | Nessuno: sono token, non codice | Basso |
| **B · Contenuti a blocchi** (consigliata) | Testi, immagini, ordine e visibilità delle sezioni; niente markup libero | Nessuno: si salva **dato**, non HTML | Medio |
| **C · HTML libero** | Incollare markup arbitrario nelle pagine | **Alto**: HTML salvato e reso è XSS permanente su pagine pubbliche, e un errore di sintassi rompe la pagina per tutti | Medio |

**Raccomandazione: B + A insieme.** Coprono il 90% di ciò che serve davvero
(cambiare titoli, offerte, immagini, ordine delle sezioni, colori) senza aprire
la porta a HTML arbitrario. Se serve davvero la C, va fatta con sanificazione
severa, anteprima obbligatoria e ripristino a una versione precedente — e
resta comunque una decisione consapevole di Marco, non un default.

**Piano di costruzione, se si va su B+A:**

1. **Fondazione** — tabella `page_content` (chiave pagina, locale, JSON dei
   blocchi, tema, `updatedAt`, autore) + lettura server con cache e
   **fallback ai testi attuali** se la riga non esiste: la homepage non deve
   mai dipendere dal database per esistere.
2. **Pannello** — sezione "Pagine del sito" in `/admin`: elenco pagine ×
   lingua, form per titoli/testi/immagini, riordino e visibilità delle
   sezioni, selettore tema, **anteprima prima di pubblicare**.
3. **Sicurezza e ripensamenti** — solo superuser; ogni salvataggio crea una
   versione ripristinabile (come la cronologia dei progetti); i testi restano
   dati, mai markup; gate e2e che verifica il fallback a database muto.

**Confine da non fingere completato:** la scelta fra A, B e C è di prodotto.
Il resto è interamente nel repository e non richiede nulla dall'esterno.

### ✅ 9 bug editor/mobile segnalati da Marco (23/7) — tutti risolti (`commit fb854bd`)

Marco ha fatto un giro nell'app e ha segnalato 9 problemi concreti. Tutti
corretti in un'unica passata; 1, 2, 8 verificati in browser, gli altri
(mobile-only) implementati con `tsc` 0 + build verde e da validare su
dispositivo fisico.

| # | Bug segnalato | Stato | Correzione |
|---|---|---|---|
| 1 | Nella tabella creata non si può scrivere | ✅ **Fatto** | `use-canvas-events.ts`: `mouse:dblclick` sul gruppo "table" → `toActiveSelection()`, trova la cella sotto il puntatore (`containsPoint`) e `enterEditing()`. Verificato: 1 gruppo → 8 celle scrivibili. |
| 2 | Da mobile, scelta una scritta si deve tornare alla schermata principale | ✅ **Fatto** | `text-sidebar.tsx`: helper `afterAdd()` chiude il pannello (`onChangeActiveTool("select")`) solo sotto 1024px; desktop resta aperto per aggiungerne altre. Verificato. |
| 3 | Da mobile non si può zoomare con due dita | ✅ **Fatto** (validare su device) | `editor.tsx`: gestori touchstart/move/end sul container, pinch → `canvas.zoomToPoint` clamp 0.2–5, selezione disattivata durante il gesto. |
| 4 | Su mobile i pannelli elementi occupano tutto: aprire solo su richiesta | ✅ **Fatto** (validare su device) | Il mount del solo pannello attivo era già fatto; abbassata l'altezza a `min(50dvh,460px)`. |
| 5 | Il box elemento non deve essere bianco pieno, ma un po' trasparente e a metà pagina | ✅ **Fatto** (validare su device) | `editor-tool-panels.tsx`: `bg-white/90 + backdrop-blur-xl` su mobile, altezza a metà schermo. |
| 6 | Da mobile poter nascondere le anteprime progetti e riaprirle con una freccia | ✅ **Fatto** (validare su device) | `page-strip.tsx`: stato `collapsed` persistito, barra "Mostra pagine" con freccia, chevron di chiusura. |
| 7 | Da mobile le guide d'ancoraggio si riattivano e non si tolgono | ✅ **Fatto** (validare su device) | `use-editor.ts`: `setSmartGuides` persiste `imm-smart-guides` in localStorage e viene riletto all'avvio → restano spente. |
| 8 | I tooltip non si leggono più (anche da desktop) | ✅ **Fatto** | `ui/tooltip.tsx`: `TooltipPrimitive.Portal` + `z-[100]`; senza Portal venivano clippati dagli `overflow-hidden` aggiunti nel Mobile Recovery. Verificato in browser: appare e portato fuori. |
| 9 | Da mobile la grandezza del testo va tra le prime posizioni | ✅ **Fatto** (validare su device) | `toolbar.tsx`: al campo dimensione font `max-lg:order-first`. |

### ✅ Editor & performance — 2ª tornata (23/7)

Richiesta Marco "editor & performance": tutti online e verificati.

| Lavoro | Stato | Dettaglio |
|---|---|---|
| **Spezzare use-editor.ts → editor più veloce all'avvio** | ✅ **Fatto** (`8fe308f`) | `savePdf` async con **import dinamico di jsPDF** (~350KB fuori dal bundle iniziale); estratti gli helper puri in `utils/editor-object-helpers.ts`. **First Load JS route editor: 597 → 469 kB (−128 kB, ~21%)**. Verificato con smoke Playwright. |
| **Pulsante admin: promuovi ticket → roadmap** | ✅ **Completato il 10/8** | **Roadmap e chiudi** sostituisce la promozione separata sui ticket attivi: titolo pubblico, stato, messaggio e chiusura entrano insieme. Sui ticket già pubblicati restano stato, anteprima e rimozione. Verificato nel percorso Playwright supporto/collaborazione **17/17**. |
| **+32 Google Font + caricamento pigro dei pesi** | ✅ **Fatto** (`a53daa4`,`2a7a99b`) | **140 famiglie** (ondate #F3+#F4); i font di design escono dal CSS globale → `fonts-design.css` (solo editor+dashboard). **Landing −149 KB di CSS render-blocking**. Verificato in prod + Playwright. |
| **Voce "Vai al mio profilo" nel menu utente** | ✅ **Fatto** (`b621f31`) | Apre `/u/<handle>` (o Account se l'handle manca). `dash.myProfile` in 32 lingue. Dietro login → validazione visiva. |
| **Sfondo come livello nel pannello Livelli** | ✅ **Fatto** (`eb72ce3`) | Come Canva: riga "Sfondo" in fondo con swatch reale (colore/gradiente/scacchiera) + icona tratteggiata; click → impostazioni sfondo. `layers.background` in 32 lingue. Verificato (screenshot). |
| **Split use-editor 2ª tornata** | ✅ **Fatto** (`2a7a99b`) | `use-editor.ts` 3838 → 3757 righe: `addChart` async (charts dinamico), `alignObjects`/`distributeObjects` → `utils/align-distribute.ts`. Verificato con Playwright. |

### ✅ Editor & sicurezza — 3ª tornata (23/7)

| Lavoro | Stato | Dettaglio |
|---|---|---|
| **Estrarre le funzioni di export** | ✅ **Fatto** (`f078347`) | `use-editor.ts` **3757 → 3623 righe**: save PNG/SVG/JPG/PNG-trasparente/PDF/PPTX + helper → `utils/editor-exporters.ts` (`createExporters(ctx)`). jsPDF/pptx restano dinamici. Verificato: tutti gli export scaricano. |
| **+16 font ondata #F5** | ✅ **Fatto** (`27b9648`) | **156 famiglie** totali, sempre lazy (Jost, Literata, Monoton, Allura, Fira/DM Mono…). |
| **🔒 CSP + hardening intestazioni** | ✅ **Fatto** (`c44155e`) | Aggiunta la Content-Security-Policy (mancava). Baseline solido, `'wasm-unsafe-eval'` per la ML (verificata non-eval), DEV con 'unsafe-eval'/no-upgrade. 0 violazioni reali in prod. |
| **E2E: visibilità flaky** | ✅ **Fatto** (`50be5c5`) | `e2e/run.mjs` distingue flaky da rossi, retry configurabili (`E2E_RETRIES`), riepilogo finale (verdi/flaky/rossi + più lenti). |
| **Astrazione storage oggetti** | ✅ **Codice pronto** (`50be5c5`) | `src/lib/storage`: `StorageProvider` + `getStorage()`; provider null (fallback DB inline) e S3/R2 (SDK dinamico opzionale). 🔑 Bucket serve chiave Marco (env `STORAGE_*` + `npm i @aws-sdk/client-s3`). |
| **Elementi: categoria Bottoni** | ✅ **Fatto** (`9fc8bde`) | 16 button originali (pill pieni/gradiente/outline/freccia) negli Elementi; `utils/buttons.ts` + `addButtonElement`; 32 lingue. |
| **Elementi: tag + menu simili/segnala** | ✅ **Fatto** (`864f14a`) | Menu "…" con tag, "Trova contenuti simili" e "Segnala" (ticket via `/api/tickets`); `element-action-menu.tsx` su button/decor/sticker. |

> 🟡 **NEON EGRESS — codice pronto, produzione NON ancora su R2 (verifica
> 24/7):** `GET /api/storage-status` live restituisce `configured:false`;
> endpoint, regione, bucket e access key sono presenti, ma manca
> `STORAGE_SECRET_KEY` (e la public URL opzionale). Quindi `offloadThumbnail`
> usa oggi il fallback base64/Postgres. La route `/api/img/thumb/[file]` e il
> round-trip admin esistono, ma non vanno dichiarati operativi finché la
> configurazione non è completa e un salvataggio reale non crea l'oggetto.
> **Step successivo:** chiudere/ruotare la credenziale R2, verificare
> put→get→delete e una miniatura; poi alleggerire `GET /projects`, che usa ancora
> `.select()` e porta in Dashboard anche `projects.json`.

### Richieste registrate il 23/7 — colori progetto + strumenti pro (Adobe) + DB

> ⚠️ **STORICO, e tre righe qui sotto sono invecchiate — riletto il 2/8.** Le
> icone vecchie di una sezione storica non riaprono un lavoro chiuso: è la
> regola scritta in cima a questo file, e vale. Ma una riga che afferma un
> **fatto tecnico falso** è un'altra cosa: quella si segue.
> - **Timbro clone** e **Bacchetta magica**, qui ⬜, sono **consegnati**
>   (`editor-stamp.ts` e `magic-wand-sidebar.tsx`; il timbro il 27/7, con tre
>   consegne e una lezione in CLAUDE.md).
> - **«serverplan supporta Postgres+MySQL» è FALSO**, verificato il 27/7: il
>   Plesk di quel VPS ha **solo MySQL 8** e PostgreSQL non è fra i componenti
>   installabili. Il consiglio «Postgres su VPS» descrive quindi una strada che
>   non esiste, e la decisione **non è più di Marco**: è chiusa, il database
>   **resta su Neon**. Il motivo per cui la quota si esauriva — le miniature in
>   base64 dentro Postgres — è stato rimosso lo stesso giorno spostandole su R2.
>   La verità corrente sta in `docs/CUTOVER-SERVERPLAN.md`.

| Richiesta Marco | Stato | Nota |
|---|---|---|
| **Colori del progetto nel selettore** | ✅ **Fatto** (`08090ef`) | `getProjectColors()` propone i colori già usati nel disegno in cima al color picker. 32 lingue. |
| **Co-editing in tempo reale** (presenza + cursori, tipo Google Docs) | 🟡 **In roadmap (C4)** | La collaborazione async (C1-C3: link, ruoli, commenti, versioni) è fatta. Manca il real-time C4: presenza, cursori, selezioni, editing simultaneo. Serve un layer realtime (CRDT tipo Yjs + trasporto). |
| **Timbro clone** (tipo Adobe) | ⬜ **Da fare** | Pennello che duplica pixel da una sorgente all'altra sul canvas immagine. Fattibile lato client (canvas 2D). |
| **Bacchetta magica di selezione** (tipo Adobe) | ⬜ **Da fare** | Selezione di aree per similarità di colore (flood-fill/tolleranza) su un'immagine → maschera. Fattibile lato client; si innesta su inpaint/rimuovi-sfondo. |
| **Strumento cornice/frame** (tipo Adobe) | ✅ **fatto (26/7)** | `editor-frames.ts` + `frame-fit.ts` (puro, 15 test): contenitore vuoto (rettangolo, angoli tondi, cerchio), la foto ci si adatta da sola, si sposta DENTRO col doppio clic e il mouse, e ridimensionando la cornice viene **tagliata, non tirata**. La posizione della foto si salva col progetto. |
| **DB: MySQL/serverplan o server proprio** | 🔑 **Decisione Marco** | serverplan supporta Postgres+MySQL (hosting+VPS). MySQL = migrazione (siamo Postgres/Drizzle). Consiglio: **Postgres su VPS** (serverplan o server di Marco) → stesso codice, no egress, ma self-managed. Vedi risposta a Marco. |

**Confronto Canva verificato il 23/7:** le pagine `/it_it/`, `/pt_pt/` e
`/ru_ru/` non cambiano soltanto lingua. La home italiana mostrava anche una
campagna stagionale, modelli e QR; portoghese e russa spingevano AI,
presentazioni, Brand Kit e video. Quindi Immaginia adotterà un **modello
editoriale per-locale**, non una semplice sostituzione di stringhe.

**Architettura proposta per le homepage locali:**

1. route pubbliche indicizzabili per locale/mercato e inglese canonico;
2. negoziazione server-side: utente → cookie → header lingua → inglese;
3. registro di sezioni condivise e varianti editoriali per ogni mercato;
4. `html lang`, `dir`, metadata, OpenGraph, canonical e `hreflang` corretti;
5. selettore lingua che salva la scelta e prevale sul rilevamento automatico;
6. dashboard diretta per l'autenticato, home locale soltanto per l'ospite;
7. test di redirect, fallback, SEO, RTL e contenuti distinti.

### ✅ P0 — Mobile Recovery dell'intero prodotto (completata 23/7)

Le schermate inviate da Marco il 23/7 allargano il problema rispetto al solo
overflow di Gallery e Video:

- **Editor su telefono:** la shell desktop viene tagliata; logo, nome progetto e
  menu competono per lo spazio, il canvas/ruler resta più largo della viewport,
  parti del disegno e dei controlli finiscono fuori schermo, Note/Cronologia e
  strip pagine si sovrappongono alla zona di lavoro. La pagina scorre
  orizzontalmente invece di confinare pan e zoom all'area canvas.
- **Dashboard su telefono:** tecnicamente entra nello schermo, ma non è una
  dashboard mobile efficace. Il riquadro viola occupa quasi tutta la prima
  schermata, i preset sono troppo dispersi, progetti e attività restano lontani
  e la navigazione desktop nascosta non è sostituita da una navigazione mobile
  completa.

**Sequenza eseguita:**

1. ✅ **Inventario e gate:** matrice delle route critiche su 320, 360, 390 e
   430 px, più landscape 667×375 e tablet 768 px; screenshot baseline/finali e
   classificazione di overflow, sovrapposizioni e controlli irraggiungibili.
2. ✅ **Shell mobile comune:** header compatto, navigazione primaria persistente,
   menu/drawer, gestione `safe-area`, focus e ritorno coerenti, nessuna larghezza
   fissa che allarghi il documento.
3. ✅ **Dashboard mobile:** hero più corto, preset in carosello/griglia compatta,
   accesso immediato a Recenti/Progetti/Attività e azione Crea sempre
   raggiungibile.
4. ✅ **Editor adattivo completo:** canvas inizialmente `fit-to-viewport`, pan/zoom
   confinati nella scena, ruler occultabili, barra strumenti mobile, pannelli e
   proprietà in bottom sheet/drawer, strip pagine contenuta e controlli flottanti
   senza sovrapposizioni. Non eliminare funzioni: adattarne la presentazione.
5. 🔶 **Touch e sistema:** target minimi 44×44 px, tap, inserimento, proprietà,
   export, portrait/landscape e safe-area verificati in browser automatico.
   Pinch, tastiera virtuale e matrice Android/iOS fisica restano QA P1.
6. ✅ **Estensione a tutte le aree:** Gallery/feed, Studio Video, Messaggi,
   Collaborazione/Revisione, Account, autenticazione e pagine pubbliche.
7. ✅ **Regressione continua:** progetto Playwright mobile con flussi
   reali; il gate di rilascio deve fallire in caso di overflow del documento,
   navigazione primaria nascosta o azioni fondamentali irraggiungibili. Stato:
   **100/100 controlli verdi**.

**Definizione di completato:**

- `document.scrollWidth <= document.clientWidth` su tutte le route/viewport
  testate; sono ammessi soltanto scroller interni intenzionali;
- nessun controllo fondamentale coperto, tagliato o raggiungibile solo tramite
  hover; target interattivi di almeno 44×44 px;
- da telefono si può entrare, creare/aprire un progetto, modificare, salvare,
  esportare/pubblicare e tornare alla Dashboard senza cambiare dispositivo;
- feed/social, messaggi, collaborazione e video possiedono almeno il loro flusso
  primario completo;
- test automatici e controllo visivo su piccoli telefoni, telefoni moderni,
  landscape e tablet sono verdi prima del deploy.

**Esito 23/7:** i criteri software del P0 sono soddisfatti. Il controllo copre
Dashboard, Editor, Gallery, Video, Profilo, Design, Revisione, Auth, Account,
Supporto, Collaborazione e Messaggi. Sono verificati anche ritorno
Editor→Dashboard, inserimento elemento, pannello mobile, proprietà, export PNG e
drill-down Messaggi. PWA offline e test su hardware reale non vengono confusi con
questo traguardo: sono registrati come P1.

### Confine dell'autonomia

**Posso realizzare autonomamente** patch e hardening, egress/storage nel codice,
strumentazione analytics privacy-first, test, refactoring, mobile/PWA, MUSA V0,
Quest, onboarding, portfolio/critica, workflow applicativi, documentazione,
release e verifica CI/live.

**Richiedono Marco** soltanto account o decisioni non delegabili: scelta finale
della licenza dei contenuti pubblici e validazione legale; OAuth, SMTP, provider
stock e Search Console; eventuale Stripe quando la beta gratuita finirà;
credenziali/console di servizi esterni non già disponibili. In questo momento
rientra qui anche il completamento o la rotazione di `STORAGE_SECRET_KEY` R2:
posso verificare e integrare il codice, ma non inventare una chiave Cloudflare.
Il codice può essere preparato prima, ma non va dichiarato “attivo” senza quelle
azioni.

### Coda autonoma concreta dopo la Mobile Recovery — STORICA

> Questa coda è stata eseguita in gran parte dalle release 2–9. Per il lavoro
> corrente usare esclusivamente “Prossima coda autonoma dopo questa release”.

Questi blocchi possono essere progettati, implementati, testati, documentati,
pubblicati e verificati senza intervento di Marco, finché non richiedono una
decisione legale o una nuova credenziale esterna:

1. **P0:** patch Auth.js, regressione autenticazione/sessioni, audit e smoke live;
2. **P0:** completare il percorso storage dopo la chiave R2: round-trip,
   miniatura reale, dashboard senza JSON pesante e migrazione progressiva media;
3. **P0:** telemetria S5.0 privacy-first, funnel, coorti, errori/performance e
   cruscotto; poi MUSA misurabile;
4. collegare al gate CI tutti gli smoke recenti, aggiungere DB di staging,
   baseline coverage, smoke live non mutanti e budget prestazionali;
5. ulteriore modularizzazione di `use-editor.ts`, API social/admin,
   `properties-panel.tsx`, riduzione `any`/`@ts-ignore` e audit accessibilità;
6. QA mobile automatizzata più profonda e matrice emulata; preparazione
   Capacitor, icone, splash, deep-link e checklist store;
7. root autenticata→Dashboard, routing locale, fallback inglese, `hreflang`,
   homepage editoriali per mercato e SEO;
8. infrastruttura Arabo/RTL, cinese, giapponese, coreano e font CJK/Arabic lazy;
9. pipeline Kanban/Trello con revisione, controllo testi e approvazione;
10. sottotitoli Video temporizzati, import/export, burn-in e trascrizione locale;
11. collaborazione realtime C4 con presenza, cursori, selezioni e risoluzione
    dei conflitti;
12. MUSA V0 e Immaginia Quest con traguardi utili, reputazione e anti-frode;
13. portfolio, critica costruttiva, reputazione e opportunità professionali;
14. timbro clone, bacchetta magica e frame trascinabili in stile Adobe;
15. diagrammi/flowchart con connettori intelligenti e generazione assistita;
16. Magic Edit, Magic Expand, Real-ESRGAN e “Parla con Immaginia” canvas-aware;
17. onboarding, ricerca funzioni e percorsi guidati per studente/freelance/team;
18. fabbrica template e automazioni n8n già compatibili con l'istanza disponibile;
19. SEO tecnico, sitemap/metadata locali, performance web e release monitoring;
20. voto/moderazione della roadmap pubblica, notifiche e ciclo ticket→rilascio.

## 🔴 DA SISTEMARE SUBITO (bug/qualità)

- **🔴 Audit dipendenze RIAPERTO (24/7):** Next 15.5.21 e l'override Sharp
  0.35.3 restano corretti, ma nuove advisory Auth.js pubblicate il 23/7 rendono
  vulnerabili le versioni installate: `npm audit --omit=dev` = **3 runtime**
  (**2 critical, 1 high**). Fix compatibili già disponibili:
  `@auth/core` 0.41.3, `@auth/drizzle-adapter` 1.11.3 e `next-auth`
  5.0.0-beta.32. È il primo blocco autonomo da eseguire.
- **✅ Mobile Recovery P0 completata (23/7):** shell, Dashboard, Editor e tutte
  le superfici critiche sono state adattate senza cancellare funzioni. Gate
  Playwright permanente: 11 aree, 6 viewport, **100/100** controlli verdi.
  Restano separati il QA su hardware reale e la PWA offline.
- **✅ Payload social alleggerito (23/7):** `lightThumbs` ora converte anche gli
  AVATAR base64 delle liste (Explore, classifica, feed, gallery, raccolte,
  singolo design) in URL a `/u/<handle>/og-image`, route cacheabile all'edge.
  Niente più decine di KB di base64 ripetuti per card. `commit 3f04d3f`.
- **✅ Storage esterno ATTIVO (verificato il 4/8, in produzione); egress Dashboard ✅ chiuso:** ⚠️ **Questa riga diceva il falso da una settimana.** Il testo qui sotto e' una misura del **24 luglio** («il live segnala `configured:false` perche' manca `STORAGE_SECRET_KEY`»), e nessuno l'ha piu' toccata mentre il fatto cambiava: `docs/CUTOVER-SERVERPLAN.md` dice che miniature, avatar e `/api/upload` sono su **Cloudflare R2 dal 27/7**, e i due documenti si contraddicevano. Sciolto interrogando la produzione, non leggendo: `/api/storage-status` risponde `configured: true` con **tutte e sei** le variabili presenti, e la prova vera (`?check=1`) dice «scritto, riletto identico e cancellato: lo storage funziona davvero» in **456 ms**. Il vecchio testo resta qui sotto perche' spiega come ci si e' arrivati: la lista progetti
  usa una selezione metadata esplicita, calcola `pageCount` nel DB e non legge
  più JSON Fabric né byte/base64 delle miniature.
  (✅ già chiusi 22-23/7: la lista template non legge più `json`/base64
  — `commit 53deba7`; l'autosave PATCH/create/duplica non ritorna più
  l'intero disegno con `.returning()` — `commit 4f631f9`; anteprime template su
  **route dedicata cacheabile** `/api/img/template/[id]` fuori dalla catch-all
  e og-image/avatar edge-cached — `commit 3f04d3f`.) **Resta solo la
  dashboard-slideshow**, chiusa nella release `2026.07.24-2`. Il codice R2 è
  pronto, ma il live 24/7 segnala
  `configured:false` perché manca `STORAGE_SECRET_KEY`; finché non viene
  completata/ruotata la credenziale, le miniature restano nel fallback base64.
- **🟡 Termini/licenza remix:** rendere esplicita e tecnicamente persistente la
  libertà di copia dei progetti pubblici, dopo decisione finale di Marco sulla
  licenza e validazione legale.

- **✅ REMOVE BACKGROUND → BiRefNet 512 browser-ready (23/7)**: Marco segnalava «era buono, ora
  è un disastro». Doppia causa: MODNet è matting per RITRATTI (male su
  prodotti/oggetti/scene) e il 21/7 ero passato a `q8` (bordi sgranati).
  Sostituito con **BiRefNet Lite** (Dichotomous Image Segmentation, **MIT**,
  general-purpose) a **fp16**. La variante upstream 1024 px ha rivelato un vero
  `std::bad_alloc` nel browser; sostituita con la conversione
  `studioludens/birefnet-lite-512`, che riduce di 4× i tensori intermedi.
  Config committati, peso ONNX da **98.484.532 byte** scaricato a build-time da
  `scripts/fetch-remove-bg-model.mjs` con fallback hub HF. Test browser reale
  **12/12**: modello locale, WASM, percorso d'errore e inferenza fino al PNG RGBA
  sono verificati. Resta P1 soltanto il benchmark qualitativo su un corpus reale
  vario; la compatibilità tecnica non è più ipotetica.

- **✅ FORME V2.1 — RIDISEGNATE E VERIFICATE (21/7)**: chiuso il difetto
  estetico delle 18 forme (#280). Eliminate le rosette-poligono a 144 lati;
  trifoglio, quadrifoglio e badge ora sono path Bézier leggeri, mentre stelle,
  burst, sole, anelli, nuvola, goccia, luna, fulmine, scudo, ovale e quarto di
  cerchio hanno proporzioni riviste singolarmente. `test-shapes` continua a
  verificare inserimento/ricolorazione e genera anche una tavola completa
  6×3, ispezionata visivamente prima del commit. Nessuna risorsa proprietaria
  o nuova dipendenza.

## 📊 CRUSCOTTO STATO (24/7) — dove siamo, a colpo d'occhio

**In una riga:** studio creativo ricco e **LIVE** su www.immaginia.com, con
editor, modelli, social, supporto, Studio Video e PWA offline. La Mobile Recovery
P0 è chiusa; prima di inseguire il 10/10 vanno chiusi Auth.js, configurazione
R2/egress, telemetria, QA fisica e test con servizi reali.
Le nuove idee non sono cancellate: restano ordinate dopo queste fondamenta.

> **Batch editor (19/7):** ✅ ricerca forme base, ✅ forme senza bordo nero +
> sezione **Bordo**, ✅ menu ordine livelli Canva + scorciatoie Ctrl+]/[.
> **Scorciatoie (20/7):** ✅ **nudge con le frecce** (1px · Shift 10px, una
> raffica = un solo undo, rispetta oggetti bloccati) + **Ctrl+Shift+Z = ripeti**.
> **SOCIAL (20/7): ✅ S1 + ✅ S2 + ✅ S3 + ✅ S4 — TUTTE COMPLETE!** — profili
> `/u/<handle>`, galleria `/gallery` (ricerca + categorie + classifica +
> Salvati), Pubblica, like, segui, amicizia, feed, "Usa come modello",
> commenti + moderazione, campanella notifiche, **raccolte alla Pinterest**
> e **messaggi privati tra amici** (/messages + busta in navbar). Rifiniture
> S1 fatte (badge Pubblico, OpenGraph, perf thumbs) + pipetta editor.
> Dettagli in "⭐ IMMAGINIA SOCIAL".
>
> **EDITOR (20/7): ✅ LIVELLI MAGICI** — il "wow" dell'editor: un clic scompone
> l'immagine in **Soggetto** scontornato + **Sfondo** ricostruito, due livelli
> separati e modificabili singolarmente. Tutto **gratis e nel browser**
> (BiRefNet per lo scontorno + Gomma Magica per lo sfondo, nessuna chiave). Pulsante in
> toolbar con l'immagine selezionata + pannello con avanzamento. E2E dedicato
> in CI, **10/10 verifiche**.
>
> **LANCIO (20/7): ✅ pagine legali /privacy + /termini** (IT autoritativo + EN),
> link nel footer e consenso sul sign-up — prerequisito per l'OAuth Google.
> Bozza da far validare a un legale + dati Titolare. Il resto del Lancio
> (chiavi OAuth Google/GitHub, SMTP) è pronto lato codice: step esatti in
> **`LANCIO.md`**. Registrazione email+password + beta aperta = già pubblica.
>
> **AFFIDABILITÀ/SICUREZZA:** ✅ header HTTP, rate limit sugli endpoint account,
> password nuove ≥8, email case-insensitive + indice univoco, migrazione Drizzle
> idempotente, CI Auth deterministica e runner E2E streaming con timeout/retry
> visibile. 🔴 L'audit del 24/7 ha riaperto il gate dipendenze per Auth.js:
> 3 vulnerabilità runtime (2 critical, 1 high), con patch compatibili disponibili.
> Next 15.5.21 e Sharp 0.35.3 restano invece aggiornati. Fix OCR
> CRLF: Livelli Magici 38/38 e poster reale 10/10; suite Social/editor tutta verde.
> **CRONOLOGIA + GUIDE (21/7): ✅ irrobustite** — Undo/Redo ora elimina il ramo
> futuro dopo una nuova modifica, deduplica gli snapshot, limita ogni pagina a
> 50 stati / 12 MB e impedisce ripristini asincroni concorrenti. Verificato anche
> il motore già avanzato di griglia, guide manuali, snap, bypass Ctrl e distanze;
> corretto il blocco delle guide dopo JSON/Undo/cambio pagina. Gate dedicati
> 10/10 + 12/12; regressione editor complessiva 260/260.
> **ARCHITETTURA PLUGIN P3 (21/7): ✅ fondazione interna** — i 22 strumenti,
> 21 pannelli, rail, default, icone, dipendenze dalla selezione e lifecycle
> Disegna hanno ora un manifesto tipizzato unico + renderer centrale. Rimossi
> elenchi duplicati da editor/sidebar/impostazioni; ordine DOM storico protetto
> da contratto. Gate contratto 10/10 + UI 10/10; suite editor 270/270. Nessun
> codice esterno viene eseguito: marketplace firmato/sandboxato resta estensione.
> L'override compatibile `@hono/node-server` 2.0.11 ha chiuso il precedente path
> traversal Windows transitivo dell’SDK MCP; contratto MCP 15/15 e protocollo
> 19/19 sono rimasti invariati. Questo risultato storico non sostituisce il nuovo
> audit runtime del 23/7.
> **RECUPERO ERRORI (21/7): ✅** boundary applicativo + ultima rete globale,
> Riprova/dashboard e report volontario privacy-first verso il ticketing; test
> dedicato 10/10. Nessun URL completo, stack, token o contenuto progetto inviato.

### 🟡 DA FINIRE — iniziato, manca il completamento
- ✅ **Fase 2 · Organizzazione dashboard chiusa (21/7)**: cartelle complete,
  cestino recuperabile, preferiti, badge/cartella/pagine, filtro formato e
  selezione multipla in griglia **e lista**. Regressione dedicata 15/15. La
  pagina Modelli avanzata resta un prodotto separato, non un debito Fase 2.
- **✅ Fase 3 · Polish editor chiusa (21/7)**: skeleton, empty-state, tooltip
  scorciatoie, librerie icone, **onboarding guidato di 30s** e scoperta
  progressiva non invasiva di Livelli Magici, Rimuovi sfondo e Gomma Magica.
- **Fase 4 · Magie AI**: **Effetti immagine V2 completati** — 10 effetti
  originali (inclusi Cross Cut, Linocut, Outliner, Liquid, Shifter e Pixelize)
  + controllo persistente "Mostra nell'export". *Da validare sul live*
  (in sandbox mancano le chiavi): Magic Switch traduzione, copertina AI dei
  deck, generatore immagini e multi-pagina end-to-end. ✅ Apri PDF ora è
  self-hosted e verificato con rendering reale a due pagine.
- **Studio Video V2 → CLONE DI CAPCUT** (direttiva Marco 21/7): target =
  **utente medio che vuole giocare**, UI **clone di CapCut** (identica, non
  simile), leva = **valanga di effetti divertenti** (sottotitoli auto, blur,
  micro-effetti a milioni rubati da CapCut/OpenCut). Lentezza NON prioritaria.
  Base timeline fatta. ✅ **FATTI:** filtri colore per-clip (8, stile CapCut),
  split al playhead, musica di sottofondo, muto per clip, dissolvenza, testo/
  titoli, duplicazione clip, applicazione filtro a tutte le clip e rotazione.
  Tutti con anteprima realtime, baking ffmpeg e test E2E. ⬜ **Restano:**
  sottotitoli auto (Whisper), transizioni tra clip, velocità/slow-mo e il resto
  del parco-effetti. Piano onde 1-2-3 in `docs/STUDIO-VIDEO-PRO.md` §7.
  Motore attuale ffmpeg.wasm; migrazione a WebAV(MIT)+WebCodecs pianificata.
- **Lingue**: 32 europee live nell'app. ✅ La root e le homepage indicizzabili
  `en_us`, `it_it`, `pt_pt`, `ru_ru` usano routing server-side, fallback
  inglese, canonical, hreflang e sitemap; resta la traduzione editoriale
  integrale delle sezioni lunghe. **Arabo, cinese, giapponese e coreano
  non sono ancora presenti**; vanno aggiunti con font adatti, `dir=rtl` per
  l'arabo e QA su composizione/segmentazione CJK. Restano inoltre
  Serbo/Bosniaco/Macedone/Montenegrino, regionali, Turco ed Ebraico.
- **Import SVG** ✅ RINFORZATO (22/7, [A13]): forme, testi E immagini entrano
  come livelli. Il parser SVG di fabric 5.3 creava gli oggetti immagine ma
  lasciava l'elemento VUOTO → l'immagine spariva al ricaricamento: ora ogni
  immagine viene RI-IDRATATA dal suo href (`setSrc`, geometria conservata) e
  attesa PRIMA di salvare → sopravvive al salvataggio (provato leggendo il JSON).
  Le immagini con URL esterni vengono PRE-INCORPORATE in base64 (fetch→dataURL,
  quando il CORS lo permette) così non tainano la tela e non spariscono; quelle
  che non si scaricano vengono contate e SEGNALATE con un avviso. Test
  `test-svg-import` **10/10** (href SVG2 + xlink SVG1.1 + persistenza + esterna
  ok/ko). Se un SVG Canva
  reale dovesse ancora perdere immagini, serve quel file specifico per riprodurre.
- **/admin**: fatto, inclusi grafico azioni-per-giorno e stato “letto” dei
  feedback. Resta la risposta email diretta dal pannello (dopo SMTP) e il polish
  operativo/SLA.

### ⬜ PROSSIMI ED ESTENSIONI — backlog preservato
- **Piano feature-mining (accettato)**: ✅ [P1] **Import PSD**, ✅ [P2] barcode,
  ✅ [P2] watermark, ✅ [P2] command-layer serializzabile, ✅ [P2] **MCP server
  locale autenticato**, ✅ [P3] **confronto snapping/guide + hardening history**,
  ✅ [P3] **modello plugin interno tipizzato**. Estensione futura preservata:
  SDK/marketplace per plugin terzi soltanto dopo sandbox, permessi e firma.
- ✅ **⭐ IMMAGINIA SOCIAL S1-S4 + MUSA/QUEST V1 (IMPORTANTE)**: profili, pubblicazione,
  Esplora, like, follow + amicizia, commenti, remix, raccolte, ranking,
  notifiche e messaggi sono completi; telemetria, replay A/B, MUSA V1 e Quest
  V1 sono attivi. Restano le estensioni S5.3–S9 e i guardrail elencati nello
  studio del modello social.
- ✅ **🎫 SISTEMA DI TICKETING / SUPPORTO V1** (richiesta Marco 20/7): centro
  assistenza, thread, coda admin, risposta e notifiche completi. Restano le
  estensioni email dipendenti da SMTP e gli SLA/report avanzati.
- **🔷 DIAGRAMMI / FLOWCHART** (richiesti dagli utenti — Marco 19/7): coi
  nostri oggetti Fabric (connettori intelligenti + diagramma-da-AI).
- **Pannelli VistaCreate**: ✅ Stili (14 palette per-luminanza + combinazioni
  font titolo/corpo — GIÀ FATTO, styles-sidebar.tsx). ✅ **Sfondi dedicato**
  (22/7, [A5]): nuova voce «Sfondi» nella barra → pannello a due schede Colori
  (30 tinte + 9 gradienti + colore personalizzato con pipetta) e Foto
  (/api/images, ricerca + tendenza), striscia «Recenti». La foto va a tutta
  pagina, dietro a tutto, e una nuova scelta sostituisce la precedente (una per
  pagina). Motore: `editor.changeBackground` (tinta), `setBackgroundGradient`,
  `setBackgroundImage` (marca `isPageBackground`, nei JSON_KEYS). Test
  `e2e/test-background.mjs` 11/11. ✅ **Home con ricerca dei formati** (22/7,
  [A6]).
- **Font**: ✅ **156 famiglie** nell'editor, self-hostate tramite Fontsource
  (Google Fonts/OFL dove applicabile), con ricerca, preferiti, recenti e
  caricamento lazy dei font di design. ⬜ Espansione continua: famiglie per
  Arabic/CJK e altre ondate curate; non inserire l'intero catalogo nel bundle.
- ✅ **AI Assistente "Come funziona" (FATTO 20/7, LIVE)**: pulsante flottante
  nell'editor → scrive i passi (11 argomenti), demo animate CSS/SVG, legge ad
  alta voce (Web Speech) nella lingua utente, ricerca. Resta da estendere:
  più argomenti, versione nella dashboard, Q&A libera via AI.
- **Altre magie AI**: Animate GIF/MP4 delle transizioni, Grafici da CSV,
  Magic Edit (img2img), Magic Expand (estendi bordi), "Parla con Immaginia"
  (chat che crea/modifica il progetto), Gomma Magica V2 (MI-GAN), Livelli
  Magici V3 (SlimSAM), Upscale V2 (Real-ESRGAN). ✅ OCR V2 è già PaddleOCR;
  ✅ upscale attuale, runtime AI e Apri PDF non dipendono più da CDN.
- **Dashboard e Modelli**: ✅ card con badge formato + "1 di N", cartella e
  filtro per tipo; ✅ pagina `/modelli` navigabile con categorie, ricerca,
  pagine template/categoria e base SEO. 🟡 Restano indicizzazione da verificare
  in Search Console e misurazione delle visite/attivazioni generate.
- **🎨 PIPETTA / contagocce (Marco 20/7) — ✅ COMPLETA (20/7)**: bottone pipetta
  nel ColorPicker (fill/bordo/testo/draw/sfondo). Usa `window.EyeDropper` nativa
  (Chromium: preleva da tutto lo schermo); dove manca (Safari/Firefox) usa il
  **fallback "pesca dal canvas"** (editor.pickColorFromCanvas: campiona il pixel
  dal foglio). Funziona su OGNI browser. LIVE.
- **Editor — piccoli mancanti**: ✅ testo alternativo e link su elemento;
  ✅ pannello “?” con scorciatoie; ✅ copia/incolla versionato fra progetti e
  schede tramite `localStorage` + reidratazione Fabric. Restano accessibilità
  completa da tastiera, audit screen reader e ulteriore alleggerimento dei
  moduli/DOM.
- **Fase 5 · Piattaforma**: ✅ cronologia versioni, ✅ tema scuro, ✅ Brand Kit,
  ✅ Bulk Create da CSV, ✅ collaborazione e ✅ PWA installabile con fallback
  offline; restano Area Business evoluta, l'ipotesi di prodotto Planner separato da validare, workflow n8n
  della fabbrica template e wrapper Capacitor/store.
- **M6 · Suite estesa**: Immaginia Code (mini-app da prompt), Siti web
  (pubblica un progetto), fotoritocco PRO (maschere/pennelli).
- **🎯 LIBERTÀ DI RIUSO (pilastro identità, correzione Marco 22/7)**: un
  progetto privato resta privato; un progetto pubblicato è dichiaratamente
  copiabile, modificabile e riutilizzabile. Proposta CC BY 4.0 (attribuzione/link
  che alimenta la crescita) oppure CC0 se si vorrà nessuna condizione. Base già
  presente: "Usa come modello" + owner; da aggiungere licenza sullo snapshot,
  lineage e gestione corretta degli asset di terzi.
- **⬜ PROVENIENZA FACOLTATIVA — backstage, non pilastro marketing**: log di AI,
  fonti e modifiche per chi lo desidera, riusando `activity_log` e cronologia;
  eventuale compatibilità futura C2PA/Content Credentials. Idea preservata, ma
  non va sbandierata, non assegna superiorità morale e non limita copia/remix
  dei contenuti pubblici.
- ✅ **Sorgenti immagini** (22/7, [A8]): Pexels + Pixabay affiancano Unsplash in
  `/api/images` (tendenza + ricerca), mescolate (round-robin), normalizzate nella
  stessa forma. Ogni sorgente si accende DA SOLA quando la sua chiave è su Vercel
  (`PEXELS_API_KEY`, `PIXABAY_API_KEY`); senza chiavi tutto resta com'era. Le foto
  Pexels/Pixabay finiscono sul canvas via un **proxy firmato** same-origin
  (`/api/images/proxy`, HMAC + whitelist host + solo image/*), così non
  "sporcano" la tela e l'export resta sempre possibile. Test
  `e2e/test-images-providers.ts` 24/24. 🔑 Restano a Marco: mettere le due chiavi
  gratuite su Vercel per accendere le sorgenti in produzione.

### 🔑 DIPENDE DA TE — io non posso (account personali)
- Chiavi **OAuth** Google + GitHub → login social attivo.
- Chiavi **Stripe** + webhook → pagamenti del Pro.
- **SMTP** di casa → email (recupero password + feedback via mail).
- ✅ già fatto: dominio **www.immaginia.com**.
- ✅ già fatto: **n8n self-hosted NOSTRO su `n8n.primisugoogle.com`** (21/7) →
  sblocca la fabbrica template #74 e le automazioni (moderazione, ticket, legale).
  ✅ FATTO (22/7) l'endpoint `POST /api/templates/ingest` — auth X-Admin-Key
  (per n8n) o sessione superuser, validazione dura (json parsabile, thumbnail
  solo data:image/https), owner = superuser o ownerEmail, `upsertByName` per
  l'idempotenza dei retry. Test e2e/test-ingest.mjs 6/6.
  ⬜ Resta: il workflow n8n (config sul server n8n + ADMIN_SETUP_KEY su Vercel).

*(Dettaglio completo di ogni voce nelle sezioni sotto.)*

---

## MILESTONE

**M1 — Parità Canva base (editor)** → ✅ *raggiunta (luglio 2026)*
Editor completo, multi-pagina, template, cornici, forme, decori, font,
testi, QR, i18n, presentazioni AI con PPTX vero e modalità presentatore.

**M2 — Prodotto vendibile** → 🔑 *quasi: manca solo l'attivazione chiavi*
Login Google/GitHub + Stripe + email + ~~dominio~~ ✅ **www.immaginia.com LIVE (18/7)**.

**M3 — Esperienza utente da prodotto vero** → 🟡 *in corso (il percorso in 5 fasi)*
Fasi 1-3 ✅ · Fase 4 in corso.

**M4 — Vantaggio competitivo (le "magie" + fabbrica)** → ⬜
Gomma Magica vera, Livelli Magici V2, fabbrica template n8n.

**M5 — Piattaforma completa** → ⬜ *orizzonte*
Area Business, cronologia versioni, tema scuro, video.

---

## IL PERCORSO IN 5 FASI (da ANALISI-CANVA-2026)

### Fase 1 — Dashboard V2 "il progetto si vede" → ✅ FATTA (17/7)
- ✅ **Anteprime vere** su ogni progetto (pagina 1, generate a ogni salvataggio;
  i progetti vecchi si accendono al primo salvataggio)
- ✅ Hero "Che cosa vuoi creare oggi?" + **ricerca** + **6 scorciatoie formato**
- ✅ Card con hover, menu ⋯ (rinomina inline, duplica, archivia, elimina)
- ✅ Ordinamento (recenti/A-Z/vecchi) · tab **Attivi/Archiviati** · griglia/lista
- *Meglio di Canva*: rinomina inline in griglia; archivio a un clic

### Fase 2 — Organizzazione completa → ✅ FATTA (21/7)
1. ✅ **Cartelle/gruppi**: crea, rinomina, elimina, sposta dalla card o in
   blocco, filtro per cartella; eliminare una cartella non elimina i progetti.
2. ✅ Cestino con ripristino (soft-delete) e cancellazione definitiva esplicita
3. ✅ Star/preferiti + vista dedicata
4. ✅ Selezione multipla con azioni in blocco, coerente in griglia e lista
5. ✅ *Meglio di Canva*: filtro automatico per formato (Post/Story/
   Presentazioni/Stampa), senza taggare nulla a mano
6. ✅ Card con tipo, cartella e numero pagine; hover multipagina reale

**Gate permanente:** `test-dashboard-organization` 15/15 copre l'intero
flusso; `test-dashboard-pages` copre anteprime multipagina e template admin.

### Fase 3 — Polish UX dell'editor → ✅ FATTA (21/7)
✅ Skeleton di rotta (editor + dashboard, sagoma completa) · ✅ empty state
disegnati (scena per contesto + CTA) · ✅ tooltip con scorciatoie tastiera
(Ctrl+Z/Y, Ctrl+C+V, Canc) · ✅ libreria icone ×3 (Tabler+Bootstrap+
Material, 10.000+ MIT, lazy) · ✅ coach-mark Livelli Magici · ✅ **onboarding
30 secondi al primo accesso**, con 4 passi, evidenziazione dei comandi reali,
persistenza e riapertura da Come funziona · ✅ coach-mark progressivi per
Livelli Magici, Rimuovi sfondo e Gomma Magica (uno per sessione) ·
micro-transizioni: già diffuse (150-200ms)

### Fase 4 — Parità Magic Studio (le magie) → 🟡 AVVIATA (18/7)
- ✅ **#23 Gomma Magica vera V1** (≈ Magic Eraser): pennello + inpainting
  per DIFFUSIONE locale (src/lib/inpaint.ts) — gratis, privata, sul posto.
  V2: MI-GAN onnx MIT per texture complesse (modello da procurare: runtime
  HF sul live o commit manuale — non scaricabile dalla sandbox)
- ✅ **#76-V2 LIVELLI MAGICI / MAGIC GRAB** (18/7): "Estrai come livello"
  nel pannello Gomma — scarabocchi l'oggetto, la selezione cresce da sola
  (àncora al colore dominante), l'oggetto diventa livello mobile e il buco
  si richiude. V3: SlimSAM quando avremo il modello.
- ✅ **#76 LIVELLI MAGICI (auto, un clic)** (20/7): il "wow" dell'editor.
  Un clic sull'immagine attiva la scompone in DUE livelli separati e
  modificabili — **Soggetto** scontornato (sopra) + **Sfondo** ricostruito
  senza il soggetto (sotto) — alla stessa posizione/scala/rotazione. Motori
  già nostri e gratis: BiRefNet (`removeBackground`, ex-MODNet) per il soggetto
  + Gomma Magica (`inpaintMasked`) per lo sfondo; se l'inpaint non basta,
  l'originale fa da sfondo (mai vicolo cieco). `editor.replaceWithLayers`,
  pulsante in toolbar + pannello con avanzamento, 9 chiavi i18n × 32 lingue.
  E2E dedicato in CI (verifica diretta di `replaceWithLayers`, motore self-hostato):
  **10/10**. Differisce da #76-V2 (Magic Grab a pennello): qui è automatico
  e produce soggetto E sfondo insieme.
  ✅ RIFINITURE (20/7): supporto immagini **ritagliate** (i livelli ereditano
  il crop, allineati), **selezione robusta** (bersaglio catturato al clic, mai
  l'oggetto sbagliato + errore onesto se sparisce), **undo in un solo passo**
  (soppressi gli autosave intermedi), **coach-mark** al primo uso. E2E salito a
  **21/21**.
  ✅ **COMPLETI ALLA CANVA (21/7, dal confronto di Marco con Canva)**: un clic
  ora fa TRE cose — **scritte → testo modificabile** (OCR self-hostato, con
  colore e posizione), **soggetto scontornato** (BiRefNet sull'immagine senza
  scritte) e **sfondo ricostruito** senza né scritte né soggetto. Degradazione
  elegante (un motore che fallisce non blocca gli altri), guardia qualità
  sulla matte (mai più il "doppione invisibile"), tutti i livelli creati
  selezionati alla fine, un solo undo. E2E **37/37** incluso il flusso VERO
  offline (OCR reale). ✅ **Cancello qualità OCR (21/7, dal poster
  fotografico di Marco)**: i blocchi inventati da tesseract sulle foto non
  possono più toccare i pixel (conf≥60, parole vere, tetti d'area) — mai più
  lo "sfondo spalmato". ⬜ V3 per la parità piena con Canva: staccare anche
  ICONE/frecce (SlimSAM/connected-components) e **OCR V2 PaddleOCR** per le
  scritte stilizzate/sovrapposte che tesseract non legge.
- ✅ **MAGIC SWITCH** (18/7): hub AI → nuovo formato + nuova lingua in un
  gesto (6 preset + traduzione OpenRouter :free, degradazione elegante).
  🔶 traduzione da validare sul live (in sandbox niente chiavi)
- **Animate semplice**: export GIF/MP4 delle transizioni tra pagine
- **Grafici da CSV** (≈ Magic Charts base, sopra i grafici #62)
- Copertina AI dei deck: 🔶 da validare in produzione (in sandbox mancano le chiavi)
- ✅ **Stile immagine** (18/7, ispirato a ShadowImageView Apache-2.0):
  angoli arrotondati + ombra morbida/COLORATA (dal colore dominante)/intensa,
  con blur/distanza/colore personalizzabili. Serializzato nativamente.
- ✅ **EFFETTI IMMAGINE V2 COMPLETI** (21/7; ispirazione IMG.LY CE.SDK). ⚠️ Il
  loro SDK è PROPRIETARIO a pagamento + demo AGPL → SOLO ispirazione, MAI
  codice/dipendenza (dettagli in CONTINUA → Bottino). Ma gli effetti sono
  algoritmi liberi: RICREARLI da zero con canvas/WebGL nostro.
  ✅ PRIMA INFORNATA (19/7): **Posterize, Halftone (retino 45°), Dot
  Pattern, TV Glitch** — algoritmi nostri in fx-core.ts, filtri fabric
  custom, ANTEPRIME LIVE dalla miniatura reale nel pannello proprietà,
  intensità 1..10 digitabile, persistenza JSON (prop `fx`), convivono
  con regolazioni e preset. Glitch deterministico (stesso frame al load).
  ✅ SECONDA INFORNATA (21/7): **Cross Cut, Linocut, Outliner, Liquid,
  Shifter e Pixelize dedicato**, tutti originali, deterministici e senza
  dipendenze. Le 11 card (Nessuno + 10 effetti) usano la miniatura reale e
  non troncano più i nomi lunghi. ✅ **Mostra nell'export**: switch accessibile
  e persistente; l'elemento resta sul canvas e nel JSON ma viene escluso da
  PNG/JPG/SVG/PDF/PPTX. Il controllo vale per immagini, testi e forme. Test
  permanente `test-fx` **35/35**, ora incluso nel gate editor/CI; gate editor
  complessivo **231 verifiche** (incl. PSD 19/19, barcode 13/13, watermark
  23/23 e command layer 22/22).
- ✅ **OCR V2 — PaddleOCR PP-OCRv4** (21/7, ordine di Marco): modelli ONNX
  estratti dal wheel RapidOCR (Apache-2.0) + dizionario dai metadata, tutto
  SELF-HOSTED (det 4.7MB + rec 10.9MB in /public/models/rapidocr) su
  onnxruntime-web nostro. Motore PRIMARIO dei Livelli Magici e di "Testo in
  livelli"; tesseract resta la riserva automatica. Sul poster replica: 4/4
  scritte incl. "studio creativo" e il titolo sovrapposto alla persona
  (tesseract: 2; in origine: 0). Colore via Otsu. Limiti noti: lettere
  tagliate da cornici ai bordi del box; colore incerto su testo a cavallo di
  fondi opposti.
- ⬜ **UPSCALE V2 — Real-ESRGAN** (ispirazione Upscayl, richiesta Marco 18/7):
  ⚠️ il CODICE di Upscayl è **AGPL-3.0** → SOLO ispirazione (regola #2, mai
  copiato). Ma il MODELLO **Real-ESRGAN è BSD-3-Clause** (riusabile) ed
  esiste già in **ONNX/TF.js** (es. HF `JoPmt/Real_Esrgan_x2_Onnx_Tflite_Tfjs`,
  `Acly/Real-ESRGAN-GGUF` BSD) → gira nel browser. Migliore su FOTO reali
  rispetto al nostro Swin2SR attuale (#64). Piano: nuovo motore Real-ESRGAN
  come opzione "qualità foto", self-hostato.
  ✅ **FOLLOW-UP CHIUSO (21/7)**: transformers.js ora è **SELF-HOSTED** —
  libreria nel bundle (chunk lazy npm 4.2.0) + runtime WASM in `/public/ort/`
  — per Livelli Magici, Rimuovi sfondo E l'upscale (transformers-runtime.ts).
  Era la causa del bug live "Couldn't split the image" (l'import dal CDN
  jsdelivr). Solo i pesi modello arrivano dall'hub HF (cache browser). Errori
  ora mostrati COL MOTIVO in tutti i chiamanti. ✅ **PDF.js self-hosted
  (21/7):** libreria in chunk lazy npm, worker/versione sincronizzati in
  `/public/pdfjs`; rendering reale della prima pagina verificato 8/8 senza CDN.
  ✅ **Secondo fix live (21/7)**: "The source image could not be decoded" —
  RawImage.fromURL ri-decodificava l'URL (createImageBitmap rifiuta es. SVG
  senza dimensioni). Ora regola "se la vedi, ce l'hai": pixel letti
  dall'elemento GIÀ decodificato sul canvas (rawImageFromElement), fallback
  URL. Vale per scontorno E upscale, tutti i chiamanti. Repro coperta in e2e.
- 📋 **ANALISI timm (huggingface/pytorch-image-models)** — richiesta Marco
  18/7: licenza **Apache-2.0** (in teoria riusabile), MA è una libreria
  **Python/PyTorch server-side** per classificazione immagini (ResNet, ViT,
  EfficientNet…). NON gira nel browser né su Vercel serverless: fuori dal
  nostro runtime, niente da "rubare" direttamente. Se un giorno servisse
  classificare/taggare immagini o feature-extraction (es. auto-categorizzare
  i progetti, ricerca visiva), la via realistica è l'**inference ospitata su
  HF** (gli stessi modelli timm sono già lì) — non embeddare timm. Registrato
  come possibile mattone FUTURO lato-server, non ora.

### 🌍 LINGUE DELL'INTERFACCIA (richiesta Marco 18/7) → 🟡 IN CORSO
Motore i18n pronto (dizionari tipizzati, autodetect browser su
navigator.languages). Una lingua = un file specchio tipizzato di en.ts.
**32 LINGUE LIVE** (18-19/7). Base 22 (18/7): EN IT ES FR DE PT NL PL +
Rumeno, Greco, Svedese, Ceco, Albanese, Finlandese, Russo, Bielorusso,
Ucraino, Ungherese, Bulgaro, Catalano, Basco, Danese.
✅ **+10 EUROPEE (19/7, batch)**: Croato, Estone, Irlandese, Lettone,
Lituano, Maltese, Slovacco, Sloveno, Norvegese, Islandese. Con questo
sono coperte **TUTTE le 24 lingue ufficiali UE** + EEA (Norvegia,
Islanda). 756 chiavi ciascuna, tradotte con cura (un subagente madrelingua
per lingua, non a macchina alla cieca), bandiere SVG ufficiali self-host
(flag-icons MIT), autodetect browser con alias nb/nn→no per il norvegese.
Verifica: tsc (il tipo Record<TranslationKey> garantisce le 756 chiavi) +
test Playwright 15/15 (selettore, lazy-load, UI tradotta, screenshot HR).
✅ **LAZY-LOAD (18/7)**: solo `en` nel bundle, ogni altra lingua è un chunk
separato on-demand → First Load NON cresce aggiungendo lingue (le 10 nuove
non pesano sul bundle iniziale).
⬜ Ancora mancanti (non-UE): Serbo, Bosniaco, Macedone, Montenegrino,
+ regionali (Galiziano, Gallese, Lussemburghese) + Turco. Poi extra-UE
(arabo/ebraico: serve layout RTL). Un batch per lingua, fatte bene.
🔁 **[A-grande] #314 — colmare il divario (22/7)**: da 756 le chiavi sono
cresciute a **1228**; le ~324 aggiunte dopo restavano in inglese nelle 30
lingue. **1ª ondata FATTA e verificata**: ES FR DE PT NL ritradotte per intero
(sub-agenti "localizzatore professionista" per lingua, poi validazione
automatica — copertura totale, placeholder `{n}`/`{query}` integri, nessun
vuoto — e revisione a campione a mano). I residui "== inglese" sono termini
identici legittimi (QR, PDF, PowerPoint, Magic Switch, endonimi English/
Italiano, prestiti come Text/Format/Sticker in tedesco). ✅✅ **COMPLETATO (22/7)**:
tutte e 3 le ondate fatte — PL RU UK RO EL CS SV (2ª) + DA NO FI HU BG SK HR SL
CA (3ª/A) + ET LV LT EU MT GA IS BE SQ (3ª/B). **TUTTE le 32 lingue ora
COMPLETE** (en it + 30 ritradotte): la media di chiavi non tradotte è passata
da 324 a 24 per lingua, e i residui sono identità legittime (marchi/formati/
endonimi/prestiti). Ogni ondata: sub-agente localizzatore per lingua →
validazione automatica (copertura totale, placeholder integri, zero vuoti) →
merge in-place → tsc pulito (`Record<TranslationKey>` garantisce le 1228 chiavi).
Nota onestà: it/es/fr/de/pt/nl + RO e i cirillici/greco sono anche revisionati a
campione a mano; le lingue a bassa risorsa (basco, maltese, irlandese,
islandese, baltiche, bielorusso, albanese) sono tradotte dall'AI con la stessa
cura ma senza revisione madrelingua — comunque meglio della UI mista di prima.

### 🗄️ TURNO DATABASE (19/7) — FATTO
✅ Pannello **/admin** per Marco (sessione superuser oppure chiave segreta
`ADMIN_SETUP_KEY` nell'ambiente): contatori utenti/progetti/feedback/azioni + ultimi 200 feedback
+ log attività globale. Le rotte: GET /api/admin/stats|feedback|activity.
✅ Log attività COMPLETO: oltre alle 4 azioni progetto, ora anche export
(png/png-trasparente/jpg/svg/pdf/pptx/json) e template.use, loggati dal
client via POST /api/activity (whitelist, fire-and-forget). In dashboard
con etichette tradotte ×32. Dal 19/7 anche NEL PROGETTO: dock in basso a
sx con Cronologia (?projectId) e NOTE-TACCUINO (tabella project_note,
CRUD /api/notes): le richieste del cliente scritte a lato, col badge.
✅ Feedback: leggibili da /admin (prima erano solo nel DB, invisibili
senza SMTP). Il canale email si accende quando Marco configura SMTP_*.
✅ FATTO (22/7): grafico azioni per giorno (card Azioni → «Azioni per
giorno», c'era già) e feedback «letti» (badge conteggio + bottone Segna come
letto/Da leggere, colonna readAt lazy, rotta POST /feedback/:id/read senza
body JSON). ⬜ Resta: risposta diretta via email dal pannello (dopo SMTP —
config di Marco).

### 🎫 SISTEMA DI TICKETING / SUPPORTO (richiesta Marco 20/7) — ✅ V1 COMPLETA (21/7)
**Realizzato senza cancellare il vecchio feedback:** tabelle ticket e
ticket_message, migrazione idempotente e bootstrap serverless automatico;
pagina utente /support, coda professionale /admin/tickets, filtri,
priorità/categoria/stato, thread bidirezionale, risposta admin, notifica in
campanella ed email quando SMTP è disponibile. Feedback e report social
diventano ticket; la tabella feedback e la moderazione preesistenti restano
intatte. Test end-to-end permanente incluso.
Un centro assistenza VERO per gestire e **rispondere** a problemi e segnalazioni,
non solo leggerli. Si innesta su ciò che esiste già: tabella `feedback`, coda
`comment_report`, notifiche (campanella), ruoli admin/superuser, pannello /admin.

**Modello dati (nuova migrate):**
- `ticket`: id, userId (chi apre; null se anonimo via email), email, subject,
  category (bug | suggerimento | segnalazione | account | altro), status
  (aperto | in_lavorazione | risolto | chiuso), priority (bassa | media | alta),
  assigneeId (l'admin che lo prende), source (feedback | report | contatto),
  refId (id collegato, es. commentId/designId), createdAt, updatedAt.
- `ticket_message`: id, ticketId, authorId, fromAdmin (bool), text, createdAt
  → il THREAD di conversazione utente ↔ supporto.

**Ingressi — tutto diventa ticket:**
- i `feedback` esistenti → ticket (categoria dedotta); la scheda "Ultimi
  feedback" diventa la coda ticket;
- le `comment_report` → ticket "segnalazione" con refId = commentId (dalla coda
  moderazione si apre e si risponde);
- nuovo form utente **"Contatta il supporto / Segnala un problema"**.

**Lato admin** (/admin → nuova scheda **"Ticket"**): coda filtrabile per stato/
priorità/categoria, apertura del ticket col thread, **risposta all'utente**,
cambio stato/priorità, assegnazione, badge "aperti".

**Lato utente** ("I miei ticket" / Supporto): vede i propri ticket e le risposte,
può replicare. **Notifica in campanella** quando il supporto risponde (riusa
`notification`, nuovo tipo "support_reply"). Email quando SMTP sarà configurato
(dipende da te).

**Perché ora:** le segnalazioni ARRIVANO già (feedback + report commenti) ma
restano lettere morte — nessuno può rispondere né tracciare lo stato. Il
ticketing chiude il cerchio del "prodotto per il mondo": per aprire al pubblico
serve un canale di supporto vero. Riusa notifiche, ruoli e /admin → costo
contenuto. Stimato: 1 migrate + ~5-6 endpoint + scheda admin + pagina utente.

### ⭐ IMMAGINIA SOCIAL — IMPORTANTE (idea Marco 19/7, piano approvato)
**La visione (parole di Marco):** "una specie di social tipo FB o Pinterest:
uno può rendere pubblico il progetto e pubblicarlo, un altro può chiedere
amicizia e seguire, mettere mi piace, commenti etc."
**Modello scelto da Marco: IBRIDO** — SEGUIRE libero per tutti (senza
accettazione, alla Pinterest/Instagram: zero attrito, adatto ai contenuti
visivi) + AMICIZIA con accettazione per i rapporti stretti (base per i
futuri MESSAGGI PRIVATI). Mi piace e commenti ci sono comunque.
**Perché è una buona idea (parere approvato):** l'editor con una community
diventa un POSTO, non solo uno strumento; ogni design pubblico è una vetrina
SEO che porta utenti; il "USA COME MODELLO" trasforma la community in una
FABBRICA DI TEMPLATE che si alimenta da sola (meccanismo template/loadJson
GIÀ nostro); like/segui = ritorno e retention. Differenziante vs Canva.

**LE 4 FASI (in ordine di costruzione):**
- ✅ **S1 — Profili pubblici & pubblicazione (FATTO 20/7, LIVE)**
  · ✅ pagina profilo PUBBLICA `/u/<handle>`: avatar, nome, @handle, bio,
    paese/sito/email pubblica/link + griglia dei design pubblicati
  · ✅ bottone "PUBBLICA nel profilo" nel menu card della dashboard → SNAPSHOT
    pubblico (tabella public_design; upsert, il progetto resta privato) +
    "Ritira dalla pubblicazione". Serve prima l'@handle.
  · ✅ pagina **/gallery**: griglia masonry stile Pinterest dei design
    pubblici (recenti) — vetrina SEO
  · ✅ API /api/social (explore/profile/publish/unpublish/status), migrate v7
  · ⬜ rifiniture S1: ordinamento "popolari" in /gallery, pagina design
    singolo /d/<id> (SEO + "usa come modello" arriva in S3), SEED galleria,
    badge "Pubblico" sulla card + stato via /status, traduzioni social nelle
    lingue minori (ora fallback EN), meta/OpenGraph SSR delle pagine pubbliche
- ✅ **S2 — Interazioni** — COMPLETA (20/7)
  · ✅ MI PIACE (cuore interattivo + contatore; tabella design_like, migrate v8;
    like ottimista, 401→accedi) — LIVE
  · ✅ SEGUI senza accettazione (tabella follow, migrate v9) + contatori
    follower/seguiti + bottone Segui/Segui già su /u/<handle> — LIVE
  · ✅ AMICIZIA con richiesta→accetta (tabella friendship, migrate v10; bottone
    4 stati + inbox richieste sul proprio profilo) — LIVE
  · ✅ feed "Seguiti" (novità di chi segui, /feed/following) + "Scopri"
    (popolari, /explore?sort=popular): galleria a 3 tab — LIVE
  · ✅ **FASE S2 COMPLETA (20/7)**
  · ✅ AMICIZIA con richiesta→accetta (tabella friendship con stato pending/
    accepted) — il pezzo "alla FB" dell'ibrido
  · ✅ feed "Seguiti" (novità di chi segui) + feed "Scopri" (popolari/recenti)
- ✅ **S3 — Commenti & USA COME MODELLO (il moltiplicatore)** — COMPLETA (20/7)
  · ✅ **"USA COME MODELLO"** + pagina design **/d/<id>** (anteprima grande,
    autore, like, "usato N volte", card cliccabili) — LIVE
  · ✅ commenti sotto il design pubblico (tabella design_comment, migrate v11)
    con segnalazione (comment_report) e cancellazione (autore/admin) — LIVE
  · ✅ coda "Commenti segnalati" nel pannello /admin (Rimuovi / Ignora) — LIVE
- ✅ **S4 — Notifiche & community** — COMPLETA (20/7)
  · ✅ notifiche in-app (ti ha seguito / mi piace / commento / richiesta +
    accettazione amicizia) — **campanella in navbar** (tabella notification,
    migrate v12) — LIVE
  · ✅ **ricerca + categorie + HASHTAG** in /gallery: ricerca libera (titolo/
    autore/tag) + chip per formato + hashtag scritti dall'autore (colonna tags,
    migrate v14): editor tag sul proprio /d/<id>, chip cliccabili → /gallery?tag=
  · ✅ **raccolte** alla Pinterest (collection + collection_item, migrate v13):
    bottone Salva su /d/<id> con pannello raccolte + tab "Salvati" in /gallery
  · ✅ **classifica settimanale** ("i più amati degli ultimi 7 giorni") — tab
    Classifica in /gallery, medaglie 🥇🥈🥉 + chip 🔥, endpoint /leaderboard — LIVE
  · ✅ **messaggi privati tra AMICI** (message, migrate v13): pagina /messages
    (conversazioni + chat), bottone Messaggio sul profilo amico, busta con
    badge non letti in navbar. Gate: solo friendship accepted (403 altrimenti)
- ✅ **Rifiniture S1 principali** (richieste da Marco dopo S4)
  · ✅ badge "Pubblico" sulle card dashboard + menu contestuale coerente
    (Pubblica/Ritira) — endpoint /my-published — LIVE
  · ✅ OpenGraph SSR per /d/<id> e /u/<handle> (anteprime ricche dei link
    condivisi: titolo, autore, immagine) — LIVE
  · ⬜ (idea) campanella già fatta in S4; notifiche push/email = più avanti
  · ✅ **PERF liste social (scoperta e FATTA 20/7)**: helper lightThumbs — in
    tutte le liste (explore/leaderboard/feed/profilo/raccolte/dettaglio) i
    thumbnail base64 sono diventati URL /d/<id>/og-image con cache 1 giorno.
    Risposte da megabyte → pochi KB. Galleria molto più veloce. — LIVE

**Regole non negoziabili:**
  · PRIVACY: tutto nasce PRIVATO; pubblico SOLO con gesto esplicito;
    "ritira dalla pubblicazione" sempre disponibile
  · MODERAZIONE: report su design e commenti + revisione in /admin;
    possibilità di oscurare (admin) — prima di aprire al mondo
  · LICENZA CONTENUTI: chi pubblica accetta che il design sia usabile
    come modello dagli altri (da scrivere chiaro nei termini — con Marco)
  · SEED: all'apertura la galleria non deve sembrare vuota — seminarla
    coi nostri template + i design di Marco
  · Il CORE resta l'editor: il social si costruisce a fasi, senza
    fermare le altre feature
**Costi: zero extra** (Neon + Vercel + thumbnail già esistenti).
**Prerequisito fatto (19/7):** profilo con nome/cognome, avatar, "per cosa
usi Immaginia" — il mattone identità di S1.
**⬜ STUDIO CAMPI PROFILO (19/7, richiesta Marco — fatto: vedi
`docs/STUDIO-PROFILO-SOCIAL.md`):** prima di S1 serve la TRANCHE 1 —
username/@handle (l'URL del profilo!), bio, data di nascita (età minima
14, MAI pubblica di default), gender (facoltativo+privato, default
"preferisco non dirlo"), email PUBBLICA di contatto (separata dal login,
opt-in), paese, sito+link social. Tranche 2: cover profilo (disegnabile
in Immaginia!), professione, interruttori privacy. ✅ **Verifica email
ATTIVATA** (22/7, [A14]): token HMAC 48h (`verify-token.ts`), rotte
`POST /api/users/send-verification` (loggato) + `POST /verify-email`
(pubblica, idempotente), pagina `/verify-email` che conferma da sola, prompt
nel pannello Account (stato + invio link), email dedicata. `emailVerified`
ora si popola. Test verify-token 7/7 + verify-email 8/8. 🔑 l'INVIO parte
appena SMTP è su Vercel (senza, la UI dice "non ancora configurato").
TELEFONO: rimandato con motivo (nessuna fase lo richiede; per la 2FA
futura meglio TOTP che SMS). Migrate v6 pianificata nello studio.

### 🧭 STRATEGIA BETA APERTA + CRESCITA SOCIAL (Marco 20/7) — DECISIONE
**Immaginia resta gratuita e accessibile a tutti durante la beta.** In questa
fase l'obiettivo non è monetizzare né fare pubblicità: è far usare davvero il
prodotto, trovare bug, osservare i percorsi reali e costruire una community.
La stabilizzazione NON cancella o congela le nuove idee: introduce una corsia
qualità continua, mentre tutte le idee restano registrate e vengono sviluppate
in ordine di impatto/rischio.

**Il vantaggio social è parte del CORE, non un'aggiunta laterale.** Il ciclo di
crescita da verificare è: CREA → PUBBLICA → CONDIVIDI (OpenGraph/SEO) → un altro
utente scopre → USA COME MODELLO → si registra/crea → RIPUBBLICA. Follow, like,
raccolte, classifica, commenti e amicizie devono aumentare ritorno e fiducia,
non diventare vanity metrics o spam.

**Misure beta minime (prima dei ricavi):** activation (primo design esportato o
pubblicato), tempo al primo risultato, percentuale pubblicata, uso-come-modello,
ritorno D1/D7/D30, errori di salvataggio/export, crash editor, segnalazioni per
100 contenuti, tempo di risposta ticket. Dati aggregati e minimizzati.

**Guardrail perché il social aiuti davvero la crescita:** ✅ rate limit
anti-spam sulle mutazioni; ✅ blocco e silenziamento utenti; ✅ report su profili,
design e commenti instradati nel ticketing; ✅ strumenti admin e ticketing con
risposta tracciata. ✅ verifica email (22/7, [A14]). Restano ⬜ controllo privacy/minori,
⬜ licenza di remix chiara e ⬜ feed con qualità/diversità oltre la popolarità.

**Azioni di crescita senza pubblicità:** profili e design indicizzabili, link
ricchi, inviti personali, badge beta discreto, onboarding che porta al primo
design, challenge settimanali, raccolte curate, creator della settimana,
template remixabili con attribuzione e richiesta feedback dentro il prodotto.

### 🎨 MUSA + IMMAGINIA QUEST — DECISIONE DI PRODOTTO (22/7, DA SVILUPPARE)

Studio completo: `docs/STUDIO-MUSA-ALGORITMO-GAMIFICATION.md`. **MUSA** =
**Motore di Unicità, Stile e Affinità**. L'obiettivo non è soltanto aumentare
il tempo di scroll: è far restare e tornare persone che qui trovano bellezza,
ispirazione, apprendimento, divertimento, critica costruttiva, reputazione e
opportunità di lavoro. Metrica nord: **creazioni di valore per utente attivo
settimanale**, con tempo creativo/produttivo e ritorno lungo.

**Vantaggio difendibile:** Immaginia conosce il canvas strutturato (testi,
oggetti, geometrie, palette, font, pagine e lineage dei remix), non soltanto i
pixel e i like. Gorse resta il motore Apache-2.0 per candidati e affinità, ma
NON è l'intero algoritmo: MUSA applica qualità, gusto personale, attrazione per
impression, originalità/trasformazione, utilità, freschezza, opportunità ai
creator nuovi, anti-frode e diversificazione della pagina.

**Modalità previste:** Per te · Ispirami · Impara · Lavora · Sorridi · Seguiti.
**Progressione:** quattro percorsi XP (Crea/Esplora/Contribuisci/Lavora), livelli
Scintilla→Icona, traguardi personali/sociali/professionali, Sala dei trofei,
missioni e attestati verificabili. Il sistema funziona anche per chi non ha
ancora follower. Niente premio a duplicati/spam o quantità vuota.

**Nuovi prodotti preservati:** Scelta MUSA a coppie per insegnare il gusto al
motore; coach canvas privato; “Chiedo una critica” strutturato; Studio Sprint
10/15/30 minuti con co-presenza senza webcam/chat obbligatoria; circoli creativi;
catene di remix; profilo-portfolio vivo; matching futuro brief↔stile↔affidabilità.

**Pubblico = remixabile:** direzione consigliata CC BY 4.0 per copia, modifica
e uso commerciale con attribuzione/link utile alla crescita; CC0 se si vorrà
eliminare anche l'attribuzione. MIT resta per software, non contenuti creativi.
Prima dell'attivazione: validazione legale, conferma diritti, licenza registrata
sullo snapshot, parentela “Usa come modello” e gestione asset di terzi. I
Termini live oggi consentono solo la visualizzazione: NON cambiarli da soli.

**Fasi, senza cancellare il resto della roadmap:**

1. 🟡 **S5.0 strumenti di misura — nucleo fatto**: impression, posizione,
   versione/variante algoritmo, eventi significativi, KPI e dashboard beta ✅;
   restano “Mi ispira”/“Non mi interessa” e lineage.
2. ✅ **S5.1 MUSA V1 in DB** — score versionato con smoothing, creator
   emergenti, serendipità, diversità autore e A/B stabile contro Beauty.
3. ✅ **S5.2 Quest V1** — 37 traguardi server-side, prossimo obiettivo, livelli,
   quattro percorsi e Sala trofei. Attestati e challenge passano a Quest V2.
4. ⬜ **S5.3 Challenge/Studio Sprint** — missioni, divisioni settimanali e mostra.
5. ⬜ **S5.4 Gorse** — candidati personalizzati + fallback DB; MUSA conserva la
   decisione finale multi-obiettivo.
6. ⬜ **S5.5 qualità/originalità canvas** — controlli tecnici, embedding/hash,
   delta dei remix e coach privato; nessun voto pubblico universale di bellezza.
7. ⬜ **S5.6 Scelta MUSA/curatori** — confronti volontari, motivazioni e
   reputazione; dati proprietari per il gusto.
8. ⬜ **S6/S7** — critica, portfolio, disponibilità, brief, matching e gig.
9. 🟡 **S8 mobile/app** — PWA installabile/offline, MUSA e Quest ✅; restano
   creazione rapida touch, QA fisica e Capacitor/store.

**Vincolo economico beta:** nessuna pubblicità ora. Ads e boost restano
preservati per dopo; un contenuto promosso dovrà essere dichiarato e separato
dal merito organico MUSA.

### 🤝 COLLABORAZIONE PROFESSIONALE — ✅ NUCLEO ASINCRONO COMPLETO (21/7)
**Chiarimento inventario:** oggi sono presenti commenti sui design PUBBLICI,
amicizie, messaggi privati, note di progetto e activity log. Il social completo
è ora affiancato dal nucleo di collaborazione privata su un progetto, che
include accessi per progetto, ruoli, commenti ancorati al canvas,
approvazione e versioni condivise. Manca solo il co-editing in tempo reale C4.

**✅ C1 — Condivisione privata e ruoli (nucleo):** link privati crittograficamente
casuali (nel DB vive solo l'hash), ruoli sola lettura/commentatore/approvatore,
scadenza 1-90 giorni e revoca; progetto sempre privato. Gestione proprietario
in /collaboration/<projectId>. Restano nel backlog inviti email nominativi e
ruolo editor sul progetto.

**✅ C2 — Revisione e approvazione:** pagina cliente /review/<token> senza
editor/account, commenti appuntati con coordinate normalizzate, risolvi/riapri,
stato bozza → in revisione → modifiche richieste → approvato. Thread e
approvazione gestibili dal proprietario. Menzioni/pagine/elementId restano
estensioni future (campi dati già predisposti).

**✅ C3 — Versioni professionali V1:** snapshot automatico a ogni revisione,
autore/orario/dimensioni, elenco e ripristino; prima del ripristino viene
salvata un'altra versione, quindi l'operazione è reversibile. Restano confronto
visuale e snapshot nominati manualmente.

**C4 — Tempo reale (dopo C1-C3):** presenza, cursori, selezioni, editing
concorrente e risoluzione conflitti. Non partire dal multiplayer: prima permessi,
commenti e versioni, che danno valore professionale anche in asincrono.

**Definizione di fatto:** un freelance deve poter inviare un progetto privato a
un cliente, ricevere osservazioni sul punto esatto, consegnare una revisione e
ottenere approvazione senza pubblicare il design e senza perdere una versione.

### 🔍 FEATURE-MINING vue-fabric-editor + OpenPencil — PIANO ACCETTATO (19/7)
Due repo MIT studiati e VERIFICATI su GitHub (analisi completa in CONTINUA
63ª). Marco ha ACCETTATO i suggerimenti → questo è il piano ufficiale.

**★ DECISIONE STRATEGICA (Marco 19/7, definitiva):**
1. **Restare su Fabric.js** — NESSUN rewrite del motore di rendering.
2. **Immaginia resta CANVA-like** (grafica social/marketing/foto, utenti
   non-designer), NON diventa Figma-like. È una scelta di prodotto, non
   tecnica: OpenPencil è "altro", non "meglio".
3. **Cherry-pick** le feature mancanti da vue-fabric-editor (stesso motore
   → algoritmi portabili quasi diretti: Fabric è JS puro, solo il guscio
   è Vue).
4. **Command-layer + MCP** = direzione strategica futura (da OpenPencil,
   come CONCETTO, non come codice).
5. Licenze: entrambi MIT (codice riusabile, regola #2 rispettata). ⚠️ MA
   prima di ogni port verificare le DIPENDENZE TRANSITIVE (una feature MIT
   può appoggiarsi a una lib con licenza diversa).

**⬜ DA vue-fabric-editor (miniera immediata, in ordine di priorità):**
- ✅ **[P1] IMPORT PSD (21/7)** — completato con `ag-psd` 31.0.2 (MIT),
  dipendenza locale caricata in un chunk lazy: nessun CDN e nessun upload.
  Ogni livello raster diventa un oggetto Fabric distinto; conservati ordine,
  coordinate, nomi/percorso gruppi, visibilità, opacità cumulata e blend mode
  compatibili. Un import = un solo undo. Preflight a due passaggi contro file
  ostili (50 MB, lato 8192 px, 40 Mpx documento, 300 nodi, tetto memoria
  256 MB); PSD RGB/grayscale/bitmap a 8 bit, PSB/16 bit esclusi con messaggio
  esplicito. UI completa in 32 lingue. Test reale generato con tre livelli,
  gruppo e livello nascosto: `test-psd-import` **19/19**.
- ✅ **[P2] CODICI A BARRE (21/7)** — affiancati al QR nello stesso pannello,
  con tab accessibili, anteprima reale, colore e valore opzionale. Sei formati:
  Code 128, EAN-13, EAN-8, UPC-A, Code 39 e ITF-14; gli input non validi sono
  bloccati prima dell'inserimento. Output SVG vettoriale ricolorabile, non
  raster, persistente nel progetto. `jsbarcode` 3.12.3 verificato MIT, locale
  e lazy. UI in 32 lingue; `test-barcode` **13/13**.
- ✅ **[P2] WATERMARK (21/7)** — filigrana creativa volontaria, mai imposta al
  piano gratuito: testo o logo raster locale, singolo o ripetuto, colore,
  opacità, angolo, dimensione e distanza regolabili. Modalità **Nel design**
  (livello visibile/modificabile) o **Solo esportazione** (master pulito,
  appare in PNG/JPG/SVG/PDF/PPTX). Il logo ripetuto usa una sola texture,
  resta compatto nel JSON e accetta solo PNG/JPG/WebP ≤5 MB. UI in 32 lingue;
  `test-watermark` **23/23**.
- ✅ **[P3] Confronto SNAPPING / GUIDE / HISTORY** — confronto e hardening
  completati: rami undo corretti, budget 50 snapshot/12 MB, guide bloccate
  rispettate e gate `test-history` 10/10 + `test-grid-guides` 12/12.
- ✅ **[P3] Modello a PLUGIN interno** — manifesto tipizzato, pannelli/rail
  registrabili e gate di contratto/UI. Restano, separati, SDK e marketplace
  per terzi dopo sandbox, permessi e firma.
- NOTA: il repo è maturo ma RALLENTATO nel 2025-26 (release archiviate,
  stanno rifacendo il core) → prendere gli ALGORITMI, non dipenderci come
  libreria npm.

**DA OpenPencil (faro strategico — CONCETTO, non codice):**
- ✅ **[P2-strategico] COMMAND LAYER serializzabile — V1 (21/7)** — API
  allowlist versionata sopra Fabric con 9 comandi: selezione, testo, forme,
  proprietà, movimento, eliminazione, livelli, sfondo e resize documento.
  Ogni oggetto ha un `objectId` stabile e retrocompatibile; batch max 50,
  valori/target validati, oggetti strutturali o bloccati protetti, rollback
  completo al primo errore, un solo undo/autosave e journal serializzabile
  distinto per origine UI/AI/replay/MCP. `test-command-layer` **22/22**.
  ⬜ **Fase V2 preservata:** portare progressivamente anche tutte le azioni UI
  manuali nel journal a comandi e adottare history a comandi con checkpoint
  snapshot periodici; la history snapshot affidabile resta il fallback finché
  la migrazione non ha copertura equivalente. Evoluzione sopra Fabric, zero
  rewrite. Specifica: `docs/COMMAND-LAYER.md`.
- ✅ **[P2-strategico] MCP SERVER locale autenticato V1 (21/7)** — cinque
  strumenti MCP stdio: elenco progetti, ispezione canvas redatta, reference,
  batch atomici e stato di persistenza. PAT da 256 bit mostrato una volta,
  solo hash nel DB, scope minimi, scadenza 90 giorni, revoca e rate limit;
  ownership su ogni query. Il browser reclama la coda con Auth.js, esegue il
  command layer e risponde `applied` soltanto dopo l'autosave. Immagini/data URL
  e JSON Fabric grezzo non entrano nel contesto AI. Test: contratto sicurezza
  **15/15**, protocollo MCP **19/19**, account **8/8**, bridge editor **7/7**.
  Specifica e setup: `docs/MCP.md`. IL DIFFERENZIANTE ora esiste in V1:
  "non Canva con l'AI incollata sopra, ma un documento grafico manipolabile
  dagli agenti".
  ⬜ **Estensioni preservate:** pacchetto CLI leggero pubblicabile (l'attuale
  server si esegue dal repository), OAuth 2.1 + Streamable HTTP per MCP remoto,
  nuovi comandi e integrazione con il futuro "Parla con Immaginia". Nessun PAT
  remoto verrà spacciato per OAuth.
- ❌ **NON adottare**: il motore Skia/CanvasKit-WASM (= rewrite totale del
  rendering), il posizionamento Figma (apertura .fig, design-to-code JSX/
  Tailwind, auto-layout/griglie CSS). Fuori dal nostro prodotto.
- NOTA: OpenPencil è early-stage ("usable today, rough edges") → tenerlo
  d'occhio come ispirazione, mai come dipendenza.

### 🛠️ hallmark (Nutlope) — SKILL anti-AI-slop (19/7, analizzato)
MIT, 12.3k★, luglio 2026. NON un editor: SKILL per agenti (Claude Code/
Cursor/Codex) che genera UI non-"AI-slop" (22 temi, 65 gate, verbi build/
audit/redesign/study→design.md). Install: `npx skills add nutlope/hallmark`.
Rilevanza Immaginia (2 usi):
- ⬜ **[strumento] Installarlo come skill di sviluppo** per rifinire UI di
  Immaginia (landing/sito/dashboard) — ROI alto, costo ~zero. Con GIUDIZIO:
  l'editor resta funzionale/Canva-like, non "artistico".
- ⬜ **[ispirazione] Magic Design / Stili**: rubare temi+validation-gate+
  design-DNA. Parziale: hallmark è UI-web, noi graphic-design (trasferisce
  tipografia/palette/gerarchia, non le macrostrutture web).
Dettaglio in CONTINUA 65ª.

### 🛠️ impeccable (Paul Bakaus) — SKILL anti-AI-slop + CLI (19/7, analizzato)
Apache 2.0, **47.7k★**, v3.9.1 MATURO. Stessa famiglia di hallmark ma con
MOTORE DETERMINISTICO: **CLI `npx impeccable detect --json`** (41 detector,
no API key, CI-able) + 23 comandi + PRODUCT.md/DESIGN.md. Costruisce sulla
frontend-design skill di Anthropic.
Rilevanza Immaginia:
- ⬜ **[strumento]** la CLI = audit di design OGGETTIVO per pagine vetrina/
  dashboard (più actionable di hallmark). Vale l'installazione.
- ⬜ **[ispirazione]** i 41 detector → futuro QC design in Magic Design.
⚠️ CAVEAT: bolla "purple gradients"/"Inter" come slop, ma il nostro primary
#7C3AED viola è BRAND → consigliere, non giudice. E resta UI-web, non
graphic-design. vs hallmark: più maturo + CLI; si completano (audit vs
generazione). Se uno solo → impeccable. Dettaglio in CONTINUA 67ª.

### 🔷 DIAGRAMMI / FLOWCHART — FEATURE DA FARE (Marco 19/7: "il popolo li richiede")
Correzione di rotta (Marco): i diagrammi NON sono uno spunto minore, sono
una feature RICHIESTA dagli utenti e di parità-Canva (Canva ha diagrammi +
whiteboard). Da pianificare sul serio. Approcci valutati (decisione con Marco):
- ✅ **STRADA CONSIGLIATA — oggetti Fabric NOSTRI**: abbiamo già 23 frecce +
  forme + testo + **connettori**. Un "diagramma" diventa nodi (forme+testo)
  collegati da connettori → EDITABILE sul foglio come tutto il resto,
  esportabile in PNG/SVG/PDF/PPTX, coerente con l'editor. Due modalità:
  (a) **manuale**: trascini nodi, si agganciano con connettori intelligenti
  (auto-routing, restano attaccati quando sposti); (b) **da AI**: descrivi
  a parole → OpenRouter :free struttura nodi/archi → li disegniamo e
  posizioniamo noi (layout automatico). Base già presente, serve il
  "connettore che segue i nodi" + un layout engine semplice.
- **Complemento**: Mermaid (MIT) per chi scrive la sintassi testuale →
  render SVG → import come livelli (veloce ma meno editabile).
- **Stile lavagna**: Excalidraw (MIT) per il look disegnato-a-mano.
- ❌ archify NON adatto: è architecture-software-specific e produce HTML
  standalone (motore diverso dal nostro canvas).
SOTTO-DECISIONE per Marco: partire dai **connettori intelligenti manuali**
(mattone riusabile) e poi aggiungere il **diagramma-da-AI** sopra? Priorità:
MEDIA-ALTA (richiesta utenti). Dettaglio analisi archify in CONTINUA 68ª.

### 🎨 FEATURE-MINING VISTACREATE (19/7, screenshot Marco) — stato riallineato
Fatte subito (19/7): dialog "Crea un nuovo design" con 28 formati per
categoria + formato personalizzato con lucchetto proporzioni (banner
dashboard + File→Nuovo dell'editor); template → scelta "Sostituisci /
Aggiungi come nuova pagina" con memoria della scelta (sfrutta il nostro
multi-pagina). Il menu destro con scorciatoie visibili c'era già.
- ✅ **Pannello STILI**: `styles-sidebar.tsx`, 14 palette applicate secondo
  luminanza e combinazioni curate titolo/corpo.
- ✅ **Pannello SFONDI dedicato**: `background-sidebar.tsx`, tab Foto/Colori,
  palette, gradienti, picker, recenti, ricerca/tendenza e sfondo cover
  persistente; regressione `test-background` 11/11.
- ✅ FATTO (22/7) Home dashboard con RICERCA dei formati ("Crea qualsiasi
  design"): cercando un formato (biglietto da visita, CV, YouTube, menu…)
  compaiono 20 formati pronti da creare con un clic. Test 8/8.
- 📋 Osservati e già nostri: badge gradi rotazione ✓, stato salvataggio
  in navbar ✓, zoom % in basso ✓, "Pagine · N" ✓.

### 🆕 RICHIESTE MARCO (21/7) — registrate, da fare
- ✅ **ANTEPRIMA MULTI-PAGINA AL HOVER (dashboard)** → task #281 chiuso
  (21/7). La card mantiene la miniatura salvata come caricamento iniziale; al
  primo hover importa Fabric in un chunk lazy e ricostruisce on-demand tutte le
  pagine dal loro JSON, tre alla volta, in una griglia 2×N scorrevole e numerata.
  Zero nuove colonne/storage. Cache LRU per 12 progetti, invalidata da
  `updatedAt`/JSON; massimo 30 pagine e timeout per asset remoti difettosi. Su
  touch/tastiera il chip numerico fissa e richiude l'overlay. Test E2E 6/6 con
  otto miniature reali e tavola visiva.
- ✅ **HOME: link al Community** (`/gallery`) in nav + footer della landing.
  *(fatto 21/7, live — verificato con Playwright: clic → /gallery, 0 errori JS)*
- 📄 **TEMPLATE — come si aggiungono + verità su `#template`**: guida in
  `docs/COME-AGGIUNGERE-TEMPLATE.md`. Sintesi: i template su `immaginia.com/
  #template` (landing) sono ora ✅ **reali e dinamici**: otto miniature da DB +
  built-in, conteggio effettivo e fallback se Neon è indisponibile; rimosso il
  claim falso “4.000+”. Gli stessi modelli sono in dashboard e nell'editor
  (10 built-in + DB). ✅ **Rendi Template costruito (21/7):** gli
  admin/superuser possono pubblicare e ritirare un proprio progetto dal menu ⋯
  della card; ownership, ruolo e miniatura sono validati lato server, tutti i
  template restano gratis in beta. Endpoint `/api/admin/templates/:projectId`,
  test E2E permanente. Endpoint immagini pubbliche limitato ai soli template,
  niente base64 pesanti nell'HTML. Flusso template completo.
- 📚 **STUDIO MODELLO SOCIAL — v2 MONETIZZAZIONE-FIRST** →
  `docs/STUDIO-MODELLO-SOCIAL.md` (riscritto su richiesta di Marco). Spina
  dorsale = **6 fonti di ricavo**: Pro, **ads sul feed** (lo scroll che paga,
  Pro le toglie), **commissione gig 10–15%** (sotto il 20% di Fiverr — lo
  strumento è gratis, il marketplace no), marketplace template, print-on-demand
  affiliato, boost. Ranking del feed **RUBATO da Gorse** (Apache-2.0,
  self-hosted, Postgres, API REST). Marketplace = **Medusa (MIT) + Stripe
  Connect** (già abbiamo Stripe). Video = ⚠️ **revisionato**: non più OpenCut
  come motore ma **WebCodecs + WebAV (MIT) + Mediabunny**, ffmpeg.wasm solo
  fallback (vedi `docs/STUDIO-VIDEO-PRO.md`).
  Crescita = **SEO dei template** (il motore di Canva) + galleria indicizzabile
  + cuneo scuola. **Incassare presto** senza costruire il social: SEO template +
  Pro + print affiliato accendibili SUBITO. Fasi: S5 feed+Gorse+ads, S6
  profilo+marketplace template, S7 gig, S8 video+boost.
- 📚 **STUDIO CURRICULUM (critico)** → `docs/STUDIO-CURRICULUM.md`. Verdetto:
  **NO al CV formale multi-persona in account setting** (LinkedIn-lite,
  data-entry morto, GDPR, fuori missione). Spacchettato in 3 prodotti veri:
  **(A)** profilo-portfolio vivo = il vero "CV del creativo" (= S6);
  **(B)** categoria template **"Disegna il tuo CV" + assistente AI** (quick win,
  on-mission, porta studenti, zero GDPR nuovo); **(C)** per professore/scuola/
  società non un CV ma **Pagine/Badge verificati** (agganciati a gig+education).
  Ordine: B → A → C.
- ✅ **CONSOLIDAMENTO ROADMAP (21/7)**: Business/Team/**Trello-kanban** +
  Scuola/Professori/**Aziende**, prima sparsi tra `immaginia-roadmap.html` e i
  due studi, ora uniti nella nuova sezione **«🏢 AREA BUSINESS / TEAM + SCUOLA»**
  qui in ROADMAP.md. Aggiornati anche CONTINUA.md e `docs/ANALISI-CANVA-2026.md`.
- ✅ **STUDIO VIDEO PRO — confronto vero non pilotato (21/7)** →
  `docs/STUDIO-VIDEO-PRO.md`. Fonti community reali (Hacker News, GitHub,
  dati hardware su 1,1M sessioni), **escluse** pubblicità/affiliate/blog-SDK.
  Verdetto: OpenCut è immaturo (lo riscrivono da zero), ffmpeg.wasm 67× più
  lento; fondazione pro = **WebCodecs + WebAV (MIT) + Mediabunny**, OpenCut solo
  per UI. Roadmap video revisionata di conseguenza (Fase 5 + M6).

### 🆕 RICHIESTE MARCO (18/7) — registrate e preservate
- ✅ **Feedback & suggerimenti online**: un modo per gli utenti di mandarci
  idee/segnalazioni dal prodotto (bottone "Suggerisci" → form → salva su DB
  o invia via il nostro SMTP a info@immaginia.com). Semplice e nostro.
- ✅ **AI ASSISTENTE "Come funziona"**: un aiutante che risponde alle
  domande e spiega il programma o un singolo componente quando interrogato
  — SCRIVE, PARLA (Web Speech API, gratis nel browser) e MOSTRA GIF
  animate dimostrative. Base: OpenRouter :free per le risposte + una libreria
  di GIF/clip brevi per-funzione + sintesi vocale del browser. Bel
  differenziatore, va progettato bene (indice delle funzioni + coach mark).
- ✅ **NOTE progetto**: pannello privato già completo. Resta preservata come
  estensione l'idea originale della nota-oggetto sul canvas, tipo post-it.
- ✅ **LOG ATTIVITÀ**: tracciare chi-fa-cosa con orario (creazione, modifica,
  rinomina, elimina, export…). Tabella `activity_log` (userId, action,
  targetId, meta, createdAt). Utile per cronologia, audit e futura
  collaborazione. Mostrabile come timeline nel progetto.
- 📝 CHIARIMENTO "app": in roadmap c'è la **PWA** (web-app installabile su
  desktop e telefono, offline) — NON un'app nativa iOS/Android separata.
  La PWA copre il 90%% dei casi gratis; se un domani vuoi la presenza sugli
  store, si valuta un wrapper (Capacitor) sopra la stessa base. Registrato.

---

## 🏢 AREA BUSINESS / TEAM + SCUOLA — SEZIONE CONSOLIDATA (21/7)

> **Consolidamento richiesto da Marco (21/7):** «consolida tutto nella ROADMAP.md».
> Queste parti prima erano sparse — Business/Team/Trello vivevano SOLO in
> `docs/immaginia-roadmap.html` (Tappa 4), Scuola/Professori/Società SOLO nei due
> studi. Ora la fonte unica è **qui**. Le priorità le decide Marco ("lo faccio dopo");
> l'ordine sotto è solo una proposta. Gli stati sono stati riallineati: il
> nucleo asincrono e le versioni sono fatti; team, Kanban e realtime restano.

### A) 👥 TEAM / GRUPPI / AGENZIE — «da strumento a piattaforma»
*(fonte storica: `immaginia-roadmap.html` Tappa 4 — Business/Team)*

- ⬜ **Team/gruppi con ruoli**: creare un team, invitare membri via email,
  assegnare ruoli (owner / editor / viewer). È il mattone di tutto il resto.
  I ruoli esistono già lato utente (`src/lib/roles.ts`, admin/superuser) —
  qui vanno estesi a livello di **team**.
- 🟡 **Condivisione progetti** `PRO`: il nucleo asincrono C1–C3 è completo
  (link privati, ruoli, commenti, approvazione, versioni/restore); restano
  membri di team, inviti nominativi via email e ruolo editor.
- ✅ **📋 Pipeline stile Trello (kanban)** `PRO` — **CHIUSA, e lo era dal 25 luglio** (verificato il 4/8: `lib/project-workflow.ts`, cinque giorni prima della Bacheca). Gli stati sono **bozza → lavorazione → revisione → approvato → pubblicato**; **dal 4/8 ci sono tutte e cinque le colonne chieste**: «controllo testi» e' stata aggiunta su richiesta di Marco, e non si salta — dopo la revisione si passa di li', o sarebbe facoltativa e quindi inutile. Il pezzo che conta c'e': **chi approva non e' chi esegue** (`approve` non e' concesso a `editor`). Restava ⬜ perche' un controllo di coerenza **imponeva** quello stato invece di verificarlo. Testo originale: **il clone di Trello di cui
  parlavamo**: colonne **Bozza → Lavorazione → Revisione → Controllo testi →
  Approvato**, card = progetti che si trascinano tra le colonne. È il flusso di
  approvazione per agenzie/team. Da rubare: pattern kanban da un progetto MIT
  (dnd-kit è già nell'ecosistema React, permissivo).
- ✅ **🕘 Log modifiche / cronologia versioni V1** `PRO`: `activity_log`,
  snapshot a ogni revisione, autore/orario/dimensioni, elenco e ripristino
  reversibile. Restano confronto visuale e snapshot nominati manualmente.
- ⬜ **Collaborazione in tempo reale**: avatar, presenza, cursori. Da valutare
  **dopo** l'Area Business (è la parte più costosa: serve un server realtime,
  es. Yjs/CRDT — permissivo). Il nucleo **asincrono** è già completo.

### B) 🎓 SCUOLA / PROFESSORI / SOCIETÀ — «le Pagine, non i CV»
*(fonte: `docs/STUDIO-CURRICULUM.md` §C + `docs/STUDIO-MODELLO-SOCIAL.md` §4/§7 +
fase social S9 "Scuola/Classi")*

Verdetto già stabilito negli studi: per i "non-individui" **l'oggetto giusto NON è
un curriculum** ma una **Pagina** (o un **Badge**). Da costruire **dopo** che gig ed
education esistono davvero (prima sarebbero gusci vuoti).

- ⬜ **🏫 Scuola → Pagina Scuola + Classi**: contenitore che ospita studenti e
  classi. È il **cuneo educativo**: un professore porta ~30 studenti, gli studenti
  portano i pari → riempie la galleria (risolve il cold-start) e crea i creator
  paganti di domani. Massima leva di crescita a costo ~0.
- ⬜ **👨‍🏫 Professore → Badge verificato + titolarità classi**: fiducia e
  didattica (non un elenco pubblicazioni). Gestisce le classi, verifica i lavori.
- ⬜ **🏢 Società/Azienda → Pagina Brand**: profilo dell'azienda che *assume*
  (lato **domanda** del marketplace gig) con il suo brand kit. È **questa** la
  "parte aziendale" che Marco non trovava scritta: era dentro lo studio curriculum
  come "Società → Pagina Brand", ora è qui esplicita.
- 🔗 **Aggancio**: queste pagine si legano al **marketplace gig** (studio social,
  commissione 10–15%) e al **feed** (studio social, Gorse). Ordine consigliato
  negli studi: prima la categoria template **"Disegna il tuo CV"** (quick win,
  porta studenti), poi il **profilo-portfolio** `/u/<handle>`, poi le **Pagine/Badge**.

### C) 💶 Come si monetizza (perché tutto questo esiste)
Il filo che unisce Business e Scuola è il **modello di ricavo** già definito in
`docs/STUDIO-MODELLO-SOCIAL.md` (v2) e `docs/PIANO-OPERATIVO-MONETIZZAZIONE.md`:
Pro €9,90 (team, niente ads) · **ads sul feed** · **commissione gig 10–15%** ·
marketplace template · print-on-demand affiliato · boost. Team/Trello/Condivisione
sono **leve del Pro**; Scuola/Pagine sono **carburante per feed e gig**.

### 🔗 Dove stava prima (mappa del consolidamento)

| Parte | Prima stava in… | Ora la fonte unica è |
|---|---|---|
| Team/gruppi, ruoli, condivisione | `immaginia-roadmap.html` Tappa 4 | **questa sezione A** |
| **Clone Trello / kanban approvazione** | `immaginia-roadmap.html` Tappa 4 | **questa sezione A** |
| Cronologia versioni / log | Tappa 4 + richiesta 18/7 | **sezione A** (+ `activity_log` ✅) |
| Realtime (avatar/presenza) | Tappa 4 + Fase 5 | **sezione A** |
| Scuola / Classi / Professori | `STUDIO-CURRICULUM.md` §C, `STUDIO-MODELLO-SOCIAL.md` §4, social S9 | **questa sezione B** |
| **Parte aziendale (Pagina Brand)** | `STUDIO-CURRICULUM.md` §C (era "nascosta") | **questa sezione B** |

---

### Fase 5 — Piattaforma → ⬜
#39-42 Area Business (le cartelle di Fase 2 ne sono il mattone) · #53
cronologia versioni · #36 tema scuro · ipotesi di prodotto Planner separato da validare · Bulk Create
da CSV · #74 fabbrica template n8n (✅ hosting nostro: n8n.primisugoogle.com — resta l'endpoint ingest) ·
**#9 VIDEO (Tappa 3)** — ⚠️ **RACCOMANDAZIONE REVISIONATA (21/7 →
`docs/STUDIO-VIDEO-PRO.md`, confronto critico non pilotato).** OpenCut NON è
più "la fonte principale": è un CapCut-clone virale (52k⭐) ma **immaturo** —
loro stessi lo stanno riscrivendo da zero (issue #811, motore Rust,
engine-separato-da-UI). ffmpeg.wasm (che usa) è **67× più lento** di WebCodecs.
La fondazione **professionale** è: **WebCodecs** (motore hardware) +
**WebAV** (hughfenghen, **MIT**, cuore editing/compositing, "20× ffmpeg.wasm")
+ **Mediabunny** (MPL-2.0, I/O file), con **ffmpeg.wasm solo come fallback**
per Safari/Firefox e codec esotici. **Da OpenCut rubiamo l'UI/UX (MIT), non il
motore.** Motore separato dalla UI fin da subito. Evitare Remotion (licenza non
libera) e Diffusion Studio in produzione (watermark a pagamento). · ✅ PWA
offline/installabile; resta il wrapper store · collaborazione in tempo reale
(valutare dopo l'Area Business)
**Fuori focus deliberato**: Docs, Sheets, Whiteboard, Siti, Code — l'editor
visivo resta il re.

---

## ✅ FATTO (in produzione) — sintesi

### Il percorso del denaro, distribuito **spento** (10/8)
**La capacità cresce con chi paga**: gli 8 GiB non sono più il tetto del
prodotto ma il bacino del piano gratuito, e ogni abbonato attivo porta i suoi
25 GB (Pro) o 100 GB (Ultra) — *derivati* contando gli abbonamenti a ogni
lettura, mai accumulati, così disdetta, rinnovo, cambio piano e riabbonamento
tornano da sé senza doppi conteggi. Stessa regola per l'AI (20.000 di base +
400/Pro + 1.500/Ultra). Il freno d'emergenza resta, separato e riconoscibile.
Più: il lettore dei due formati di Stripe, la conferma d'ordine che nomina il
piano vero, il registro dei recessi con il termine di 14 giorni (⛔ il denaro
resta un gesto a mano su Stripe), e il pannello `/admin → Pagamenti`.
⚠️ **Misurato sul sito vero il 10/8** — e il collaudo in produzione ha trovato
due difetti che i dati finti non mostravano: 22 MiB occupati letti come
«0 GiB», e «Nessuna richiesta aperta» detto con la tabella dei recessi
inesistente. Tutti e due erano *una risposta tranquilla che copre un guasto*.
**Il recesso ha due porte, e prima non ne aveva nessuna**: chi ha comprato
lo chiede da `/recesso` (raggiungibile dal proprio account, e i Termini lo
nominano prima dell'email, che resta valida), e una richiesta evasa si chiude
dal pannello. Prima `registraRichiesta` la chiamava solo una rotta che nessuna
schermata usava, e `chiudiRichiesta` era codice morto: un registro senza
ingresso resta vuoto per sempre, uno senza uscita cresce e basta.
⚠️ La versione dei Termini è passata al **10 agosto 2026**, ed è quella che
viene registrata insieme a ogni consenso.
**La cassa si apre dal server, e ha tre stati** (`spente` · `collaudo` ·
`aperte`). ⚠️ Fino al 10/8 `POST /api/subscriptions/checkout` **non guardava
affatto** l'interruttore — lo guardava solo la pagina: una richiesta scritta a
mano da un account qualunque apriva una sessione di pagamento viva mentre il
sito diceva «non si può comprare nulla». In `collaudo` il pubblico vede
esattamente quello che vede a vendite spente, e la cassa si apre al solo
**superuser**, verificato leggendo il ruolo **dal database** (mai da un
parametro, un'intestazione o un campo del corpo; e la chiave di servizio, qui,
non apre). ⛔ L'Ultra resta escluso in ogni modalità.
⚠️ **Il collaudo live del 10/8 ha trovato due blocchi che fermavano tutto, e
nessun cliente avrebbe potuto pagare**: gli indirizzi di ritorno erano relativi
(Stripe rifiutava la sessione) e `payment_method_types` elencava PayPal, che
sull'account non è abilitato — bastava quello a impedire il pagamento anche con
la carta. Corretti tutti e due, e due sessioni Pro (mensile 5,90 € · annuale
59 €, IVA inclusa, campo del codice promozionale, fascia «primi 500») sono
state create e verificate **fino alla pagina di Stripe, senza confermare**.
⛔ **L'interruttore non è più nel codice**: dal 10/8 è la variabile d'ambiente
**`MODALITA_VENDITE`** (`spente` · `collaudo` · `aperte`), letta **solo lato
server** — niente prefisso pubblico, perché con `NEXT_PUBLIC_` finirebbe nel
pacchetto JavaScript di chiunque apra il sito. **Se manca, è vuota o contiene
un valore sconosciuto vale `spente`**, e al browser arriva soltanto l'esito
(`data-vendite` sul `<body>`), mai la leva. Il pannello `/admin` mostra la
modalità **effettiva** e distingue «non impostata» da «scritta male», che si
comportano allo stesso modo e si correggono in modo opposto.
⛔ **Oggi la variabile non è impostata su Vercel, quindi le vendite sono spente.**

### Editor e strumenti
Griglia/righelli/guide (#55) · calamita e allinea (#56) · **guide di
distanza numeriche stile Canva + calamita di equidistanza** (19/7: badge
coi px verso i vicini/margini, viola quando sei al centro esatto) ·
**barra laterale tutta personalizzabile** (19/7: 10 voci on/off da
Impostazioni, che resta fissa come via di rientro) · raggruppa/blocca
(#60) · ritocco foto (#59) · 8 effetti testo + curva (#57) · tipografia
avanzata + 26 famiglie font (#58) · 48 icone (#63) · duotone/vignetta (#66)
· resize magico (#47) · grafici (#62) · tabelle/collage (#73) · cornici
mascheranti (#61) · **multi-pagina** fino a 30 (#35) · shape estese + 14
stili linea (#75) · **cornici porta-foto A-Z/0-9** (#76) · preset testo
(#77) · QR stilizzati (#78) · **29 decori vettoriali originali** ·
tasto Nuovo in barra · **Presenta** (schermo intero)

### AI (tutte gratuite: HF FLUX + OpenRouter :free)
Genera immagini · Scrivi/Riscrivi · Traduci (#29) · OCR (#26) · Upscale
(#64) · SVG vero (#65) · Magic Design v1 (#43) · Livelli Magici V1 (#76) ·
**Presentazioni AI** (#20): deck 16:9 con 7 layout, **export PowerPoint
VERO (testo modificabile)**, modalità presentatore, copertina AI

### Dashboard e piattaforma
**Dashboard V2** (anteprime/ricerca/sort/archivio) · inglese nativo +
switch lingua · auth email+password + recupero (#71) · paywall Stripe
PRONTO · condivisione link · export PNG/JPG/SVG/PDF/**PPTX**/JSON · PWA
base (#49) · login social intelligente (si accende con le chiavi)

### Da validare sul live (limiti del sandbox)
✅ #28 Apri PDF self-hosted e provato con PDF reale a due pagine ·
🔶 copertina AI deck · 🔶 generatore immagini (fallback
Space ZeroGPU) · 🔶 multi-pagina end-to-end su progetto vero
✅ 18/7: OCR e Livelli Magici NON dipendono più da CDN (tesseract npm +
worker/core/dizionari ita-eng self-hostati) — OCR provato OFFLINE in
sandbox. · 🔶 "Apri SVG (come livelli)" = migrazione progetti Canva coi
livelli veri (Canva → Scarica SVG) · ✅ tasto IMPORTA in navbar ·
✅ anti-"Save failed": incolla ridimensionato a 1600px max (fix definitivo
futuro: immagini su storage invece di data:URL nel JSON — M5)

🐛 **IMPORT SVG DA PERFEZIONARE (Marco 19/7) — le IMMAGINI dentro l'SVG
non vengono importate.** L'import (importSvgAsLayers, use-editor.ts) usa
`fabric.loadSVGFromString`: le forme/testi diventano livelli veri, ma le
immagini raster embedded (`<image>`) si perdono. CAUSA CONFERMATA con test
diagnostico (fabric 5.3.0): il parser SVG crea l'oggetto immagine ma NON
carica i pixel (_element vuoto) → immagine invisibile/persa e, soprattutto,
`src` VUOTO nel JSON salvato → persa al ricaricamento. ✅ RISOLTO (22/7,
[A13], commit in main): (1) href↔xlink già normalizzato dal 20/7; (2)
`inlineSvgImages` pre-incorpora le immagini esterne in base64
(fetch→dataURL, con timeout e limite peso) quando il CORS lo permette; (3)
dopo il parse, OGNI immagine viene RI-IDRATATA con `setSrc` dal suo href
finale (geometria SVG conservata) e ATTESA prima di `save()` → l'elemento e
il `src` ci sono sempre; (4) le immagini che non si scaricano sono contate e
segnalate con `toast.warning`. `src/features/editor/utils/svg-inline.ts` +
`importSvgAsLayers` (ritorna `{imported,inlined,failed}`). Test
`e2e/test-svg-import.mjs` 10/10 (incluse persistenza + esterne ok/ko).
Follow-up registrati: più pack icone (Bs/Fa/Md via react-icons, stessa
lazy-lib dei Tabler) · self-host già completo, nessun CDN residuo OCR.

### 🎬 STUDIO VIDEO — V1 LIVE (18/7, risposta a "dove sta la parte Video?")
**www.immaginia.com/video** — dal 19/7 con voce "Studio Video" nella
SIDEBAR della dashboard (prima era live ma senza porta d'ingresso: Marco
non la trovava). Taglio senza ricodifica (-c copy, istantaneo e senza
perdita), estrazione audio (m4a/ogg secondo il contenitore), cattura
fotogramma PNG. Motore ffmpeg.wasm SELF-HOSTATO in /public/ffmpeg (zero
CDN; worker nativo via classWorkerURL fuori da webpack). 100% locale nel
browser: il video non viene MAI caricato — punto di forza vs Canva.
**V2 TIMELINE — BASE FATTA (19/7, feedback Marco "non è come CapCut")**:
timeline multi-clip con VIDEO e IMMAGINI mescolati (immagini con durata
regolabile, video con taglio per-clip), riordino, anteprima con playhead
e scrubber, 4 formati d'uscita (16:9 720/1080p, 9:16, 1:1), EXPORT MP4
UNICO (ogni clip uniformata: scale+pad, 30fps, H.264+AAC, tracce
silenziose per i video muti, poi concat). Fotogramma e estrazione audio
conservati. Tutto nel browser, zero upload.
**🎯 OBIETTIVO DICHIARATO (Marco): livello CAPCUT** — plugin, sottotitoli
ecc. Tabella di marcia V2.1+ aggiornata (in ordine):
1. ⬜ SOTTOTITOLI: editor testi con tempi + burn-in nell'export (overlay
   PNG renderizzati da canvas → filtro overlay; niente drawtext/font
   server). Poi auto-sottotitoli con Whisper wasm (self-host, da valutare
   peso ~40MB).
2. ⬜ TRANSIZIONI tra clip (xfade: dissolvenza, slide, wipe).
3. ✅ MUSICA di sottofondo (traccia audio con volume + mix in export).
4. ✅ FILTRI per clip + applicazione a tutte le clip.
5. ✅ SPLIT al playhead + duplicazione + rotazione.
6. ✅ Testo/titoli sul video; ⬜ evoluzione in titoli animati.
7. ⬜ Velocità/slow motion e parco effetti/transizioni più profondo.
QUANDO: il prossimo giro video segue i P0 di stabilità indicati dall'audit.

### 💻 IMMAGINIA CODE + 🌐 SITO WEB (open-design — VERIFICATO 18/7)
nexu-io/open-design = **Apache 2.0 ✓ (codice riusabile)**, molto attivo
(79k stelle). MA è un'app DESKTOP Electron+Express+SQLite: niente
trapianto, porting selettivo di idee/componenti nella nostra web app.
Piano: (a) **Immaginia Code** = generazione artifact HTML/prototipi con
AI (OpenRouter :free) + editor codice con anteprima live; (b) **Siti
web** = pubblicazione di un progetto multi-pagina come sito (dominio
immaginia.com già pronto); (c) idea HyperFrames (HTML→MP4) per motion
graphics nello Studio Video V2. Ordine M6: Video V2 → Code → Siti.
QUANDO (chiesto da Marco 19/7): dopo Video V2. Prima vengono le richieste
già registrate (feedback online, NOTE, log attività, AI assistente) e la
chiusura di Fase 4 — poi M6 nell'ordine sopra. Non è dimenticato: è in
coda con posto assegnato.

### ✍️ CONTROLLO ORTOGRAFICO ✅ (18/7 — era la priorità dichiarata)
Bilingue IT/EN self-hostato (IT: 123k parole MIT per frequenza + motore
suggerimenti in casa; EN: Hunspell/nspell MIT — il dizionario IT GPL è
stato scartato per la regola licenze). Onda rossa stile Canva sotto i
refusi (spessore costante a ogni zoom) + correzioni a un clic nel menu
destro ("Qusto → Questo"). Follow-up: toggle in Impostazioni, "Ignora".

### 🧩 ELEMENTI — categorie ✅ (18/7)
Chip bar navigabile (Tutte/Forme/Linee e frecce/Icone/Decori/Grafici/
Tabelle) in cima alla sidebar Elementi, stile Canva.

---

## 📋 INVENTARIO COMPLETO — COSA MANCA (riconciliazione del 17/7, richiesta di Marco)

*Confronto incrociato: audit Canva punto-per-punto (`docs/immaginia-audit-canva.html`),
analisi 2026 (`docs/ANALISI-CANVA-2026.md`), e TUTTE le richieste di Marco in
chat. I pezzi che si erano persi sono marcati 🔴 RECUPERATO.*

### Editor (→ Fase 3)
- ✅ **Menu tasto destro completo** (richiesta di Marco 17/7):
  Copia/Incolla/Duplica/Elimina con scorciatoie · Livello · Allinea alla
  pagina · Raggruppa/Blocca · **Copia/Incolla stile** · **Imposta immagine
  come sfondo** · **Applica colori alle pagine** · Informazioni · tasto
  destro sul foglio vuoto (Incolla, sfondo)
- ✅ FATTO (22/7) **Testo alternativo** (accessibilità) e **Link su elemento** —
  sezione «Link e accessibilità» nel pannello proprietà (linkData + altText,
  serializzati). Test e2e/test-link-alt.mjs 6/6.
- ✅ Scorciatoie tastiera complete + pannello "?" che le mostra.
- ✅ Skeleton/empty state/onboarding 30s/coach mark.
- 🟡 Restano audit accessibilità completo e montaggio lazy dei pannelli.

### Dashboard e contenuti (→ Fase 2)
- ✅ Cestino con ripristino · Star/preferiti · selezione multipla griglia/lista
- ✅ **Card alla Canva**: badge formato/tipo, indicatore
  multi-pagina ("1 di 9"), cartella visibile sulla card
- ✅ **Filtro per tipo/formato** sulla lista (Post/Story/
  Presentazioni/Stampa — automatico, meglio di Canva)
- ✅ FATTO (22/7) **Pagina Modelli navigabile + SEO** (LEVA 1): `/modelli`
  indice con categorie + ricerca, pagine categoria e pagine per singolo
  template con H1 keyword, anteprima, CTA «Modifica gratis», FAQ, correlati;
  sitemap.xml + robots.txt + JSON-LD. Test test-modelli.mjs 20/20.

### Magie AI (→ Fase 4)
- #23 Gomma Magica · #76-V2 Livelli Magici · Magic Switch nostrano ·
  Animate GIF/MP4 · Grafici da CSV (già tracciati)
- 🔴 RECUPERATO **Magic Edit nostrano** (modifica immagine via testo,
  img2img FLUX) e **Magic Expand** (estendi i bordi dell'immagine)
- 🔴 RECUPERATO **Canva AI conversazionale** → nostro "Parla con Immaginia"
  (chat che crea/modifica il progetto). Grande, dopo le magie base.

### Piattaforma (→ Fase 5)
- ✅ Cronologia · ✅ tema scuro · ✅ Bulk Create · ✅ Brand Kit.
- ⬜ Area Business evoluta · ⬜ ipotesi di prodotto Planner separato da validare · ✅ PWA offline/installabile
  · ⬜ Capacitor/store.
- ✅ FATTO (22/7, [A8]) **Più sorgenti immagini gratuite** — Pexels + Pixabay
  in `/api/images` (proxy firmato per il canvas). 🔑 restano le 2 chiavi su Vercel.
- 🔴 RECUPERATO **Avnac-Studio da ispezionare** (MIT, clonato in
  repos/avnac — feature portabili: proxy media, tool canvas)

### Fuori scope deliberato (deciso, non perso)
Docs · Sheets · Whiteboard · Siti web · Canva Code · Commenta/Crea
componente (arrivano con Area Business e Brand Kit) · Mostra durata (video)

---

## 🔑 SERVONO LE MANI DI MARCO (io non posso: account personali)

| Cosa | Dove | Effetto | Guida |
|---|---|---|---|
| Chiavi OAuth Google + GitHub | Console Google / GitHub → env Vercel | Login social attivo (M2) | `docs/ATTIVA-LOGIN-GOOGLE-GITHUB.md` — 10 min |
| ~~Chiavi Stripe + webhook~~ ✅ **FATTO (10/8, Marco)** — identità verificata, account live, otto Price ID IVA inclusa, webhook con sette eventi. **Verificato in produzione il 10/8**: `presenti: 8, attese: 8`, nessun prezzo mancante e nessun duplicato | Dashboard Stripe → env Vercel | Si può PAGARE il Pro (M2) | codice già pronto |
| ✅ ~~**Eseguire la migrazione `v53`**~~ — **FATTO IL 12/8** | [www.immaginia.com/admin](https://www.immaginia.com/admin) → **Sistema** → **Esegui la migrazione** | Il pannello ha confermato **74 voci applicate**. Il numero non è il totale delle tabelle: include tabelle, colonne e altri marcatori; `recesso_richiesta` è già compresa. Perciò non doveva comparire una settantacinquesima voce. La salute della produzione è rimasta verde | **Nessuna azione ulteriore.** La vecchia indicazione «la tabella non c'è» e l'attesa di un conteggio maggiore erano sbagliate |
| ⛔ **Autorizzare l'accensione delle vendite del Pro** | decisione tua, poi lo faccio io: `PIANI_A_PAGAMENTO_ATTIVI = true` in `src/features/prezzi/listino.ts` | Oggi `/acquista` risponde «i piani a pagamento non sono ancora attivi» e nessuno può comprare. ⚠️ **Finché è giù, il tratto «acquisto Pro fino alla pagina Stripe» non si può collaudare**: il percorso si ferma prima che Stripe venga contattato. L'**Ultra resta escluso a parte** — 100 GB, 1.500 operazioni AI, musica con voce e accesso anticipato non sono consegnabili oggi | una tua frase; il codice è pronto e distribuito spento |
| ~~RESEND_API_KEY~~ **SMTP di casa** | env Vercel: `SMTP_HOST`, `SMTP_PORT` (465 SSL / 587 STARTTLS), `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | Email recupero password dal TUO server (18/7: Resend non serve più) | codice pronto; consigliati SPF+DKIM sul dominio |
| ~~Comprare immaginia.com~~ ~~collegarlo~~ → ✅✅ **FATTO — Immaginia VIVE su www.immaginia.com** (18/7). Codice aggiornato (link reset domain-aware, metadataBase, canonical). Consigliato SOLO: settare `AUTH_URL=https://www.immaginia.com` su Vercel (facoltativo: `trustHost` già copre) | — | Brand definitivo M2 raggiunto lato dominio | quando attiverai OAuth, i redirect useranno www.immaginia.com (guida pronta) |
| ~~Hosting n8n~~ ✅ **FATTO — n8n NOSTRO su `n8n.primisugoogle.com`** (21/7) | macchina Linux domestica separata, nostro dominio | Fabbrica template #74 (M4) **sbloccata** + automazioni | endpoint `/api/templates/ingest` ✅ FATTO (22/7); resta il workflow n8n |

---

## Business (promemoria)
Free generoso · Pro 9,90€/mese · early adopter 4,90€ a vita (primi 500) ·
email info@immaginia.com · owner allowlist attiva per testare il Pro.

---

## M6 — Suite estesa (definita il 17/7 su richiesta di Marco)
**#9 Video completo** (⚠️ motore revisionato → WebCodecs + WebAV MIT +
Mediabunny; OpenCut solo UI — `docs/STUDIO-VIDEO-PRO.md`) · **Immaginia Code** (≈ Canva
Code: widget e mini-app generati da prompt; fonte open-design Apache-2.0)
· fotoritocco PRO (maschere di livello, pennelli, timeline — fonti MIT:
miniPaint, BitMappery) · **OCR V2** (PaddleOCR Apache-2.0) · collaborazione
in tempo reale. Fonti verificate in CONTINUA → "Bottino di ricerca".


---

## 💶 Prezzi e crescita — le decisioni di Marco del 30/7

**Prezzo: 7,90 EUR/mese, 79 EUR/anno, 5,90 in promozione.** Conti rifatti qui
sopra: a 7,90 restano 3,17 EUR netti per utente (il 40%), e il pareggio con due
persone senza stipendio e' a **35 abbonati annuali**.

**Irlanda: no per ora**, non ci sono i numeri. Giusto: 350-400 EUR al mese di
domiciliazione sono 4.800 l'anno, che a 7,90 vogliono dire **51 abbonati che
lavorano solo per pagare la casella postale**. Si riapre quando il fatturato la
rende una scelta fiscale invece che una scommessa.

### Beta tester — deciso

**Un anno di Pro gratis.** Chi manda feedback **veri** (non «bello», ma «questo
non funziona, ecco come»): **due anni + bonus**.

Il punto da decidere e' *chi giudica* cosa e' un feedback vero, perche' se non
si dichiara prima diventa una promessa che qualcuno si sentira' tradita.
Proposta: **tre segnalazioni accettate** — dove «accettata» vuol dire che ha
prodotto una correzione o una voce di roadmap — valgono il secondo anno. E' un
criterio verificabile, si conta da solo, e chi lo legge sa cosa deve fare.

**Un anno gratis costa poco e vale molto**: costo vero ~2,20 EUR/mese di AI, cioe'
**26 EUR l'anno**, contro un feedback che a pagamento non compreresti.

### Programma «porta un amico» — l'idea di Marco, sviluppata

Codice personale per ognuno. Chi porta un abbonato **paganti**:

| | Chi invita | Chi entra |
|---|---|---|
| Proposta | **1 mese gratis** per ogni amico che paga | **il primo mese a 1 EUR** |
| Tetto | massimo **12 mesi** l'anno | — |

**Perche' mesi e non soldi.** Un premio in denaro va dichiarato, tassato, e
pagato con un bonifico: e' contabilita' vera per pochi euro. Un mese di
abbonamento costa a noi **2,20 EUR** di AI e vale **7,90** a chi lo riceve —
il premio piu' generoso che si possa dare al costo piu' basso.

**Perche' il premio scatta al PAGAMENTO e non all'iscrizione.** Premiare le
iscrizioni e' un invito a creare account finti; premiare gli abbonamenti no,
perche' un abbonamento finto costa piu' del premio.

**Il tetto serve.** Senza, un solo canale grosso puo' azzerare l'incasso di un
anno intero. Dodici mesi e' generoso e resta un costo che si sa in anticipo.
## 2/8/2026 — MCP remoto privato

- ✅ Endpoint `https://www.immaginia.com/mcp` Streamable HTTP stateless.
- ✅ Catalogo unico: 13 strumenti identici tra client locale e remoto.
- ✅ Autenticazione PAT Bearer con scadenza, revoca e scope gia' esistenti.
- ✅ Test automatici per 401, handshake MCP e presenza degli strumenti chiave.
- ⬜ OAuth 2.1 per distribuzione pubblica; il primo collegamento resta privato
  e usa il PAT del proprietario.
