// ─────────────────────────────────────────────────────────────────────────────
// IL BLOG (29/7 — richiesta di Marco).
//
// ── PERCHÉ ESISTE, IN UNA RIGA ──
// Il changelog racconta le FUNZIONI, e nessuno cerca su Google «anteprime dei
// livelli corrette». Cercano «che misura ha una storia Instagram» e «come
// togliere lo sfondo gratis». Il blog risponde a quelle domande, e chi arriva
// per la risposta resta per l'editor.
//
// ── DOVE VIVONO GLI ARTICOLI, E PERCHÉ NON NEL DATABASE ──
// Qui, in un modulo dati tipizzato, come il changelog. Tre ragioni:
// · **niente markup libero salvato nel database** — regola del progetto: dai
//   contenuti si genera l'HTML nel codice, sempre. Un articolo che arriva dal
//   database con dentro dell'HTML è una pagina pubblica che può rompersi o
//   diventare un rischio;
// · un articolo è **contenuto strutturato**, non un blocco di testo: paragrafi,
//   titoli, elenchi, citazioni. Il tipo qui sotto lo dice, quindi un articolo
//   sbagliato non compila invece di rendersi male;
// · **zero letture del database** per una pagina pubblica. È il modo esatto in
//   cui il 26/7 è finita la quota Neon: pagine pubbliche che leggono a ogni
//   visita, moltiplicate per ogni crawler.
//
// ── LA LINGUA STA SULL'ARTICOLO, NON NEL SISTEMA ──
// Marco: «il blog sarà in tutte le lingue del mondo». L'interfaccia oggi ne
// parla **32, tutte europee** — manca il cinese, l'arabo, l'hindi, lo swahili.
// Se il blog assumesse quelle 32 nascerebbe già stretto. Quindi `lang` è una
// stringa BCP-47 qualunque: il giorno che si scrive un articolo in swahili non
// serve toccare niente qui.
// ─────────────────────────────────────────────────────────────────────────────

/** Un pezzo di articolo. Struttura, non markup: vedi la testa del file. */
export type BlocoArticolo =
  | { tipo: "paragrafo"; testo: string }
  | { tipo: "titolo"; testo: string }
  // La sottosezione (voce 265): il `titolo` è l'H2 di sezione, questa è
  // l'H3 — la piramide SEO senza salti di livello. Nasce per gli articoli
  // scritti con l'AI, ma è un blocco del blog, quindi di tutti.
  | { tipo: "sottotitolo"; testo: string }
  | { tipo: "elenco"; voci: string[] }
  | { tipo: "citazione"; testo: string; fonte?: string }
  // Un'immagine DENTRO il corpo (voce 265). ⚠️ `alt` obbligatorio, stessa
  // ragione della copertina: senza testo alternativo la sanificazione
  // scarta il blocco — un'immagine muta non entra in una pagina pubblica.
  | {
      tipo: "immagine";
      src: string;
      alt: string;
      didascalia?: string;
      tags?: string[];
    }
  /** Una tabella semplice: intestazioni e righe. Serve alle misure dei social. */
  | { tipo: "tabella"; intestazioni: string[]; righe: string[][] };

/**
 * L'immagine in cima all'articolo (4/8, voce 24 — Marco vuole pubblicarne uno
 * con l'immagine in cima).
 *
 * ── ⚠️ PERCHÉ UN CAMPO E NON UN BLOCCO DI `corpo` ──
 * Sono due cose che si somigliano e rispondono a domande diverse. Un blocco sta
 * **dentro** il corpo, quindi sotto titolo e descrizione: non è una copertina,
 * ed è invisibile a chi non apre l'articolo. La copertina invece deve fare
 * **tre** mestieri con un dato solo: l'immagine in cima, la **miniatura
 * nell'indice** e l'**anteprima social**. Un blocco può fare solo il primo.
 *
 * ── E PERCHÉ `alt` NON È FACOLTATIVO ──
 * Un'immagine senza testo alternativo è un buco per chi usa un lettore di
 * schermo e per chi ha la rete lenta. Renderlo opzionale significa che il primo
 * articolo scritto di fretta ne farà a meno, e sarà pubblico. Il tipo lo
 * pretende, così l'articolo senza `alt` **non compila**.
 */
export interface Copertina {
  /**
   * Indirizzo dell'immagine.
   *
   * ⚠️ Non un URL qualunque: la sanificazione accetta solo un **percorso
   * interno** (`/qualcosa`) o gli host dei nostri caricamenti. Un indirizzo
   * esterno libero in una pagina pubblica è un contenuto che cambia sotto di
   * noi — e nel caso peggiore un pixel che traccia i lettori dal nostro
   * dominio, cioè esattamente ciò che la pagina privacy dichiara di non fare.
   */
  src: string;
  /** Testo alternativo. Obbligatorio: vedi sopra. */
  alt: string;
  /**
   * La riga sotto l'immagine (voce 265). Facoltativa: la copertina è nata
   * senza, e gli articoli di prima restano tali. L'AI la produce sempre.
   */
  didascalia?: string;
  /**
   * Le etichette dell'immagine (voce 265: «le immagini devono avere i tags»).
   * Descrivono il soggetto per chi cerca e per chi riorganizza il blog.
   */
  tags?: string[];
}

export interface Articolo {
  /** Parte finale dell'indirizzo: `/blog/<slug>`. Minuscolo, trattini. */
  slug: string;
  /** BCP-47. Non è limitato alle lingue dell'interfaccia: vedi la testa. */
  lang: string;
  /** `YYYY-MM-DD`: si formatta al momento, senza dipendere dalla lingua. */
  data: string;
  titolo: string;
  /**
   * La riga che compare nei motori di ricerca e nell'anteprima social.
   *
   * Sotto i 160 caratteri perché oltre Google la tronca — e una descrizione
   * troncata a metà frase è peggio di una corta. Il controllo automatico
   * dell'audit SEO la misura, quindi non è un consiglio: è un limite.
   */
  descrizione: string;
  /** L'immagine in cima, la miniatura dell'indice e l'anteprima social. */
  copertina?: Copertina;
  corpo: BlocoArticolo[];
  /**
   * L'articolo risponde a questa domanda di ricerca.
   *
   * Non è una parola chiave da infilare nel testo: è il promemoria di **perché**
   * l'articolo esiste. Un articolo che non risponde a nessuna domanda vera è
   * un comunicato stampa, e il blog non serve a quello.
   */
  domanda: string;
  /**
   * Le etichette dell'articolo (voce 265: i «tags» che Marco dà in input e
   * quelli che il modello aggiunge). Non entrano nell'indirizzo e non
   * sostituiscono le categorie: sono i termini con cui l'articolo si ritrova.
   */
  tags?: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// I PRIMI ARTICOLI.
//
// Sono VERI e verificabili: nessuna storia inventata, nessuna testimonianza che
// non abbiamo. Il primo nasce dal lavoro di ieri — le ventisette misure dei
// social, controllate una a una contro una tabella 2026 — ed è esattamente il
// tipo di pagina che qualcuno cerca davvero.
// ─────────────────────────────────────────────────────────────────────────────
export const ARTICOLI: Articolo[] = [
  // ── IL PRIMO ARTICOLO CON LA COPERTINA (13/8, voce 74) ──────────────────────
  // Il campo `copertina` esiste dal 4/8 (voce 24) e fino a oggi **nessun
  // articolo lo usava**: la roadmap diceva «fatto», il codice era pronto, e la
  // cosa che Marco aveva chiesto — vederlo funzionare — non era successa.
  //
  // ── PERCHÉ QUESTO ARGOMENTO E NON UN ALTRO ──
  // Serviva un articolo che avesse una ragione di esistere anche senza la voce
  // di roadmap. «Che differenza c'è fra PNG e JPG» è una domanda che la gente
  // fa davvero, e la risposta la conosciamo per costruzione: l'editor esporta
  // in tutti e quattro i formati di cui parla. Ogni affermazione sul prodotto
  // qui sotto è verificabile in `features/editor/utils/editor-exporters.ts` —
  // le qualità, il PDF a tripla risoluzione, il controllo sul WebP.
  //
  // ── E I NUMERI SONO MISURATI, NON RICORDATI ──
  // I pesi citati nel paragrafo sul WebP vengono da una misura su **questa
  // stessa copertina**, che `scripts/gen-blog-cover.mjs` ristampa a ogni corsa:
  // 67 839 B consegnati in PNG, circa 28 kB in WebP con qualita 90, 52 620 B in
  // JPEG. Chi legge può ricontrollarli scaricando il file, ed è il motivo per
  // cui l'esempio è la copertina e non una foto che nessuno ha.
  //
  // ── ⚠️ E PERCHÉ UN PNG, IN UN ARTICOLO CHE CONSIGLIA IL WEBP ──
  // Perché **Satori non sa aprire i WebP**, e `blog/[slug]/og-image` disegna
  // con Satori. Verificato isolando la domanda dalla rete, con lo stesso
  // disegno passato come `data:` URI nei tre formati: PNG e JPEG vengono
  // disegnati, il WebP si ferma con `u2 is not iterable`. Quindi qui il
  // formato è un **requisito**, non una preferenza: un WebP darebbe
  // un'anteprima social vuota anche una volta pubblicato.
  //
  // ⚠️ NON CONFONDERLO CON L'ALTRA COSA, che mi ha ingannato per un giro:
  // in locale l'anteprima esce a tinta unita **qualunque sia il formato**,
  // perché la rotta risolve la copertina su `CANONICAL_ORIGIN` — l'origine
  // pubblica, scelta apposta per non fidarsi dell'intestazione `Host` — e una
  // copertina appena scritta lì non c'è ancora: 404. Sono due fatti diversi
  // con lo stesso sintomo, e il secondo sparisce da solo al rilascio.
  // `tests/blog.test.ts` tiene il tetto: se un giorno la copertina venisse
  // rigenerata molto più pesante, la frase diventerebbe falsa in silenzio.
  {
    slug: "png-jpg-webp-svg-quale-formato-usare",
    lang: "it",
    data: "2026-08-13",
    titolo: "PNG, JPG, WebP o SVG: quale formato scegliere",
    descrizione:
      "Quattro formati, quattro mestieri: quando serve la trasparenza, quando conviene il vettoriale, e perché il file più piccolo non è sempre quello giusto.",
    domanda: "meglio PNG o JPG? e quando servono WebP e SVG?",
    copertina: {
      src: "/blog/png-jpg-webp-svg.png",
      alt: "Quattro schede affiancate, una per formato: PNG sopra la scacchiera della trasparenza, JPG e WebP con la stessa sfumatura fotografica, SVG con una curva e i suoi punti di ancoraggio.",
    },
    corpo: [
      {
        tipo: "paragrafo",
        testo:
          "Quando premi «Salva», l'editor ti fa una domanda che sembra un dettaglio tecnico e non lo è: in che formato. Sbagliare non dà errore — il file si scarica e sembra a posto. Te ne accorgi dopo, quando il logo che doveva stare su fondo colorato arriva con un rettangolo bianco intorno, o quando una locandina da due megabyte non entra in un'email.",
      },
      { tipo: "titolo", testo: "La risposta corta" },
      {
        tipo: "elenco",
        voci: [
          "Una fotografia, e basta: JPG.",
          "Un disegno, un logo, uno schema, o qualsiasi cosa debba avere lo sfondo trasparente: PNG.",
          "La stessa cosa, ma destinata a un sito: WebP.",
          "Un logo o un'icona che dovrà essere ingrandita chissà quanto: SVG.",
        ],
      },
      {
        tipo: "paragrafo",
        testo:
          "Il resto dell'articolo spiega perché, e soprattutto che cosa si rompe quando si sceglie l'altro.",
      },
      { tipo: "titolo", testo: "PNG — quello che non butta via niente" },
      {
        tipo: "paragrafo",
        testo:
          "Il PNG comprime senza perdere: i pixel che rimetti fuori sono esattamente quelli che avevi messo dentro, anche dopo dieci salvataggi di fila. Ed è quello che sa dire «qui non c'è niente», cioè la trasparenza. È il motivo per cui un logo si esporta in PNG: su una pagina rossa deve restare un logo, non un francobollo bianco.",
      },
      {
        tipo: "paragrafo",
        testo:
          "Il prezzo lo paga sulle fotografie. Non perdere niente vuol dire descrivere ogni sfumatura una per una, e una foto è fatta quasi soltanto di sfumature: lo stesso scatto in PNG pesa parecchie volte il suo JPG senza che si veda meglio.",
      },
      { tipo: "titolo", testo: "JPG — quello nato per le fotografie" },
      {
        tipo: "paragrafo",
        testo:
          "Il JPG butta via delle informazioni, ed è esattamente il suo mestiere: butta via quelle che l'occhio non nota, e in una fotografia sono tantissime. Su una foto il risultato è ottimo e il file è piccolo.",
      },
      {
        tipo: "paragrafo",
        testo:
          "Su un disegno no. Dove il colore cambia di colpo — il bordo di una lettera, la linea netta di un logo — la compressione lascia un alone sporco, e più si stringe più si vede. E il JPG non conosce la trasparenza: quello che era vuoto diventa bianco.",
      },
      {
        tipo: "paragrafo",
        testo:
          "C'è una seconda trappola, più lenta: ogni volta che riapri un JPG e lo risalvi, butta via un altro po'. Un file passato per cinque modifiche non torna più indietro. Se un lavoro dovrà essere ripreso, il file di lavoro non è il JPG.",
      },
      { tipo: "titolo", testo: "WebP — la stessa immagine, molto più leggera" },
      {
        tipo: "paragrafo",
        testo:
          "Il WebP fa tutti e due i mestieri: sa comprimere con perdita come il JPG e senza perdita come il PNG, e in entrambi i casi conosce la trasparenza. A parità di resa il file è più piccolo, e la differenza non è di poco.",
      },
      {
        tipo: "paragrafo",
        testo:
          "Un esempio che puoi controllare da solo, perché è in questa pagina: la copertina qui sopra è larga 1200 × 630, la serviamo in PNG e pesa 66 kB. Una versione WebP a qualita 90 pesa circa 28 kB — meno della meta, con una resa visivamente equivalente ma non con pixel identici.",
      },
      {
        tipo: "paragrafo",
        testo:
          "E allora perché non serviamo il WebP? Per un limite nostro, e conviene scriverlo invece di nasconderlo: il programma con cui disegniamo le anteprime per i social non sa aprire i WebP — gliene abbiamo dato uno e si è fermato con un errore. Finché non lo sistemiamo, questa copertina resta un PNG. È il genere di vincolo che decide un formato molto più spesso della teoria.",
      },
      {
        tipo: "paragrafo",
        testo:
          "C'è un ultimo numero che vale la pena guardare: la stessa copertina in JPG pesa 51 kB, cioè meno del PNG che ti stiamo servendo. Non l'abbiamo scelto lo stesso, perché sui bordi netti delle lettere — «PNG», «WebP» — il JPG lascia gli aloni di cui sopra. Il file più piccolo non è automaticamente quello giusto.",
      },
      { tipo: "titolo", testo: "SVG — quando il disegno deve poter crescere" },
      {
        tipo: "paragrafo",
        testo:
          "Gli altri tre sono griglie di pixel: oltre una certa dimensione si sgranano. L'SVG no, perché non contiene pixel — contiene le istruzioni per ridisegnare: questa linea, questo cerchio, questo colore. Lo stesso file va bene per un'icona da 16 pixel e per un manifesto lungo tre metri, e di solito è piccolissimo.",
      },
      {
        tipo: "paragrafo",
        testo:
          "Vale per i disegni: loghi, icone, schemi, grafici. Non per le fotografie — una foto dentro un SVG resta una foto infilata in un contenitore vettoriale, e non ci guadagna niente.",
      },
      { tipo: "titolo", testo: "In breve" },
      {
        tipo: "tabella",
        intestazioni: ["Formato", "Trasparenza", "Il suo mestiere"],
        righe: [
          ["PNG", "sì", "loghi, schermate, tinte piatte"],
          ["JPG", "no", "fotografie"],
          ["WebP", "sì", "tutto ciò che finisce su un sito"],
          ["SVG", "sì", "loghi e icone, a ogni misura"],
        ],
      },
      {
        tipo: "paragrafo",
        testo:
          "E al contrario, perché conta almeno altrettanto: il JPG non va sui testi e sui loghi, il PNG non va sulle fotografie grandi, l'SVG non va sulle fotografie. Il WebP lo aprono tutti i browser di oggi, ma non tutti i programmi da scrivania: se il file deve finire in mano a qualcun altro, chiedi prima.",
      },
      { tipo: "titolo", testo: "L'errore che abbiamo fatto noi" },
      {
        tipo: "paragrafo",
        testo:
          "Vale la pena raccontarlo, perché è invisibile e capita anche ai programmi seri. Fino al 26 luglio 2026 il nostro «Salva JPG» scaricava un PNG con l'estensione .jpg. La causa sta in una sigla: il tipo si scrive image/jpeg, e chiedere image/jpg non produce un errore — chi riceve la richiesta non riconosce la sigla e restituisce un PNG in silenzio. Il file si apriva benissimo, pesava parecchie volte il dovuto, e qualche programma che guarda dentro il file invece del nome lo rifiutava.",
      },
      {
        tipo: "paragrafo",
        testo:
          "L'abbiamo corretto, e con la correzione è arrivata una regola: dopo aver chiesto un formato si controlla che sia arrivato quello. Se il tuo browser non sapesse produrre un WebP, Immaginia te lo dice invece di darti un PNG travestito.",
      },
      { tipo: "titolo", testo: "Come si salva in Immaginia" },
      {
        tipo: "paragrafo",
        testo:
          "Dal menu di salvataggio trovi PNG, PNG con sfondo trasparente, JPG, WebP e SVG — e per i documenti il PDF, per le presentazioni il PowerPoint. Il PDF ha due varianti, e la differenza è reale: «standard» è leggera, per mandarlo via email; «stampa» ridisegna tutto a tripla risoluzione, perché su carta la differenza si vede. L'SVG è vettoriale davvero, non un PNG rinominato.",
      },
      {
        tipo: "citazione",
        testo:
          "Nel dubbio: PNG per i disegni, JPG per le fotografie, WebP quando la destinazione è un sito. E se il risultato ti sembra sbagliato, lo è — questi difetti si vedono a occhio, non serve un programma per misurarli.",
      },
    ],
  },
  {
    slug: "misure-immagini-social-2026",
    lang: "it",
    data: "2026-07-29",
    titolo: "Le misure giuste per ogni social, nel 2026",
    descrizione:
      "Instagram, TikTok, Facebook, YouTube, LinkedIn, X, Pinterest, WhatsApp: le misure in pixel di post, storie, copertine e foto profilo. Aggiornate e verificate.",
    domanda: "che misura deve avere un post per Instagram / TikTok / LinkedIn?",
    corpo: [
      {
        tipo: "paragrafo",
        testo:
          "Una misura sbagliata non dà errore da nessuna parte. Il file si carica benissimo: viene solo sgranato, o tagliato, e te ne accorgi a pubblicazione fatta — quando la testa della persona nella foto è finita fuori dall'anteprima. È il motivo per cui vale la pena partire dalla misura giusta invece di aggiustare dopo.",
      },
      {
        tipo: "paragrafo",
        testo:
          "Queste sono le misure che usiamo dentro Immaginia. Le abbiamo ricontrollate una a una a luglio 2026, e nel farlo ne abbiamo trovata una nostra sbagliata da anni: la copertina di Facebook, che davamo 820×312 e in realtà è 851×315. La raccontiamo perché è utile saperlo, non perché faccia bella figura.",
      },
      { tipo: "titolo", testo: "Instagram" },
      {
        tipo: "tabella",
        intestazioni: ["Cosa", "Misura in pixel"],
        righe: [
          ["Post quadrato", "1080 × 1080"],
          ["Post verticale", "1080 × 1350"],
          ["Post orizzontale", "1080 × 566"],
          ["Storia e Reel", "1080 × 1920"],
          ["Foto profilo", "320 × 320"],
        ],
      },
      {
        tipo: "paragrafo",
        testo:
          "Il verticale 1080 × 1350 occupa più schermo del quadrato a parità di scorrimento: è il motivo per cui chi pubblica spesso lo preferisce. La storia e il Reel condividono la stessa misura, ma tieni i testi lontani dai bordi: l'interfaccia dell'app copre la fascia in alto e quella in basso.",
      },
      { tipo: "titolo", testo: "TikTok" },
      {
        tipo: "tabella",
        intestazioni: ["Cosa", "Misura in pixel"],
        righe: [["Video e copertina", "1080 × 1920"]],
      },
      { tipo: "titolo", testo: "YouTube" },
      {
        tipo: "tabella",
        intestazioni: ["Cosa", "Misura in pixel"],
        righe: [
          ["Miniatura del video", "1280 × 720"],
          ["Banner del canale", "2560 × 1440"],
        ],
      },
      {
        tipo: "paragrafo",
        testo:
          "Il banner del canale è il caso più ingannevole: 2560 × 1440 è la misura da caricare, ma la parte che si vede su tutti i dispositivi è molto più piccola e sta al centro. Se ci metti il logo negli angoli, su telefono sparisce.",
      },
      { tipo: "titolo", testo: "Facebook" },
      {
        tipo: "tabella",
        intestazioni: ["Cosa", "Misura in pixel"],
        righe: [
          ["Post quadrato", "1200 × 1200"],
          ["Post orizzontale", "1200 × 630"],
          ["Post verticale", "1080 × 1350"],
          ["Storia", "1080 × 1920"],
          ["Copertina", "851 × 315"],
          ["Foto profilo", "170 × 170"],
        ],
      },
      { tipo: "titolo", testo: "X, LinkedIn, Pinterest, WhatsApp" },
      {
        tipo: "tabella",
        intestazioni: ["Cosa", "Misura in pixel"],
        righe: [
          ["X · post orizzontale", "1600 × 900"],
          ["X · post quadrato", "1080 × 1080"],
          ["X · copertina", "1500 × 500"],
          ["LinkedIn · post orizzontale", "1200 × 627"],
          ["LinkedIn · post verticale", "627 × 1200"],
          ["LinkedIn · copertina profilo", "1584 × 396"],
          ["LinkedIn · copertina pagina", "1128 × 191"],
          ["Pinterest · pin", "1000 × 1500"],
          ["WhatsApp · stato", "1080 × 1920"],
        ],
      },
      {
        tipo: "paragrafo",
        testo:
          "LinkedIn ha due copertine diverse, e non è un dettaglio: quella del profilo di una persona (1584 × 396) e quella della pagina di un'azienda (1128 × 191) hanno proporzioni lontanissime. Usare l'una al posto dell'altra è l'errore più comune che vediamo.",
      },
      { tipo: "titolo", testo: "Come non doverle ricordare" },
      {
        tipo: "paragrafo",
        testo:
          "Dentro Immaginia queste misure sono già tutte pronte: premi «Post social» e scegli prima il social, poi la forma — quadrato, verticale, storia. La proporzione la vedi disegnata, così riconosci «verticale» senza dover leggere 1080 × 1920. È gratis e non serve installare niente.",
      },
      {
        tipo: "citazione",
        testo:
          "Se una misura qui sopra cambia e ce ne accorgiamo, aggiorniamo la pagina e lo scriviamo. Una tabella di misure vecchia è peggio di nessuna tabella.",
      },
    ],
  },
];

/** Dal più recente. L'ordine è quello dell'elenco: non si riordina a runtime. */
export const articoliOrdinati = (): Articolo[] =>
  [...ARTICOLI].sort((a, b) => b.data.localeCompare(a.data));

export const articoloDaSlug = (slug: string): Articolo | undefined =>
  ARTICOLI.find((a) => a.slug === slug);

/**
 * Il testo semplice di un articolo, per contare le parole o costruire un
 * riassunto. Serve anche alle prove: un articolo vuoto non deve poter passare.
 */
export const testoSemplice = (a: Articolo): string =>
  a.corpo
    .map((b) => {
      switch (b.tipo) {
        case "elenco":
          return b.voci.join(" ");
        case "tabella":
          return [...b.intestazioni, ...b.righe.flat()].join(" ");
        // L'immagine non è testo: contano il suo alt e la didascalia — è
        // ciò che legge chi non vede la foto, e chi indicizza.
        case "immagine":
          return [b.alt, b.didascalia ?? "", ...(b.tags ?? [])].join(" ");
        default:
          return b.testo;
      }
    })
    .join(" ");
