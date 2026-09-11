// ─────────────────────────────────────────────────────────────────────────────
// I CONTENUTI DELLE PAGINE-STRUMENTO, PER LINGUA (voce 183 tranche 2, 236).
//
// Forma PIATTA (chiavi `collage.h1`, `collage.lead`, …): è la forma che
// `scripts/traduci-roadmap.mjs` sa leggere con `--modulo`, senza riscrivere
// il generatore. `it` sono i testi delle pagine di oggi, spostati parola per
// parola; `en` è scritto a mano. Le altre 34 lingue nascono dal generatore e
// stanno in `BOZZE_NON_VERIFICATE` finché una persona non le rilegge.
//
// ⚠️ Questo file non importa niente da Next: lo legge il generatore da fuori.
// ─────────────────────────────────────────────────────────────────────────────

export interface BloccoStrumento {
  title: string;
  text: string;
}

export type ContenutiStrumenti = {
  "avvisoBozza": string;
  "nav.collage": string;
  "nav.diagrammi": string;
  "nav.sottotitoli": string;
  "nav.genera-immagini": string;
  "nav.rimuovi-sfondo": string;
  "nav.converti-video-audio": string;
  "collage.meta.title": string;
  "collage.meta.description": string;
  "collage.meta.ogDescription": string;
  "collage.h1": string;
  "collage.lead": string;
  "collage.cta.label": string;
  "collage.cta.note": string;
  "collage.features": BloccoStrumento[];
  "collage.limits": string[];
  "diagrammi.meta.title": string;
  "diagrammi.meta.description": string;
  "diagrammi.meta.ogDescription": string;
  "diagrammi.h1": string;
  "diagrammi.lead": string;
  "diagrammi.cta.label": string;
  "diagrammi.cta.note": string;
  "diagrammi.features": BloccoStrumento[];
  "diagrammi.limits": string[];
  "sottotitoli.meta.title": string;
  "sottotitoli.meta.description": string;
  "sottotitoli.meta.ogDescription": string;
  "sottotitoli.h1": string;
  "sottotitoli.lead": string;
  "sottotitoli.cta.label": string;
  "sottotitoli.cta.note": string;
  "sottotitoli.features": BloccoStrumento[];
  "sottotitoli.limits": string[];
};

/** I testi di uno strumento, raggruppati per chi legge il codice. */
export const testiStrumento = (
  t: ContenutiStrumenti,
  slug: "collage" | "diagrammi" | "sottotitoli",
) => ({
  h1: t[`${slug}.h1`],
  lead: t[`${slug}.lead`],
  cta: { label: t[`${slug}.cta.label`], note: t[`${slug}.cta.note`] },
  meta: {
    title: t[`${slug}.meta.title`],
    description: t[`${slug}.meta.description`],
    ogDescription: t[`${slug}.meta.ogDescription`],
  },
  features: t[`${slug}.features`],
  limits: t[`${slug}.limits`],
});

const it: ContenutiStrumenti = {
  "avvisoBozza": "Questa traduzione è una bozza non ancora rileggeta da una persona: può contenere errori.",
  "nav.collage": "Collage",
  "nav.diagrammi": "Diagrammi",
  "nav.sottotitoli": "Sottotitoli",
  "nav.genera-immagini": "Genera immagini",
  "nav.rimuovi-sfondo": "Rimuovi sfondo",
  "nav.converti-video-audio": "Converti video in audio",

  "collage.meta.title": "Collage di foto online gratis · Immaginia",
  "collage.meta.description":
    "Crea un collage di foto online gratis: otto disposizioni pronte, quattro formati, spazio fra le foto regolabile. Senza filigrana e senza account.",
  "collage.meta.ogDescription":
    "Otto disposizioni, quattro formati, ogni cella è una cornice vera in cui trascinare la foto. Gratis, senza filigrana.",
  "collage.h1": "Collage di foto",
  "collage.lead":
    "Scegli una disposizione, trascina dentro le foto e sistemale. Le celle non sono buchi in un'immagine: sono cornici vere, quindi la foto si sposta e si ingrandisce dentro la sua casella senza muovere le altre.",
  "collage.cta.label": "Fai un collage adesso",
  "collage.cta.note": "Si apre nel browser, senza account.",
  "collage.features": [
    {
      title: "Otto disposizioni pronte",
      text: "Due affiancate, due impilate, quattro a griglia, nove a griglia, una grande con due piccole, una sopra e tre sotto, striscia di tre, e il formato storia. Si clicca, non si disegna.",
    },
    {
      title: "Quattro formati",
      text: "Quadrato 1:1 per il feed, verticale 4:5, storia 9:16 e orizzontale 3:2. Il collage si dispone nel foglio da solo, centrato e col suo margine.",
    },
    {
      title: "Ogni cella è una cornice",
      text: "Ci trascini dentro una foto e si adatta da sola, tagliata e non stirata. Doppio clic e la sposti DENTRO la cella col mouse, senza spostare la cella.",
    },
    {
      title: "O le scegli tutte insieme",
      text: "«Riempi con più foto»: le selezioni in blocco e vanno nelle celle vuote in ordine di lettura, dall'alto a sinistra. Nove foto in una griglia 3×3 sono un'operazione, non nove.",
    },
    {
      title: "Lo spazio fra le foto si regola",
      text: "Da zero — foto attaccate, come un mosaico — fino a una cornice bianca larga. È un cursore, si vede mentre si muove.",
    },
    {
      title: "Resta un progetto modificabile",
      text: "Un collage non è un'immagine finita: sopra ci metti testo, forme, un logo. E riaprendolo le foto sono dove le avevi messe, non ricentrate.",
    },
    {
      title: "Esci in PNG, JPG, WebP, SVG o PDF",
      text: "Senza filigrana. WebP pesa circa un terzo in meno a parità di occhio, e il PDF serve se lo porti in stampa.",
    },
  ],
  "collage.limits": [
    "Le foto le carichi tu dal tuo computer: qui non c'è un archivio di immagini a pagamento da cui pescare.",
    "Un progetto molto grande con decine di foto ad altissima risoluzione resta pesante da modificare: è il browser che disegna, non un server.",
    "Le disposizioni sono otto, scelte fra quelle che si usano davvero. Se ti serve una griglia diversa, le cornici si disegnano anche a mano una per una.",
    "Nella demo il lavoro non si salva: per ritrovarlo domani serve un account, che è gratuito.",
  ],

  "diagrammi.meta.title": "Diagrammi di flusso online gratis · Immaginia",
  "diagrammi.meta.description":
    "Crea diagrammi di flusso e organigrammi online gratis: sei forme, tre tipi di connettore, le linee seguono le caselle quando le sposti. Senza account.",
  "diagrammi.meta.ogDescription":
    "Sposti una casella e la linea la segue. Sistemazione automatica a livelli, tre tipi di connettore. Gratis, senza filigrana.",
  "diagrammi.h1": "Diagrammi di flusso",
  "diagrammi.lead":
    "Caselle e frecce che restano attaccate. Sposti un passaggio e le linee lo seguono; lo cancelli e le frecce che ci arrivavano se ne vanno con lui, invece di restare appese nel vuoto.",
  "diagrammi.cta.label": "Fai un diagramma adesso",
  "diagrammi.cta.note": "Si apre nel browser, senza account.",
  "diagrammi.features": [
    {
      title: "Le forme che significano qualcosa",
      text: "Processo, decisione, inizio/fine, dati, documento e database: le sei del linguaggio dei diagrammi di flusso, ognuna con scritto a cosa serve. «Decisione» è un rombo perché ha due uscite, non per bellezza.",
    },
    {
      title: "Tre tipi di connettore",
      text: "Dritto, squadrato e curvo. Il dritto per uno schema fitto, lo squadrato per una pianta ordinata, il curvo quando le linee si incrociano molto.",
    },
    {
      title: "Il connettore non si stacca per sbaglio",
      text: "È legato alle due forme, non a due punti sul foglio. Trascinando una casella all'altro capo del disegno la freccia la segue e si ricalcola: non resta indietro puntando dove la casella era.",
    },
    {
      title: "Si sistema da solo",
      text: "Un comando dispone le caselle a livelli seguendo il verso delle frecce, e le linee che passerebbero sopra una casella la scavalcano. Serve dopo mezz'ora di modifiche, quando lo schema è giusto e il disegno è un groviglio.",
    },
    {
      title: "Etichette sulle frecce, e caselle allineate",
      text: "Su un connettore ci scrivi la parola che gli serve — «sì», «no», «se fallisce». E allinea/distribuisci mette le caselle in fila con spazi uguali: un diagramma si legge quando è allineato.",
    },
    {
      title: "È un progetto, non un'immagine",
      text: "Sopra e attorno al diagramma ci metti quello che vuoi — un titolo, un logo, una legenda colorata — perché è lo stesso editor. Ed esce in PNG, SVG o PDF: l'SVG resta nitido a qualunque ingrandimento.",
    },
  ],
  "diagrammi.limits": [
    "Il testo dentro una casella è un elemento di testo appoggiato sopra, non incorporato nella forma: si scrive e si sposta, ma non cresce da solo con le parole. È in coda.",
    "Non si importa da Visio o da draw.io: un diagramma che hai già fatto altrove va rifatto qui, oppure incollato come immagine e non sarà più modificabile.",
    "Le icone tecniche ci sono — server, database, nuvole, rete, router, dispositivi — e si ricolorano come ogni forma. Alcune parole italiane comuni le traduce la ricerca da sé (nuvola, rete, dispositivi, stampante, telefono, cartella, lucchetto, scudo): per le altre può servire cercare in inglese, perché i nomi delle icone lo sono. Un limite vero resta: «firewall» non ha un'icona sua.",
    "La sistemazione automatica ragiona sul verso delle frecce. Su un diagramma con molti anelli — passaggi che tornano indietro — il risultato è ordinato ma non sempre quello che avresti scelto tu.",
    "Nella demo il lavoro non si salva: per ritrovarlo domani serve un account, che è gratuito.",
  ],

  "sottotitoli.meta.title": "Sottotitoli automatici gratis · Immaginia",
  "sottotitoli.meta.description":
    "Sottotitoli automatici dall'audio, gratis e sul tuo computer: l'audio non esce mai dal browser. Esporta SRT e VTT, o imprimili nel video.",
  "sottotitoli.meta.ogDescription":
    "La trascrizione gira nel tuo browser: l'audio non viene caricato da nessuna parte. SRT, VTT o impressi nel video.",
  "sottotitoli.h1": "Sottotitoli per i tuoi video",
  "sottotitoli.lead":
    "Scritti a mano, incollati da un copione o trascritti dall'audio. La trascrizione gira sul tuo computer: l'audio non viene caricato su nessun server, nostro o di altri — non perché lo promettiamo, ma perché non esce dal browser.",
  "sottotitoli.cta.label": "Apri lo Studio Video",
  "sottotitoli.cta.note": "Si apre nel browser, senza account.",
  "sottotitoli.features": [
    {
      title: "Trascrizione dall'audio, in locale",
      text: "Un modello di riconoscimento vocale scaricato una volta e tenuto in cache. Il pannello dice quanto scarica e quanto ci vuole prima di cominciare, invece di lasciarti davanti a una rotellina.",
    },
    {
      title: "Il sottotitolo segue la voce",
      text: "Ogni riga ha un da e un a in secondi, modificabili a mano. «Vai» porta il video esattamente lì, così si controlla la sincronia sentendola invece di calcolarla.",
    },
    {
      title: "Da un copione già scritto",
      text: "Se il testo lo hai già, lo incolli e «Dividi sul video» lo distribuisce sulla durata. Per un parlato preparato è più veloce e più preciso di qualunque trascrizione automatica.",
    },
    {
      title: "SRT e VTT, i formati che tutti aprono",
      text: "Importi i sottotitoli fatti altrove ed esporti nei due formati che YouTube, i lettori e i social accettano. Nessun formato nostro da cui non si esce.",
    },
    {
      title: "Oppure impressi nel video",
      text: "Scritti dentro l'immagine: si vedono anche dove nessun lettore carica un file di sottotitoli — cioè su quasi tutti i social. E se l'impressione non riesce, il video esce comunque, senza, e te lo dice.",
    },
    {
      title: "Ti avvisa quando sono illeggibili",
      text: "Righe troppo lunghe, tempi sovrapposti, un sottotitolo che dura tre decimi di secondo. Sono i difetti che non si notano scrivendo e si notano solo guardando il video finito.",
    },
  ],
  "sottotitoli.limits": [
    "La trascrizione automatica si confonde con rumore di fondo, accenti marcati e voci sovrapposte: vanno riletti prima di pubblicare. Dirlo adesso è più utile che scoprirlo dopo.",
    "Il modello è il più piccolo della sua famiglia — 42 MB, scaricati una volta sola. È la scelta che rende la trascrizione possibile nel browser di tutti; su un audio difficile un modello grande sul server di qualcun altro farebbe meglio, e in cambio avrebbe la tua voce.",
    "Gira sul tuo computer: su una macchina lenta o su un telefono di qualche anno la trascrizione di un video lungo richiede pazienza. È il prezzo del non caricare l'audio da nessuna parte.",
    "Non traduce: i sottotitoli escono nella lingua in cui si parla.",
    "Lo Studio Video lavora nel browser e non salva i tuoi filmati sui nostri server: chiudendo la pagina il montaggio si perde. Esporta prima di uscire.",
  ],
};

const en: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",

  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description":
    "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription":
    "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead":
    "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],

  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description":
    "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription":
    "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead":
    "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],

  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description":
    "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription":
    "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead":
    "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "es" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica es
const es: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "fr" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica fr
const fr: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "de" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica de
const de: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "pt" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica pt
const pt: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "nl" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica nl
const nl: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "pl" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica pl
const pl: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "ro" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ro
const ro: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "el" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica el
const el: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "sv" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica sv
const sv: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "cs" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica cs
const cs: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "sq" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica sq
const sq: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "fi" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica fi
const fi: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "ru" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ru
const ru: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "be" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica be
const be: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "uk" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica uk
const uk: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "hu" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica hu
const hu: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "bg" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica bg
const bg: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "ca" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ca
const ca: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "eu" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica eu
const eu: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "da" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica da
const da: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "hr" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica hr
const hr: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "et" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica et
const et: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "ga" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ga
const ga: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "lv" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica lv
const lv: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "lt" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica lt
const lt: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "mt" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica mt
const mt: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "sk" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica sk
const sk: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "sl" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica sl
const sl: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "no" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica no
const no: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "is" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica is
const is: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "ar" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ar
const ar: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "zh" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica zh
const zh: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "ja" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ja
const ja: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "ko" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ko
const ko: ContenutiStrumenti = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "nav.collage": "Photo collage",
  "nav.diagrammi": "Flowcharts",
  "nav.sottotitoli": "Subtitles",
  "nav.genera-immagini": "AI images",
  "nav.rimuovi-sfondo": "Remove background",
  "nav.converti-video-audio": "Video to audio",
  "collage.meta.title": "Free online photo collage · Immaginia",
  "collage.meta.description": "Make a free photo collage online: eight ready layouts, four sizes, adjustable spacing between photos. No watermark, no account.",
  "collage.meta.ogDescription": "Eight layouts, four sizes, and every cell is a real frame you drop the photo into. Free, without a watermark.",
  "collage.h1": "Photo collage",
  "collage.lead": "Pick a layout, drop your photos in, and arrange them. The cells aren't holes in a picture: they are real frames, so a photo moves and zooms inside its box without disturbing the others.",
  "collage.cta.label": "Make a collage now",
  "collage.cta.note": "Opens in the browser, no account.",
  "diagrammi.meta.title": "Free online flowchart maker · Immaginia",
  "diagrammi.meta.description": "Create flowcharts and org charts online for free: six shapes, three connector types, lines follow boxes when you move them. No account.",
  "diagrammi.meta.ogDescription": "Move a box and the line follows it. Automatic layer layout, three connector types. Free, no watermark.",
  "diagrammi.h1": "Flowcharts",
  "diagrammi.lead": "Boxes and arrows that stay attached. Move a step and the lines follow it; delete it and the arrows that reached it go away with it, instead of hanging in the void.",
  "diagrammi.cta.label": "Draw a diagram now",
  "diagrammi.cta.note": "Opens in the browser, no account.",
  "sottotitoli.meta.title": "Free automatic subtitles · Immaginia",
  "sottotitoli.meta.description": "Automatic subtitles from audio, free and on your computer: the audio never leaves the browser. Export SRT and VTT, or burn them into the video.",
  "sottotitoli.meta.ogDescription": "Transcription runs in your browser: the audio is never uploaded anywhere. SRT, VTT, or burned into the video.",
  "sottotitoli.h1": "Subtitles for your videos",
  "sottotitoli.lead": "Written by hand, pasted from a script, or transcribed from audio. Transcription runs on your computer: the audio is never uploaded to any server, ours or anyone else's — not because we promise it, but because it never leaves the browser.",
  "sottotitoli.cta.label": "Open the Video Studio",
  "sottotitoli.cta.note": "Opens in the browser, no account.",
  "collage.features": [
    {
      title: "Eight ready layouts",
      text: "Two side by side, two stacked, four in a grid, nine in a grid, one big with two small, one over three, a strip of three, and the story format. You click it, you don't draw it.",
    },
    {
      title: "Four sizes",
      text: "Square 1:1 for the feed, vertical 4:5, story 9:16 and landscape 3:2. The collage arranges itself on the canvas, centred with its own margin.",
    },
    {
      title: "Every cell is a frame",
      text: "Drop a photo in and it fits by itself, cropped and never stretched. Double-click and you move the photo INSIDE the cell, without moving the cell.",
    },
    {
      title: "Or choose them all at once",
      text: "«Fill with photos» selects them in bulk and fills the empty cells in reading order, top left first. Nine photos in a 3×3 grid are one operation, not nine.",
    },
    {
      title: "The spacing is yours to set",
      text: "From zero — photos touching, like a mosaic — to a wide white frame. It's a slider, you see it while you move it.",
    },
    {
      title: "It stays an editable project",
      text: "A collage isn't a finished image: you add text, shapes, a logo on top. And when you reopen it, the photos are where you left them, not re-centred.",
    },
    {
      title: "Export to PNG, JPG, WebP, SVG or PDF",
      text: "No watermark. WebP weighs about a third less at the same visual quality, and PDF is there if you take it to print.",
    },
  ],
  "collage.limits": [
    "You upload the photos from your computer: there is no stock library to pick from here.",
    "A very large project with dozens of very high-resolution photos stays heavy to edit: it's the browser that draws, not a server.",
    "There are eight layouts, chosen among the ones people actually use. If you need a different grid, frames can also be drawn by hand, one by one.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "diagrammi.features": [
    {
      title: "Shapes that mean something",
      text: "Process, decision, start/end, data, document and database: the six of the flowchart language, each labelled with what it's for. «Decision» is a diamond because it has two exits, not for looks.",
    },
    {
      title: "Three connector types",
      text: "Straight, elbow and curved. Straight for a dense diagram, elbow for a tidy plan, curved when lines cross a lot.",
    },
    {
      title: "Connectors don't come loose by accident",
      text: "A connector is bound to the two shapes, not to two points on the canvas. Drag a box to the other end of the drawing and the arrow follows and recalculates: it isn't left behind pointing where the box used to be.",
    },
    {
      title: "It tidies itself up",
      text: "One command lays the boxes into layers following the direction of the arrows, and lines that would cross a box hop over it. You need it after half an hour of edits, when the logic is right and the drawing is a tangle.",
    },
    {
      title: "Labels on arrows, and aligned boxes",
      text: "On a connector you write the word it needs — «yes», «no», «if it fails». And align/distribute lines the boxes up with equal spacing: a diagram reads well when it's aligned.",
    },
    {
      title: "A project, not an image",
      text: "Around the diagram you add whatever you want — a title, a logo, a colour legend — because it's the same editor. And it exports to PNG, SVG or PDF: SVG stays sharp at any zoom.",
    },
  ],
  "diagrammi.limits": [
    "Text inside a box is a text element laid on top, not embedded in the shape: you write and move it, but it doesn't grow with the words by itself. It's on the list.",
    "You can't import from Visio or draw.io: a diagram made elsewhere gets redrawn here, or pasted as an image — and then it isn't editable anymore.",
    "Technical icons are there — servers, databases, clouds, networks, routers, devices — and they recolour like any shape. Common Italian words are translated by the search on their own (cloud, network, devices, printer, phone, folder, lock, shield): for the rest you may need to search in English, because the icon names are English. One real limit remains: «firewall» has no icon of its own.",
    "The automatic layout reasons on the direction of the arrows. On a diagram with many loops — steps that go back — the result is tidy but not always what you would have picked.",
    "In the demo your work isn't saved: to find it again tomorrow you need an account, which is free.",
  ],
  "sottotitoli.features": [
    {
      title: "Transcription from audio, locally",
      text: "A speech recognition model downloaded once and kept in cache. The panel tells you how much it downloads and how long it takes before starting, instead of leaving you in front of a spinner.",
    },
    {
      title: "The subtitle follows the voice",
      text: "Every line has a from and a to in seconds, editable by hand. «Go» takes the video exactly there, so you check the sync by hearing it instead of calculating it.",
    },
    {
      title: "From a script you already have",
      text: "If the text is already written, paste it and «Split onto the video» spreads it over the duration. For prepared speech it's faster and more accurate than any automatic transcription.",
    },
    {
      title: "SRT and VTT, the formats everyone opens",
      text: "Import subtitles made elsewhere and export in the two formats YouTube, players and social networks accept. No format of ours you can't get out of.",
    },
    {
      title: "Or burned into the video",
      text: "Written into the picture: they show even where no player loads a subtitle file — that is, on almost every social network. And if burning fails, the video still exports without them, and it says so.",
    },
    {
      title: "It warns you when they're unreadable",
      text: "Lines too long, overlapping timings, a subtitle that lasts a third of a second. These are the mistakes you don't notice while writing and only notice watching the finished video.",
    },
  ],
  "sottotitoli.limits": [
    "Automatic transcription gets confused by background noise, strong accents and overlapping voices: subtitles need a read-through before publishing. Saying it now is more useful than finding out later.",
    "The model is the smallest of its family — 42 MB, downloaded once. That choice is what makes transcription possible in everyone's browser; on hard audio a bigger model on somebody else's server would do better — and in exchange it would have your voice.",
    "It runs on your computer: on a slow machine or a phone from a few years ago, transcribing a long video takes patience. That's the price of not uploading the audio anywhere.",
    "It doesn't translate: subtitles come out in the language being spoken.",
    "The Video Studio works in the browser and doesn't save your footage on our servers: closing the page loses the edit. Export before you leave.",
  ],
};

/** Le lingue che hanno un testo scritto a mano. Le altre 34 sono bozze del generatore: l'ancora di inserzione la cerca il generatore. */
export const CONTENUTI: Record<string, ContenutiStrumenti> = { en, it, es, fr, de, pt, nl, pl, ro, el, sv, cs, sq, fi, ru, be, uk, hu, bg, ca, eu, da, hr, et, ga, lv, lt, mt, sk, sl, no, is, ar, zh, ja, ko };

/** Le lingue scritte a mano. Le altre 34 sono bozze del generatore. */
export const BOZZE_NON_VERIFICATE: readonly string[] = ["es","fr","de","pt","nl","pl","ro","el","sv","cs","sq","fi","ru","be","uk","hu","bg","ca","eu","da","hr","et","ga","lv","lt","mt","sk","sl","no","is","ar","zh","ja","ko"];

/** La lingua base. Non è un ripiego: è la lingua nativa del prodotto. */
export const LINGUA_BASE = "en";

/** Dal codice lingua ai contenuti, con ripiego sull'inglese (copia della roadmap). */
export const contenutiPerLingua = (
  lingua: string | null | undefined,
): ContenutiStrumenti => {
  const corta = String(lingua ?? "").trim().toLowerCase().slice(0, 2);
  return CONTENUTI[corta] ?? CONTENUTI[LINGUA_BASE];
};

export const LINGUE_TRADOTTE = Object.keys(CONTENUTI);
