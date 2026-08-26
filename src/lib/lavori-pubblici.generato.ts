// ⛔ GENERATO da scripts/genera-lavori-pubblici.mjs leggendo ROADMAP.md.
// NON scrivere a mano: `npm run lavori:pubblici` lo rigenera, e il cancello
// `test:lavori-pubblici` lo rigenera IN MEMORIA e diventa rosso se è vecchio.
// Le voci sono passate dal filtro di scripts/lavori-pubblici-lib.mjs: niente
// difetti di sicurezza aperti, nomi, dati economici o infrastruttura.

export type ConsegnaPubblica = {
  id: string;
  /** ISO (2026-08-24), o null se la chiusura non porta una data leggibile. */
  data: string | null;
  en: string;
  it: string;
};

export const CONSEGNE_PUBBLICHE: ConsegnaPubblica[] = [
  { id: "106", data: "2026-08-26", en: "Image generation works again, and every format is born in the proportions you asked for — square, landscape, portrait, 3:4 and 4:3 — with no cropping or stretching, usually in 6–13 seconds", it: "La generazione di immagini funziona di nuovo, e ogni formato nasce nelle proporzioni richieste — quadrato, orizzontale, verticale, 3:4 e 4:3 — senza ritaglio e senza stiramento, di solito in 6–13 secondi" },
  { id: "137", data: "2026-08-26", en: "The version you are running and the date of the last update, shown in the admin panel and the footer, straight from the deploy receipt", it: "La versione che stai usando e la data dell'ultimo aggiornamento, nel pannello Admin e nel footer, prese dalla ricevuta reale del deploy" },
  { id: "198", data: "2026-08-26", en: "On the dark marketing pages, secondary and tertiary text are two distinct grays again — what matters reads first", it: "Sulle pagine scure, il testo secondario e quello di servizio tornano due grigi diversi: prima si legge quello che conta" },
  { id: "202", data: "2026-08-26", en: "The light overlays on dark surfaces now carry their own role, so restyling one area never changes another by accident", it: "I veli chiari sopra i fondi scuri hanno un ruolo loro: ritoccare un'area non cambia piu' l'altra per sbaglio" },
  { id: "213", data: "2026-08-26", en: "Text textures survive saving and reopening: the pattern comes back drawn, with the base colour you chose", it: "Le trame del testo sopravvivono al salvataggio e alla riapertura: il motivo torna disegnato, col colore di base che avevi scelto" },
  { id: "214", data: "2026-08-26", en: "Text with the Punti texture can be selected and edited like any other", it: "Il testo con la trama Punti si seleziona e si modifica come tutti gli altri" },
  { id: "221", data: "2026-08-26", en: "Shared links are short now — /s/<code>, with an alphabet free of look-alike characters and clicks counted from day one", it: "I link condivisi ora sono corti — /s/<codice>, con un alfabeto senza caratteri ambigui e i clic contati dal primo giorno" },
  { id: "222", data: "2026-08-26", en: "Text textures show reliably, and they stay after saving and reopening a project", it: "Le trame del testo si vedono sempre, e restano dopo il salvataggio e la riapertura del progetto" },
  { id: "223", data: "2026-08-26", en: "Photos dropped into a photo collage stay where you put them, instead of appearing and then vanishing", it: "Le foto del collage restano dove le metti, invece di comparire e poi sparire" },
  { id: "224", data: "2026-08-26", en: "Dragging a photo into a collage shows exactly which frame it will land in", it: "Trascinando una foto nel collage si vede esattamente in quale riquadro finira'" },
  { id: "225", data: "2026-08-26", en: "The Layers panel lets you select and move several layers together again", it: "Dal pannello Livelli si possono di nuovo scegliere piu' livelli insieme" },
  { id: "227", data: "2026-08-26", en: "New built-in templates land where the site actually reads them, so every page shows the whole catalog", it: "I modelli nuovi finiscono dove il sito li legge davvero: ogni pagina mostra il catalogo intero" },
  { id: "229", data: "2026-08-26", en: "An image you deleted and saved no longer comes back when you reopen the project: its two memories reconcile on open", it: "Un'immagine cancellata e salvata non ricompare più riaprendo il progetto: le sue due memorie si riconciliano all'apertura" },
  { id: "232", data: "2026-08-26", en: "Fixed template thumbnails now show up right away: the preview cache is cleared the moment a repair writes them", it: "Le miniature dei modelli riparate si vedono subito: la cache delle anteprime si svuota nel momento in cui la riparazione le scrive" },
  { id: "235", data: "2026-08-26", en: "The account page now shows the right plan to Ultra members: the subscription card said \"Pro\" to those on the highest tier", it: "La pagina dell'account ora mostra il piano giusto a chi ha Ultra: la scheda dell'abbonamento diceva «Pro» a chi ha il piano più alto" },
  { id: "46", data: "2026-08-26", en: "A written evaluation of the WebCodecs engine for video export, with measured facts and a clear recommendation", it: "Una valutazione scritta del motore WebCodecs per l'export video, con i fatti misurati e una raccomandazione chiara" },
  { id: "67", data: "2026-08-26", en: "Every dashboard screen verified on phones at 320, 375 and 414 px — no overflow, nothing off-screen, touch targets big enough", it: "Ogni schermata della Dashboard verificata su telefono a 320, 375 e 414 px: niente overflow, niente fuori schermo, tocchi abbastanza grandi" },
  { id: "96", data: "2026-08-26", en: "The comparison page now states the real limits: every declared rate comes from the same constant that enforces it", it: "La pagina di confronto dichiara i limiti veri: ogni ritmo scritto viene dalla stessa costante che lo fa rispettare" },
  { id: "166", data: "2026-08-24", en: "Share a project on WhatsApp from the Share menu — the review link is already written in the message", it: "Un progetto si condivide su WhatsApp dal menu «Condividi»: il link di revisione è già scritto nel messaggio" },
  { id: "167", data: "2026-08-24", en: "The project QR code shows right on screen from the Share menu, with an optional PNG download", it: "Il QR del progetto si mostra a schermo dal menu «Condividi», con il PNG scaricabile se serve" },
  { id: "173", data: "2026-08-24", en: "Every layer shows its name in the Layers panel: the text it contains, its kind, or the name you gave it", it: "Ogni livello mostra il suo nome nel pannello Livelli: il testo che contiene, il suo tipo o il nome che gli hai dato" },
  { id: "174", data: "2026-08-24", en: "Group and ungroup straight from the Layers panel, without leaving it", it: "Raggruppa e separa direttamente dal pannello Livelli, senza lasciarlo" },
  { id: "175", data: "2026-08-24", en: "Save status is one icon next to the project name — saved, saving, or failed with a retry button", it: "Lo stato del salvataggio è un'icona sola accanto al nome del progetto: salvato, in corso, o non riuscito col pulsante per riprovare" },
  { id: "187", data: "2026-08-24", en: "Empty photo frames show a clear pictogram, so you can tell at a glance where a photo goes", it: "Le cornici vuote mostrano un pittogramma chiaro: si vede al volo dove va una foto" },
  { id: "190", data: "2026-08-24", en: "A save that fails now leaves a visible trace instead of failing silently", it: "Un salvataggio che non riesce lascia una traccia visibile invece di fallire in silenzio" },
  { id: "147", data: "2026-08-23", en: "Fixed: the “2 months free” note now shows only where it is true — on annual billing", it: "Corretto: la nota «2 mesi gratis» compare solo dove è vera, cioè sul pagamento annuale" },
  { id: "197", data: "2026-08-23", en: "Image generation no longer dies against a fixed time wall: the job is queued and completes even when the model is slow", it: "La generazione di immagini non muore più contro un muro di tempo fisso: il lavoro va in coda e si completa anche quando il modello è lento" },
  { id: "203", data: "2026-08-23", en: "Fixed: a dark-mode contrast defect — white text on a near-white surface — was measured and corrected", it: "Corretto: un difetto di contrasto notturno — testo bianco su una superficie quasi bianca — misurato e corretto" },
  { id: "206", data: "2026-08-23", en: "Fixed: the Video Studio page was unreadable in dark mode — the worst contrast measured in the product, now corrected", it: "Corretto: la pagina dello Studio Video era illeggibile di notte — il peggior contrasto misurato nel prodotto, ora sistemato" },
  { id: "212", data: "2026-08-23", en: "Security fix: a personal API key no longer grants administrator powers", it: "Correzione di sicurezza: una chiave personale non regala più i poteri da amministratore" },
  { id: "196", data: "2026-08-22", en: "Fixed: the pattern previews — lines, dots, squares, grain — render again in the Patterns panel", it: "Corretto: le anteprime delle Trame — righe, puntini, quadretti, grana — si vedono di nuovo" },
  { id: "204", data: "2026-08-22", en: "Text patterns are now verified on the real canvas, pixel by pixel: what you see is what renders", it: "Le trame sul testo ora si verificano sulla tela vera, pixel per pixel: quello che vedi è quello che viene disegnato" },
  { id: "168", data: "2026-08-20", en: "Fixed: an inserted frame no longer shrinks on its own", it: "Corretto: una cornice inserita non si rimpicciolisce più da sola" },
  { id: "X13", data: "2026-08-19", en: "Destructive actions use a more readable colour", it: "Le azioni distruttive usano un colore più leggibile" },
  { id: "108", data: "2026-08-14", en: "An explicit Home command in the editor bar, and every exit goes through the same safe path — no work lost on the way out", it: "Un comando Home esplicito nella barra dell'editor, e ogni uscita passa dallo stesso percorso sicuro: niente lavoro perso uscendo" },
  { id: "111", data: "2026-08-13", en: "Generated images open in a viewer with click, zoom and pinch, on desktop and phone", it: "Le immagini generate si aprono in un visore con clic, zoom e pizzico, su computer e telefono" },
  { id: "116", data: "2026-08-13", en: "The sign-in page speaks with Immaginia's voice, in all 36 supported languages", it: "La pagina di accesso parla con la voce di Immaginia, in tutte le 36 lingue supportate" },
  { id: "45", data: "2026-08-13", en: "“Ask for a critique” sits on the public page of a published work — structured feedback where the work is seen", it: "«Chiedo una critica» sta sulla pagina pubblica del lavoro: un giudizio strutturato dove il lavoro si guarda" },
  { id: "74", data: "2026-08-13", en: "The blog publishes with real cover images, verified down to the social preview", it: "Il blog esce con copertine vere, verificate fino all'anteprima social" },
  { id: "75", data: "2026-08-13", en: "Fixed: the navigation no longer duplicates the link to Home", it: "Corretto: la navigazione non duplica più il collegamento alla Home" },
  { id: "118", data: "2026-08-12", en: "The Planner is a first-class path in the Dashboard and opens its configurator directly", it: "Il Planner è un percorso a pieno titolo della Dashboard e apre direttamente il suo configuratore" },
  { id: "124", data: "2026-08-12", en: "In the Planner you can move any page — even a single week or day — first, up, down or last, instantly even in very long documents", it: "Nel Planner qualunque pagina — anche una settimana o un giorno — si porta prima, su, giù o in fondo, all'istante anche nei documenti lunghissimi" },
  { id: "65", data: "2026-08-09", en: "The music engine was chosen by comparing established open libraries, on licence and quality", it: "Il motore musicale è stato scelto confrontando librerie aperte affermate, per licenza e qualità" },
  { id: "77", data: "2026-08-09", en: "The sign-up page presents the product properly instead of a bare form", it: "La pagina d'ingresso presenta il prodotto come si deve, non un modulo spoglio" },
  { id: "L10", data: "2026-08-09", en: "A music engine for original soundtracks, built on an open model with a verified licence", it: "Un motore musicale per colonne sonore originali, costruito su un modello aperto con licenza verificata" },
  { id: "103", data: "2026-08-08", en: "Fixed: buying Ultra granted 5 GB of storage instead of the promised 100 GB", it: "Corretto: chi comprava Ultra riceveva 5 GB di spazio invece dei 100 promessi" },
  { id: "62", data: "2026-08-08", en: "Real text effects, applied directly on the canvas", it: "Effetti veri sul testo, direttamente sulla tela" },
  { id: "83", data: "2026-08-08", en: "Fixed: after applying an effect, changing the text colour could leave white text on a white page — the colour now follows what you chose", it: "Corretto: dopo un effetto, cambiare il colore del testo poteva lasciare bianco su bianco — ora il colore segue quello che scegli" },
  { id: "85", data: "2026-08-08", en: "An assistant can draft replies to support tickets; a person always reviews and sends them", it: "Un assistente prepara le bozze di risposta ai ticket; una persona le rivede e le invia, sempre" },
  { id: "86", data: "2026-08-08", en: "Planner Studio: digital, print and KDP profiles, 7 formats, 4 layout systems, year, month, week and day pages, trackers, notes and bookmarks — with a theme library", it: "Planner Studio: profili digitale, stampa e KDP, 7 formati, 4 sistemi di impaginazione, pagine anno, mese, settimana e giorno, tracker, note e segnalibri — con la libreria dei temi" },
  { id: "87", data: "2026-08-08", en: "Community left the sidebar and lives under the avatar menu: the sidebar is for creating", it: "«Community» esce dalla barra laterale e va sotto l'avatar: la barra serve a creare" },
  { id: "88", data: "2026-08-08", en: "Your AI quota follows your plan", it: "La quota AI segue il tuo piano" },
  { id: "84", data: "2026-08-07", en: "The background image can no longer be dragged out of place by accident", it: "L'immagine di sfondo non si sposta più per sbaglio" },
  { id: "51", data: "2026-08-05", en: "Settings now lives in the menu under your avatar, with your personal things", it: "«Impostazioni» ora sta nel menu sotto il tuo avatar, con le cose tue" },
  { id: "52", data: "2026-08-05", en: "Rewards moved under the avatar menu too, next to Settings", it: "Anche «Premi» è passato nel menu sotto l'avatar, accanto a «Impostazioni»" },
];
