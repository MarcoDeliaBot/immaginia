// ─────────────────────────────────────────────────────────────────────────────
// CHANGELOG — la storia delle versioni, in un posto solo (26/7).
//
// Marco ha chiesto: «dove trovo la changelog?». Non c'era: le release erano
// scritte in ROADMAP.md e in CONTINUA.md, cioè in due documenti di lavoro che
// nessun utente aprirà mai.
//
// Questo è l'elenco pubblico, e sta qui — in un modulo dati — per due motivi:
// · viene reso su `/changelog`, ma è anche leggibile dalla documentazione e
//   dai test senza duplicarlo;
// · è **scritto per chi usa Immaginia**, non per chi la sviluppa: niente nomi
//   di file, niente sigle. Le note tecniche restano in ROADMAP.md.
// ─────────────────────────────────────────────────────────────────────────────

export type ChangeKind = "nuovo" | "migliorato" | "corretto";

export interface ChangeEntry {
  kind: ChangeKind;
  text: string;
}

export interface Release {
  /**
   * Versione della roadmap: la stessa che compare su /roadmap.
   *
   * ⚠️ **Facoltativa dal 4/8 (voce 34), e il motivo non è comodità.** Dal 2/8
   * molte consegne escono **senza numero di release** — scelta giusta, perché
   * con due sessioni sullo stesso clone prendere un numero lega nove superfici
   * e fa collidere. Ma finché questo campo era obbligatorio, quelle consegne
   * **non avevano un posto qui**: e una funzione che si vede, uscita e mai
   * raccontata, per chi legge non esiste. È successo due volte in due giorni.
   *
   * Una voce senza `version` si identifica con la sua data e si mostra come
   * «Consegna del <data>». Non è una versione minore: è una consegna che il
   * numero non ce l'ha, e dirlo è più onesto che inventarne uno.
   */
  version?: string;
  /** `YYYY-MM-DD`: si formatta al momento, senza dipendere dalla lingua. */
  date: string;
  title: string;
  changes: ChangeEntry  {
    date: "2026-08-27",
    title: "Le tabelle arrivano nell'editor, il video importato torna a vedersi, e i file spazzati via restano archiviati",
    changes: [
      {
        kind: "nuovo",
        text: "Nell'editor arrivano le tabelle vere: righe e colonne modificabili, celle che si uniscono, allineamenti, temi pronti e colori del Brand Kit — leggibili anche dagli screen reader.",
      },
      {
        kind: "corretto",
        text: "Il video importato sull'area di lavoro torna a vedersi: ora entra con proporzioni corrette su qualunque formato di foglio.",
      },
      {
        kind: "migliorato",
        text: "I file rimossi dal tuo spazio non spariscono: vanno in un cestino di archiviazione controllato.",
      },
    ],
  },
[];
}

export const KIND_LABELS: Record<ChangeKind, string> = {
  nuovo: "Nuovo",
  migliorato: "Migliorato",
  corretto: "Corretto",
};

/** Dalla più recente. L'ordine è quello dell'elenco: non si riordina a runtime. */
export const RELEASES: Release[] = [
  {
    date: "2026-08-26",
    title: "La pagina dell'account dice il piano giusto anche a chi ha Ultra",
    changes: [
      {
        kind: "corretto",
        text: "Chi ha il piano Ultra leggeva «Piano Pro — Sei un membro Pro. Grazie!» nella scheda dell'abbonamento del proprio account. Ora la scheda dice Ultra, con il suo testo, in tutte le lingue. Il conteggio delle operazioni AI era già giusto, e chi usa le funzioni Pro grazie alla beta aperta continua a vedere quello che vedeva.",
      },
    ],
  },
  {
    date: "2026-08-26",
    title: "La generazione di immagini funziona di nuovo, in tutti i formati",
    changes: [
      {
        kind: "corretto",
        text: "Generare un'immagine torna a produrre un'immagine: ogni formato — quadrato, orizzontale, verticale, 3:4 e 4:3 — nasce nelle proporzioni richieste, senza ritaglio e senza stiramento, di solito in 6–13 secondi. E se il servizio è lento la richiesta non muore più in silenzio: entro 50 secondi arriva una risposta chiara, con cui si può riprovare.",
      },
    ],
  },
  {
    date: "2026-08-26",
    title: "Le pagine non si mescolano più tra loro",
    changes: [
      {
        kind: "corretto",
        text: "Aggiungere una pagina non la popola più con una copia sbagliata della pagina precedente, e passare da una pagina all'altra non può più far sparire o duplicare elementi — nemmeno a chi sta lavorando con te sullo stesso progetto: la collaborazione adesso sa su quale pagina vive ogni elemento.",
      },
    ],
  },
  {
    date: "2026-08-26",
    title: "Un'immagine cancellata non torna più da sola",
    changes: [
      {
        kind: "corretto",
        text: "Cancellare un'immagine e salvare adesso è definitivo anche se la rete perde un colpo: alla riapertura del progetto l'immagine non ricompare più, e la sessione che riapre ripara da sola la storia della collaborazione, così anche chi lavora con te vede il progetto giusto.",
      },
    ],
  },
  {
    date: "2026-08-26",
    title: "Tre modelli nuovi per la ristorazione, e le miniature dicono il vero",
    changes: [
      {
        kind: "nuovo",
        text: "Tre modelli pronti per pizzerie e ristoranti — «La margherita spiegata», «Offerta del martedì» e «Spaghetti al pomodoro» — sono nel catalogo dei modelli e nel pannello dell'editor, con le foto gia' dentro.",
      },
      {
        kind: "corretto",
        text: "Le miniature dei tre modelli hero mostravano un frammento spostato del design — una fascia vuota da un lato, il contenuto tagliato dall'altro. Ora mostrano la pagina intera, com'e' davvero.",
      },
    ],
  },
  {
    date: "2026-08-26",
    title: "Trame, collage e livelli: quattro cose viste collaudando, riparate",
    changes: [
      {
        kind: "corretto",
        text: "Le trame del testo (Righe, Punti, Quadri, Grana) sparivano riaprendo il progetto: il nome restava salvato ma il disegno non veniva rifatto. Ora riapri e la trama e' li', e il tuo testo non si tocca.",
      },
      {
        kind: "corretto",
        text: "Nel collage fotografico le foto comparivano e pochi secondi dopo i riquadri diventavano neri. Le foto adesso restano — mentre lavori, quando salvi e quando riapri.",
      },
      {
        kind: "nuovo",
        text: "Trascinando una foto sul collage, il riquadro che la ricevera' si accende e segue il puntatore. E se scegli una cornice e apri il pannello Immagini, lo stesso segnale ti dice dove finira' la foto che clicchi.",
      },
      {
        kind: "nuovo",
        text: "Dal pannello Livelli ora scegli piu' elementi insieme: Ctrl (o Cmd) aggiunge, Maiusc prende l'intervallo, e funziona anche dalla tastiera. Il pannello e la tela mostrano sempre la stessa selezione, e con due elementi scelti puoi gia' raggrupparli.",
      },
    ],
  },
  {
    date: "2026-08-20",
    title: "Cornici e forme del testo: adesso si torna indietro",
    changes: [
      {
        kind: "corretto",
        text: "Prendevi una cornice — cuore, stella, esagono, quella che volevi — la stringevi trascinando una maniglia, e al rilascio tornava com'era. Adesso la sagoma resta esattamente dove la lasci: tutte le forme del catalogo, tutte le maniglie, in tutte e due le direzioni.",
      },
      {
        kind: "migliorato",
        text: "La cornice tonda vuota adesso può diventare ovale. Tirando una maniglia di lato resta schiacciata, invece di tornare tonda appena lasci il mouse.",
      },
      {
        kind: "corretto",
        text: "Le forme del testo — Arco, Onda, Bandiera, Cerchio, Rise — adesso si tolgono: ripremi la forma accesa e la scritta torna dritta, come già facevano i motivi e le deformazioni. Prima ripremerla la riapplicava e non c'era nessun modo di tornare indietro.",
      },
      {
        kind: "corretto",
        text: "E una scritta su più righe torna su più righe. Applicando una forma il riquadro viene allargato per mettere tutto su una riga sola: adesso, togliendo la forma, il riquadro torna largo com'era. Prima restava largo per sempre.",
      },
    ],
  },
  {
    date: "2026-08-10",
    title: "Adesso puoi chiudere una richiesta di assistenza",
    changes: [
      {
        kind: "nuovo",
        text: "Quando hai risolto, puoi chiudere tu il ticket con «Ho risolto». La chiusura è immediata: il breve voto e il commento che proponiamo dopo sono facoltativi e puoi saltarli.",
      },
      {
        kind: "migliorato",
        text: "I suggerimenti accolti passano alla roadmap con un messaggio chiaro. Il ticket si chiude perché la proposta è stata registrata, mentre gli aggiornamenti continuano nella roadmap.",
      },
    ],
  },
  {
    date: "2026-08-09",
    title: "Rimuovi lo sfondo: adesso funziona davvero dalla pagina",
    changes: [
      {
        kind: "nuovo",
        text: "Su immaginia.com/rimuovi-sfondo togli lo sfondo a una foto e scarichi il PNG trasparente senza registrarti. Va detto com'era prima, perché è più onesto che far finta di niente: quella pagina mostrava un esempio finto: qualunque immagine sceglievi, il risultato era sempre lo stesso disegno, e il pulsante di download non scaricava niente. Adesso lavora sulla tua immagine.",
      },
      {
        kind: "migliorato",
        text: "La foto non parte da nessuna parte: lo scontorno avviene dentro il tuo browser, quindi l'immagine non arriva né a noi né a nessun altro. La prima volta il browser scarica il modello (circa 98 MB) e poi se lo tiene: dalla seconda foto in poi parte subito.",
      },
      {
        kind: "corretto",
        text: "La pagina diceva di accettare file fino a 40 MB: il limite vero è 16 MB, ed è quello che c'è scritto adesso. E diceva che le immagini venivano cancellate dopo un'ora dai nostri server — non succedeva, perché non ci arrivano mai.",
      },
    ],
  },
  {
    date: "2026-08-07",
    title: "Le immagini che generi con l'AI adesso restano",
    changes: [
      {
        kind: "nuovo",
        text: "Con il Pro conserviamo noi le immagini che generi: le ritrovi nella pagina «Genera immagini» anche il giorno dopo, con la descrizione che le ha create. Teniamo le ultime 100 — quando ne generi una nuova esce la più vecchia, e nessuna scade col tempo.",
      },
      {
        kind: "migliorato",
        text: "La pagina «Genera immagini» adesso dice come stanno le cose in tutti e due i casi: senza abbonamento le immagini non restano sui nostri server e vanno scaricate subito, esattamente come prima. Non cambia niente per chi usa Immaginia gratis.",
      },
    ],
  },
  {
    date: "2026-08-07",
    title: "Il menu in alto: un doppione tolto, e due voci che restavano in italiano",
    changes: [
      {
        kind: "corretto",
        text: "Nel menu in alto la voce che porta ai prezzi compariva due volte di fila. Era così dal 30 luglio, su tutte e nove le home.",
      },
      {
        kind: "corretto",
        text: "Se navighi in inglese, portoghese, russo, arabo, cinese, giapponese o coreano, il menu non ti propone più due voci scritte in italiano che portavano a pagine disponibili soltanto in italiano. Torneranno nella tua lingua quando anche quelle pagine ci saranno.",
      },
    ],
  },
  {
    date: "2026-08-05",
    title: "Premi e Impostazioni sono passate sotto il tuo avatar",
    changes: [
      {
        kind: "nuovo",
        text: "Puoi entrare in Immaginia con Google o con GitHub: i due pulsanti sono sulla pagina di accesso. E se avevi già un account con email e password, quello resta il tuo — dalle impostazioni colleghi Google o GitHub e poi entri come preferisci, ritrovando gli stessi progetti.",
      },
      {
        kind: "corretto",
        text: "Chi provava a entrare con Google usando un'email già registrata leggeva «Email o password non validi», e riprovava una password che era giusta. Adesso il messaggio dice che cosa è successo davvero e che cosa fare. Ogni tipo di intoppo ha il suo messaggio, invece di essere raccontato come una password sbagliata.",
      },
      {
        kind: "migliorato",
        text: "«Premi» e «Impostazioni» non stanno più nella barra laterale: le trovi nel menu che si apre sotto il tuo avatar, accanto ad Analytics. La barra serve a creare, quel menu serve alle cose tue — il tuo profilo, la tua attività, i tuoi premi, le tue impostazioni. Come Analytics sono collegamenti veri, quindi puoi aprirli in una scheda nuova o col tasto centrale.",
      },
      {
        kind: "migliorato",
        text: "L'editor si apre con un po' meno da scaricare: le parole della pagina Assistenza non viaggiano più insieme a tutto il resto del sito. Non si vede, ma è tempo tolto all'attesa di chi apre un progetto.",
      },
    ],
  },
  {
    date: "2026-08-04",
    title: "Gli articoli del blog hanno un'immagine",
    changes: [
      {
        kind: "nuovo",
        text: "Un articolo può avere un'immagine di copertina: si vede in cima all'articolo, fa da anteprima nell'elenco del blog ed è quella che compare quando qualcuno condivide il link su WhatsApp o sui social. L'anteprima social viene composta alla misura giusta, così non esce tagliata a caso.",
      },
      {
        kind: "migliorato",
        text: "Ogni copertina deve avere una descrizione scritta: la legge chi usa un lettore di schermo e chi ha la rete lenta. Senza, l'immagine non viene salvata — e il pannello lo dice prima, invece di perderla in silenzio.",
      },
    ],
  },
  // ⚠️ LA PRIMA VOCE SENZA NUMERO DI RELEASE (4/8, voce 34).
  // Recupera le due consegne del 3 agosto sera che non erano da nessuna parte:
  // la misurazione del sito e la voce nel menu dell'avatar. La 0d aveva rimesso
  // a mano le due che mancavano il giorno prima, ma la CAUSA era che una
  // consegna senza numero non aveva un posto dove stare — `version` era
  // obbligatoria. Adesso non lo è, e un controllo derivato dalle sezioni datate
  // di ROADMAP.md pretende che ogni consegna dichiari se viene annunciata o no.
  {
    date: "2026-08-03",
    title: "Sappiamo quante persone usano Immaginia — e tu sai quando",
    changes: [
      {
        kind: "nuovo",
        text: "Nel menu del tuo avatar c'è «Analytics»: apre le statistiche dei tuoi lavori in una scheda nuova. È un collegamento vero, quindi puoi aprirlo col tasto centrale o tenerlo da parte, e chi usa un lettore di schermo lo sente annunciare come collegamento.",
      },
      {
        kind: "nuovo",
        text: "Abbiamo acceso la misurazione delle visite al sito. Parte solo se hai detto sì ai cookie: senza il tuo consenso lo script non viene nemmeno richiesto, quindi Google non riceve niente. E misura soltanto sul sito vero — le versioni di prova non finiscono nei numeri.",
      },
      {
        kind: "corretto",
        text: "La pagina della privacy diceva che non usiamo cookie di profilazione di terze parti. Con la misurazione accesa non sarebbe più stato vero, quindi l'abbiamo riscritta prima di accenderla, in italiano e in inglese.",
      },
    ],
  },
  // ⚠️ QUESTA VOCE RECUPERA DUE FUNZIONI MAI ANNUNCIATE (3/8, coda 0d).
  // Il barcode artistico e le transizioni video sono state consegnate il 3
  // agosto **senza numero di release** — scelta giusta sul momento (due sessioni
  // sullo stesso clone, e prendere un numero lega nove superfici), ma il
  // changelog è la superficie che le persone leggono per sapere che cosa è
  // cambiato: due funzioni che si vedono, uscite e mai raccontate, per chi legge
  // non esistono. Entrano qui, con la data vera del giorno in cui sono arrivate.
  {
    version: "2026.08.03-103",
    date: "2026-08-03",
    title: "La pagina dei prezzi dice che non si può ancora comprare",
    changes: [
      {
        kind: "corretto",
        text: "La pagina dei prezzi mostrava il piano Pro con un pulsante «Passa a Pro» senza dire da nessuna parte che i pagamenti non sono ancora attivi. Adesso lo dichiara: oggi non si compra nulla, e durante la beta tutto quello che è elencato lì è già incluso, gratis.",
      },
      {
        kind: "nuovo",
        text: "Il codice a barre ha una modalità artistica: ventinove sagome in sei categorie, e puoi caricare il tuo logo perché diventi la forma delle barre. Il codice resta leggibile — la geometria non si tocca, e una prova rilegge l'SVG esportato per verificare che i lettori lo decodifichino ancora.",
      },
      {
        kind: "nuovo",
        text: "Fra una clip e l'altra dello Studio Video puoi mettere una transizione: dissolvenza, passaggio dal nero o dal bianco, scorrimento. La vedi nell'anteprima, le barre si accavallano sulla timeline e il filmato si accorcia di conseguenza, perché due clip che si dissolvono vivono quel tempo insieme.",
      },
    ],
  },
  {
    version: "2026.08.03-102",
    date: "2026-08-03",
    title: "Sappiamo quando qualcosa prova a sovrascriverti",
    changes: [
      {
        kind: "migliorato",
        text: "Se qualcosa prova a sovrascrivere un progetto con una versione vecchia, adesso resta scritto nel registro delle attivita': quando e' successo e quanto era vecchia. Serve a capire chi tocca un disegno quando non lo stai guardando.",
      },
    ],
  },
  {
    version: "2026.08.03-101",
    date: "2026-08-03",
    title: "Il tuo lavoro non viene piu' sovrascritto",
    changes: [
      {
        kind: "corretto",
        text: "Se qualcosa modifica un progetto mentre lo stai usando, il tuo disegno non viene piu' cancellato in silenzio: viene tenuto, e te lo diciamo.",
      },
    ],
  },
  {
    version: "2026.08.03-100",
    date: "2026-08-03",
    title: "Nove home, compresi arabo e alfabeti CJK",
    changes: [
      {
        kind: "migliorato",
        text: "Le home inglese, portoghese e russa non lasciano più intere sezioni in italiano: benefici, strumenti e footer hanno contenuti editoriali propri.",
      },
      {
        kind: "nuovo",
        text: "Arrivano le home araba, cinese semplificata e tradizionale, giapponese e coreana. L'arabo si dispone da destra a sinistra già al primo caricamento.",
      },
    ],
  },
  {
    version: "2026.08.02-99",
    date: "2026-08-02",
    title: "I modelli riservati agli abbonati",
    changes: [
      {
        kind: "nuovo",
        text: "Un modello puo' essere riservato a chi ha l'abbonamento: dal pannello si accende con un pulsante, e chi non paga non lo apre. I modelli predefiniti restano gratis per tutti.",
      },
      {
        kind: "corretto",
        text: "Il disegno di un modello si poteva scaricare senza aver fatto accesso: adesso serve l'accesso, sia per aprirlo sia per copiarlo in un progetto nuovo.",
      },
    ],
  },
  {
    version: "2026.08.02-98",
    date: "2026-08-02",
    title: "Il collegamento con ChatGPT si completa",
    changes: [
      {
        kind: "migliorato",
        text: "Collegando Immaginia a ChatGPT, adesso compare il pulsante per autorizzare: prima i permessi c'erano ma il pulsante no, e non c'era modo di accorgersene.",
      },
      {
        kind: "corretto",
        text: "Gli strumenti che il collegamento con ChatGPT non puo' sbloccare — assistenza, utenti, moderazione — smettono di far credere il contrario: dicono che serve una chiave personale, invece di far ripetere l'autorizzazione a vuoto.",
      },
    ],
  },
  {
    version: "2026.08.02-97",
    date: "2026-08-02",
    title: "Immaginia si collega a ChatGPT",
    changes: [
      {
        kind: "nuovo",
        text: "Immaginia si puo' collegare a ChatGPT come app: dalla schermata di ChatGPT si autorizza una volta, e da li' si possono creare progetti a voce. La chiave personale per Claude e Cursor continua a funzionare come prima.",
      },
      {
        kind: "nuovo",
        text: "Prima di autorizzare, una schermata dice chi sta chiedendo, che cosa potra' fare e — soprattutto — che cosa non potra' fare mai: leggere i ticket di assistenza, vedere gli account di altre persone o cancellare qualcosa. Il permesso si revoca quando vuoi.",
      },
    ],
  },
  {
    version: "2026.08.02-96",
    date: "2026-08-02",
    title: "Il pannello di controllo diventa un indice",
    changes: [
      {
        kind: "migliorato",
        text: "Il pannello di amministrazione non e' piu' una colonna di venti sezioni tutte aperte: ogni sezione e' un titolo che si apre, e il numero di cose che contiene resta scritto accanto anche da chiuso.",
      },
      {
        kind: "corretto",
        text: "Sul telefono il pannello scorreva di lato di 31 pixel: adesso non scorre piu', i comandi in cima si spartiscono la larghezza e la barra delle aree sta su una riga sola invece di tre.",
      },
      {
        kind: "migliorato",
        text: "I pulsanti del pannello sono tutti almeno 44 pixel: si toccano senza sbagliare bersaglio.",
      },
    ],
  },
  {
    version: "2026.08.02-95",
    date: "2026-08-02",
    title: "Le richieste sulla roadmap adesso si votano",
    changes: [
      {
        kind: "nuovo",
        text: "Le richieste che approviamo dai vostri ticket si votano: serve un account, si vota una volta sola e si puo' togliere il voto. I voti ordinano la lista e dicono cosa vi interessa di piu'.",
      },
      {
        kind: "migliorato",
        text: "I voti NON fanno partire il lavoro da soli: nessuna soglia promuove niente in automatico. Cosa entra in produzione lo decidiamo noi, e qui trovate scritto quando succede.",
      },
      {
        kind: "nuovo",
        text: "Quando una richiesta che avevi votato viene consegnata, ricevi un avviso. Una volta sola.",
      },
    ],
  },
  {
    version: "2026.08.02-94",
    date: "2026-08-02",
    title: "Un controllo in piu' prima di ogni aggiornamento",
    changes: [
      {
        kind: "migliorato",
        text: "Il programma che costruisce il sito segnalava un avviso proveniente da una libreria esterna. Adesso quell'avviso e' messo per iscritto: se dopo un aggiornamento ne comparisse uno nuovo, la consegna si ferma invece di passare inosservata.",
      },
    ],
  },
  {
    version: "2026.08.02-93",
    date: "2026-08-02",
    title: "La pagina dei tuoi traguardi",
    changes: [
      {
        kind: "nuovo",
        text: "C'e' una pagina che raccoglie tutto quello che hai raggiunto in ordine di tempo — livelli, percorsi, sfide della settimana — insieme agli attestati verificabili. Ci si arriva dal pannello dei traguardi nella Dashboard.",
      },
      {
        kind: "migliorato",
        text: "Le date dicono quando il traguardo e' stato REGISTRATO, non quando l'hai raggiunto: la registrazione e' iniziata il 30 luglio, e quelli presi prima portano quella data. Scrivere una data che non abbiamo sarebbe stato peggio che ammetterlo.",
      },
    ],
  },
  {
    version: "2026.08.01-92",
    date: "2026-08-01",
    title: "Il percorso in cima alle pagine",
    changes: [
      {
        kind: "nuovo",
        text: "In cima alle pagine del sito adesso c'e' il percorso (Home / Modelli / …): si vede, e lo legge anche Google, che nei risultati puo' mostrarlo al posto dell'indirizzo. Prima c'era su 2 pagine su 37.",
      },
    ],
  },
  {
    version: "2026.08.01-91",
    date: "2026-08-01",
    title: "I caricamenti passano alla libreria nuova",
    changes: [
      {
        kind: "corretto",
        text: "Il servizio che conserva le immagini aveva chiuso la strada che usava l'assistente AI per allegare i file ai progetti: era vecchia. Adesso usa quella nuova. I caricamenti dal sito non sono mai stati toccati.",
      },
    ],
  },
  {
    version: "2026.08.01-90",
    date: "2026-08-01",
    title: "La spiegazione dell'errore adesso arriva davvero",
    changes: [
      {
        kind: "corretto",
        text: "La correzione di poche ore fa non arrivava fino in fondo: il motivo per cui un caricamento non riesce veniva cercato nel posto sbagliato, e continuava a comparire un messaggio tecnico senza spiegazione. Adesso la causa vera arriva fino a te.",
      },
    ],
  },
  {
    version: "2026.08.01-89",
    date: "2026-08-01",
    title: "Quando un caricamento non riesce, adesso ti diciamo perche'",
    changes: [
      {
        kind: "corretto",
        text: "Creando un progetto con delle immagini tramite l'assistente AI, se il caricamento non riusciva l'unica cosa che si leggeva era «non riuscito». Adesso si legge la causa: configurazione mancante, file troppo grande, tipo non supportato o problema del servizio che conserva le immagini.",
      },
      {
        kind: "migliorato",
        text: "Se un'immagine non si carica, il progetto non viene creato a meta': non resta in bacheca una grafica rotta che nessuno sa perche' e' rotta.",
      },
    ],
  },
  {
    version: "2026.08.01-88",
    date: "2026-08-01",
    title: "L'algoritmo della galleria messo alla prova",
    changes: [
      {
        kind: "migliorato",
        text: "Abbiamo costruito una simulazione riproducibile per capire se l'algoritmo che sceglie cosa vedi nella galleria fa emergere davvero le cose migliori. Conclusione: per ora non va cambiato — prima serve una misura che non e' ancora stata fatta, e cambiarlo a occhio sarebbe peggio che lasciarlo com'e'.",
      },
      {
        kind: "nuovo",
        text: "Nel pannello si vede ora settimana per settimana come si comportano i tre algoritmi in gara, non solo il totale del mese: un algoritmo che peggiora da tre settimane e uno che e' sempre stato cosi' davano lo stesso numero.",
      },
    ],
  },
  {
    version: "2026.08.01-87",
    date: "2026-08-01",
    title: "L'assistente propone, il proprietario conferma",
    changes: [
      {
        kind: "nuovo",
        text: "Un assistente collegato a Immaginia puo' PROPORRE di limitare un account che abusa del sito, di cambiargli il ruolo o di mandargli un avviso. Non applica niente: le proposte compaiono nel pannello, gialle e con scritto «non applicata», e partono solo quando una persona le conferma.",
      },
      {
        kind: "migliorato",
        text: "La stessa proposta non puo' partire due volte, nemmeno con due clic ravvicinati o due schede aperte: chi arriva secondo si sente dire che era gia' stata decisa. Un avviso e' una mail a una persona vera, e non si richiama.",
      },
      {
        kind: "migliorato",
        text: "L'assistente puo' leggere l'elenco degli account, ma senza indirizzi email, numeri di telefono o date di nascita: per decidere cosa proporre non servono, e un indirizzo che esce non rientra piu'.",
      },
    ],
  },
  {
    version: "2026.08.01-86",
    date: "2026-08-01",
    title: "Se il tuo account e' limitato adesso te lo diciamo",
    changes: [
      {
        kind: "corretto",
        text: "Chi era stato limitato, provando a pubblicare o a commentare, leggeva «non e' stato possibile»: il messaggio di un guasto. Adesso legge che il suo account e' limitato e dove scrivere se pensa che sia un errore.",
      },
      {
        kind: "migliorato",
        text: "La nota che scrive chi modera resta interna: serve allo storico, non finisce sullo schermo di chi e' stato limitato.",
      },
    ],
  },
  {
    version: "2026.07.31-85",
    date: "2026-07-31",
    title: "Chi abusa del sito adesso si puo' fermare davvero",
    changes: [
      {
        kind: "nuovo",
        text: "Dal pannello si puo' limitare un account che sta abusando del sito: non pubblica e non commenta piu'. C'e' anche la sospensione a tempo, che scade da sola. Prima la lista dei sospetti si poteva solo guardare.",
      },
      {
        kind: "migliorato",
        text: "Ogni azione si annulla con un clic e resta scritto chi l'ha presa e perche'. Non si cancella niente: si aggiunge, cosi' fra sei mesi si sa ancora cos'e' successo a un account e chi l'aveva deciso.",
      },
    ],
  },
  {
    version: "2026.07.31-84",
    date: "2026-07-31",
    title: "Codici QR e grafici a torta e a linea, chiesti a parole",
    changes: [
      {
        kind: "nuovo",
        text: "Un assistente collegato a Immaginia sa mettere nel progetto un codice QR e i grafici a torta e a linea, oltre a quelli a barre. Il QR non e' un'immagine: e' fatto di rettangoli veri, quindi si ricolora con un clic e si stampa grande senza sgranare.",
      },
      {
        kind: "migliorato",
        text: "Un QR con colori che il telefono non riuscirebbe a leggere — chiaro su scuro, o troppo tenue — non viene disegnato: torna il motivo scritto, con la misura del contrasto. Un codice che non funziona nessuno lo riprova, e cosi' si scopre subito invece che dai clienti.",
      },
    ],
  },
  {
    version: "2026.07.31-83",
    date: "2026-07-31",
    title: "Un assistente puo' preparare le risposte, non mandarle",
    changes: [
      {
        kind: "nuovo",
        text: "Un assistente collegato a Immaginia puo' leggere le richieste di assistenza e PREPARARE una risposta. Non la manda: compare nel pannello come bozza, gialla e con scritto «non inviata», e parte solo quando una persona preme «Invia al cliente». Non esiste nessun modo, per l'assistente, di scrivere direttamente a qualcuno.",
      },
    ],
  },
  {
    version: "2026.07.31-82",
    date: "2026-07-31",
    title: "L'assistente sa mettere icone, adesivi, cornici e grafici",
    changes: [
      {
        kind: "nuovo",
        text: "Un assistente collegato a Immaginia adesso puo' aggiungere ai progetti anche le icone (48, come disegni veri: le ricolori e le ingrandisci senza sgranare), i 101 adesivi illustrati, le cornici porta-foto e i grafici a barre.",
      },
      {
        kind: "corretto",
        text: "I caroselli su piu' pagine, annunciati ieri, non si potevano davvero chiedere: lo strumento dell'assistente non li dichiarava e li rifiutava. Adesso funzionano, e un controllo automatico impedisce che strumento e server tornino a dire cose diverse.",
      },
    ],
  },
  {
    version: "2026.07.31-81",
    date: "2026-07-31",
    title: "L'assistente sa fare pulsanti, tabelle e caroselli",
    changes: [
      {
        kind: "nuovo",
        text: "Un assistente collegato a Immaginia adesso puo' mettere nei progetti i PULSANTI veri del prodotto (sceglie fra i sedici stili, non li ridisegna), le TABELLE con intestazione e righe alternate, e creare progetti su PIU' PAGINE — caroselli e presentazioni.",
      },
    ],
  },
  {
    version: "2026.07.31-80",
    date: "2026-07-31",
    title: "Un assistente AI crea un post finito, non un foglio vuoto",
    changes: [
      {
        kind: "nuovo",
        text: "Un assistente collegato a Immaginia adesso puo' creare un progetto GIA' PIENO in un colpo solo: sfondo, foto, logo, titoli, forme, colori e posizioni. Prima creava un foglio vuoto e le modifiche restavano in attesa finche' non aprivi il progetto nel browser.",
      },
      {
        kind: "migliorato",
        text: "Le immagini che l'assistente manda vengono salvate come tutti gli altri file, e dentro il progetto resta solo l'indirizzo: cosi' il disegno non si porta dietro le foto a ogni apertura.",
      },
    ],
  },
  {
    version: "2026.07.31-79",
    date: "2026-07-31",
    title: "Un assistente AI puo' creare progetti per te",
    changes: [
      {
        kind: "nuovo",
        text: "Se colleghi un assistente AI a Immaginia (oggi dal pannello di controllo, blocco «Chiavi di accesso MCP»), adesso puo' creare progetti e modelli da solo: prima poteva soltanto guardare quelli che avevi gia' e proporti delle modifiche. Il permesso di creare glielo dai tu, e puoi ritirarlo quando vuoi.",
      },
      {
        kind: "migliorato",
        text: "I permessi che avevi dato prima restano quelli di prima: per far creare progetti a un assistente devi creare un permesso nuovo. Serve perche' nessuno debba scoprire dopo che una vecchia chiave aveva poteri che non gli aveva mai dato.",
      },
    ],
  },
  {
    version: "2026.07.31-78",
    date: "2026-07-31",
    title: "Le righe da spuntare si correggono",
    changes: [
      {
        kind: "nuovo",
        text: "Nella bacheca, dentro una scheda, ogni riga di «Da spuntare» ha adesso una matitina: premi, correggi e vai. Prima si poteva solo spuntarla o cancellarla — e chi sbagliava una parola doveva rifare la riga, perdendo la spunta. Esc annulla senza salvare, e una riga svuotata resta com'era.",
      },
      {
        kind: "corretto",
        text: "La matitina e il cestino delle righe adesso si vedono anche da telefono: prima comparivano solo passandoci sopra col mouse, quindi su uno schermo tattile erano invisibili.",
      },
    ],
  },
  {
    version: "2026.07.31-77",
    date: "2026-07-31",
    title: "Un controllo automatico instabile, reso diagnosticabile",
    changes: [
      {
        kind: "migliorato",
        text: "Uno dei controlli automatici falliva ogni tanto senza dire perche'. Non sono riuscito a farlo fallire di nuovo per capirlo, quindi invece di indovinare una correzione l'ho reso capace di raccontare cosa ha visto: la prossima volta che succede, sapremo dove guardare. Non cambia niente per chi usa Immaginia.",
      },
    ],
  },
  {
    version: "2026.07.31-76",
    date: "2026-07-31",
    title: "Il formato hero per articoli, blog e negozi",
    changes: [
      {
        kind: "nuovo",
        text: "Fra i formati c'e' una categoria nuova, «Hero e banner web»: l'immagine di testata di un articolo (1600x900 o 1920x1080), l'anteprima che compare quando incolli il link da qualche parte (1200x630) e i due banner per Shopify, quello largo del computer (1600x500) e quello verticale del telefono (800x1200).",
      },
      {
        kind: "migliorato",
        text: "Sui banner Shopify c'e' scritto, prima di scegliere, che il tuo tema puo' ritagliarli in modo diverso su ogni schermo — e cosa fare: tenere al centro la parte importante.",
      },
    ],
  },
  {
    version: "2026.07.31-75",
    date: "2026-07-31",
    title: "Un tetto su quanto pesa aprire l'editor",
    changes: [
      {
        kind: "migliorato",
        text: "Adesso un controllo automatico misura quanto pesa aprire l'editor e impedisce che cresca in silenzio. Prima ne guardava un quarto: la parte piu' grossa — quella che arriva subito dopo l'apertura — poteva gonfiarsi senza che nessuno se ne accorgesse. Non si vede da fuori, ma decide quanto in fretta si apre l'editor su una connessione lenta.",
      },
    ],
  },
  {
    version: "2026.07.31-74",
    date: "2026-07-31",
    title: "La selezione a rettangolo come nei programmi di disegno tecnico",
    changes: [
      {
        kind: "nuovo",
        text: "Il verso con cui tiri il rettangolo di selezione decide che cosa prende: da sinistra a destra prende solo gli elementi che stanno TUTTI dentro, da destra a sinistra prende anche quelli che il rettangolo sfiora appena. E' la convenzione di AutoCAD, che usano anche Inkscape, Blender e i programmi CAD.",
      },
      {
        kind: "migliorato",
        text: "Il rettangolo te lo dice mentre lo tiri: continuo quando prende solo cio' che e' tutto dentro, tratteggiato quando prende anche cio' che sfiora. Prima c'era una regola sola — prendeva sempre tutto cio' che sfiorava — e non si poteva scegliere.",
      },
    ],
  },
  {
    version: "2026.07.31-73",
    date: "2026-07-31",
    title: "L'elenco dei lavori dice di nuovo la verita'",
    changes: [
      {
        kind: "corretto",
        text: "La pagina della roadmap prometteva ancora, dopo nove versioni, una cosa gia' fatta il 30 luglio: la casella «per il tuo brand» accanto ai modelli, che si ricorda da allora. Adesso l'elenco dei lavori in corso vive in un posto solo, e un controllo automatico impedisce che torni a raccontare il passato.",
      },
      {
        kind: "migliorato",
        text: "Tre lavori che avevamo promesso e poi perso di vista tornano nell'elenco: i reel montati da soli, i diagrammi di flusso scritti dall'AI, e le transizioni dello Studio Video.",
      },
    ],
  },
  {
    version: "2026.07.31-72",
    date: "2026-07-31",
    title: "Le immagini si alleggeriscono da sole",
    changes: [
      {
        kind: "nuovo",
        text: "Le foto che carichi vengono alleggerite prima di partire: una foto da telefono passa da circa 12 MB a 800 kB, e in un volantino non si vede la differenza. Il caricamento e' anche molto piu' veloce.",
      },
      {
        kind: "nuovo",
        text: "Nelle impostazioni trovi quanto spazio stai usando. Il piano gratuito ha 500 MB, il Pro 5 GB \u2014 e con il Pro puoi spegnere l'alleggerimento e caricare gli originali.",
      },
    ],
  },
  {
    version: "2026.07.31-71",
    date: "2026-07-31",
    title: "Il flusso di revisione compare quando serve",
    changes: [
      {
        kind: "migliorato",
        text: "Il riquadro «Flusso di revisione» adesso si vede solo se lavori con qualcuno: se hai invitato una persona su una bacheca o su un progetto. Chi lavora da solo trova la pagina delle bacheche pulita, e la funzione ricompare da sola quando invita qualcuno.",
      },
    ],
  },
  {
    version: "2026.07.31-70",
    date: "2026-07-31",
    title: "La bacheca: allegati, copertina e nome",
    changes: [
      {
        kind: "nuovo",
        text: "Alle schede si allegano file, e da un'immagine allegata scegli la copertina: la scheda mostra quella invece del titolo e basta.",
      },
      {
        kind: "nuovo",
        text: "Un progetto si collega a una scheda che hai gia' scritto, senza doverla rifare da capo.",
      },
      {
        kind: "corretto",
        text: "Il nome della bacheca adesso si cambia: clicchi il titolo e scrivi. Prima non c'era modo.",
      },
      {
        kind: "corretto",
        text: "Sui fondi scuri le scritte «Condividi» e «Tutte le bacheche» non si vedevano: adesso il colore del testo segue lo sfondo.",
      },
    ],
  },
  {
    version: "2026.07.30-69",
    date: "2026-07-30",
    title: "Il consenso, e la pagina per i beta tester",
    changes: [
      {
        kind: "nuovo",
        text: "Prima di attivare qualunque misurazione ti chiediamo il permesso, con «Accetta» e «Rifiuta» che hanno lo stesso peso. Se rifiuti non te lo richiediamo piu', e niente parte verso l'esterno.",
      },
      {
        kind: "nuovo",
        text: "C'e' una pagina per i beta tester che spiega esattamente cosa vuol dire «segnalazione accettata»: ha prodotto una correzione o e' entrata nella roadmap. Due accettate valgono 3 mesi di Pro, cinque ne valgono 12.",
      },
    ],
  },
  {
    version: "2026.07.30-68",
    date: "2026-07-30",
    title: "I premi arrivano in cassa",
    changes: [
      {
        kind: "nuovo",
        text: "I mesi di Pro che hai guadagnato portando amici o mandando segnalazioni accettate si applicano da soli quando ti abboni: li trovi gia' scontati alla cassa.",
      },
      {
        kind: "nuovo",
        text: "Chi entra con un codice invito paga 1 euro il primo mese.",
      },
      {
        kind: "migliorato",
        text: "La finestra «Passa a Pro» adesso dice quanto costa, invece di elencare solo cosa ottieni. E sulla pagina dei prezzi il numero di posti rimasti in promozione e' quello vero.",
      },
      {
        kind: "nuovo",
        text: "C'e' una pagina «Immaginia o Canva?» col confronto onesto \u2014 comprese le tre cose che Canva fa meglio di noi.",
      },
    ],
  },
  {
    version: "2026.07.30-67",
    date: "2026-07-30",
    title: "I prezzi, e il codice invito che non si perde",
    changes: [
      {
        kind: "nuovo",
        text: "C'e' una pagina che dice quanto costa Immaginia: 7,90 euro al mese o 79 all'anno, con 5,90 per i primi 500 che si abbonano. Prima il prezzo si scopriva solo cominciando a pagare.",
      },
      {
        kind: "migliorato",
        text: "Il codice invito adesso non si perde: se arrivi da un link con un codice, resta in attesa fino a quando ti iscrivi e ti abboni \u2014 anche se ci metti giorni.",
      },
      {
        kind: "nuovo",
        text: "Le segnalazioni che accettiamo contano davvero: due accettate valgono 3 mesi di Pro, cinque ne valgono 12. Ora c'e' il posto dove segnarle.",
      },
    ],
  },
  {
    version: "2026.07.30-66",
    date: "2026-07-30",
    title: "Calendario, filtri e premi",
    changes: [
      {
        kind: "nuovo",
        text: "Le scadenze delle schede si scaricano come file di calendario: lo apri con Google Calendar, Apple Calendar o Outlook e te le ritrovi li'. Le schede gia' fatte non entrano.",
      },
      {
        kind: "nuovo",
        text: "La bacheca si filtra: cerchi nel testo, per etichetta, per persona, «in scadenza» o «nascondi fatte». Le colonne restano tutte al loro posto e c'e' sempre scritto quante schede stai nascondendo, cosi' non ti dimentichi il filtro acceso.",
      },
      {
        kind: "nuovo",
        text: "Nel flusso di revisione c'e' «Pubblicato» dopo «Approvato»: approvato vuol dire che il lavoro va bene, pubblicato vuol dire che e' uscito davvero. Ci si arriva solo dall'approvazione.",
      },
      {
        kind: "nuovo",
        text: "C'e' la pagina Premi: hai un tuo codice invito, e per ogni amico che si abbona ricevi un mese di Pro gratis (fino a dodici l'anno). Chi entra col tuo codice paga 1 euro il primo mese. E chi ci segnala problemi veri guadagna 3 mesi con 2 segnalazioni accettate, 12 con 5.",
      },
    ],
  },
  {
    version: "2026.07.30-65",
    date: "2026-07-30",
    title: "Chi se ne occupa, e l'avviso per email",
    changes: [
      {
        kind: "nuovo",
        text: "Su una scheda scegli chi se ne occupa: i cerchietti con le iniziali si vedono anche sulla bacheca, senza aprirla. Puoi assegnare fino a cinque persone fra i membri della bacheca.",
      },
      {
        kind: "nuovo",
        text: "C'e' il pulsante «Avvisa per email»: chi e' assegnato riceve una mail che dice chi gliel'ha assegnata, su quale bacheca, con la scadenza se c'e' e il link per aprirla. Se premi due volte non parte due volte: per un'ora l'avviso non si ripete, cosi' non riempiamo la casella di nessuno.",
      },
      {
        kind: "migliorato",
        text: "Nell'elenco delle bacheche adesso vengono prima le tue: il «Flusso di revisione» e' sceso in fondo. Prima era il riquadro piu' vistoso della pagina e ci si finiva dentro per sbaglio.",
      },
    ],
  },
  {
    version: "2026.07.30-64",
    date: "2026-07-30",
    title: "La scheda della bacheca si apre",
    changes: [
      {
        kind: "nuovo",
        text: "Le schede delle bacheche si aprono: dentro ci metti una descrizione, le etichette colorate, una scadenza, le cose da spuntare con la barra di avanzamento, e i commenti di chi ci lavora. Si salva da solo a ogni gesto, non c'e' nessun «salva» da premere.",
      },
      {
        kind: "nuovo",
        text: "Sulla scheda, senza aprirla, vedi le etichette, la scadenza colorata in base a quanto manca, a che punto sono le cose da spuntare e quanti commenti ci sono: capisci cosa c'e' dentro con un colpo d'occhio.",
      },
      {
        kind: "nuovo",
        text: "La bacheca ha uno sfondo che scegli tu, e ogni scheda puo' avere il suo colore: cosi' due bacheche diverse si riconoscono al volo.",
      },
    ],
  },
  {
    version: "2026.07.30-63",
    date: "2026-07-30",
    title: "Le presentazioni col tuo brand, le clip al rallentatore",
    changes: [
      {
        kind: "nuovo",
        text: "Le presentazioni che scrive l'AI nascono coi colori e i caratteri del tuo Brand Kit: c'e' una casella «per il tuo brand» accanto al testo, e si ricorda. Il fondo e il colore del testo restano quelli scelti dal modello, cosi' le diapositive restano leggibili — dal tuo brand si prendono il colore principale e l'accento.",
      },
      {
        kind: "nuovo",
        text: "Nello Studio Video ogni clip ha la sua velocita': dal rallentatore a quattro volte piu' veloce. La barra sulla timeline si accorcia o si allunga di conseguenza, l'audio segue senza diventare stridulo, e sulla clip resta scritto «2×» cosi' lo vedi senza doverla selezionare. Le immagini non ce l'hanno: una foto ferma ha una durata, non una velocita'.",
      },
      {
        kind: "corretto",
        text: "I filmati registrati con uno screen recorder (i .webm) entravano nel montaggio con una durata sbagliata e non si potevano tagliare. Adesso la loro durata vera viene trovata.",
      },
      {
        kind: "migliorato",
        text: "La casella «per il tuo brand» accanto ai template si ricorda della tua scelta: se lavori sempre col tuo marchio non devi piu' riaccenderla ogni volta.",
      },
    ],
  },
  {
    version: "2026.07.30-62",
    date: "2026-07-30",
    title: "Bacheche condivise, e i tuoi traguardi sul profilo",
    changes: [
      {
        kind: "nuovo",
        text: "Una bacheca si puo' condividere: aggiungi qualcuno con la sua email e scegli se puo' modificare o solo guardare — utile per far vedere l'avanzamento a un cliente. Non si lavora ancora nello stesso momento in due: se siete entrambi sulla stessa scheda vince l'ultima modifica, e il pannello te lo dice.",
      },
      {
        kind: "nuovo",
        text: "I tuoi traguardi verificabili compaiono sul tuo profilo pubblico: chi arriva dal link di un attestato vede anche gli altri, e ognuno porta alla sua pagina di verifica.",
      },
    ],
  },
  {
    version: "2026.07.30-61",
    date: "2026-07-30",
    title: "Le bacheche, finite",
    changes: [
      {
        kind: "nuovo",
        text: "Nelle bacheche adesso aggiungi le schede scegliendo un progetto da un elenco, invece di scrivere il titolo a mano: cosi' la scheda mostra l'anteprima del disegno. I progetti gia' presenti sono spenti, per non metterli due volte.",
      },
      {
        kind: "nuovo",
        text: "Le colonne si spostano trascinandole e si rinominano cliccando sul titolo. E una scheda si puo' lasciar cadere anche IN MEZZO a due altre, non solo in fondo alla colonna.",
      },
    ],
  },
  {
    version: "2026.07.30-60",
    date: "2026-07-30",
    title: "Le bacheche adesso le crei tu",
    changes: [
      {
        kind: "nuovo",
        text: "La Bacheca non e' piu' una sola con tutti i tuoi progetti dentro: adesso crei le bacheche che vuoi, gli dai un nome, e ci metti dentro solo quello che stai seguendo. Le colonne le decidi tu, le schede si trascinano da una all'altra, e ogni scheda mostra l'anteprima del progetto invece del solo titolo.",
      },
      {
        kind: "migliorato",
        text: "Il flusso di revisione — bozza, lavorazione, revisione, approvato — resta dov'era e lo trovi come prima voce nell'elenco delle bacheche.",
      },
    ],
  },
  {
    version: "2026.07.30-59",
    date: "2026-07-30",
    title: "Se un pagamento non riesce, te lo diciamo",
    changes: [
      {
        kind: "nuovo",
        text: "Se l'addebito del tuo abbonamento non va a buon fine, adesso ti avvisiamo subito per email e dentro l'app, invece di lasciartelo scoprire. Hai tre giorni per sistemare la carta e nel frattempo i tuoi progetti restano aperti, modificabili e scaricabili: si fermano solo le funzioni Pro.",
      },
    ],
  },
  {
    version: "2026.07.30-58",
    date: "2026-07-30",
    title: "Gli attestati si condividono davvero",
    changes: [
      {
        kind: "nuovo",
        text: "Quando mandi il link di un tuo attestato — su LinkedIn, in chat, in una storia — adesso compare un'immagine con il traguardo, il tuo @nome e i tuoi XP, invece di un rettangolo vuoto.",
      },
      {
        kind: "migliorato",
        text: "Nella scheda «Riprendi da dove avevi lasciato» la data dell'ultima modifica non fa piu' ridisegnare la Dashboard quando il sito e' carico: era un lampo breve, e capitava proprio nei momenti di traffico, cioe' quando si nota di piu'.",
      },
    ],
  },
  {
    version: "2026.07.30-57",
    date: "2026-07-30",
    title: "I template coi tuoi colori, e un blog che si aggiorna",
    changes: [
      {
        kind: "nuovo",
        text: "Accanto ai template c'e' una casella «per il tuo brand»: accendila e il modello si apre gia' coi colori e i caratteri del tuo Brand Kit, senza doverli rimettere a mano. Il colore piu' usato del template prende il primo colore del tuo brand, cosi' la gerarchia resta quella che il grafico aveva pensato. Se un template e' fatto di sole foto te lo diciamo, invece di lasciarti pensare che l'interruttore sia rotto.",
      },
      {
        kind: "nuovo",
        text: "Il blog di Immaginia adesso si aggiorna davvero: gli articoli nuovi compaiono nell'elenco, hanno la loro pagina e finiscono nella mappa del sito, quindi i motori di ricerca li trovano.",
      },
      {
        kind: "migliorato",
        text: "Nella Dashboard la data «modificato 2 ore fa» non fa piu' ridisegnare la pagina appena si apre: era un lampo breve, ma c'era.",
      },
    ],
  },
  {
    version: "2026.07.30-56",
    date: "2026-07-30",
    title: "Piu' di un brand, e foto del profilo piu' leggere",
    changes: [
      {
        kind: "nuovo",
        text: "Puoi avere piu' di un Brand Kit: uno per ogni marchio su cui lavori. In cima alla pagina Brand Kit scegli quale e' attivo, e i suoi colori sono quelli che trovi nel selettore dell'editor. Con un brand solo la pagina resta identica a prima.",
      },
      {
        kind: "migliorato",
        text: "La foto del profilo non viene piu' salvata dentro il database ma nello spazio dei file: le pagine che la mostrano — il tuo profilo, la galleria, la comunita' — si aprono piu' leggere. La tua foto attuale continua a funzionare, e si aggiorna da sola la prima volta che la cambi.",
      },
      {
        kind: "migliorato",
        text: "I nostri controlli automatici girano in parallelo invece che in fila: una correzione arriva online in circa meta' del tempo di prima.",
      },
    ],
  },
  {
    version: "2026.07.30-55",
    date: "2026-07-30",
    title: "Tre cose chieste da tempo",
    changes: [
      {
        kind: "nuovo",
        text: "Il Controllo qualita' adesso CORREGGE, non solo avvisa: rimette nel foglio gli elementi che ne uscivano e riporta le immagini ingrandite alla loro misura vera, nitide. Lo trovi in Ctrl+K → «Correggi i problemi del foglio», e un solo annulla riporta tutto indietro.",
      },
      {
        kind: "nuovo",
        text: "Nei Livelli Magici puoi indicare tu l'oggetto: premi «Indica l'oggetto» e tocca quello che vuoi staccare. Serve per le foto dove non c'e' un soggetto evidente — un paesaggio, un monastero, il mare — dove prima la risposta era «non ho trovato niente». Lo sfondo dietro viene ricostruito.",
      },
      {
        kind: "nuovo",
        text: "Le animazioni si scaricano anche in GIF, non solo in video: e' il formato che si incolla dappertutto. La trovi nel pannello Animazione, sotto il filmato.",
      },
      {
        kind: "migliorato",
        text: "Il Controllo qualita' dice anche cosa NON puo' correggere da solo: un testo troppo piccolo o poco leggibile resta una scelta tua, perche' ingrandirlo o cambiargli colore cambierebbe il tuo disegno.",
      },
    ],
  },
  {
    version: "2026.07.29-54",
    date: "2026-07-29",
    title: "Una stretta sui file caricati",
    changes: [
      {
        kind: "corretto",
        text: "I file che carichi vengono ora serviti con restrizioni molto piu' strette: restano immagini e non possono comportarsi come pagine. Era possibile caricare un disegno vettoriale che, aperto al suo indirizzo, eseguiva codice sul nostro dominio.",
      },
      {
        kind: "migliorato",
        text: "Il caricamento non accetta piu' i file SVG. Non perdi niente: per usare un SVG lo apri dall'editor con «Importa», che lo legge direttamente dal tuo computer.",
      },
    ],
  },
  {
    version: "2026.07.29-53",
    date: "2026-07-29",
    title: "Il blog, e qualche conto in sospeso",
    changes: [
      {
        kind: "nuovo",
        text: "C'e' un blog: guide pratiche su grafica, social e immagini. Il primo articolo raccoglie le misure giuste per ogni social nel 2026 — post, storie, copertine e foto profilo, rete per rete. Lo trovi in fondo alla home, sotto «Azienda».",
      },
      {
        kind: "corretto",
        text: "Il blog era online da un giorno e non lo collegava nessuna pagina: si poteva raggiungere solo scrivendo l'indirizzo a mano.",
      },
      {
        kind: "migliorato",
        text: "Le misure scritte nell'articolo adesso sono controllate in automatico contro quelle che il prodotto usa davvero: se una cambia e la pagina resta indietro, ce ne accorgiamo noi invece che tu a pubblicazione fatta.",
      },
    ],
  },
  {
    version: "2026.07.29-52",
    date: "2026-07-29",
    title: "Il Cestino si apre, e il logo e uno solo",
    changes: [
      { kind: "corretto", text: "La voce «Cestino» nel menu non faceva niente: portava alla pagina su cui eri gia. Adesso apre davvero il cestino, che c era ma si raggiungeva solo dal menu «Filtra»." },
      { kind: "corretto", text: "Su computer il simbolo di Immaginia compariva due volte in alto a sinistra: una grande e una dentro la scritta. Adesso e uno solo." },
    ],
  },
  {
    version: "2026.07.29-51",
    date: "2026-07-29",
    title: "Scegli dove pubblichi, non quanti pixel",
    changes: [
      {
        kind: "nuovo",
        text: "Premendo «Post social» adesso si apre un menu con i social — Instagram, TikTok, YouTube, Facebook, WhatsApp, Pinterest, X, LinkedIn — e per ognuno le sue forme: quadrato, verticale, storia. Prima creava sempre un quadrato senza chiedere niente.",
      },
      {
        kind: "migliorato",
        text: "Ogni formato mostra la sua proporzione disegnata invece di un'icona uguale per tutti: si riconosce «verticale» senza sapere cosa voglia dire 1080x1920. La misura resta scritta sotto per chi la cerca.",
      },
    ],
  },
  {
    version: "2026.07.29-50",
    date: "2026-07-29",
    title: "Le schede dei progetti adesso filtrano",
    changes: [
      {
        kind: "corretto",
        text: "Le schede in alto all'elenco — Tutti, Recenti, Preferiti, Condivisi, Pubblicati — si accendevano ma non cambiavano niente: l'elenco restava sempre lo stesso. Adesso filtrano davvero.",
      },
      {
        kind: "nuovo",
        text: "I progetti si raggruppano da soli in «Recenti», «Condivisi con te» e «Pubblicati»: non serve piu' scegliere un filtro per ritrovare qualcosa. Nessun progetto compare due volte e niente resta fuori.",
      },
      {
        kind: "nuovo",
        text: "Se una scheda non ha niente da mostrare adesso te lo dice, con un pulsante per tornare a «Tutti»: prima avresti visto una pagina bianca dove un attimo prima c'erano i tuoi lavori.",
      },
    ],
  },
  {
    version: "2026.07.29-49",
    date: "2026-07-29",
    title: "La roadmap pubblica dice la verita'",
    changes: [
      {
        kind: "corretto",
        text: "Sulla roadmap pubblica sei cose erano promesse come «in arrivo» ed erano gia' disponibili da giorni: il limite di 16 MB sulle foto, il messaggio quando un caricamento non riesce, le tre correzioni del telefono, lo sfondo ricostruito senza fantasmi, Ctrl+K e le campagne multi-formato. Adesso stanno fra le cose fatte, dove dovevano stare.",
      },
      {
        kind: "corretto",
        text: "Anche l'elenco «cosa posso fare autonomamente» prometteva quattro lavori gia' consegnati (rifiniture del timbro clone, animazioni, mockup di prodotto, penna con curve). Al loro posto ci sono i lavori davvero aperti.",
      },
      {
        kind: "migliorato",
        text: "Un controllo automatico impedisce che ricapiti: adesso la coda pubblica non puo' contenere le frasi delle cose appena consegnate, e il controllo fallisce se ci tornano.",
      },
    ],
  },
  {
    version: "2026.07.29-48",
    date: "2026-07-29",
    title: "Le anteprime tornano, ovunque",
    changes: [
      {
        kind: "nuovo",
        text: "Ogni effetto mostra un'anteprima con la TUA foto gia' applicata: prima c'era solo il nome, e per capire cosa faceva «kodachrome» bisognava provarlo sul disegno vero.",
      },
      {
        kind: "corretto",
        text: "Le anteprime dei livelli e le miniature delle pagine tornano anche nei progetti con foto caricate tempo fa. Sparivano tutte insieme, per colpa di una sola immagine.",
      },
      {
        kind: "corretto",
        text: "«Adatta il riquadro» funziona anche sulle foto piu' vecchie, e il disegno resta esattamente dov'era: prima si spostava.",
      },
    ],
  },
  {
    version: "2026.07.29-47",
    date: "2026-07-29",
    title: "Un megabyte in meno, e le foto che tornano a caricarsi",
    changes: [
      {
        kind: "migliorato",
        text: "L'editor si apre molto prima: barra, strumenti e pannelli compaiono subito, e il foglio si riempie un attimo dopo. Prima si aspettava davanti al vuoto per qualche secondo, soprattutto da telefono.",
      },
      {
        kind: "corretto",
        text: "Le foto tornano a caricarsi. Non era la dimensione: era il servizio esterno che le riceveva. Ora restano sul nostro spazio, e se qualcosa va storto compare un messaggio invece del silenzio.",
      },
      {
        kind: "nuovo",
        text: "Dopo «Rimuovi sfondo», un pulsante stringe il riquadro sul soggetto: niente piu' rettangoli pieni d'aria quando allinei o sposti. Il disegno non si muove di un pixel.",
      },
      {
        kind: "nuovo",
        text: "Scegliendo il formato, i social sono separati: Instagram, Facebook, TikTok, LinkedIn, YouTube, X, Pinterest e WhatsApp, ognuno con le sue misure gia' pronte.",
      },
      {
        kind: "corretto",
        text: "«Specchia» ora si apre: il menu c'era ma restava nascosto sotto il foglio. E la rotazione non e' piu' coperta dalla barra dei comandi.",
      },
    ],
  },
  {
    version: "2026.07.29-46",
    date: "2026-07-29",
    title: "Ctrl+K che esegue, campagne, e le foto dal telefono",
    changes: [
      {
        kind: "nuovo",
        text: "Ctrl+K apre l'elenco dei comandi e li esegue: scrivi tre lettere, premi Invio e la cosa e' fatta. Annulla, testo, elementi, livelli, duplica, specchia, i tre formati di scarico e la campagna.",
      },
      {
        kind: "nuovo",
        text: "Campagne multi-formato: lo stesso disegno esce in quattro misure insieme — post quadrato, storia verticale, copertina larga e A4 da stampare. Alla fine il tuo progetto torna esattamente com'era.",
      },
      {
        kind: "corretto",
        text: "Le foto scattate col telefono si caricano: il limite passa da 4 a 16 MB. E se il caricamento non riesce ora compare un messaggio, con il peso reale della foto, invece di non succedere niente.",
      },
    ],
  },
  {
    version: "2026.07.29-45",
    date: "2026-07-29",
    title: "Il telefono, gli export e le prove che mentivano",
    changes: [
      {
        kind: "nuovo",
        text: "Da telefono i livelli si riordinano col dito: si trascinano dalla maniglia a puntini, e l'elenco resta scorrevole come prima. Prima il trascinamento funzionava solo col mouse — sul tocco non esisteva proprio.",
      },
      {
        kind: "nuovo",
        text: "«Specchia» ora c'e' anche per i testi, non solo per foto e forme: serve per riflessi, scritte rovesciate e stampe su vetro. Funzionava gia', ma il pulsante era nascosto proprio dove serviva.",
      },
      {
        kind: "migliorato",
        text: "L'editor si apre piu' leggero: il codice che produce i file da scaricare (PNG, JPG, PDF, PowerPoint...) arriva solo quando serve. E il menu «Scarica» lo prepara mentre scegli il formato, cosi' il primo clic non aspetta.",
      },
      {
        kind: "migliorato",
        text: "La pagina dichiara la lingua che stai leggendo: il browser smette di proporti la traduzione di una pagina gia' nella tua lingua, e i lettori di schermo la pronunciano correttamente.",
      },
    ],
  },
  {
    version: "2026.07.28-44",
    date: "2026-07-28",
    title: "Le immagini che sparivano dai progetti",
    changes: [
      {
        kind: "corretto",
        text: "Un'immagine che non riusciva a caricarsi — anche per un solo istante — poteva sparire dal progetto al salvataggio successivo. Il file non era perso, ma il disegno non sapeva piu' dove fosse. Adesso un salvataggio che porta via un'immagine non si fa: il programma si ferma e chiede di ricaricare la pagina.",
      },
      {
        kind: "corretto",
        text: "Le immagini spostate sullo spazio di archiviazione puntavano a un indirizzo che il browser non poteva aprire. Corretto, e i progetti gia' colpiti sono stati riparati.",
      },
      {
        kind: "nuovo",
        text: "Se in un progetto e' rimasto un buco dove c'era una foto, il file si ritrova e si rimette: c'e' un pannello che lo cerca e, quando l'abbinamento e' l'unico possibile, lo ricollega da solo.",
      },
    ],
  },
  {
    version: "2026.07.28-43",
    date: "2026-07-28",
    title: "Il «+» in alto adesso crea davvero",
    changes: [
      {
        kind: "corretto",
        text: "Il pulsante «+» della barra in alto era un collegamento alla schermata iniziale: se eri gia' li' — cioe' quasi sempre — premerlo non faceva niente, e su telefono, dove accanto non compare la parola «Crea», sembrava semplicemente rotto. Adesso crea un progetto e lo apre.",
      },
    ],
  },
  {
    version: "2026.07.28-42",
    date: "2026-07-28",
    title: "Il Controllo qualita' guarda davvero il disegno",
    changes: [
      {
        kind: "nuovo",
        text: "Il Controllo qualita' non legge piu' soltanto i dati del progetto: apre il disegno. Segnala il testo troppo piccolo PER QUEL FOGLIO, il testo poco staccato dallo sfondo, le immagini ingrandite oltre i loro pixel (che si sgranano solo in stampa, cioe' quando e' tardi) e gli elementi che escono dal foglio.",
      },
      {
        kind: "nuovo",
        text: "Se hai un Brand Kit con dei colori, il controllo «Brand applicato» diventa reale: basta che UN colore del kit compaia nel disegno — pretendere che tutto sia di marca sarebbe un divieto di usare altri colori.",
      },
      {
        kind: "migliorato",
        text: "Un progetto che non hai ancora riaperto NON viene dato per buono: resta «Non verificato» finche' non lo si guarda. Il verdetto si calcola mentre disegni, quindi basta aprire un progetto perche' compaia.",
      },
      {
        kind: "migliorato",
        text: "Un testo appoggiato su una foto non riceve un giudizio di contrasto inventato: quel controllo semplicemente non si esprime.",
      },
    ],
  },
  {
    version: "2026.07.28-41",
    date: "2026-07-28",
    title: "I tuoi numeri: chi guarda, apre e riusa i tuoi lavori",
    changes: [
      {
        kind: "nuovo",
        text: "C'e' una pagina «I tuoi numeri»: quante volte i tuoi lavori pubblicati sono comparsi in galleria, quante sono stati aperti, riusati e messi fra i preferiti. Su 7 o 30 giorni.",
      },
      {
        kind: "nuovo",
        text: "Compare anche quello che NON ha funzionato: i lavori pubblicati che nessuno ha aperto hanno un riquadro dedicato, sopra l'elenco. Di solito non vuol dire che non piacciono — vuol dire che non vengono trovati.",
      },
      {
        kind: "nuovo",
        text: "Il conto delle tue esportazioni: e' l'unico numero della pagina che vale anche se non pubblichi niente in galleria.",
      },
      {
        kind: "migliorato",
        text: "Se i numeri non sono disponibili la pagina lo DICE, invece di mostrarti una fila di zeri: uno zero vero significa «nessuno l'ha aperto», un dato mancante significa «non lo sappiamo», e confonderli sarebbe scoraggiante e falso.",
      },
    ],
  },
  {
    version: "2026.07.28-40",
    date: "2026-07-28",
    title: "Brand Kit: i tuoi colori, pronti mentre disegni",
    changes: [
      {
        kind: "nuovo",
        text: "C'e' il Brand Kit: logo, colori, caratteri e contatti salvati in un posto solo. Serve a smettere di ricercare «che rosso avevo usato?» a ogni volantino.",
      },
      {
        kind: "nuovo",
        text: "I colori del kit compaiono nel selettore colore dell'editor, sopra i colori del progetto: quelli del progetto dicono che cosa hai usato, quelli del brand che cosa dovresti usare — e quando apri il selettore la seconda domanda viene prima.",
      },
      {
        kind: "migliorato",
        text: "La voce «Brand Kit» nel menu non e' piu' spenta con l'etichetta «Presto»: adesso porta a una pagina vera.",
      },
      {
        kind: "corretto",
        text: "Un colore incollato in qualunque forma — #FFF, #ffffff, rgb(255,255,255) — entra una volta sola e sempre nella stessa forma, invece di comparire tre volte nella tua tavolozza.",
      },
    ],
  },
  {
    version: "2026.07.28-39",
    date: "2026-07-28",
    title: "I messaggi d'errore dell'accesso, leggibili davvero",
    changes: [
      {
        kind: "corretto",
        text: "Il messaggio rosso che compare quando l'accesso non va — «Email o password non validi» e simili — aveva un contrasto sotto la norma: 4,32 invece di 4,5. E' l'unico testo che si legge proprio quando si e' bloccati fuori, quindi e' quello che deve costare meno fatica. Corretto in tutte e cinque le schermate: accesso, registrazione, password dimenticata, reimpostazione e verifica dell'email.",
      },
      {
        kind: "migliorato",
        text: "Lo stesso messaggio adesso viene ANNUNCIATO da chi usa un lettore di schermo: prima compariva dopo l'invio del modulo e non veniva letto, quindi si restava sul pulsante senza sapere perche' non si entrava.",
      },
    ],
  },
  {
    version: "2026.07.28-38",
    date: "2026-07-28",
    title: "La sezione «Template», guardata per la prima volta",
    changes: [
      {
        kind: "corretto",
        text: "Bastava UN template senza anteprima perche' l'INTERA sezione «Template» sparisse dalla schermata iniziale: niente titolo, nessuna card, nessun errore. L'anteprima si genera al salvataggio, quindi succedeva con ogni template appena pubblicato.",
      },
      {
        kind: "corretto",
        text: "Le anteprime dei template venivano tagliate ai fianchi: un post quadrato e una presentazione orizzontale prendevano la forma di una storia verticale. Adesso ogni formato si vede intero, come gia' accade per i progetti.",
      },
      {
        kind: "migliorato",
        text: "La sezione si chiama «Template» e non piu' «Parti da un template», che era gia' il nome del pulsante appena sopra: due cose diverse non portano piu' lo stesso nome.",
      },
    ],
  },
  {
    version: "2026.07.27-37",
    date: "2026-07-27",
    title: "La schermata iniziale, allineata al disegno approvato",
    changes: [
      {
        kind: "corretto",
        text: "Il marchio compariva due volte in alto a sinistra: la barra in alto cominciava dopo il menu laterale, e nell'angolo restava il pulsante che lo apre. Ora la barra attraversa tutta la larghezza e il logo e' uno solo.",
      },
      {
        kind: "migliorato",
        text: "Ogni formato ha il suo colore — rosa per il post social, viola per la storia, arancione per la presentazione, turchese per il documento — invece di sette icone grigie uguali. Si riconoscono senza leggerle.",
      },
      {
        kind: "migliorato",
        text: "I progetti stanno su cinque colonne e il menu laterale mostra tutte le sezioni con le parole accanto alle icone.",
      },
      {
        kind: "corretto",
        text: "Le anteprime dei progetti orizzontali venivano TAGLIATE: un post con «-50%» mostrava «50%». Adesso i verticali riempiono la scheda e gli altri si vedono interi.",
      },
      {
        kind: "corretto",
        text: "Con cinque colonne il pulsante «•••» delle schede finiva fuori dal riquadro e non si poteva premere. Il numero di pagine e' salito in alto, e le azioni ci stanno di nuovo tutte.",
      },
    ],
  },
  {
    version: "2026.07.27-36",
    date: "2026-07-27",
    title: "La schermata iniziale, rifatta per il computer",
    changes: [
      {
        kind: "nuovo",
        text: "C'e' una vera barra in alto: logo, ricerca larga con Ctrl+K, «Crea», notifiche e aiuto. Prima, su computer, non c'era nemmeno il logo e i comandi stavano sparsi dentro la pagina.",
      },
      {
        kind: "migliorato",
        text: "La barra laterale si apre con le parole accanto alle icone e resta aperta: non serve piu' ricordarsi cosa fa ogni simbolo. Se la preferisci stretta, la chiudi una volta.",
      },
      {
        kind: "migliorato",
        text: "La pagina usa tutto lo schermo fino a 1440px, i progetti stanno su quattro colonne con anteprime piu' grandi, e i template su sei per riga invece di quattro enormi.",
      },
      {
        kind: "migliorato",
        text: "«Da completare» e' diventato tre schede leggibili invece di una striscia gialla.",
      },
      {
        kind: "nuovo",
        text: "Controllo qualita': un punteggio calcolato su cose vere — anteprime, nomi, formati, versione verticale dei pubblicati. Le voci che non possiamo ancora misurare lo dicono, invece di mostrarti una spunta verde che non abbiamo guadagnato.",
      },
    ],
  },
  {
    version: "2026.07.27-35",
    date: "2026-07-27",
    title: "Penna, mockup e animazioni",
    changes: [
      {
        kind: "nuovo",
        text: "Penna e curve: disegni una forma tua punto per punto. Un clic fa un angolo, un clic trascinato fa una curva. E' l'ultima cosa per cui bisognava uscire da Immaginia.",
      },
      {
        kind: "nuovo",
        text: "Mockup di prodotto: il tuo disegno finisce su una maglietta, una confezione, uno schermo, una borsa o un quadro al muro. I prodotti sono disegnati in vettoriale dentro Immaginia, quindi restano nitidi a ogni ingrandimento.",
      },
      {
        kind: "nuovo",
        text: "Animazioni: fai entrare, uscire e muovere gli elementi, poi scarichi il filmato in MP4 o WebM. Prima di scaricare c'e' l'anteprima sul foglio, che e' gratis.",
      },
      {
        kind: "corretto",
        text: "Sui progetti con piu' pagine i pulsanti che compaiono al passaggio del mouse non si potevano premere: l'anteprima delle pagine ci finiva sopra e prendeva il clic al posto loro.",
      },
    ],
  },
  {
    version: "2026.07.27-34",
    date: "2026-07-27",
    title: "Il timbro clone, rifinito",
    changes: [
      {
        kind: "nuovo",
        text: "Cambi la misura del timbro con i tasti [ e ] senza staccarti dal disegno, come in Photoshop. Il passo cresce con il pennello: fine quando e' piccolo, veloce quando e' grande.",
      },
      {
        kind: "nuovo",
        text: "La gomma toglie il ritocco che hai appena fatto e lascia la foto originale intatta: e' lo stesso pennello, che invece di aggiungere toglie.",
      },
      {
        kind: "nuovo",
        text: "Con una penna grafica l'intensita' del timbro segue la pressione della mano. Con il mouse non cambia nulla.",
      },
    ],
  },
  {
    version: "2026.07.27-33",
    date: "2026-07-27",
    title: "Le azioni sui progetti escono dal menu",
    changes: [
      {
        kind: "nuovo",
        text: "Passando il mouse su un progetto compaiono le azioni piu' usate: Modifica, Ridimensiona, Duplica e Condividi. Prima c'era il solo pulsante «•••», e duplicare o pubblicare costava due clic e la lettura di un menu.",
      },
      {
        kind: "nuovo",
        text: "«Ridimensiona» apre direttamente il pannello del formato, senza doverlo cercare dentro l'editor.",
      },
      {
        kind: "nuovo",
        text: "«Condividi» copia il link pubblico se il progetto e' gia' pubblicato, e lo pubblica se non lo e'. L'etichetta cambia insieme all'azione, cosi' non pubblichi qualcosa senza volerlo.",
      },
      {
        kind: "nuovo",
        text: "Le schede dicono adesso anche «Bozza», non solo «Pubblico» e «Template»: lo stato del lavoro si vede sempre, non solo quando e' eccezionale.",
      },
      {
        kind: "migliorato",
        text: "«Crea» e' sempre nella barra laterale: da Bacheca, Reputazione o Studio Video non serve piu' tornare alla schermata iniziale per cominciare un progetto nuovo.",
      },
      {
        kind: "corretto",
        text: "Il pulsante «•••» delle schede si annunciava come «menu» in inglese a chi usa un lettore di schermo, in tutte e trentadue le lingue. Ora e' tradotto e dice che cosa apre.",
      },
    ],
  },
  {
    version: "2026.07.27-32",
    date: "2026-07-27",
    title: "Un controllo, e due cose sistemate",
    changes: [
      {
        kind: "corretto",
        text: "«Da completare» non ti avrebbe mai segnalato un progetto ancora chiamato «Progetto senza titolo»: la regola cercava un nome diverso da quello che l'editor usa davvero. Adesso li trova, in tutte le lingue.",
      },
      {
        kind: "migliorato",
        text: "Ricolorazione, statistiche e blocchi hanno adesso una prova automatica che verifica non che esistano, ma che facciano davvero qualcosa quando premi il pulsante.",
      },
    ],
  },
  {
    version: "2026.07.27-31",
    date: "2026-07-27",
    title: "«Da completare»: la Dashboard ti dice cosa manca",
    changes: [
      {
        kind: "nuovo",
        text: "Una sezione «Da completare» che dice cosa manca davvero: progetti pubblicati senza versione verticale, che sul telefono si vedono tagliati; progetti che si chiamano ancora «Senza titolo»; bozze ferme da due settimane. Ogni riga ha il suo «Mostrameli».",
      },
      {
        kind: "migliorato",
        text: "Se non c'e' niente da completare, la sezione non compare affatto: l'assenza e' il segnale che e' tutto a posto.",
      },
    ],
  },
  {
    version: "2026.07.27-30",
    date: "2026-07-27",
    title: "Dashboard: due menu al posto di dieci pulsanti",
    changes: [
      {
        kind: "migliorato",
        text: "I filtri della Dashboard stanno in due menu — Filtra e Ordina — invece che in dieci controlli in fila. Il pulsante dice sempre quanti filtri sono attivi e quali, cosi' un filtro dimenticato non ti fa credere di aver perso un progetto.",
      },
      {
        kind: "migliorato",
        text: "Anteprime dei progetti piu' grandi: una colonna in meno sugli schermi larghi. Adesso riconosci il lavoro guardandolo, invece di dover leggere il titolo.",
      },
      {
        kind: "nuovo",
        text: "La barra laterale si apre con le parole accanto alle icone, e la tua scelta resta: non te lo richiede a ogni apertura.",
      },
      {
        kind: "migliorato",
        text: "La barra dei comandi resta in alto mentre scorri: non devi piu' risalire in cima per cambiare scheda o filtro.",
      },
    ],
  },
  {
    version: "2026.07.27-29",
    date: "2026-07-27",
    title: "Blocchi di contenuto, e i tuoi da riusare",
    changes: [
      {
        kind: "nuovo",
        text: "Blocchi di contenuto: intestazione, invito all'azione, citazione, pie' di pagina. Pezzi mezzi disegnati da lasciar cadere nel foglio — un modello e' una pagina intera, un blocco e' un pezzo.",
      },
      {
        kind: "nuovo",
        text: "«I miei blocchi»: salvi la tua intestazione col logo e la ritrovi in ogni progetto. Restano su questo computer: su un altro browser non ci sono, e il pannello te lo dice.",
      },
    ],
  },
  {
    version: "2026.07.27-28",
    date: "2026-07-27",
    title: "Maschere pronte, ricolorazione in un clic e statistiche",
    changes: [
      {
        kind: "nuovo",
        text: "Maschere pronte: undici sagome — cerchio, cuore, anello, croce, arco, stella e altre — da applicare a un livello con un clic, senza doverti disegnare la forma.",
      },
      {
        kind: "nuovo",
        text: "Ricolora tutto il disegno in un clic: scegli una tavolozza e l'intero documento la segue. Il tuo colore piu' usato prende il primo della tavolozza nuova. Puoi anche cambiarne uno solo, ovunque compaia.",
      },
      {
        kind: "nuovo",
        text: "Numeri e statistiche: anello di percentuale, barra e «sette su dieci». Un grafico confronta, una statistica dichiara — e finora per scriverne una dovevi comporla a mano.",
      },
      {
        kind: "migliorato",
        text: "Progetti e pagine piu' leggeri: le letture del database portano via solo le colonne che servono davvero.",
      },
    ],
  },
  {
    version: "2026.07.27-27",
    date: "2026-07-27",
    title: "La roadmap dice tutto quello che c'e' da fare",
    changes: [
      {
        kind: "migliorato",
        text: "Nessuna funzione nuova: una messa in ordine. Tre gruppi di lavori erano stati proposti e mai scritti nella roadmap — le cinque idee dal confronto con gli altri editor, il seguito sull'alleggerimento del database e le rifiniture del timbro clone. Adesso sono tutti in coda, cosi' si vede davvero cosa arriva.",
      },
    ],
  },
  {
    version: "2026.07.27-26",
    date: "2026-07-27",
    title: "La schermata iniziale ti propone da dove ripartire",
    changes: [
      {
        kind: "migliorato",
        text: "La schermata iniziale ti propone di riprendere l'ultimo progetto, con l'anteprima e un pulsante solo. Prima ti chiedeva «che cosa vuoi creare oggi?» e ti lasciava scegliere una misura in pixel per scoprirlo.",
      },
      {
        kind: "nuovo",
        text: "Tre percorsi chiari per cominciare — con l'AI, da un template, da un foglio vuoto — messi prima dei formati. I formati rapidi ci sono ancora, appena sotto.",
      },
      {
        kind: "migliorato",
        text: "I template sono saliti sopra Immaginia Quest: prima arrivavano dopo un blocco alto mezza pagina.",
      },
      {
        kind: "migliorato",
        text: "Immaginia Quest e' diventata una scheda compatta con «vedi missioni». Sfide, attestati e Sala dei Trofei sono tutti ancora li', dietro un clic: non e' stato tolto niente.",
      },
      {
        kind: "corretto",
        text: "La barra di ricerca e' uscita dal blocco di creazione, dov'era ambigua: sembrava servire a creare e invece cercava.",
      },
    ],
  },
  {
    version: "2026.07.27-25",
    date: "2026-07-27",
    title: "Collage, diagrammi e sottotitoli hanno una pagina loro",
    changes: [
      {
        kind: "nuovo",
        text: "Collage, diagrammi e sottotitoli hanno ognuno una pagina propria, e il pulsante apre l'editor con lo strumento GIA' APERTO. Prima il collage stava dentro il pannello «Cornici»: c'era, ma bisognava sapere dove guardare.",
      },
      {
        kind: "nuovo",
        text: "Si provano senza registrarsi: quel pulsante porta alla demo, non alla pagina di iscrizione.",
      },
      {
        kind: "nuovo",
        text: "Ogni pagina dice in chiaro anche quello che lo strumento NON fa, prima che tu ci perda tempo.",
      },
      {
        kind: "corretto",
        text: "Il montaggio video adesso si trova nei motori di ricerca. Era l'unica parte del sito senza titolo ne' descrizione, e non era nemmeno dichiarata nella mappa del sito: chi lo cercava non lo trovava.",
      },
    ],
  },
  {
    version: "2026.07.26-24",
    date: "2026-07-26",
    title: "Progetti piu' leggeri e pagine pubbliche piu' veloci",
    changes: [
      {
        kind: "migliorato",
        text: "Le immagini che incolli, i ritocchi del timbro e le grafiche create in blocco non vengono piu' salvate dentro il progetto: vanno in archivio e nel progetto resta il collegamento. I progetti pesanti si aprono e si salvano molto piu' in fretta, e si alleggeriscono da soli al primo salvataggio.",
      },
      {
        kind: "migliorato",
        text: "La stessa foto usata in duecento grafiche create in blocco adesso viene salvata una volta sola.",
      },
      {
        kind: "migliorato",
        text: "Le pagine pubbliche — la scheda di un design, un profilo, le anteprime dei link condivisi — non interrogano piu' il database a ogni visita. Si aprono prima. In cambio, un titolo appena cambiato compare nelle anteprime fino a cinque minuti dopo.",
      },
    ],
  },
  {
    version: "2026.07.26-23",
    date: "2026-07-26",
    title: "Il timbro clone dipinge davvero",
    changes: [
      {
        kind: "corretto",
        text: "Il timbro clone non dipingeva: si sceglieva il punto, si trascinava, e non compariva niente. Ora funziona, ed e' verificato da una prova automatica che guarda i pixel invece di fidarsi.",
      },
      {
        kind: "corretto",
        text: "Dalla seconda pennellata in poi il timbro smetteva di rispondere, perche' il clic finiva sul livello di ritocco invece che sulla foto. Il livello adesso si fa da parte.",
      },
    ],
  },
  {
    version: "2026.07.26-22",
    date: "2026-07-26",
    title: "Il timbro clone: il tondo si vede sempre, e la diretta mostra i pixel giusti",
    changes: [
      {
        kind: "corretto",
        text: "Il tondo del pennello non compariva finche' non sceglievi il punto da cui copiare: aprivi il timbro, muovevi il mouse e non vedevi niente. Ora si vede sempre, della misura che hai impostato.",
      },
      {
        kind: "corretto",
        text: "Su una foto con un filtro, il timbro copiava i pixel dell'immagine originale invece di quelli che vedi: la toppa veniva di un altro colore. Ora copia esattamente quello che c'e' sullo schermo.",
      },
      {
        kind: "migliorato",
        text: "Cambiando la dimensione del pennello, il tondo si aggiorna subito, senza bisogno di muovere il mouse.",
      },
      {
        kind: "corretto",
        text: "I due tondi dell'anteprima potevano sparire a intermittenza proprio mentre dipingevi. Ora restano stabili.",
      },
    ],
  },
  {
    version: "2026.07.26-21",
    date: "2026-07-26",
    title: "Il timbro clone rifatto: ritocco su un livello a parte, e vedi cosa stai copiando",
    changes: [
      {
        kind: "migliorato",
        text: "Il timbro non modifica piu' la tua foto: le pennellate vanno su un livello separato che puoi nascondere, schiarire o buttare via quando vuoi. Sotto, la foto e' rimasta intatta.",
      },
      {
        kind: "nuovo",
        text: "Mentre timbri vedi due cerchi della stessa misura: quello verde sull'area che stai prendendo, quello viola dove va a finire — con dentro i pixel veri, in tempo reale.",
      },
      {
        kind: "migliorato",
        text: "Il movimento e' molto piu' fluido: il disegno ora lo fa la scheda grafica sull'area del pennello, invece di ricopiare tutta la fotografia a ogni spostamento del dito.",
      },
      {
        kind: "corretto",
        text: "Alzando il dito si perdeva il punto da cui stavi copiando, e dalla seconda pennellata in poi il timbro prendeva da un posto sbagliato. Ora la distanza fra sorgente e pennello si mantiene, e c'e' un interruttore per farla ripartire ogni volta dallo stesso punto.",
      },
      {
        kind: "nuovo",
        text: "Il livello di ritocco segue la sua foto: se la sposti, la ruoti o la ridimensioni, il ritocco resta al suo posto sopra.",
      },
    ],
  },
  {
    version: "2026.07.26-20",
    date: "2026-07-26",
    title: "Maschere sui livelli, creazione in blocco, e il timbro che finalmente si usa",
    changes: [
      {
        kind: "corretto",
        text: "Il timbro clone era inutilizzabile: toccando l'immagine la trascinavi invece di dipingerci sopra. Ora, finche' il timbro o la bacchetta sono aperti, il foglio sta fermo e il puntatore diventa un mirino.",
      },
      {
        kind: "nuovo",
        text: "Maschere sui livelli: nascondi una parte senza cancellarla. E' come coprire una foto con un cartoncino invece di ritagliarla — il cartoncino si sposta, si allarga, si toglie, e sotto la foto e' rimasta intera.",
      },
      {
        kind: "nuovo",
        text: "Puoi usare come maschera una forma che hai gia' disegnato, e rovesciarla per nascondere il dentro invece del fuori: serve per togliere una macchia o bucare uno sfondo.",
      },
      {
        kind: "nuovo",
        text: "Creazione in blocco da un foglio di calcolo: scrivi i segnaposto nel disegno, carichi un CSV, e ogni riga diventa una grafica. O come pagine del progetto, o come uno zip di immagini da mandare in stampa.",
      },
      {
        kind: "migliorato",
        text: "Il lettore del CSV regge anche il punto e virgola — che e' come esporta Excel in italiano — le virgolette, gli a capo dentro una cella e i file salvati con il segno invisibile all'inizio.",
      },
    ],
  },
  {
    version: "2026.07.26-19",
    date: "2026-07-26",
    title: "Timbro clone, cornici come in Adobe, e una funzione che nessuno poteva aprire",
    changes: [
      {
        kind: "nuovo",
        text: "Timbro clone: scegli un punto da cui prendere e dipingi altrove. Serve a togliere un lampione da una foto, allungare un muro, coprire una data su un manifesto. Tutto il tratto è un solo annulla.",
      },
      {
        kind: "nuovo",
        text: "Cornici porta-foto vere: disegni un contenitore vuoto della misura che vuoi e ci metti dentro una foto, che si adatta da sola. Doppio clic e la sposti DENTRO la cornice col mouse, senza muovere il contenitore.",
      },
      {
        kind: "nuovo",
        text: "Ridimensionando una cornice la foto viene tagliata, non tirata — come in Photoshop e InDesign. E non può mai lasciare un angolo scoperto.",
      },
      {
        kind: "migliorato",
        text: "Dove hai messo la foto dentro la cornice adesso si salva col progetto. Prima, riaprendo, ogni foto tornava centrata: chi aveva inquadrato un viso ritrovava il centro della fotografia.",
      },
      {
        kind: "corretto",
        text: "La bacchetta magica, uscita ieri, non aveva alcun pulsante che la aprisse: c'era e non si poteva usare. Ora bacchetta e timbro stanno nella barra dell'immagine, accanto alla gomma magica.",
      },
      {
        kind: "corretto",
        text: "I pannelli della bacchetta e del timbro erano gli unici due, su ventiquattro, scritti soltanto in italiano. In trentuno lingue su trentadue erano una funzione rotta. Ora sono tradotti come tutto il resto.",
      },
    ],
  },
  {
    version: "2026.07.26-18",
    date: "2026-07-26",
    title: "Bacchetta magica, fusione fra livelli, WebP e inviti che funzionano davvero",
    changes: [
      {
        kind: "nuovo",
        text: "Bacchetta magica: clicchi una zona dell'immagine e prendi tutto quello che le somiglia — il cielo, il fondo bianco di un logo. Due pulsanti opposti: «togli questa zona» oppure «tieni solo questa».",
      },
      {
        kind: "nuovo",
        text: "Modalità di fusione fra livelli (moltiplica, scherma, sovrapponi e altre): ognuna con scritto a cosa serve, non solo come si chiama.",
      },
      {
        kind: "nuovo",
        text: "Salvataggio in WebP: lo stesso disegno con circa il 30% di peso in meno. È il formato che i siti vogliono oggi.",
      },
      {
        kind: "nuovo",
        text: "Controllo della leggibilità sui tuoi disegni: ti diciamo se un testo avrà troppo poco contrasto per essere letto, e cosa cambiare. Sopra una fotografia non ci pronunciamo, perché sarebbe un giudizio finto.",
      },
      {
        kind: "nuovo",
        text: "Puoi invitare nel team anche chi non ha ancora un account: riceve un link valido sette giorni che lo porta dentro al progetto appena si registra.",
      },
      {
        kind: "nuovo",
        text: "La campanella avvisa degli inviti e dei passaggi di stato di un progetto, non solo l'email: chi sta lavorando adesso lo vede subito.",
      },
      {
        kind: "nuovo",
        text: "Il generatore di immagini ricorda le tue ultime richieste, le puoi rilanciare con un clic, e da ogni risultato apri direttamente l'editor.",
      },
      {
        kind: "corretto",
        text: "«Salva JPG» scaricava in realtà un PNG rinominato: file tre-cinque volte più pesanti del dovuto, e rifiutati da alcuni programmi. Ora un JPG è un JPG.",
      },
      {
        kind: "corretto",
        text: "Nel pannello Livelli i prezzi comparivano tagliati («€4,5C» invece di «€4,50») e le linee di separazione lasciavano riquadri vuoti. Ora ogni livello si mostra come si legge meglio: un testo come testo, una foto come anteprima, una linea come icona.",
      },
      {
        kind: "corretto",
        text: "Le email di Immaginia — recupero password, conferma indirizzo, inviti — ora arrivano davvero.",
      },
    ],
  },
  {
    version: "2026.07.26-17",
    date: "2026-07-26",
    title: "Generatore di immagini con pagina sua, critica sotto ai lavori, email che partono davvero",
    changes: [
      {
        kind: "nuovo",
        text: "Il generatore di immagini ha una pagina tutta sua: descrivi quello che vuoi, scegli stile e proporzioni, scarichi. Prima esisteva solo dentro l'editor, e per provarlo bisognava creare un progetto.",
      },
      {
        kind: "nuovo",
        text: "Le proporzioni del generatore (quadrato, 16:9, verticale, ritratto, cartolina) arrivano al modello: un'immagine orizzontale nasce orizzontale, non è un quadrato ritagliato dopo.",
      },
      {
        kind: "nuovo",
        text: "«Chiedo una critica» è sotto ogni lavoro pubblicato: si vota su quattro assi e si scrivono un pregio e un suggerimento. I voti senza spiegazione non vengono accettati.",
      },
      {
        kind: "nuovo",
        text: "Gli inviti nel team e i passaggi di stato di un progetto arrivano per email a chi è coinvolto — tranne a chi ha appena fatto la mossa.",
      },
      {
        kind: "nuovo",
        text: "Le sezioni già esistenti della homepage si riscrivono dal pannello di controllo: prima si potevano solo aggiungere sezioni nuove in fondo.",
      },
      {
        kind: "nuovo",
        text: "Collage: riempi tutte le celle vuote con un colpo solo, e scambi due foto trascinandole fra celle.",
      },
      {
        kind: "nuovo",
        text: "Diagrammi: i connettori portano un'etichetta, posizionata sul punto di mezzo della linea anche quando la linea gira.",
      },
      {
        kind: "migliorato",
        text: "La trascrizione dei sottotitoli non passa più da un sito esterno alla prima esecuzione: il modello viene servito da noi.",
      },
      {
        kind: "migliorato",
        text: "I limiti del generatore gratuito sono scritti nella pagina — attesa, quota, punti deboli del modello — invece di essere scoperti al terzo tentativo.",
      },
    ],
  },
  {
    version: "2026.07.26-16",
    date: "2026-07-26",
    title: "Attività, collage, trascrizione e diagrammi che si sistemano da soli",
    changes: [
      {
        kind: "nuovo",
        text: "«La tua attività» ha una pagina sua, raggiungibile dal menu del profilo: la cronologia raggruppata per giorno, invece di venti righe in fondo alla schermata iniziale.",
      },
      {
        kind: "nuovo",
        text: "Collage fotografico: otto disposizioni, formato e spazio fra le foto a scelta. Ogni cella è una cornice vera, quindi ci trascini dentro una foto come in qualunque altra cornice.",
      },
      {
        kind: "nuovo",
        text: "Trascrizione automatica dei sottotitoli: l'audio viene riconosciuto sul tuo computer e non esce mai dal browser. La prima volta scarica il modello, poi resta pronto.",
      },
      {
        kind: "nuovo",
        text: "Diagrammi: «Sistema il diagramma» dispone le caselle a livelli seguendo le frecce, e le linee che attraversano una casella la scavalcano.",
      },
      {
        kind: "nuovo",
        text: "Le sezioni pubblicate dal pannello di controllo compaiono davvero sulla homepage: prima si potevano salvare e non le leggeva nessuno.",
      },
      {
        kind: "migliorato",
        text: "Esc deseleziona, nell'editor: la scorciatoia che chiunque arrivi da un altro programma prova per prima.",
      },
      {
        kind: "migliorato",
        text: "Anche gli Effetti immagine hanno il loro suggerimento la prima volta, come le altre magie.",
      },
      {
        kind: "migliorato",
        text: "Questa pagina: prima la storia delle versioni non esisteva da nessuna parte visibile.",
      },
    ],
  },
  {
    version: "2026.07.25-15",
    date: "2026-07-25",
    title: "Bacheca, sottotitoli, app, reputazione, diagrammi",
    changes: [
      {
        kind: "nuovo",
        text: "Bacheca dei progetti: bozza, lavorazione, revisione e approvato, con ruoli veri. Chi approva non è chi esegue, e da una bozza non si salta all'approvazione saltando la revisione.",
      },
      {
        kind: "nuovo",
        text: "Team di progetto: si invita per email chi ha già un account, si assegna un ruolo e lo si toglie. La proprietà non si regala dal menu dei ruoli.",
      },
      {
        kind: "nuovo",
        text: "Sottotitoli video temporizzati, con import ed export SRT e VTT, e la possibilità di imprimerli nel filmato per i social.",
      },
      {
        kind: "nuovo",
        text: "Diagrammi di flusso con connettori che restano attaccati: sposti una casella e la linea la segue, la elimini e la freccia orfana sparisce.",
      },
      {
        kind: "nuovo",
        text: "Reputazione e opportunità: si costruisce su fatti che qualcun altro ha confermato — mai sui like — e ogni punto è accompagnato dalla riga che spiega da dove viene.",
      },
      {
        kind: "nuovo",
        text: "Critica strutturata: cinque aspetti da valutare e l'obbligo di scrivere che cosa funziona e che cosa cambieresti.",
      },
      {
        kind: "migliorato",
        text: "App mobile: preparata tutta la parte che non dipende dagli account degli store. Un link a immaginia.com aprirà la schermata giusta dentro l'app; qualunque indirizzo estraneo si apre nel browser, dove l'indirizzo si vede.",
      },
    ],
  },
  {
    version: "2026.07.25-14",
    date: "2026-07-25",
    title: "Il sito si racconta meglio, e le pagine si cambiano dal pannello",
    changes: [
      {
        kind: "migliorato",
        text: "Ogni pagina ha ora un titolo proprio e leggibile, una descrizione che non viene tagliata a metà e un'anteprima quando la condividi.",
      },
      {
        kind: "nuovo",
        text: "Le pagine del sito si modificano dal pannello di controllo: testi, immagini, ordine delle sezioni e tema, senza aspettare un aggiornamento.",
      },
      {
        kind: "corretto",
        text: "Le pagine tradotte dichiarano finalmente la propria lingua: prima ogni pagina si presentava come inglese, e chi usa uno screen reader si sentiva leggere l'italiano con la pronuncia sbagliata.",
      },
    ],
  },
  {
    version: "2026.07.24-13",
    date: "2026-07-24",
    title: "Notifica ticket nel pannello",
    changes: [
      {
        kind: "nuovo",
        text: "Il collegamento ai ticket mostra quanti aspettano una risposta, si aggiorna da solo e resta silenzioso quando non c'è nulla da leggere.",
      },
    ],
  },
  {
    version: "2026.07.24-12",
    date: "2026-07-24",
    title: "Sfide, attestati, antifrode e feed MUSA V2",
    changes: [
      {
        kind: "nuovo",
        text: "Sfide della settimana: tre obiettivi uguali per tutti, scelti in modo trasparente e ricalcolabili da chiunque.",
      },
      {
        kind: "nuovo",
        text: "Attestati verificabili: un link pubblico che chiunque può controllare senza account, senza mai mostrare la tua email.",
      },
      {
        kind: "nuovo",
        text: "Nuovo feed in prova accanto ai precedenti: legge la cura con cui un progetto è composto e tiene conto degli autori che segui.",
      },
      {
        kind: "migliorato",
        text: "Verifiche più severe prima di ogni pubblicazione, accessibilità compresa: hanno già fatto emergere tre problemi veri, corretti.",
      },
    ],
  },
];

/** L'ultima versione pubblicata: serve a /roadmap e ai controlli di coerenza. */
export const latestRelease = (): Release => RELEASES[0];

/**
 * L'ultima voce che **ha** un numero di versione.
 *
 * ⚠️ Serve perché `RELEASES[0]` può essere una consegna senza numero (dal 4/8),
 * e la pagina espone `data-latest-version` per il controllo che lega changelog e
 * roadmap: se lì finisse `undefined`, quel controllo diventerebbe rosso per una
 * ragione che non c'entra niente con ciò che sorveglia.
 */
export const latestNumbered = (): Release =>
  RELEASES.find((r) => Boolean(r.version)) ?? RELEASES[0];

/** L'etichetta con cui una voce si presenta: il numero, o la data se non ce l'ha. */
export const releaseKey = (release: Release): string => release.version ?? release.date;

/** Quante voci in totale: un numero onesto da mostrare in cima alla pagina. */
export const countChanges = (): number =>
  RELEASES.reduce((sum, release) => sum + release.changes.length, 0);
