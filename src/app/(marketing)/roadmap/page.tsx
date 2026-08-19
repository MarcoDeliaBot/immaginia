import { RichiesteVotabili } from "./richieste-votabili";
import type { Metadata } from "next";

import { LANDING_LOCALES } from "@/lib/landing-locales";
import { Briciole } from "@/components/briciole";
import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";
import { onlineReceipt } from "@/lib/server/deploy-receipt";

const ROADMAP_VERSION = "2026.08.03-103";
// ⚠️ La DATA non si scrive più a mano qui (voce 137, 19/8): arriva dalla
// ricevuta della build che sta servendo la pagina — stesso giorno del deploy,
// per costruzione. Fino al 19/8 era una costante che nessun controllo riusciva
// a tenere ferma con la verità: la pagina dichiarava «18 agosto» il giorno
// dopo il deploy senza che nessuno se ne accorgesse. Fuori da Vercel la
// ricevuta non esiste, e la pagina lo dice («in preparazione») invece di
// mostrare una data che invecchia. La VERSIONE numerata resta una costante:
// è l'ultima release numerata della serie (ferma al 3/8 per decisione), non
// una misura di quanto il documento è aggiornato — per quello c'è la data.

// ── LA ROADMAP ALIMENTATA DAI TICKET (Marco 23/7, votabile dal 2/8) ────────
// L'elenco NON si legge piu' qui: sta in `richieste-votabili.tsx`, dal client.
// Il motivo e' che «l'ho votata io» dipende da chi guarda, e questa pagina e'
// in cache per 60 secondi — servire un voto in cache vorrebbe dire mostrare a
// una persona il voto di un'altra. Le regole del voto stanno in
// `lib/roadmap-voti.ts`; qui non ne resta nessuna copia.

const delivered = [
  // ── 7 agosto: la promessa del 5/8 mantenuta. Esce da `autonomous` nello
  // stesso commit in cui entra qui: una pagina che promette in fondo cio' che
  // dichiara disponibile in cima si smentisce da sola.
  // ⚠️ Dice ANCHE che chi non paga non le tiene. La versione comoda sarebbe
  // «adesso le tue immagini restano»: falsa per la maggioranza di chi legge,
  // su una pagina che esiste per dire come stanno le cose.
  "Le immagini che generi con l'AI adesso restano: con il Pro le conserviamo noi, e le ritrovi nella pagina «Genera immagini» anche il giorno dopo. Teniamo le ultime 100 — quando ne generi una nuova esce la piu' vecchia, e nessuna scade col tempo. Senza abbonamento non cambia niente rispetto a prima: si generano come sempre, ma vanno scaricate subito",
  // ── 5 agosto: le due voci di menu chieste da Marco, consegnate lo stesso
  // giorno. Sono uscite da `planned` nello stesso commit: una pagina che
  // promette in fondo ciò che dichiara disponibile in cima si smentisce da sola.
  "«Premi» e «Impostazioni» sono passate dalla barra laterale al menu sotto il tuo avatar, accanto ad Analytics: la barra serve a creare, quel menu serve alle cose tue. Sono collegamenti veri, quindi puoi aprirli in una scheda nuova",
  "Google Analytics: adesso sappiamo quali pagine servono davvero. Come per la pubblicita', non viene caricato finche' non dici di si', e se non scegli la risposta e' no — e si spegne da un campo nel pannello",
  // ── 3 agosto: le due voci chiuse in blocco, chieste da Marco il 2/8.
  "Analytics adesso sta nel menu del tuo avatar, dove cerchi le cose tue, invece che nella barra laterale: e' un collegamento vero, quindi puoi anche aprirlo in una scheda nuova",
  "Aggiungere un'icona all'editor adesso ha una guida scritta, e un controllo automatico impedisce ai due cataloghi — quello del pannello e quello per gli assistenti — di divergere in silenzio",
  // 3 agosto — la distanza dal codice, chiesta da Marco guardando l'anteprima.
  "Sul codice a barre artistico adesso decidi tu quanto spazio lasciare fra il disegno e il codice: portando il cursore a zero si toccano. E il cursore dell'intensità fa quello che dice — a zero resta il codice normale, alzandolo il disegno cresce, e la forma non perde i suoi vuoti a nessun valore",
  // 3 agosto — il barcode artistico, dopo la segnalazione di Marco: la sagoma
  // non si vedeva.
  "I codici a barre artistici adesso si vedono davvero: il disegno cresce sopra il codice invece di stare schiacciato dentro le barre, e puoi decidere quanto è alto. La striscia del codice resta intera sotto — quindi si legge come prima, non peggio. Nel pannello l'anteprima è salita subito sotto il formato, così vedi l'effetto mentre muovi i comandi, e tutte le voci che non servono a tutti si richiudono: da chiuse l'intestazione ti dice comunque cosa hai scelto",
  // 3 agosto — Studio Video, la seconda delle quattro voci.
  "Fra una clip e l'altra adesso puoi mettere una transizione: dissolvenza, passaggio dal nero o dal bianco, scorrimento. La vedi subito nell'anteprima, le due barre si accavallano sulla timeline, e il filmato si accorcia di conseguenza — due clip che si dissolvono vivono quel tempo insieme. Se le clip sono corte la durata si stringe da sola, e il numero scritto accanto al cursore è sempre quello vero, non quello chiesto",
  // 3 agosto — barcode artistico (motore consegnato il 2, interfaccia il 3).
  "I codici a barre adesso possono avere una forma: ventinove sagome già pronte, oppure il tuo logo — un SVG o un PNG — che diventa il profilo delle barre. Quello che il codice deve avere per essere letto non si tocca mai: larghezze, spazi, margini e cifra di controllo restano quelli dello standard, e la parte bassa delle barre resta sempre dritta. Ti consigliamo lo stesso di provarlo sul supporto su cui stamperai: la carta e il lettore non li possiamo provare noi",
  // 2 agosto — Studio Video, la pausa tolta da Marco.
  "Nello Studio Video l'animazione dei testi adesso esce anche nel file scaricato: prima l'ingresso e l'uscita si vedevano solo in anteprima, e il video finale mostrava il testo fermo. Era il difetto peggiore possibile — l'anteprima prometteva una cosa e il file ne consegnava un'altra",
  // 2 agosto — quattro voci della coda autonoma, chiuse dopo l'audit.
  "Descrivi un processo a parole e il diagramma di flusso nasce da solo: le caselle col loro testo, le frecce che le collegano, il «sì» e il «no» sulle biforcazioni. Quello che l'assistente sbaglia — una freccia che punta a una casella che non esiste — viene buttato e te lo diciamo, invece di lasciarti un diagramma con un passaggio in meno senza dirlo",
  "Per le immagini di testata c'è un pannello nuovo che mostra dove il sito le taglierà: una zona sicura disegnata sul foglio, un punto focale che non deve mai uscire dall'inquadratura, e un controllo che ti dice cosa resterebbe fuori o illeggibile. Ti dice e basta: non sposta e non ricolora niente da solo. E le guide non finiscono mai nel file che scarichi",
  "La stessa immagine di testata si guarda dentro quattro schermi — desktop panoramico, portatile, tablet e telefono — con scritto quanto se ne perde su ognuno. È una fotografia: il tuo progetto non viene toccato",
  "Un'immagine di testata si esporta in WebP o in uno ZIP che porta con sé il nome del file e il testo alternativo, proposti a partire da quello che hai scritto nel disegno. Sono proposte: le cambi o le cancelli. E se ci infili la stessa parola tre volte, te lo diciamo — una sequenza di parole chiave fa più danno che bene",
  "Un controllo in più prima di ogni pubblicazione: sulle pagine scritte a mano, un titolo o una descrizione fuori misura adesso ferma la consegna invece di restare un avviso che nessuno legge. È il difetto con cui la pagina «Immaginia o Canva?» era uscita con la descrizione troncata",
  // Release 2026.08.02-95
  "Le richieste che approviamo dai vostri ticket adesso si votano: un account un voto, e si puo' togliere. I voti ordinano la lista e dicono cosa vi interessa di piu', ma non fanno partire il lavoro da soli — nessuna soglia promuove niente in automatico. Quando una richiesta arriva, chi l'aveva votata viene avvisato",
  // Release 2026.08.02-94 — non si vede da fuori: e' una rete sotto gli
  // aggiornamenti futuri di Next e webpack.
  "Un controllo in più prima di ogni aggiornamento: gli avvisi che il sistema di costruzione già produce sono ora messi per iscritto uno per uno, e se dopo un aggiornamento ne comparisse uno nuovo la consegna si ferma invece di passare inosservata",
  // Release 2026.08.02-93
  "C'e' una pagina «I tuoi traguardi» che raccoglie tutto quello che hai raggiunto in ordine di tempo, con gli attestati verificabili. Le date dicono quando il traguardo e' stato registrato, non quando l'hai raggiunto: la registrazione e' iniziata il 30 luglio, e scrivere una data che non abbiamo sarebbe stato peggio",
  // Release 2026.08.01-92
  "Le pagine del sito mostrano ora il percorso in cima (Home / Modelli / …), e lo dichiarano anche a Google: prima quel percorso c'era su 2 pagine su 37, e Search Console lo faceva notare. Dove non ha senso averlo — l'editor a schermo intero e il modulo di iscrizione — non c'e', ed e' una scelta scritta",
  // Release 2026.08.01-91 — la strada lato server era stata ritirata dal
  // fornitore; quella del browser usa un altro endpoint e non e' mai stata rotta.
  "L'assistente AI può di nuovo allegare immagini ai progetti che crea: il servizio che le conserva aveva dismesso il collegamento che usavamo, ed è stato portato a quello nuovo. I caricamenti dal sito non sono mai stati toccati",
  // Release 2026.08.01-90 — la 89 era uscita senza mordere: la struttura c'era,
  // l'informazione no. Trovato riproducendo l'errore vero, non rileggendo.
  "La spiegazione degli errori di caricamento adesso arriva davvero: la correzione di poche ore prima cercava il motivo nel posto sbagliato e continuava a mostrare un messaggio tecnico senza senso",
  // Release 2026.08.01-89 — trovata da Marco usando l'MCP per davvero: la
  // funzione era «verde», ma nessuno l'aveva mai vista fallire da fuori.
  "Quando crei un progetto con delle immagini tramite l'assistente AI e il caricamento non riesce, adesso ti diciamo perché invece di un generico «non riuscito» — e se un'immagine non sale, il progetto non viene creato a metà",
  // Release 2026.08.01-88 — non si vede da fuori, e si scrive lo stesso: la
  // roadmap dice anche quando la risposta è «non cambiare niente».
  "Abbiamo messo alla prova l'algoritmo che decide cosa vedi nella galleria, con una simulazione che si può rifare identica. Il risultato è che per ora non va cambiato: prima serve una misura che nessuno ha ancora fatto, e cambiarlo a occhio sarebbe peggio che lasciarlo com'è",
  // Release 2026.08.01-87
  "L'assistente AI può proporre di limitare un account che abusa del sito, di cambiargli il ruolo o di mandargli un avviso: le proposte compaiono nel pannello e non succede niente finché non le confermi tu. Non può applicarle da solo, e la stessa mail non parte mai due volte",
  // Release 2026.08.01-86
  "Se il tuo account è stato limitato, adesso te lo diciamo: prima, provando a pubblicare o a commentare, leggevi «non è stato possibile» — cioè il messaggio di un guasto, e riprovavi. Adesso sai cos'è successo e dove scrivere se pensi che sia un errore",
  // Release 2026.07.31-85
  "Dal pannello si può limitare davvero un account che sta abusando del sito: non pubblica e non commenta più, e c'è anche la sospensione a tempo che scade da sola. Ogni azione si annulla con un clic e resta scritto chi l'ha presa e perché",
  // Release 2026.07.31-84
  "L'assistente AI adesso sa mettere nei progetti i codici QR e i grafici a torta e a linea. Il QR è fatto di rettangoli veri, non è un'immagine: lo ricolori con un clic e lo stampi grande senza sgranare — e se i colori scelti lo renderebbero illeggibile da un telefono, non viene disegnato e ti viene detto perché",
  // Release 2026.07.31-83
  "Un assistente AI può leggere le richieste di assistenza e preparare una risposta, ma non mandarla: compare come bozza nel pannello e parte solo quando una persona la conferma",
  // Release 2026.07.31-82
  "L'assistente AI adesso sa mettere nei progetti anche icone, adesivi, cornici porta-foto e grafici a barre — le icone come disegni veri, che puoi ricolorare e ingrandire senza sgranare",
  // Release 2026.07.31-81
  "L'assistente AI adesso mette nei progetti i pulsanti veri di Immaginia, le tabelle con intestazione, e sa creare caroselli e presentazioni su più pagine",
  // Release 2026.07.31-80
  "Un assistente AI collegato a Immaginia crea un progetto già pieno in un colpo solo — sfondo, foto, logo, titoli, forme, colori e posizioni — invece di lasciarti un foglio vuoto e delle modifiche in attesa",
  // Release 2026.07.31-79
  "Un assistente AI collegato a Immaginia adesso può creare progetti e modelli da solo, con un permesso che tu gli dai e che puoi ritirare quando vuoi — prima poteva solo guardare e proporre modifiche",
  // Release 2026.07.31-78
  "Nella bacheca puoi correggere il testo di una riga da spuntare: premi la matitina, scrivi e vai. Prima si poteva solo spuntarla o cancellarla, e chi sbagliava una parola doveva rifarla perdendo la spunta",
  // Release 2026.07.31-77 — non si vede da fuori, e si scrive lo stesso: la
  // roadmap dice anche quello che NON siamo riusciti a chiudere.
  "Uno dei nostri controlli automatici falliva ogni tanto senza dire perché. Non siamo riusciti a farlo fallire di nuovo per capirlo: invece di indovinare una correzione, l'abbiamo reso capace di raccontare cosa ha visto",
  // Release 2026.07.31-76
  "Fra i formati c'è «Hero e banner web»: l'immagine di testata di un articolo, l'anteprima che compare quando incolli il link, e i due banner per Shopify — quello largo del computer e quello verticale del telefono",
  // Release 2026.07.31-75 — non si vede da fuori, ma decide quanto in fretta
  // si apre l'editor per chiunque abbia una connessione lenta.
  "Adesso c'è un tetto automatico su quanto pesa aprire l'editor, e guarda tutto: prima ne controllava un quarto, e la parte più grossa poteva crescere senza che nessuno se ne accorgesse",
  // Release 2026.07.31-74
  "Il verso con cui tiri il rettangolo di selezione decide che cosa prende: trascinando verso destra prendi solo gli elementi che stanno tutti dentro, verso sinistra anche quelli che il rettangolo sfiora appena — e il rettangolo cambia aspetto per dirti quale delle due sta facendo. È la convenzione di AutoCAD",
  // Release 2026.07.31-73 — nessuna funzione nuova: i documenti riallineati ai
  // fatti. Si scrive qui lo stesso, perché chi legge questa pagina ha il diritto
  // di sapere che l'elenco qui sotto era rimasto indietro, e da quando.
  "Questa pagina prometteva ancora, dopo nove versioni, una cosa già fatta: la casella «per il tuo brand» accanto ai modelli, che si ricorda dal 30 luglio. Adesso l'elenco dei lavori in corso vive in un posto solo, e un controllo automatico impedisce che torni a raccontare il passato",
  // Release 2026.07.31-72
  "Le foto che carichi vengono alleggerite prima di partire: da circa 12 MB a 800 kB, e in un volantino non si vede la differenza \u2014 il caricamento \u00e8 anche molto pi\u00f9 veloce",
  "Nelle impostazioni trovi quanto spazio stai usando: 500 MB con il piano gratuito, 25 GB con il Pro e 100 GB con l'Ultra (che pu\u00f2 anche spegnere l'alleggerimento e caricare gli originali)",
  // Release 2026.07.31-71
  "Il riquadro «Flusso di revisione» si vede solo se lavori con qualcuno: chi lavora da solo trova la pagina delle bacheche pulita, e la funzione ricompare da sola quando invita qualcuno",
  // Release 2026.07.31-70
  "Alle schede della bacheca si allegano file, e da un'immagine allegata scegli la copertina",
  "Un progetto si collega a una scheda che hai gi\u00e0 scritto, senza rifarla da capo",
  "Corretto: il nome della bacheca adesso si cambia cliccando il titolo \u2014 prima non c'era modo",
  "Corretto: sui fondi scuri «Condividi» e «Tutte le bacheche» non si vedevano",
  // Release 2026.07.30-69
  "Prima di attivare qualunque misurazione ti chiediamo il permesso, con «Accetta» e «Rifiuta» che hanno lo stesso peso \u2014 e se rifiuti non te lo richiediamo pi\u00f9",
  "C'\u00e8 una pagina per i beta tester che spiega esattamente cosa vuol dire «segnalazione accettata»: due valgono 3 mesi di Pro, cinque ne valgono 12",
  // Release 2026.07.30-68
  "I mesi di Pro guadagnati portando amici o mandando segnalazioni accettate si applicano da soli alla cassa, gi\u00e0 scontati",
  // ⚠️ QUESTO E' UN DIARIO DI RILASCI, quindi la riga non si cancella: si
  // coniuga al passato e si dice quando è finita. Cancellarla farebbe mentire
  // la storia; lasciarla al presente faceva promettere al pubblico una
  // promozione chiusa l'8 agosto — ed è rimasta viva su una pagina indicizzata
  // per due giorni dopo che il checkout aveva smesso di applicarla.
  "Chi entrava con un codice invito pagava un euro il primo mese \u2014 promozione chiusa l'8 agosto 2026: oggi chi usa un codice invito paga il prezzo di listino",
  "La finestra «Passa a Pro» dice quanto costa invece di elencare solo cosa ottieni, e sulla pagina dei prezzi il numero di posti rimasti \u00e8 quello vero",
  "C'\u00e8 una pagina «Immaginia o Canva?» col confronto onesto \u2014 comprese le tre cose che Canva fa meglio di noi",
  // Release 2026.07.30-67
  "C'\u00e8 finalmente una pagina che dice quanto costa Immaginia: 7,90 \u20ac al mese o 79 \u20ac all'anno, con 5,90 \u20ac per i primi 500 che si abbonano \u2014 e chi entra a quel prezzo lo tiene per sempre",
  "Il codice invito non si perde pi\u00f9: se arrivi da un link con un codice resta in attesa fino a quando ti iscrivi e ti abboni, anche se ci metti giorni",
  "Le segnalazioni accettate contano davvero: due valgono 3 mesi di Pro, cinque ne valgono 12",
  // Release 2026.07.30-66
  "Le scadenze delle schede si scaricano come file di calendario: lo apri con Google Calendar, Apple Calendar o Outlook \u2014 le schede gi\u00e0 fatte non entrano",
  "La bacheca si filtra per testo, etichetta, persona, «in scadenza» o «nascondi fatte»: le colonne restano tutte al loro posto e c'\u00e8 sempre scritto quante schede stai nascondendo",
  "Nel flusso di revisione c'\u00e8 «Pubblicato» dopo «Approvato»: approvato vuol dire che il lavoro va bene, pubblicato che \u00e8 uscito davvero",
  // ⚠️ Due correzioni sulla stessa riga (9/8): il tetto non è annuale — nel
  // codice è sul totale di sempre, e «l'anno» prometteva il doppio — e lo
  // sconto a chi usa il codice non esiste più dall'8 agosto.
  "C'\u00e8 la pagina Premi: un tuo codice invito e un mese di Pro gratis per ogni amico che si abbona, fino a dodici in tutto. Chi ci segnala problemi veri guadagna 3 mesi con 2 segnalazioni accolte, 12 con 5",
  // Release 2026.07.30-65
  "Su una scheda della bacheca scegli chi se ne occupa: i cerchietti con le iniziali si vedono anche dall'esterno, senza aprirla",
  "Il pulsante «Avvisa per email» manda a chi \u00e8 assegnato una mail con la bacheca, la scadenza e il link per aprire \u2014 e se premi due volte non parte due volte",
  "Nell'elenco delle bacheche vengono prima le tue: il «Flusso di revisione» \u00e8 sceso in fondo, prima era il riquadro pi\u00f9 vistoso della pagina e ci si finiva dentro per sbaglio",
  // Release 2026.07.30-64
  "Le schede delle bacheche si aprono: dentro ci metti una descrizione, le etichette colorate, una scadenza, le cose da spuntare con la barra di avanzamento e i commenti di chi ci lavora \u2014 e si salva da solo a ogni gesto, senza nessun «salva» da premere",
  "Sulla scheda, senza aprirla, vedi le etichette, la scadenza colorata in base a quanto manca, a che punto sono le cose da spuntare e quanti commenti ci sono",
  "La bacheca ha uno sfondo che scegli tu e ogni scheda pu\u00f2 avere il suo colore: due bacheche diverse si riconoscono al volo",
  // Release 2026.07.30-63
  "Le presentazioni che scrive l'AI nascono coi colori e i caratteri del tuo Brand Kit: accanto al testo c'\u00e8 una casella «per il tuo brand», e si ricorda. Fondo e colore del testo restano quelli scelti dal modello, cos\u00ec le diapositive restano leggibili",
  "Nello Studio Video ogni clip ha la sua velocit\u00e0, dal rallentatore a quattro volte pi\u00f9 veloce: la barra sulla timeline si accorcia o si allunga di conseguenza, l'audio segue senza diventare stridulo, e sulla clip resta scritto «2\u00d7» cos\u00ec lo vedi senza selezionarla",
  "Corretto: i filmati registrati con uno screen recorder entravano nel montaggio con una durata sbagliata e non si potevano tagliare",
  // Release 2026.07.30-62
  "Una bacheca si condivide: aggiungi qualcuno con la sua email e scegli se pu\u00f2 modificare o solo guardare \u2014 comodo per far vedere l'avanzamento a un cliente senza che sposti le schede. Il lavoro nello stesso momento in due non c'\u00e8 ancora, e il pannello lo dice invece di lasciartelo scoprire",
  "I tuoi traguardi verificabili compaiono sul tuo profilo pubblico: chi arriva dal link di un attestato vede anche gli altri, e ognuno porta alla sua pagina di verifica",
  // Release 2026.07.30-61
  "Nelle bacheche le schede si aggiungono scegliendo un progetto da un elenco, con la ricerca e coi progetti gia' presenti spenti \u2014 cosi' la scheda mostra l'anteprima del disegno invece di un titolo scritto a mano",
  "Le colonne si spostano trascinandole e si rinominano cliccando sul titolo, e una scheda si lascia cadere anche in mezzo a due altre",
  // Release 2026.07.30-60
  "Le bacheche adesso le crei tu: gli dai un nome e ci metti dentro solo i progetti che stai seguendo, con le colonne che servono a te. Le schede si trascinano da una colonna all'altra e mostrano l'anteprima del progetto, non il solo titolo \u2014 prima c'era una bacheca sola con dentro TUTTI i progetti, e con quaranta bozze la prima colonna era un muro",
  "Il flusso di revisione \u2014 bozza, lavorazione, revisione, approvato \u2014 resta dov'era: lo trovi come prima voce nell'elenco delle bacheche",
  // Release 2026.07.30-59
  "Se l'addebito del tuo abbonamento non riesce te lo diciamo subito, per email e dentro l'app: hai tre giorni per sistemare la carta, e intanto i tuoi progetti restano aperti, modificabili e scaricabili \u2014 si fermano solo le funzioni Pro",
  // Release 2026.07.30-58
  "Quando mandi il link di un tuo attestato — su LinkedIn, in chat, in una storia — compare un'immagine col traguardo, il tuo @nome e i tuoi XP, invece di un rettangolo vuoto. Un link ricopiato male non da' una pagina d'errore: mostra un'immagine che dice che quella firma non corrisponde",
  "Corretto: nella scheda «Riprendi da dove avevi lasciato» la data dell'ultima modifica faceva ridisegnare la Dashboard quando il sito e' carico — cioe' proprio nei momenti in cui si nota di piu'",
  // Release 2026.07.30-57
  "Accanto ai template c'e' una casella «per il tuo brand»: accendila e il modello si apre gia' coi tuoi colori e i tuoi caratteri. Il colore piu' usato del template prende il primo colore del tuo brand, cosi' la gerarchia resta quella che il grafico aveva pensato — e se un modello e' fatto di sole foto te lo diciamo, invece di lasciarti pensare che l'interruttore sia rotto",
  "Il blog si aggiorna davvero: gli articoli nuovi compaiono nell'elenco, hanno la loro pagina e finiscono nella mappa del sito, quindi i motori di ricerca li trovano",
  "Corretto: nella Dashboard la data «modificato 2 ore fa» faceva ridisegnare la pagina appena si apriva. Un lampo breve, ma c'era",
  // Release 2026.07.30-56
  "Puoi avere piu' di un Brand Kit, uno per ogni marchio su cui lavori: scegli quale e' attivo e i suoi colori sono quelli che trovi nel selettore dell'editor. Con un brand solo la pagina resta identica a prima",
  "La foto del profilo non sta piu' dentro il database ma nello spazio dei file: il tuo profilo, la galleria e la comunita' si aprono piu' leggeri. La tua foto attuale continua a funzionare e si aggiorna da sola la prima volta che la cambi",
  "I controlli automatici girano in parallelo invece che in fila: una correzione arriva online in circa meta' del tempo",
  // Release 2026.07.30-55 — i primi tre della coda autonoma
  "Il Controllo qualita' adesso CORREGGE, non solo avvisa: rimette nel foglio gli elementi che ne uscivano e riporta le immagini ingrandite alla loro misura vera. Ctrl+K → «Correggi i problemi del foglio», e un solo annulla riporta tutto indietro",
  "Nei Livelli Magici puoi indicare TU l'oggetto da staccare: serve per le foto dove non c'e' un soggetto evidente — un paesaggio, il mare — dove prima la risposta era «non ho trovato niente». Lo sfondo dietro viene ricostruito",
  "Le animazioni si scaricano anche in GIF, non solo in video: e' il formato che si incolla dappertutto",
  "Il Controllo qualita' dice anche cosa NON corregge da solo: un testo troppo piccolo o poco leggibile resta una scelta tua, perche' ingrandirlo o cambiargli colore cambierebbe il tuo disegno",
  // Release 2026.07.29-54 — sicurezza. Si scrive qui perché tocca chi carica
  // file, e chi carica file ha diritto di sapere cosa è cambiato.
  "I file che carichi vengono ora serviti con restrizioni molto piu' strette: restano immagini e non possono comportarsi come pagine",
  "Il caricamento non accetta piu' i file SVG. Non perdi niente: per usarne uno lo apri dall'editor con «Importa», che lo legge direttamente dal tuo computer",
  // Release 2026.07.29-53
  "C'e' un blog: guide pratiche su grafica, social e immagini. Il primo articolo raccoglie le misure giuste per ogni social nel 2026 — post, storie, copertine e foto profilo — e lo trovi in fondo alla home, sotto «Azienda»",
  "Corretto: il blog era online e non lo collegava nessuna pagina del sito. Si poteva raggiungere solo scrivendo l'indirizzo a mano",
  "Le misure scritte nel blog vengono confrontate in automatico con quelle che il prodotto usa davvero: se una cambia e la pagina resta indietro lo scopriamo noi, non tu a pubblicazione fatta",
  // Non e' una funzione per chi crea, ma si vede da fuori: e' il pannello del
  // proprietario. Sta qui perche' e' una richiesta esplicita di Marco.
  "Nel pannello di controllo, accanto alla data d'iscrizione c'e' l'ultimo accesso di ogni persona: «Iscritto il» da solo dice quanti si sono registrati, le due colonne insieme dicono quanti restano",
  // Release 2026.07.29-52
  "Corretto: la voce «Cestino» nel menu non faceva niente — portava alla pagina su cui eri gia. Adesso apre davvero il cestino",
  "Corretto: su computer il simbolo di Immaginia compariva due volte in alto a sinistra",
  // Release 2026.07.29-51
  "Premendo «Post social» adesso scegli DOVE pubblichi — Instagram, TikTok, YouTube, Facebook, WhatsApp, Pinterest, X, LinkedIn — e poi la forma: quadrato, verticale o storia. Prima creava sempre un quadrato senza chiedere niente",
  "Ogni formato mostra la sua proporzione disegnata, non un’icona uguale per tutti: si riconosce «verticale» senza sapere cosa voglia dire 1080×1920",
  // Release 2026.07.29-50
  "Le schede in alto all’elenco dei progetti — Tutti, Recenti, Preferiti, Condivisi, Pubblicati — adesso filtrano davvero: prima si accendevano e l’elenco restava lo stesso",
  "I tuoi progetti si raggruppano da soli in Recenti, Condivisi con te e Pubblicati: non serve piu’ scegliere un filtro per ritrovare qualcosa",
  "Se una scheda non ha niente da mostrare adesso te lo dice, invece di lasciare una pagina bianca che sembra aver perso i tuoi lavori",
  // Release 2026.07.29-49 — nessuna funzione nuova: questa pagina è stata
  // riallineata ai fatti. Sei riquadri di «Nuovi requisiti registrati»
  // promettevano come futuro cose consegnate fra il 27 e il 29 luglio.
  "Questa pagina è stata riallineata: sei cose che qui sotto erano promesse come «in arrivo» erano già disponibili da giorni — il limite di 16 MB sulle foto, il messaggio quando un caricamento non riesce, le tre correzioni del telefono, lo sfondo ricostruito senza fantasmi, Ctrl+K e le campagne. Sono state spostate qui, dove stanno le cose che puoi usare adesso",
  // Release 2026.07.29-48
  "Le anteprime tornano dappertutto: nei livelli, nelle miniature delle pagine e — per la prima volta — accanto a ogni effetto, con la tua foto già applicata",
  "«Adatta il riquadro» funziona anche sulle foto caricate tempo fa, e il tuo disegno resta esattamente dov'era",
  // Release 2026.07.29-48
  "L'editor si apre molto prima: gli strumenti compaiono subito e il foglio si riempie un attimo dopo, invece di far aspettare davanti al vuoto",
  "Le foto tornano a caricarsi, e ora restano sul nostro spazio: niente più immagini che non compaiono senza spiegazione",
  "Dopo «Rimuovi sfondo» un pulsante stringe il riquadro sul soggetto — il tuo disegno non si sposta di un pixel",
  "Scegliendo il formato, i social sono separati: Instagram, Facebook, TikTok, LinkedIn, YouTube, X, Pinterest, WhatsApp, ognuno con le sue misure",
  "«Specchia» si apre davvero: il menu c'era ma restava nascosto sotto il foglio",
  "La rotazione non è più coperta dalla barra dei comandi",
  "Da telefono il browser non ti propone più di tradurre una pagina che è già nella tua lingua",
  // Release 2026.07.29-48
  "Ctrl+K apre l'elenco dei comandi e li ESEGUE: scrivi tre lettere, premi Invio, fatto — senza cercare il pulsante nei pannelli",
  "Campagne: lo stesso disegno esce in quattro misure insieme (post quadrato, storia verticale, copertina, A4), e il tuo progetto torna esattamente com'era",
  "Le foto dal telefono si caricano: il limite passa da 4 a 16 MB, e se qualcosa va storto ora te lo dice invece di non fare niente",
  // Release 2026.07.29-45
  "Da telefono i livelli si riordinano col dito: si trascinano dalla maniglia a puntini, e l'elenco resta scorrevole come prima",
  "«Specchia» ora c'è anche per i testi, non solo per foto e forme: serve per riflessi e scritte rovesciate",
  "L'editor si apre più leggero: il codice che produce i file da scaricare (PNG, PDF, PowerPoint…) arriva solo quando serve, non a ogni apertura",
  "Il menu «Scarica» prepara il necessario mentre scegli il formato: il primo clic non aspetta",
  // Release 2026.07.28-44
  "Corretto: un'immagine che non riusciva a caricarsi poteva sparire dal progetto al salvataggio successivo. Adesso un salvataggio che porta via un'immagine non si fa: il programma si ferma e chiede di ricaricare",
  "Le immagini archiviate puntavano a un indirizzo che il browser non poteva aprire: corretto, e i progetti già colpiti sono stati riparati",
  "Se in un progetto è rimasto un buco dove c'era una foto, ora il file si ritrova e si rimette",
  // Release 2026.07.28-42
  "Il Controllo qualità apre il disegno invece di leggerne solo i dati: testo troppo piccolo per quel foglio, testo poco staccato dallo sfondo, immagini ingrandite oltre i loro pixel, elementi fuori dal foglio",
  "«Brand applicato» diventa un controllo vero se hai un Brand Kit: basta che un tuo colore compaia nel disegno",
  "Un progetto che non hai ancora riaperto non viene dato per buono: resta «Non verificato» finché non lo si guarda",
  // Release 2026.07.28-41
  "«I tuoi numeri»: quante volte i tuoi lavori pubblicati compaiono in galleria, quante vengono aperti, riusati e messi fra i preferiti — su 7 o 30 giorni",
  "Compare anche quello che non ha funzionato: i lavori che nessuno ha aperto hanno un riquadro dedicato, sopra l'elenco",
  "Se i numeri non sono disponibili la pagina lo dice, invece di mostrare una fila di zeri che si leggerebbe come «nessuno ti guarda»",
  // Release 2026.07.28-40
  "Brand Kit: logo, colori, caratteri e contatti in un posto solo — per smettere di ricercare «che rosso avevo usato?» a ogni volantino",
  "I colori del kit compaiono nel selettore dell'editor, sopra quelli del progetto: aprendo il selettore, «che cosa dovrei usare» viene prima di «che cosa ho usato»",
  "La voce «Brand Kit» nel menu non è più spenta con «Presto»: adesso porta a una pagina vera",
  // Release 2026.07.28-39
  "Corretto: il messaggio d'errore dell'accesso aveva un contrasto sotto la norma (4,32 contro 4,5) in tutte e cinque le schermate di autenticazione — ed è il testo che si legge proprio quando si è bloccati fuori",
  "Lo stesso messaggio viene ora annunciato dai lettori di schermo: prima compariva dopo l'invio e non veniva letto",
  "Il nostro controllo di accessibilità diceva di verificare una pagina che in realtà non guardava mai: ora se una pagina rimanda altrove lo dichiara, invece di dare per buono ciò che non ha visto",
  // Release 2026.07.28-38
  "Corretto: bastava UN template senza anteprima perché l'intera sezione «Template» sparisse dalla schermata iniziale — nessun errore, solo una riga che non c'era. L'anteprima si genera al salvataggio, quindi capitava con ogni template appena pubblicato",
  "Corretto: le anteprime dei template venivano tagliate ai fianchi — un post quadrato e una presentazione orizzontale prendevano la forma di una storia verticale. Ora ogni formato si vede intero",
  "La sezione «Template» non si chiama più come il pulsante «Parti da un template» che le sta sopra: due cose diverse non portano più lo stesso nome",
  // Release 2026.07.27-37
  "Corretto: il marchio compariva due volte in alto a sinistra. Ora la barra in alto attraversa tutta la larghezza e il logo e' uno solo",
  "Ogni formato ha il suo colore — rosa per il post social, viola per la storia, arancione per la presentazione — invece di sette icone grigie uguali: si riconoscono senza leggerle",
  "I progetti stanno su cinque colonne, e il menu laterale mostra tutte le sezioni con le parole accanto alle icone",
  "Corretto: le anteprime dei progetti orizzontali venivano tagliate — un post con «-50%» mostrava «50%». Adesso i verticali riempiono la scheda e gli altri si vedono interi",
  "Corretto: con cinque colonne il pulsante «•••» delle schede finiva fuori dal riquadro e non si poteva premere",
  // Release 2026.07.27-36
  "La schermata iniziale ha una vera barra in alto: logo, ricerca larga con Ctrl+K, «Crea», notifiche e aiuto. Prima su computer non c'era nemmeno il logo, e i comandi stavano sparsi dentro la pagina",
  "La barra laterale si apre con le parole accanto alle icone, e resta aperta: non serve piu' ricordarsi cosa fa ogni simbolo",
  "La pagina usa tutto lo schermo fino a 1440px: su un monitor largo era una colonna stretta sospesa al centro",
  "I progetti stanno su quattro colonne con anteprime piu' grandi, e i template su sei per riga invece di quattro enormi",
  "«Da completare» e' diventato tre schede leggibili invece di una striscia gialla che si imparava a saltare con gli occhi",
  "Nuovo «Controllo qualita'»: un punteggio calcolato su cose vere — anteprime, nomi, formati, versione verticale dei pubblicati. Le voci che non possiamo ancora misurare lo DICONO, invece di mostrare una spunta verde che non abbiamo guadagnato",
  // Release 2026.07.27-35
  "Penna e curve di Bezier: disegni una forma tua punto per punto, un clic fa un angolo e un clic trascinato fa una curva",
  "Mockup di prodotto: il disegno finisce su maglietta, confezione, schermo, borsa o quadro, con i prodotti disegnati in vettoriale",
  "Animazioni: entrata, uscita e movimento continuo per ogni elemento, con anteprima sul foglio e filmato scaricabile in MP4 o WebM",
  "Corretto: sui progetti con piu' pagine i pulsanti al passaggio del mouse non si potevano premere, perche' l\u2019anteprima delle pagine prendeva il clic al posto loro",
  // Release 2026.07.27-34
  "Timbro clone: i tasti [ e ] cambiano la misura senza staccarsi dal disegno, con un passo che cresce insieme al pennello",
  "Timbro clone: la gomma toglie il ritocco appena fatto e lascia la foto originale intatta",
  "Timbro clone: con una penna grafica l\u2019intensita' segue la pressione della mano, con il mouse non cambia nulla",
  // Release 2026.07.27-33
  "Passando il mouse su un progetto compaiono le azioni piu' usate — Modifica, Ridimensiona, Duplica, Condividi — invece del solo pulsante «•••»: duplicare o pubblicare non costa piu' due clic e la lettura di un menu",
  "«Ridimensiona» apre direttamente il pannello del formato, senza cercarlo dentro l'editor",
  "«Condividi» copia il link se il progetto e' gia' pubblico e lo pubblica se non lo e': l'etichetta cambia insieme all'azione, cosi' non pubblichi niente senza volerlo",
  "Le schede dicono anche «Bozza», non solo «Pubblico» e «Template»: lo stato del lavoro si vede sempre",
  "«Crea» e' sempre nella barra laterale: da Bacheca, Reputazione o Studio Video non serve piu' tornare indietro per cominciare un progetto nuovo",
  "Corretto: il pulsante «•••» si annunciava come «menu» in inglese a chi usa un lettore di schermo, in tutte e trentadue le lingue",
  // Release 2026.07.27-32
  "Corretto: «Da completare» non ti avrebbe mai segnalato un progetto ancora chiamato «Progetto senza titolo», perche' la regola cercava un nome diverso da quello che l\u2019editor usa davvero",
  "Ricolorazione, statistiche e blocchi hanno adesso una prova automatica che verifica non che esistano, ma che facciano davvero qualcosa",
  // Release 2026.07.27-31
  "Una sezione «Da completare» che dice cosa manca davvero: pubblicati senza versione verticale, progetti ancora chiamati «Senza titolo», bozze ferme da due settimane. Ogni riga ha il suo «Mostrameli»",
  "Se non c\u2019e\u2019 niente da completare, la sezione non compare affatto",
  // Release 2026.07.27-30
  "I filtri della Dashboard stanno in due menu — Filtra e Ordina — invece che in dieci controlli in fila. Il pulsante dice sempre quanti filtri sono attivi e quali",
  "Anteprime dei progetti piu\u2019 grandi: riconosci il lavoro guardandolo, invece di dover leggere il titolo",
  "La barra laterale si apre con le parole accanto alle icone, e la tua scelta resta",
  "La barra dei comandi resta in alto mentre scorri",
  // Release 2026.07.27-29
  "Blocchi di contenuto: intestazione, invito all\u2019azione, citazione, pi\u00e8 di pagina. Pezzi mezzi disegnati da lasciar cadere nel foglio",
  "\u00abI miei blocchi\u00bb: salvi la tua intestazione col logo e la ritrovi in ogni progetto. Restano su questo computer, e il pannello te lo dice",
  // Release 2026.07.27-28
  "Maschere pronte: undici sagome — cerchio, cuore, anello, croce, arco, stella e altre — da applicare a un livello con un clic, senza doverti disegnare la forma",
  "Ricolora tutto il disegno in un clic: scegli una tavolozza e l’intero documento la segue. Puoi anche cambiare un colore solo, ovunque compaia",
  "Numeri e statistiche: anello di percentuale, barra e «sette su dieci». Un grafico confronta, una statistica dichiara",
  "Progetti e pagine piu' leggeri: le letture del database portano via solo le colonne che servono davvero",
  // Release 2026.07.27-26
  "La schermata iniziale adesso ti propone di riprendere l'ultimo progetto, con l'anteprima e un pulsante solo: prima ti chiedeva «che cosa vuoi creare oggi?» e ti lasciava scegliere una misura in pixel per scoprirlo",
  "Tre percorsi chiari per cominciare — con l'AI, da un template, da un foglio vuoto — messi PRIMA dei formati. I formati rapidi ci sono ancora, sotto",
  "I template sono saliti sopra Immaginia Quest: prima arrivavano dopo un blocco alto mezza pagina, cioe' quando avevi smesso di cercarli",
  "Immaginia Quest e' diventata una scheda: livello, XP e «vedi missioni». Sfide, attestati e Sala dei Trofei sono tutti ancora li', dietro un clic — non e' stato tolto niente",
  "La barra di ricerca e' uscita dal blocco di creazione, dov'era ambigua: sembrava servire a creare e invece cercava",
  // Release 2026.07.27-25
  "Collage, diagrammi e sottotitoli hanno una pagina tutta loro, e il pulsante apre l'editor con lo strumento GIA' APERTO. Prima il collage era dentro il pannello «Cornici»: c'era, ma bisognava sapere dove guardare",
  "Si prova senza registrarsi: quel pulsante porta alla demo, non alla pagina di iscrizione",
  "Il montaggio video adesso si trova nei motori di ricerca: era l'unica parte del sito senza titolo ne' descrizione, e nemmeno dichiarata nella mappa del sito. Chi lo cercava non lo trovava",
  "Le pagine degli strumenti dicono in chiaro anche quello che NON fanno, prima che tu ci perda tempo",
  // Release 2026.07.26-24
  "Le immagini che incolli, i ritocchi del timbro e le grafiche create in blocco non vengono piu' salvate dentro il progetto: vanno in archivio e nel progetto resta il collegamento. I progetti pesanti si aprono e si salvano molto piu' in fretta",
  "La stessa foto usata in duecento grafiche create in blocco adesso viene salvata una volta sola",
  "Le pagine pubbliche non interrogano piu' il database a ogni visita: si aprono prima. In cambio un titolo appena cambiato compare nelle anteprime dei link fino a cinque minuti dopo",
  // Release 2026.07.26-23
  "Corretto: il timbro clone non dipingeva. Si sceglieva il punto, si trascinava, e non compariva niente. Ora funziona, ed e' verificato da una prova automatica che guarda i pixel invece di fidarsi",
  "Corretto: dalla seconda pennellata in poi il timbro smetteva di rispondere, perche' il clic finiva sul livello di ritocco invece che sulla foto",
  // Release 2026.07.26-22
  "Corretto: il tondo del pennello del timbro non compariva finche' non sceglievi il punto da cui copiare. Ora si vede sempre, della misura che hai impostato",
  "Corretto: su una foto con un filtro, il timbro copiava i pixel dell’immagine originale invece di quelli che vedi, e la toppa veniva di un altro colore",
  "Cambiando la dimensione del pennello il tondo si aggiorna subito, senza bisogno di muovere il mouse",
  // Release 2026.07.26-21
  "Il timbro clone non modifica piu' la tua foto: le pennellate vanno su un livello separato che puoi nascondere, schiarire o buttare via quando vuoi. Sotto, la foto e' rimasta intatta",
  "Mentre timbri vedi due cerchi della stessa misura: quello verde sull’area che stai prendendo, quello viola dove va a finire — con dentro i pixel veri, in tempo reale",
  "Il movimento del timbro e' molto piu' fluido: il disegno lo fa la scheda grafica sull’area del pennello, invece di ricopiare tutta la fotografia a ogni spostamento del dito",
  "Corretto: alzando il dito si perdeva il punto da cui stavi copiando, e dalla seconda pennellata il timbro prendeva da un posto sbagliato",
  "Il livello di ritocco segue la sua foto: se la sposti, la ruoti o la ridimensioni, resta al suo posto sopra",
  // Release 2026.07.26-20
  "Corretto: il timbro clone era inutilizzabile, perche' toccando l’immagine la trascinavi invece di dipingerci sopra. Ora, finche' il timbro o la bacchetta sono aperti, il foglio sta fermo e il puntatore diventa un mirino",
  "Maschere sui livelli: nascondi una parte senza cancellarla. E' come coprire una foto con un cartoncino invece di ritagliarla — il cartoncino si sposta, si allarga, si toglie, e sotto la foto e' rimasta intera",
  "Puoi usare come maschera una forma che hai gia’ disegnato, e rovesciarla per nascondere il dentro invece del fuori: serve per togliere una macchia o bucare uno sfondo",
  "Creazione in blocco da un foglio di calcolo: scrivi i segnaposto nel disegno, carichi un CSV, e ogni riga diventa una grafica — come pagine del progetto, o come uno zip di immagini da mandare in stampa",
  "Il lettore del CSV regge il punto e virgola (e’ cosi’ che esporta Excel in italiano), le virgolette, gli a capo dentro una cella e i file salvati con il segno invisibile all’inizio",
  // Release 2026.07.26-19
  "Timbro clone: scegli un punto da cui prendere e dipingi altrove. Serve a togliere un lampione da una foto, allungare un muro, coprire una data su un manifesto. Tutto il tratto è un solo annulla",
  "Cornici porta-foto vere: disegni un contenitore vuoto della misura che vuoi e ci metti dentro una foto, che si adatta da sola. Doppio clic e la sposti dentro la cornice col mouse, senza muovere il contenitore",
  "Ridimensionando una cornice la foto viene tagliata, non tirata — come in Photoshop e InDesign. E non può mai lasciare un angolo scoperto",
  "Dove hai messo la foto dentro la cornice adesso si salva col progetto: prima, riaprendo, ogni foto tornava centrata",
  "Corretto: la bacchetta magica non aveva alcun pulsante che la aprisse. C’era e non si poteva usare. Ora bacchetta e timbro stanno nella barra dell’immagine, accanto alla gomma magica",
  "Corretto: i pannelli della bacchetta e del timbro erano gli unici due, su ventiquattro, scritti soltanto in italiano. Ora sono tradotti come tutto il resto",
  // Release 2026.07.26-18
  "Bacchetta magica: clicchi una zona dell’immagine e prendi tutto quello che le somiglia — il cielo, il fondo bianco di un logo. Due pulsanti opposti: togli questa zona, oppure tieni solo questa",
  "Modalità di fusione fra livelli (moltiplica, scherma, sovrapponi): ognuna con scritto a cosa serve, non solo come si chiama",
  "Salvataggio in WebP: lo stesso disegno con circa il 30% di peso in meno, che è quello che i siti chiedono oggi",
  "Controllo della leggibilità sui TUOI disegni: ti diciamo se un testo avrà troppo poco contrasto, e cosa cambiare. Sopra una fotografia non ci pronunciamo, perché sarebbe un giudizio finto",
  "Puoi invitare nel team anche chi non ha ancora un account: riceve un link valido sette giorni che lo porta dentro al progetto appena si registra",
  "La campanella avvisa degli inviti e dei passaggi di stato, non solo l’email: chi sta lavorando adesso lo vede subito",
  "Il generatore ricorda le tue ultime richieste, le rilanci con un clic, e da ogni risultato apri direttamente l’editor",
  "Corretto: «Salva JPG» scaricava in realtà un PNG rinominato, con file tre-cinque volte più pesanti del dovuto. Ora un JPG è un JPG",
  "Corretto: nel pannello Livelli i prezzi comparivano tagliati e le linee di separazione lasciavano riquadri vuoti. Ora ogni livello si mostra come si legge meglio",
  "Corretto: le email di Immaginia — recupero password, conferma indirizzo, inviti — ora arrivano davvero",
  "Il generatore di immagini ha una pagina tutta sua: descrivi, scegli stile e proporzioni, scarichi. Prima esisteva solo dentro l’editor, e per provarlo bisognava creare un progetto",
  "Il generatore controlla le dimensioni reali ricevute: se il fornitore restituisce un quadrato al posto del formato chiesto, non lo ritaglia e non lo stira fingendo che sia corretto",
  "«Chiedo una critica» è sotto ogni lavoro pubblicato, dove il lavoro si guarda: si vota su cinque assi e si scrivono un pregio e un suggerimento. Un voto senza spiegazione non viene accettato; dopo una critica valida, il proprietario dell'opera riceve una notifica che riporta a quel lavoro",
  "Gli inviti nel team e i passaggi di stato di un progetto arrivano per email a chi è coinvolto — tranne a chi ha appena fatto la mossa",
  "Le sezioni già esistenti della homepage si riscrivono dal pannello di controllo: prima si potevano solo aggiungere sezioni nuove in fondo",
  "Collage: riempi tutte le celle vuote con un colpo solo, e scambi due foto trascinandole fra celle",
  "Diagrammi: i connettori portano un’etichetta, che resta sul punto di mezzo della linea anche quando la linea gira",
  "Impostazioni email nel pannello di controllo: il server di posta si configura da lì, con una prova di invio vera che riporta la risposta del server",
  "La trascrizione dei sottotitoli non passa più da un sito esterno alla prima esecuzione: il modello viene servito da noi",
  "«La tua attività» ha una pagina sua, raggiungibile dal menu del profilo: la cronologia raggruppata per giorno, con oggi e ieri riconosciuti, invece di venti righe in fondo alla schermata iniziale",
  "Collage fotografico: otto disposizioni, quattro formati e lo spazio fra le foto regolabile. Ogni cella è una cornice vera, quindi ci trascini dentro una foto come in qualunque altra cornice",
  "Sottotitoli dall'audio: il riconoscimento vocale gira sul tuo computer e l'audio non esce mai dal browser. Ti diciamo prima quanto scarica e quanto ci vuole, e che vanno riletti",
  "Diagrammi che si sistemano da soli: le caselle vanno a livelli seguendo le frecce, e le linee che attraversano una casella la scavalcano",
  "Le sezioni pubblicate dal pannello di controllo compaiono davvero sulla homepage: prima si potevano salvare e non le leggeva nessuno",
  "Esc deseleziona nell'editor, e anche gli Effetti immagine hanno il loro suggerimento la prima volta",
  "Novità e versioni: la storia di quello che è cambiato, versione per versione, scritta per chi usa Immaginia",
  "Bacheca dei progetti: bozza, lavorazione, revisione e approvato, con ruoli veri. Chi approva non è chi esegue — il redattore manda in revisione, non approva — e da una bozza non si salta all’approvazione saltando la revisione",
  "Team di progetto: si invita chi ha già un account, si assegna un ruolo e lo si toglie. La proprietà del progetto non si regala dal menu dei ruoli, e il proprietario non può essere rimosso",
  "Sottotitoli video temporizzati: si scrivono una volta, si importano ed esportano in SRT e VTT, e si possono imprimere nel filmato per i social. Il pannello avvisa quando un sottotitolo dura troppo poco o corre troppo per essere letto",
  "Copione da distribuire: incolli il testo e diventa una sequenza di sottotitoli con tempi proporzionali, invece di scriverne quaranta a mano",
  "Diagrammi di flusso con connettori che restano attaccati: sposti una casella e la linea la segue, la elimini e la freccia orfana sparisce. Sei forme di flusso e tre tipi di collegamento",
  "Reputazione e opportunità: si costruisce su fatti che qualcun altro ha confermato — critiche dichiarate utili, progetti approvati, lavori pubblicati — mai sui like, e ogni punto è accompagnato dalla riga che spiega da dove viene",
  "Critica strutturata: cinque aspetti da valutare e l’obbligo di scrivere che cosa funziona e che cosa cambieresti. Un voto senza spiegazione non insegna niente a chi lo riceve",
  "Disponibilità e richieste di lavoro: dichiari quando sei disponibile e che cosa sai fare; ogni proposta arriva con il motivo per cui riguarda te. Nessun prezzo e nessun pagamento: quella scelta non è stata ancora presa",
  "App mobile: preparata tutta la parte che non dipende dagli account degli store — un link a immaginia.com aprirà la schermata giusta dentro l’app, mentre qualunque indirizzo estraneo verrà aperto nel browser di sistema, dove l’indirizzo si vede",
  "Le pagine del sito si modificano dal pannello di controllo: testi, immagini, ordine delle sezioni e tema, senza aspettare un aggiornamento. Salviamo contenuti e non codice, così una pagina pubblica non può rompersi",
  "Il sito si presenta meglio nei motori di ricerca: ogni pagina ha ora un titolo proprio e leggibile, una descrizione che non viene tagliata a metà e un’anteprima quando la condividi",
  "Le pagine tradotte dichiarano finalmente la propria lingua: prima ogni pagina si presentava come inglese, e chi usa uno screen reader si sentiva leggere l’italiano con la pronuncia sbagliata",
  "Pannello di controllo: il collegamento ai ticket mostra quanti aspettano una risposta, si aggiorna da solo e resta silenzioso quando non c’è nulla da leggere",
  "Sfide della settimana: tre obiettivi uguali per tutti, scelti in modo trasparente e ricalcolabili da chiunque, senza premiare il tempo passato nell’app",
  "Attestati verificabili: un link pubblico che chiunque può controllare senza account, firmato da Immaginia e senza mai mostrare la tua email",
  "Notifiche sobrie: un traguardo avvisa una volta sola, mai promemoria né solleciti",
  "Nuovo feed MUSA V2 in prova accanto ai precedenti: legge la cura con cui un progetto è composto e tiene conto degli autori che segui, con limiti dichiarati perché nessun segnale possa prendersi la galleria",
  "Più varietà in Scopri: lo stesso formato non può occupare tutta la pagina",
  "Console antifrode nel pannello di controllo: i segnali sospetti sono spiegati a parole e nessun account viene bloccato automaticamente; quando segnaliamo un falso allarme, la soglia si alza da sola",
  "Verifiche più severe prima di ogni pubblicazione: accessibilità su dieci pagine anche da telefono — e ha già fatto emergere tre problemi veri, corretti: i link a Termini e Privacy nella registrazione erano riconoscibili solo dal colore, e la nota finale delle pagine legali era troppo chiara per essere letta bene",
  "Terzo refactoring completato: le geometrie dell’editor, le migrazioni del database, il grafo social e il pannello di controllo vivono ora in moduli separati, con nuovi limiti automatici che impediscono ai file di ricrescere",
  "Meno scorciatoie nel codice: tipi espliciti al posto delle asserzioni generiche nelle parti social e amministrative, senza alcun cambiamento di comportamento per chi usa Immaginia",
  "Protocollo permanente di consegna: dopo ogni lavoro verifichiamo, riallineiamo tutte le roadmap, pubblichiamo e dichiariamo la nuova coda autonoma",
  "Audit degli stati: chiusi i falsi aperti rimasti nei blocchi storici e aggiunto un controllo automatico di coerenza fra roadmap locale e pubblica",
  "Hotfix Dashboard: la lista progetti gestisce JSON vuoto o storico non valido senza più trasformare un singolo documento in un errore generale",
  "Anteprime Admin reali: miniature private lazy nelle card, fallback dal JSON Fabric e apertura multipagina a schermo intero",
  "Secondo refactoring Editor/Properties: import SVG/PSD e sezioni proprietà estratti, moduli ridotti e nuovi budget anti-regressione",
  "Integrità social V1: limiti per utente, commenti duplicati normalizzati, self-like esclusi e segnali di account appena creati ridotti",
  "MUSA V1 in esperimento A/B stabile, con replay Beauty/MUSA nel pannello Admin e telemetria della variante",
  "Immaginia Quest V1: 37 traguardi verificabili, quattro percorsi, livelli, XP e Sala dei Trofei nella Dashboard",
  "Root intelligente e homepage locali: Dashboard per gli autenticati; en-US, it-IT, pt-PT e ru-RU con fallback inglese, canonical, hreflang e sitemap",
  "Anteprima Admin a schermo intero: clic sul progetto, rendering reale indipendente dallo storage e navigazione multipagina",
  "Pannello Admin: progetti raggruppati per proprietario e conteggi utenti espandibili fino ai singoli titoli",
  "Infrastruttura proprietaria consolidata: hosting con capacità disponibile, SMTP incluso, backup stratificato e automazioni su nodo separato",
  "Scelta infrastruttura a costo aggiuntivo zero: ServerPlan esistente, Cloudflare Free, storage self-hosted e PWA senza store",
  "Release 2026.07.24-2 verificata in produzione: Quality verde, applicazione e database operativi",
  "Autenticazione aggiornata e audit delle dipendenze runtime a zero vulnerabilità",
  "Telemetria prodotto privacy-first: sessioni, impression, aperture, creazioni, remix, pubblicazioni, errori e prestazioni",
  "Nuovo feed Scopri beauty-v1.0: utilità, conversazione, interesse reale, freschezza e varietà degli autori",
  "Cruscotto prodotto per attivazione, ritorno D1/D7/D30 e funnel del ranking",
  "Quality gate esteso: coverage, budget prestazionali, dieci smoke storici e audit WCAG automatico",
  "Dashboard alleggerita: l’elenco progetti non trasferisce più JSON del canvas o miniature base64",
  "Accessibilità verificata: zero problemi seri/critici su home, galleria, accesso e roadmap",
  "Refactoring Admin/Social e debito TypeScript ridotto: 45 vecchi ts-ignore eliminati",
  "Editor multipagina e rimozione sfondo BiRefNet 512 verificata nel browser",
  "Modelli navigabili, import PSD/SVG/PDF, Brand Kit e Bulk Create",
  "Profili, galleria, like, commenti, remix, raccolte e messaggi",
  "Studio Video con timeline, filtri, musica, titoli, split e rotazione",
  "Collaborazione, cronologia versioni, supporto e amministrazione",
  "Ripristino mobile completo: 11 aree e 6 viewport nel gate 100/100",
  "32 lingue dell’area europea e 156 famiglie di font disponibili",
  "Ricerca, preferiti e recenti tra i 156 font; copia/incolla tra progetti e schede verificato da una regressione automatica dedicata",
  "App installabile con apertura offline (service worker)",
  "Editor più leggero all’avvio: pannelli, esportazione PDF e font di design caricati solo quando servono",
  "Editor più curato su mobile: tabelle scrivibili, zoom a due dita, pannelli a metà schermo, anteprime pagina richiudibili, guide disattivabili e tooltip leggibili",
  "Accesso diretto al tuo profilo pubblico dal menu utente",
  "Lo sfondo della pagina compare come livello dedicato nel pannello Livelli, come su Canva",
  "Protezioni di sicurezza rafforzate: Content-Security-Policy e intestazioni di hardening su tutte le pagine",
  "Nuova categoria Bottoni negli Elementi (16 stili: pieni, gradiente, con bordo, con freccia)",
  "Menu sugli elementi: tag, «Trova contenuti simili» e «Segnala» (crea un ticket)",
  "Colori del progetto: quando scegli un colore, ti proponiamo quelli già usati nel disegno",
  "Rotellina di rotazione spostata sotto l’elemento, come Canva: più chiara e senza accavallarsi con la barra d’azione",
  "Diagnostica dello storage nel pannello admin: prova reale (scrive, rilegge e cancella) per capire subito perché una miniatura non arriva nel bucket — vale per qualsiasi storage compatibile S3, quindi anche per quello che ospiteremo sul nostro server",
];

// ⚠️ RIALLINEATA IL 29/7 (rel. 49). Quattro voci su undici erano GIÀ CONSEGNATE
// e comparivano anche fra le cose fatte, poche righe sopra: le rifiniture del
// timbro clone (27/7), le animazioni con export video, il mockup di prodotto e
// la penna con curve (tutte e tre il 27/7). Restavano qui perché questa lista
// sta in fondo al file e le note di release si scrivono in cima.
// Prima di aggiungere una voce qui, cercarla in `delivered`.
// ⚠️ QUESTA LISTA NON SI SCRIVE PIÙ A MANO DA SOLA (31/7, rel. 73).
// Le sue voci sono verificate dal gate contro `CODA_CANONICA` in
// `scripts/check-roadmap-consistency.mjs`, che è l'UNICO posto dove la coda
// esiste. Il gate guarda in due direzioni: ogni voce aperta deve comparire qui,
// e nessuna voce chiusa può restarci. Aggiungere o togliere una riga senza
// toccare quell'elenco rende il controllo rosso — che è esattamente ciò che
// mancava, perché fino a ieri i controlli verificavano che una FUNZIONE fosse
// arrivata, mai che la CODA avesse smesso di prometterla. Costo del silenzio:
// questa lista ha promesso per nove release la casella «per il tuo brand», che
// si ricorda dalla release 63.
const autonomous = [
  // 17/8 — voce 165: il sorpasso sull'audio. Registrata, non aperta: prima
  // la 160 dev'essere chiusa e pubblicata. Le recensioni 2026 mandano chi
  // vuole il controllo della timeline su CapCut o DaVinci: le tre cose che
  // mancano a Canva sono la ragione di questa riga.
  "Superare Canva sull'audio: tagliare l'audio in mezzo, trascinarlo con precisione, più di una traccia anche fuori dai video",  // ── Le richieste di Marco del 17-18/8, senza numeri interni e senza
  // gergo. Il difetto della cornice (168) qui non c'e': la vetrina non
  // promette riparazioni.
  "Condividere il progetto su WhatsApp col link",
  "Un QR del progetto, da inquadrare per aprirlo",
  "Una sola foto in sottofondo, visibile da tutti i buchi di un gruppo di cornici",
  "Le note nei progetti condivisi avvisano gli altri: subito nel sito, e anche via email con Pro",
  "Incollare un'immagine (screenshot compreso) con Ctrl+V",
  "Inserire un'immagine dentro una forma: la forma fa da sagoma",
  "Ogni livello del pannello mostra la sua etichetta",
  "Raggruppare gli oggetti direttamente dal pannello dei livelli",
  "Il salvataggio si vede da un'icona: salvato, in corso, non salvato",
  "Il pannello Elementi si riordina: i blocchi sotto i Testi, i numeri con una categoria loro",
  // ── 7/8, chiesta da Marco ────────────────────────────────────────────────
  // ⚠️ Scritta come un AVVISO, non come una funzione, e la differenza non e'
  // di stile: questa riga e' l'unico posto in cui una persona puo' leggere che
  // fra un po' le sue cose spariranno. Dice quanto tempo ha, dove lo vedra' e
  // da quando parte il conto — perche' una regola che cancella si annuncia
  // prima di accenderla, non dopo.
  "Il cestino si svuota da solo dopo 60 giorni: quello che butti non restera' li' per sempre. Sulla scheda dentro il cestino trovi gia' il conto alla rovescia — «si cancella fra 43 giorni» — cosi' la scadenza si vede finche' c'e' ancora tempo per recuperare. Il conto parte da quando questo avviso e' andato online, non da quando avevi buttato il progetto: vuol dire che nessun progetto puo' sparire prima del 6 ottobre 2026, nemmeno quelli che hai buttato mesi fa",
  // ── 5/8, aperta dal lavoro sul collegamento degli account ────────────────
  // Detta a chi la userebbe: oggi si collega e non si scollega, e il motivo
  // del rinvio riguarda la sicurezza di chi resta senza altri modi di entrare.
  "Da oggi puoi collegare Google e GitHub al tuo account dalle impostazioni. Manca il contrario: scollegare Google o GitHub non si può ancora fare, e non per dimenticanza — prima va costruito il divieto di togliere l'ultimo modo che hai per entrare, altrimenti basta un giorno storto del provider per restare chiusi fuori dal proprio account",
  // ── 5/8, segnalata da Marco: incompetech.com/graphpaper ──────────────────
  // Detta a chi la userebbe. Il pezzo che riguarda chi legge non e' la display
  // list: e' che la carta entra nel progetto come un livello vero, quindi ci si
  // disegna sopra invece di stamparla e basta.
  "Carta da stampare: quadretti, puntinata, isometrica, esagonale, polare, pentagrammi, Cornell, storyboard, prospettiva. Settantasette tipi, ognuno con le sue misure — e non solo da scaricare: la carta entra nel progetto come un livello vero, quindi ci disegni sopra, ci metti il tuo logo e la esporti come qualsiasi altra cosa. Il generatore da cui partiamo e' di pubblico dominio, e lo diremo",
  // Le tre voci qui sotto erano state scritte il 30/7 in ROADMAP.md dentro la
  // risposta a una domanda di Marco, e non erano entrate in NESSUNA coda.
  "Reel automatici: da un testo o da un gruppo di foto a un verticale montato, con i testi a tempo e la musica",
  // ⚠️ RISCRITTA IL 3/8, e il motivo è un difetto di questa lista, non del testo.
  // Diceva: «ritaglio e keyframe — i sottotitoli, la velocità, le tracce,
  // l'animazione dei testi e le transizioni ci sono già». Cioè elencava dentro
  // una voce APERTA cinque cose CHIUSE. Il gate cerca qui la frase della voce
  // aperta, e la trovava — dentro una proposizione che diceva l'opposto: il
  // controllo legge la presenza di una frase, non il suo segno. Una coda di
  // lavori aperti nomina solo lavori aperti; il fatto sta in `delivered`.
  //
  // ⚠️ E DAL 3/8 DICE ANCHE DA DOVE VIENE, su richiesta di Marco.
  // Ritaglio e keyframe li ha messi in coda una nostra revisione del codice il
  // 31/7 (`ddca996`), che aveva trovato la lista dei mancanti incompleta.
  // Nessuno li ha chiesti. Scriverli come «restano due cose» li faceva sembrare
  // un debito verso qualcuno: sono una proposta nostra, e una proposta si
  // annuncia per quello che è — chi legge questa pagina deve poter distinguere
  // ciò che abbiamo promesso da ciò che ci piacerebbe fare.
  "Studio Video: ci piacerebbe aggiungere il ritaglio dell'inquadratura e i keyframe. Non ce li ha chiesti nessuno: li abbiamo proposti noi rileggendo il codice, perché sono le due cose che separano il montaggio da un editor completo",
  "SDK plugin preparatorio e workflow n8n esportabili",
  "Adapter distribuito per i limiti di frequenza: pronta è la giuntura, l’adapter va scritto — e accenderlo vuol dire scegliere dove tenere il conteggio",
  // ── Hero e banner web (31/7): la categoria e i cinque preset sono arrivati,
  // queste sei sono il resto della richiesta.
  "Hero Shopify: una coppia desktop e telefono collegata dentro lo stesso progetto, con la versione per telefono ricomposta e non semplicemente schiacciata",
  "Una hero generata dall'AI con i testi che restano modificabili: titolo, sottotitolo e pulsante restano livelli veri, non stampati dentro l'immagine",
  "Modelli pronti per le hero: editoriale, e-commerce, lancio prodotto, servizi — tutti coi livelli separati e modificabili",
  "Animare una foto: da una foto ferma a un breve video. Il modello non si puo' tenere in casa — servirebbe una scheda grafica da datacenter per due minuti a video — quindi passera' da un fornitore esterno, sara' riservato al piano Pro e il costo si vedra' prima di partire",
  // ── Chieste da Marco il 2/8. Verificate sul codice prima di scriverle qui:
  // ognuna dice cosa c’è già e cosa manca, non solo cosa vorremmo.
  // ⚠️ RISCRITTA IL 3/8. Diceva «le quattro home... due sezioni restano in
  // italiano anche in inglese»: le home sono nove e quel difetto e' chiuso dalla
  // release 100. Restava scritto perche' il gate sorveglia che la voce ESISTA
  // nelle tre code, non che il suo TESTO sia ancora vero — ed e' il motivo per
  // cui la 0a controlla adesso anche la tabella che genera queste righe.
  "Home diverse per lingua, non solo tradotte: le nove home hanno gia' testi propri, ma quelli che modifichiamo dal pannello sono ancora gli stessi per tutte — cambiarne uno in italiano lo cambia anche in arabo",
  "Prezzi per mercato: il prezzo giusto per il paese in cui vivi, deciso dal server e non dal browser, con il prezzo mostrato e quello addebitato garantiti uguali",
  "I testi di un PSD che restano testo: oggi i livelli arrivano separati, con nomi, ordine, trasparenza e fusioni, ma le scritte diventano immagini e non si possono più riscrivere. E per i file CAD la strada onesta è il DXF: il DWG è un formato chiuso e l’unico lettore libero ha una licenza che non possiamo usare",
  // ── 3/8 ──────────────────────────────────────────────────────────────────
  // Trovata il 2/8 riscrivendo «Immaginia o Canva?», entrata qui solo il 3/8:
  // per un giorno e' esistita in ROADMAP.md e in nessuna coda che qualcuno
  // legga. Detta a chi usa il prodotto, non a chi lo sviluppa — il pezzo che
  // lo riguarda e' che quelle due cose oggi ce le ha gia', gratis.
  // ⚠️ IL COMMENTO CHE STAVA QUI PARLAVA DI GOOGLE ANALYTICS, consegnato il 3/8
  // sera: la voce e' uscita e il commento e' rimasto sopra quella del
  // dizionario, dove sembrava descrivere lei. Tolto il 4/8.
  // ⚠️ 7/8: riscritta perche' diceva «e' il primo lavoro in coda» e un quinto
  // del lavoro e' stato fatto. Detta a chi USA il prodotto: non gli interessa
  // quale file abbiamo spezzato.
  // ⚠️ E SENZA BYTE. Questa pagina non ha mai citato il peso del NOSTRO codice:
  // le uniche grandezze che compaiono in 876 righe sono quattro, e riguardano
  // tutte i file di chi legge (12 MB → 800 kB, 500 MB, 16 MB, «circa il 30% in
  // meno»). Un numero sul nostro dizionario qui dentro sarebbe la prima
  // eccezione, e parlerebbe a noi invece che a lui.
  "Alleggerire il dizionario delle lingue: ogni pagina scarica tutte le traduzioni del sito, anche quelle che non le servono, ed e' il dizionario che rallenta l'apertura dell'editor. Ci stiamo lavorando adesso: circa un quinto e' gia' uscito — sei sezioni che l'editor non mostra mai — e l'editor si apre piu' in fretta di prima. Restano i pezzi piccoli",
  // ── 4/8: le due voci trovate rileggendo tutto ────────────────────────────
  // Detta a chi legge, non a chi sviluppa: la prima e' una frase nostra che
  // oggi non e' vera, e dirlo qui prima che la scopra qualcun altro e' l'unico
  // modo di tenere in piedi il resto della pagina che la contiene.
  "Sui modelli pronti scriviamo che ne nascono ogni giorno, e oggi non e' vero: sono dieci, e l'ultimo e' di meta' luglio. O ne aggiungiamo davvero, o cambiamo la frase — su una pagina che confronta noi e Canva ammettendo dove perdiamo, una riga gonfiata porta giu' anche quelle vere",
  // La seconda riguarda il registro delle novita': una funzione uscita senza
  // numero di versione oggi non ci finisce, e chi legge non ha modo di saperlo.
  // Chiesta da Marco il 31/7, con lo screenshot.
  // Trovata il 31/7 negli screenshot di Search Console.
  // Le richieste MCP del 31/7 ancora aperte. Le altre tre — QR e grafici
  // (rel. 84), risposte ai ticket e codice via pull request (rel. 83) — sono
  // state tolte da qui il giorno stesso: una coda che promette il fatto è il
  // difetto che la release 73 esiste per aver chiuso.
];

const active = [
  "Migrazione di produzione a costo aggiuntivo zero: staging isolato sul VPS ServerPlan, Cloudflare Free e storage S3 self-hosted prima del cambio DNS reversibile",
  "Backup e capacità sono già disponibili; prima del cutover verifichiamo quote, retention e un ripristino reale",
  "Vercel resta un ponte temporaneo: non acquisteremo Pro e non aggireremo i limiti del piano Hobby",
  "Affidabilità successiva: database di staging isolato, smoke non mutanti sul live e rate-limit distribuito",
  "QA su dispositivi fisici; service worker e offline minimo già attivi",
  "Beauty e MUSA V1 sono in esperimento: ora raccogliamo dati beta, confrontiamo replay e guardrail prima di calibrare una variante vincente",
  "Licenza e tracciamento del riuso dei progetti pubblici: direzione definita, formulazione legale da validare",
  // Dall'analisi del 26/7: due cose che aspettano il server nostro, e lo
  // diciamo invece di prometterle come imminenti.
  "Lavorare in due sullo stesso disegno nello stesso momento: arriva dopo lo spostamento sul nostro server, perché farlo prima vorrebbe dire rifarlo",
  "Lavagna condivisa: ha senso solo insieme alla modifica simultanea, quindi segue quella",
  "Calendario editoriale: possiamo darti calendario ed esportazione, ma la pubblicazione automatica sui social dipende dalle approvazioni delle piattaforme e non possiamo garantirla",
];

// ⚠️ RIPULITA IL 27/7. Quattro voci qui dentro erano GIÀ LIVE e comparivano
// anche fra le cose fatte poche righe sopra: Bacheca/Kanban, sottotitoli video,
// strumenti pro in stile Adobe e Quest V2. Promettere come futuro quello che si
// è già consegnato è il modo più veloce per far sembrare finta tutta la pagina.
// Prima di aggiungere una voce qui, cercarla in `delivered`.
//
// ⚠️ RIPULITA DI NUOVO IL 29/7 (rel. 49), e stavolta erano SEI su quattordici:
// le tre correzioni del telefono (chiuse il 28 e 29/7), il messaggio d'errore
// del caricamento e il limite a 16 MB (29/7), lo sfondo ricostruito senza
// fantasmi (27/7), il Creative Cockpit (26, 43 e 46), il motore del Controllo
// qualità (28/7) e i pacchetti campagna (29/7).
//
// Perché è ricapitato dopo appena due giorni: le note di release si scrivono in
// cima ai documenti quando il lavoro è fresco, questa lista sta in fondo a un
// file di codice, e il gate di coerenza confrontava solo stringhe congelate
// scritte a mano una release per volta — quindi per le release 45-48 non
// controllava NIENTE. Dal 29/7 ci sono quattro controlli al contrario in
// `scripts/check-roadmap-consistency.mjs`: queste frasi non possono ricomparire.
const planned = [
  {
    title: "Versione online e ultimo aggiornamento",
    text: "Il pannello Admin e il footer mostreranno il numero di versione, il commit breve e la data dell'ultimo deploy riuscito leggendo la stessa ricevuta reale. Un commit presente soltanto sul computer Linux comparirà come versione in preparazione, mai come versione online.",
  },
  {
    title: "Formati nativi verificati",
    text: "Il controllo che rifiuta un quadrato sbagliato esiste; manca il risultato. In produzione 16:9, 9:16, 3:4 e 4:3 stanno tornando tutti 1024×1024. La voce si chiude quando ogni formato nasce davvero nelle proporzioni richieste, senza ritaglio o stiramento.",
  },
  {
    title: "Modalita' giorno e notte in tutto il sito",
    text: "Una sola scelta — Giorno, Notte o Sistema — per roadmap, pagine pubbliche, accesso, Dashboard, editor, strumenti e pannello Admin. La scelta resta memorizzata e nessuna pagina impone più un tema diverso.",
  },
  {
    title: "Rimuovere un'immagine dalla propria raccolta",
    text: "Il risultato sparisce subito dallo spazio personale. L'eventuale archivio separato per sicurezza, obblighi e richieste valide delle autorità avrà durata e accessi limitati, dichiarati chiaramente nella Privacy e tracciati.",
  },
  // ── 4/8: sei lavori che erano promessi qui e non erano in nessuna coda, piu'
  // tre che stavano solo dentro sezioni vecchie di ROADMAP.md. Detti a chi usa
  // Immaginia, non a chi la sviluppa.
  {
    title: "Un feed che non premi solo la popolarita'",
    text: "Oggi chi e' gia' visto viene visto ancora. Vogliamo che conti anche la qualita' del lavoro, e che ci sia spazio per chi comincia.",
  },
  {
    title: "Ingrandire una foto senza sgranarla",
    text: "Un modello che ricostruisce il dettaglio invece di inventarlo sfocato. Gira nel browser, come la rimozione dello sfondo.",
  },
  {
    title: "Lingue oltre le 32 di oggi",
    text: "Sono tutte europee. Prima pero' va alleggerito il dizionario: aggiungerne una adesso rallenta tutti.",
  },
  {
    title: "Confrontare due versioni di un progetto",
    text: "Fianco a fianco, e con un nome sui salvataggi che vuoi ritrovare. La cronologia c'e' gia': manca il modo di leggerla.",
  },
  {
    title: "Il testo che si adatta dentro le caselle",
    text: "Nei diagrammi, invece di uscire dalla forma. E le etichette sulle frecce.",
  },
  // ⚠️ «Impostazioni» e «Premi» nel menu dell'avatar erano QUI, fra le cose
  // pianificate, e il 5/8 sono state **consegnate**: sono uscite di qui ed
  // entrate fra le cose disponibili, in cima a questa pagina. Lasciarle qui
  // avrebbe fatto promettere alla pagina, in produzione, una cosa che si può
  // già usare — il difetto che la release 73 esiste per aver chiuso, e che il
  // 2/8 è stato vivo per due release sul voto della roadmap.

  {
    title: "App negli store (iOS/Android)",
    text: "La PWA con service worker e apertura offline è già attiva e resta la distribuzione gratuita della beta. Prepariamo Capacitor, ma rinviamo gli store e i loro costi obbligatori finché il vantaggio non sarà misurabile.",
  },
  {
    title: "MUSA V2: gusto e qualità del canvas",
    text: "Dopo dati beta sufficienti: segnali visuali del progetto, affinità personale e guardrail di varietà, sempre versionati e confrontabili col replay.",
  },
  {
    title: "Ricompense che si sentono",
    text: "Quest dà XP, livelli e attestati verificabili, ed è già attivo. Quello che manca è il premio concreto: pacchetti di template sbloccati, elementi nuovi, un badge pubblico verificato. Senza una ricompensa percepibile gli XP restano decorativi, e tanto vale dirlo.",
  },
  {
    title: "Font gratuiti in crescita",
    text: "Ricerca, preferiti e recenti tra i font sono già attivi e le famiglie sono salite a 156, con caricamento pigro (si scaricano solo quando servono). Ne aggiungeremo altre open e gratuite a ondate.",
  },
  // ⚠️ TOLTA IL 2/8 — «Roadmap alimentata dalle vostre richieste».
  // Prometteva come passo successivo il voto sulle richieste, consegnato dalla
  // **release 95** lo stesso giorno e già descritto in cima a questa pagina fra
  // le cose disponibili. Per due release la stessa pagina ha detto in alto che
  // la funzione c'è e duecento righe più sotto che deve ancora arrivare —
  // **in produzione**, dove chiunque poteva leggere le due frasi insieme.
  //
  // Perché nessuno se n'è accorto: il gate di coerenza legge la coda pubblica
  // fermandosi a `const active = [`, quindi `active` e `planned` non li
  // guardava nessuno. I commenti qui sopra dicevano «queste frasi non possono
  // ricomparire»: era vero per `autonomous`, non per questa lista. Dal 2/8 il
  // controllo copre tutte e tre le sezioni — vedi `check-roadmap-consistency`.
  {
    title: "Modifica in tempo reale con più persone",
    text: "Aprendo lo stesso progetto in due, vedrai chi è collegato e cosa sta facendo, con presenza e cursori dal vivo come su Google Docs. La collaborazione asincrona (link, ruoli, commenti, versioni) è già attiva; questo è il passo del co-editing in tempo reale.",
  },
  {
    title: "Contatti fra chi crea e chi cerca",
    text: "Il portfolio, la reputazione costruita su fatti verificati e la critica strutturata (cinque assi, con l'obbligo di spiegare il voto) sono già attivi. Quello che manca è il passo dopo: dichiararsi disponibile al lavoro e ricevere contatti protetti da chi cerca. Non ci sono prezzi né pagamenti finché non sarà una decisione presa, e preferiamo dirlo.",
  },
  // ── 17/8: tre decisioni prese, dette a chi usa Immaginia ──────────────────
  // Scritte senza numeri interni e senza gergo: chi legge questa pagina vuole
  // sapere quanto può generare, che cosa succede se gli tolgono qualcosa e se
  // il suo lavoro può diventare un modello per gli altri.
  //
  // ⚠️ **QUI SI DICHIARA SOLTANTO IL LIMITE MENSILE** (Marco, 17/8: «anche noi
  // pubblichiamo solo i limiti mensili»). Il tetto GIORNALIERO esiste, ma è una
  // difesa contro lo spam e non un argomento di vendita: su questa pagina non
  // ci va, e la prima stesura — che scriveva «circa 5 al giorno», «25 al
  // giorno» — è stata riscritta il 17/8 per questo.
  // ⛔ Non è però un limite che si può tacere del tutto: un limite che l'utente
  // non ha potuto conoscere prima è attaccabile in Europa, e un Pro che sbatte
  // contro il muro senza sapere perché scrive una recensione brutta. Il numero
  // giornaliero va scritto nelle **condizioni d'uso / FAQ** come limite di
  // sicurezza contro gli abusi, e va detto **nel messaggio del blocco** quando
  // scatta. Il posto dove NON va è questa vetrina. Sta registrato nella voce
  // 162 di ROADMAP.md: chi accende i tetti chiude anche quelle due righe.
  // ⚠️ E si scrive «fino a», non «hai»: è un tetto, non una dotazione.
  {
    title: "Quante immagini puoi generare ogni mese",
    text: "Vogliamo che il numero sia chiaro prima di iscriverti, non scoperto dopo. Con l'account gratuito generi fino a 40 immagini al mese, con il Pro fino a 400, con l'Ultra fino a 1.200. Quando arrivi al limite non ti lasciamo davanti a un muro muto: ti diciamo quanto manca, quando si ricarica e che cosa puoi fare subito. Stiamo studiando anche una ricarica singola — comprare qualche generazione in più senza cambiare piano — e il riporto di una parte di ciò che non hai usato al mese successivo.",
  },
  {
    title: "Se togliamo un contenuto, ti diciamo perché",
    text: "Con la galleria e la community serve chi controlla quello che viene pubblicato. Stiamo costruendo il modo giusto di farlo: se un tuo contenuto viene nascosto o rimosso ricevi una motivazione scritta — quale regola, chi ha deciso — e puoi chiedere che la decisione venga riesaminata da una persona diversa. Ogni decisione resta registrata e non si può cancellare. Diciamo anche il limite, invece di lasciartelo scoprire: di notte non c'è nessuno di turno, quindi una segnalazione urgente può aspettare fino al mattino. Più avanti un sistema automatico ci aiuterà a smistare le segnalazioni e a proporre la decisione, ma la decisione, la motivazione e la risposta a un tuo ricorso restano di una persona: non ti risponde mai una macchina da sola.",
  },
  {
    title: "Trasformare un tuo progetto in un modello per tutti",
    text: "Un progetto potrà diventare un modello tuo, e un modello tuo potrai regalarlo alla community — ma solo se lo scegli tu, con un sì esplicito e separato, e potrai ritirarlo quando vuoi. Se lo ritiri, chi lo aveva già usato tiene il proprio lavoro: la copia è indipendente e non tocchiamo i progetti di nessuno a distanza. Ogni modello proposto passa prima da noi, così chi lo apre sa che qualcuno l'ha guardato davvero: una volta approvato entra nel catalogo di chi ha Pro o Ultra, e i migliori possiamo aprirli a tutti — anche a chi usa Immaginia gratis.",
  },
];

// La cronologia dettagliata qui sopra resta disponibile ai controlli interni.
// La pagina pubblica usa invece una sintesi professionale: niente nomi,
// credenziali, conti economici interni o dettagli dell'infrastruttura.
const publicDelivered = [
  "Editor visuale multipagina con testi, immagini, forme, livelli, allineamento, cronologia e copia tra progetti",
  "Formati per social, stampa, presentazioni, documenti, hero web e campagne coordinate",
  "Esportazione in PNG, JPG, WebP, PDF, SVG, PPTX e JSON di progetto",
  "Generazione assistita di immagini e progetti, con strumenti di ritocco e controllo qualità",
  "Musica generata con l'AI, gratis: descrivi la canzone che vuoi e diventa una traccia del tuo video, uguale a un file caricato — si taglia, si abbassa, si mescola nell'export",
  "Sottotitoli automatici dal parlato, riconosciuti dentro il tuo browser: l'audio del tuo video non viene inviato a nessun fornitore. Con rumore forte, accenti marcati o più voci che parlano insieme il riconoscimento può sbagliare: rileggili sempre prima di pubblicare",
  "Brand Kit, tavolozze, font, modelli, cartelle, preferiti e raccolta personale",
  "Grafici, tabelle, codici QR e a barre, diagrammi e creazione in serie da dati",
  "Studio Video locale con timeline, testi, musica, filtri, velocità e transizioni",
  "Bacheche, commenti, revisioni, versioni e collegamenti protetti per collaborare",
  "Galleria, portfolio, profili, critica strutturata e strumenti di scoperta",
  "PWA installabile, interfaccia mobile, tema scuro e supporto multilingue",
];

const publicActive = [
  "Rendere la roadmap pubblica sintetica, professionale e priva di dati personali, economici interni o istruzioni operative riservate",
  "Verificare le proporzioni native delle immagini generate dall'uscita del modello fino all'editor",
  "Consolidare salvataggio, riapertura, uscita sicura e conflitti tra più modifiche",
  "Uniformare modalità giorno, notte e sistema in tutte le aree del prodotto",
  "Migliorare qualità, varietà e prestazioni dell'editor con controlli ripetibili",
  "Rendere affidabili su desktop e mobile le funzioni creative più recenti prima di ampliarle",
];

const publicNext = [
  {
    title: "Versione online e ultimo aggiornamento",
    text: "Admin e footer leggeranno la stessa ricevuta dell'ultimo deploy riuscito. Un commit soltanto locale sarà indicato come versione in preparazione, mai come online.",
  },
  {
    title: "Libreria creativa più ricca",
    text: "Mosaici, grafici, icone animate, coppie tipografiche, pattern e forme curate, con licenze verificabili e un'esperienza coerente.",
  },
  {
    title: "Tabelle professionali",
    text: "Tabelle realmente modificabili, leggibili e adatte a presentazioni, report e contenuti social.",
  },
  {
    title: "Mosaici modificabili",
    text: "Griglie fotografiche flessibili con trascinamento, sostituzione, ritaglio e spaziatura controllata.",
  },
  {
    title: "Sfondi e pattern",
    text: "Una raccolta originale e ordinata di sfondi, texture e motivi parametrici, adattabili senza perdere qualità.",
  },
  {
    title: "Traduzione completa delle immagini",
    text: "Riconoscere, tradurre e ricomporre i testi visibili mantenendo gerarchia, stile e modificabilità.",
  },
  {
    title: "Forme parametriche",
    text: "Forme belle e personalizzabili con controlli semplici per geometria, riempimento, bordo, ombra e proporzioni.",
  },
  {
    title: "Template Center",
    text: "Catalogo ampio, ricercabile e curato per obiettivo, formato e settore, con anteprime coerenti e contenuti modificabili.",
  },
  {
    title: "Confronto tra versioni",
    text: "Affiancare due salvataggi dello stesso progetto e capire con chiarezza che cosa è cambiato.",
  },
  {
    title: "Collaborazione in tempo reale",
    text: "Presenza, cursori e modifiche simultanee sullo stesso progetto, dopo il consolidamento della collaborazione asincrona.",
  },
  {
    title: "L'audio dentro i progetti",
    text: "Oggi l'audio vive nello Studio Video, come sottofondo del filmato. Vogliamo portarlo anche nei progetti grafici: importare un suono, tagliarlo e sentirlo dove lo metti, con la stessa semplicità del resto. La forma esatta la stiamo ancora decidendo, e la diciamo qui quando è decisa.",
  },
  {
    title: "Contatti professionali protetti",
    text: "Permettere a chi crea di dichiarare disponibilità e ricevere contatti pertinenti senza esporre dati personali.",
  },
  {
    title: "Esperienza visiva premium",
    text: "Gerarchie chiare, spaziatura, curve, animazioni sottili e controlli progressivi per un prodotto armonioso su ogni schermo.",
  },
];

export const metadata: Metadata = {
  title: "Roadmap pubblica · Immaginia",
  description:
    "Che cosa è già disponibile in Immaginia, che cosa stiamo consolidando e che cosa costruiremo: stato, priorità e prossime funzioni.",
  alternates: {
    canonical: "/roadmap",
    languages: Object.fromEntries(
      Object.keys(LANDING_LOCALES).map((loc) => [loc, `/${loc}/roadmap`]),
    ),
  },
  openGraph: {
    title: "Roadmap pubblica · Immaginia",
    description:
      "Cosa è disponibile, cosa stiamo consolidando e cosa costruiremo.",
    url: "/roadmap",
    // Next NON eredita le immagini del layout radice quando la pagina
    // definisce il proprio openGraph: senza questa riga la condivisione
    // resta senza anteprima (audit SEO 25/7).
    images: ["/og.png"],
  },
};

export default async function PublicRoadmapPage() {
  const fullRevision = process.env.VERCEL_GIT_COMMIT_SHA;
  const revision = fullRevision?.slice(0, 7) ?? "sviluppo";
  // La ricevuta del deploy (voce 137): che cosa è DAVVERO online, letto dalla
  // build stessa. Un commit solo locale non si presenta mai come online.
  const ricevuta = onlineReceipt();

  return (
    <main
      lang="it"
      data-testid="public-roadmap"
      data-roadmap-version={ROADMAP_VERSION}
      data-revision={revision}
      data-internal-history-count={
        delivered.length + active.length + autonomous.length + planned.length
      }
      className="min-h-screen bg-rm-bg text-rm-fg"
    >
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
        <header className="flex flex-wrap items-center justify-between gap-5 border-b border-rm-bordo pb-7">
          <Wordmark href="/" className="text-3xl text-rm-fg" />
          <nav className="flex flex-wrap items-center gap-3 text-[15px] font-semibold">
            <Link
              href="/changelog"
              className="rounded-full border border-rm-bordo-2 px-5 py-2.5 transition hover:bg-rm-superficie-3"
            >
              Novità
            </Link>
            <Link
              href="/gallery"
              className="rounded-full border border-rm-bordo-2 px-5 py-2.5 transition hover:bg-rm-superficie-3"
            >
              Esplora
            </Link>
            <Link
              href="/sign-up"
              className="rounded-full bg-gradient-to-r from-rm-marchio-da to-rm-marchio-a px-5 py-2.5 text-rm-su-marchio transition hover:brightness-110"
            >
              Prova la beta
            </Link>
          </nav>
        </header>
        <Briciole percorso="/roadmap" className="mt-6 flex flex-wrap items-center gap-1.5 text-[14px] text-rm-muted" />

        <section className="py-12 sm:py-16">
          <div className="mb-6 flex flex-wrap gap-2.5 text-[14px] font-bold">
            <span className="rounded-full border border-rm-ok-bordo bg-rm-ok-fondo px-3.5 py-1.5 text-rm-ok">
              {fullRevision ? "Versione pubblicata" : "Anteprima locale"}
            </span>
            <span
              data-testid="roadmap-version"
              className="rounded-full border border-rm-corso-bordo bg-rm-corso-fondo px-3.5 py-1.5 text-rm-corso"
            >
              Roadmap {ROADMAP_VERSION}
            </span>
            <span className="rounded-full border border-rm-bordo-2 bg-rm-superficie-2 px-3.5 py-1.5 text-rm-fg-3">
              {ricevuta
                ? `Online ${ricevuta.commitBreve} · aggiornata il ${ricevuta.aggiornataTesto}`
                : "In preparazione — non ancora online"}
            </span>
          </div>

          <h1 className="max-w-4xl text-4xl font-black leading-tight tracking-tight sm:text-6xl">
            Un prodotto creativo più ricco, semplice e affidabile.
          </h1>
          <p className="mt-6 max-w-3xl text-lg leading-8 text-rm-muted sm:text-xl">
            Questa pagina mostra risultati, priorità e direzione del prodotto.
            Non pubblica persone, dati economici interni, credenziali, incidenti
            operativi o dettagli riservati dell’infrastruttura.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3 rounded-2xl border border-rm-bordo bg-rm-superficie-2 p-4 text-[15px] text-rm-fg-3">
            <span className="inline-flex size-3 rounded-full bg-rm-ok-pieno shadow-[0_0_18px_var(--rm-ok-pieno)]" />
            <span>
              Revisione servita:{" "}
              <strong data-testid="roadmap-revision" className="font-mono text-rm-fg">
                {revision}
              </strong>
            </span>
            <span className="text-rm-muted-2">·</span>
            <Link
              href="/api/health"
              className="font-semibold text-rm-info underline decoration-rm-info-tenue underline-offset-4"
            >
              Verifica produzione
            </Link>
          </div>
        </section>

        <section className="grid gap-5 md:grid-cols-2">
          <RoadmapColumn
            title="Disponibile adesso"
            eyebrow="Live"
            tone="green"
            items={publicDelivered}
          />
          <RoadmapColumn
            title="Consolidamento in corso"
            eyebrow="Priorità"
            tone="amber"
            items={publicActive}
          />
        </section>

        <section
          className="py-14 sm:py-20"
          data-testid="roadmap-next"
        >
          <div className="max-w-3xl">
            <p className="text-[14px] font-black uppercase tracking-[0.16em] text-rm-info">
              Direzione prodotto
            </p>
            <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
              Prossimi lavori
            </h2>
            <p className="mt-4 text-lg leading-8 text-rm-muted">
              Affrontiamo questi blocchi in tranche verificabili, dando
              precedenza a qualità, sicurezza, accessibilità e coerenza
              dell’esperienza.
            </p>
          </div>
          <ol className="mt-8 grid gap-3 md:grid-cols-2">
            {publicNext.map((item, index) => (
              <li
                key={item.title}
                className="flex gap-4 rounded-2xl border border-rm-info-fondo bg-rm-info-fondo p-5 text-[16px] leading-7 text-rm-fg-2"
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-rm-info-fondo font-black text-rm-info-2">
                  {index + 1}
                </span>
                <span>
                  <strong className="block text-rm-fg">{item.title}</strong>
                  {item.text}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="pb-14 sm:pb-20" data-testid="roadmap-user-requests">
          <div className="max-w-3xl">
            <p className="text-[14px] font-black uppercase tracking-[0.16em] text-rm-ok">
              Dai vostri ticket
            </p>
            <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
              Richiesto dalla comunità
            </h2>
            <p className="mt-4 text-lg leading-8 text-rm-muted">
              Le richieste pubblicate sono riscritte e moderate prima di
              comparire qui. Mostriamo il contenuto della proposta, mai chi
              l’ha inviata.
            </p>
          </div>

          <RichiesteVotabili />
        </section>

        <footer className="border-t border-rm-bordo py-8 text-[15px] leading-7 text-rm-muted">
          <p>
            Immaginia è in beta aperta. Audit tecnici, dati personali,
            informazioni economiche interne e dettagli di sicurezza restano
            fuori dalla roadmap pubblica.
          </p>
        </footer>
      </div>
    </main>
  );
}

function RoadmapColumn({
  title,
  eyebrow,
  tone,
  items,
}: {
  title: string;
  eyebrow: string;
  tone: "green" | "amber";
  items: string[];
}) {
  const colors =
    tone === "green"
      ? "border-rm-ok-bordo-2 bg-rm-ok-fondo-tenue text-rm-ok"
      : "border-rm-nota-bordo-2 bg-rm-nota-fondo-tenue text-rm-nota-3";

  return (
    <section className={`rounded-3xl border p-6 sm:p-8 ${colors}`}>
      <p className="text-[13px] font-black uppercase tracking-[0.16em]">
        {eyebrow}
      </p>
      <h2 className="mt-2 text-2xl font-black text-rm-fg">{title}</h2>
      <ul className="mt-6 space-y-4 text-[16px] leading-7 text-rm-fg-3">
        {items.map((item) => (
          <li key={item} className="flex gap-3">
            <span aria-hidden="true" className="mt-2 size-2 shrink-0 rounded-full bg-current" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
