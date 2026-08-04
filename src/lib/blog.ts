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
  | { tipo: "elenco"; voci: string[] }
  | { tipo: "citazione"; testo: string; fonte?: string }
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
        default:
          return b.testo;
      }
    })
    .join(" ");
