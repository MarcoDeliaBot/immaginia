// ─────────────────────────────────────────────────────────────────────────────
// Sticker/illustrazioni (#69): 101 illustrazioni vettoriali di Vijay Verma
// (illlustrations.co), MIT license — vedi public/stickers/LICENSE.md per la
// verifica completa della licenza fatta il 16/7/2026 prima di includerle.
// Etichette, categorie e parole chiave in italiano assegnate a mano qui,
// per rendere lo sticker cercabile anche se il nome del file è in inglese.
// ─────────────────────────────────────────────────────────────────────────────

export type StickerCategory =
  | "tech"
  | "casa"
  | "animali"
  | "cibo"
  | "feste"
  | "lavoro"
  | "viaggio"
  | "persone"
  | "varie"
  | "animati";

export const STICKER_CATEGORIES: { value: StickerCategory | "tutti"; label: string }[] = [
  { value: "tutti", label: "Tutti" },
  { value: "tech", label: "Tecnologia" },
  { value: "casa", label: "Casa" },
  { value: "animali", label: "Animali" },
  { value: "cibo", label: "Cibo" },
  { value: "feste", label: "Feste" },
  { value: "lavoro", label: "Lavoro" },
  { value: "viaggio", label: "Viaggio" },
  { value: "persone", label: "Persone" },
  { value: "varie", label: "Varie" },
  { value: "animati", label: "Animati" },
];

export type StickerFormat = "svg" | "lottie";

// ── LA PROVENIENZA DEGLI STICKER, dichiarata nei dati e non nei commenti ──
// (incarico 63: «licenza e autore dove l'utente li vede»). Una fonte sola per
// i statici e gli animati: Vijay Verma, MIT, verifica in public/stickers/LICENSE.md.
export const PROVENIENZA_STICKER: StickerLicense = {
  spdx: "MIT",
  source: "Vijay Verma — illlustrations.co (100 days of illustrations)",
  url: "https://illlustrations.co/",
  requiresAttribution: false,
};

/** La riga che il pannello cita: autore e token SPDX, derivati dai dati. */
export const ELENCO_LICENZE_STICKER = `${PROVENIENZA_STICKER.source} (${PROVENIENZA_STICKER.spdx})`;

export interface StickerLicense {
  /** Token SPDX esatto (es. "CC0-1.0", "CC-BY-4.0", "MIT"). */
  spdx: string;
  /** Nome del progetto/autore a monte. */
  source: string;
  /** URL ufficiale per verifica. */
  url: string;
  /** Attribuzione richiesta nell'export? */
  requiresAttribution: boolean;
  /** Testo di attribuzione (se richiesto). */
  attributionText?: string;
}

export interface StickerDef {
  file: string;
  label: string;
  category: StickerCategory;
  keywords: string[];
  /** Formato file: "svg" (statico o SMIL) o "lottie" (JSON). Default: "svg". */
  format?: StickerFormat;
  /** Metadati animazione per gli adesivi animati. */
  animation?: {
    /** Durata del ciclo in ms. */
    duration?: number;
    /** Loop infinito. */
    loop?: boolean;
    /** Velocità default (1 = normale). */
    speed?: number;
  };
  /** Licenza e provenienza — obbligatoria per category "animati". */
  license?: StickerLicense;
}

export const STICKERS: StickerDef[] = [
  { file: "day1-ipod.svg", label: "iPod", category: "tech", keywords: ["musica", "lettore mp3", "retro"] },
  { file: "day2-gaming-console.svg", label: "Console giochi", category: "tech", keywords: ["videogiochi", "gaming", "retro"] },
  { file: "day3-gaming-mouse.svg", label: "Mouse da gaming", category: "tech", keywords: ["mouse", "gaming", "computer"] },
  { file: "day4-polariod.svg", label: "Macchina Polaroid", category: "tech", keywords: ["fotocamera", "foto", "istantanea"] },
  { file: "day5-vault.svg", label: "Cassaforte", category: "varie", keywords: ["sicurezza", "banca", "soldi"] },
  { file: "day6-open-vault.svg", label: "Cassaforte aperta", category: "varie", keywords: ["tesoro", "soldi", "sicurezza"] },
  { file: "day7-vintage-camera.svg", label: "Fotocamera vintage", category: "tech", keywords: ["foto", "vintage", "retro"] },
  { file: "day8-printer.svg", label: "Stampante", category: "lavoro", keywords: ["ufficio", "stampa"] },
  { file: "day9-toolbox.svg", label: "Cassetta attrezzi", category: "varie", keywords: ["attrezzi", "lavoro", "riparazione"] },
  { file: "day10-canvas-stand.svg", label: "Cavalletto da pittore", category: "lavoro", keywords: ["pittura", "arte", "tela"] },
  { file: "day11-blackboard.svg", label: "Lavagna", category: "lavoro", keywords: ["scuola", "lezione", "insegnamento"] },
  { file: "day12-bed.svg", label: "Letto", category: "casa", keywords: ["camera", "dormire", "riposo"] },
  { file: "day13-it-girl.svg", label: "Ragazza alla moda", category: "persone", keywords: ["moda", "stile", "persona"] },
  { file: "day14-forklift.svg", label: "Carrello elevatore", category: "varie", keywords: ["magazzino", "logistica", "lavoro"] },
  { file: "day15-color-tool.svg", label: "Strumento colori", category: "lavoro", keywords: ["palette", "design", "grafica"] },
  { file: "day16-retro-cassette.svg", label: "Musicassetta", category: "tech", keywords: ["cassetta", "musica", "retro", "audio"] },
  { file: "day17-walkie-talkie.svg", label: "Walkie talkie", category: "tech", keywords: ["radio", "comunicazione"] },
  { file: "day18-floppy.svg", label: "Floppy disk", category: "tech", keywords: ["dischetto", "retro", "salvare"] },
  { file: "day19-apple-watch.svg", label: "Smartwatch", category: "tech", keywords: ["orologio", "apple watch", "tecnologia"] },
  { file: "day20-rocket.svg", label: "Razzo", category: "varie", keywords: ["spazio", "lancio", "startup"] },
  { file: "day21-Lantern.svg", label: "Lanterna", category: "casa", keywords: ["luce", "lampada"] },
  { file: "day22-owl.svg", label: "Gufo", category: "animali", keywords: ["uccello", "notte", "saggezza"] },
  { file: "day23-radio.svg", label: "Radio", category: "tech", keywords: ["musica", "retro"] },
  { file: "day24-e-scooter.svg", label: "Monopattino elettrico", category: "viaggio", keywords: ["scooter", "mobilità", "città"] },
  { file: "day25-sport-bicycle.svg", label: "Bicicletta sportiva", category: "viaggio", keywords: ["sport", "ciclismo"] },
  { file: "day26-rainbow.svg", label: "Arcobaleno", category: "varie", keywords: ["colori", "cielo", "natura"] },
  { file: "day27-my-robot.svg", label: "Robottino", category: "tech", keywords: ["robot", "ai", "automazione"] },
  { file: "day28-selfi-girl.svg", label: "Selfie ragazza", category: "persone", keywords: ["selfie", "telefono", "social"] },
  { file: "day29-selfie-boy.svg", label: "Selfie ragazzo", category: "persone", keywords: ["selfie", "telefono", "social"] },
  { file: "day30-cafe.svg", label: "Caffè al bar", category: "cibo", keywords: ["bar", "tazza", "colazione"] },
  { file: "day31-sweet-home.svg", label: "Casa dolce casa", category: "casa", keywords: ["home", "famiglia"] },
  { file: "day32-frankenstein.svg", label: "Mostro di Halloween", category: "feste", keywords: ["halloween", "mostro", "paura"] },
  { file: "day33-pumpkin.svg", label: "Zucca di Halloween", category: "feste", keywords: ["halloween", "autunno"] },
  { file: "day34-ticket.svg", label: "Biglietto", category: "varie", keywords: ["evento", "cinema", "concerto"] },
  { file: "day35-firework.svg", label: "Fuochi d'artificio", category: "feste", keywords: ["festa", "celebrazione", "capodanno"] },
  { file: "day36-abacus.svg", label: "Abaco", category: "lavoro", keywords: ["calcolo", "matematica", "scuola"] },
  { file: "day37-calculator.svg", label: "Calcolatrice", category: "lavoro", keywords: ["calcolo", "matematica", "numeri"] },
  { file: "day38-macintosh.svg", label: "Computer Macintosh", category: "tech", keywords: ["apple", "computer", "retro"] },
  { file: "day39-pc.svg", label: "Computer PC", category: "tech", keywords: ["computer", "desktop", "tecnologia"] },
  { file: "day40-powerbook-100.svg", label: "Laptop vintage", category: "tech", keywords: ["powerbook", "computer", "retro"] },
  { file: "day41-desktop.svg", label: "Computer desktop", category: "tech", keywords: ["computer", "monitor"] },
  { file: "day42-imac.svg", label: "iMac", category: "tech", keywords: ["apple", "computer", "design"] },
  { file: "day43-ram.svg", label: "Memoria RAM", category: "tech", keywords: ["memoria", "computer", "hardware"] },
  { file: "day44-hdd.svg", label: "Hard disk", category: "tech", keywords: ["hdd", "memoria", "dati"] },
  { file: "day45-gpu-ati.svg", label: "Scheda grafica", category: "tech", keywords: ["gpu", "computer", "hardware"] },
  { file: "day46-experiment-lab.svg", label: "Laboratorio esperimenti", category: "lavoro", keywords: ["esperimento", "scienza", "chimica"] },
  { file: "day46-medical-lab.svg", label: "Laboratorio medico", category: "lavoro", keywords: ["medico", "ricerca", "scienza"] },
  { file: "day47-chemistry-lab.svg", label: "Laboratorio di chimica", category: "lavoro", keywords: ["chimica", "scienza", "provette"] },
  { file: "day48-medical-lab.svg", label: "Analisi mediche", category: "lavoro", keywords: ["laboratorio", "medico", "salute"] },
  { file: "day49-angler-fish.svg", label: "Pesce abissale", category: "animali", keywords: ["pesce", "abisso", "oceano"] },
  { file: "day50-pirahna.svg", label: "Piranha", category: "animali", keywords: ["pesce", "acqua", "predatore"] },
  { file: "day51-whale.svg", label: "Balena", category: "animali", keywords: ["mare", "oceano", "animale marino"] },
  { file: "day52-auntum.svg", label: "Autunno", category: "varie", keywords: ["foglie", "stagione", "natura"] },
  { file: "day53-farm.svg", label: "Fattoria", category: "varie", keywords: ["campagna", "agricoltura"] },
  { file: "day54-building.svg", label: "Palazzo", category: "casa", keywords: ["edificio", "città", "architettura"] },
  { file: "day55-living-room-interior.svg", label: "Soggiorno", category: "casa", keywords: ["salotto", "arredamento"] },
  { file: "day56-tv-room.svg", label: "Sala TV", category: "casa", keywords: ["salotto", "televisione"] },
  { file: "day57-reading-room.svg", label: "Angolo lettura", category: "casa", keywords: ["libri", "studio", "relax"] },
  { file: "day58-bedroom.svg", label: "Camera da letto", category: "casa", keywords: ["letto", "arredamento"] },
  { file: "day59-kitchen.svg", label: "Cucina", category: "casa", keywords: ["elettrodomestici"] },
  { file: "day60-bathroom.svg", label: "Bagno", category: "casa", keywords: ["arredamento"] },
  { file: "day61-travel-bag.svg", label: "Valigia da viaggio", category: "viaggio", keywords: ["vacanza", "bagaglio"] },
  { file: "day62-office-bag.svg", label: "Borsa da ufficio", category: "lavoro", keywords: ["borsa", "ufficio"] },
  { file: "day63-school-bag.svg", label: "Zaino scolastico", category: "varie", keywords: ["zaino", "scuola", "studenti"] },
  { file: "day64-followers.svg", label: "Follower social", category: "varie", keywords: ["social media", "seguaci", "community"] },
  { file: "day65-city-road.svg", label: "Strada in città", category: "viaggio", keywords: ["città", "urbano", "traffico"] },
  { file: "day66-travel.svg", label: "In viaggio", category: "viaggio", keywords: ["vacanza", "mappa", "esplorare"] },
  { file: "day67-dog.svg", label: "Cane", category: "animali", keywords: ["animale domestico", "pet"] },
  { file: "day68-happy-cat.svg", label: "Gatto felice", category: "animali", keywords: ["animale domestico", "pet", "felice"] },
  { file: "day69-dotted-notebook.svg", label: "Quaderno a puntini", category: "lavoro", keywords: ["note", "scrivere", "appunti"] },
  { file: "day70-designer-fav-tool-wacom.svg", label: "Tavoletta grafica", category: "lavoro", keywords: ["design", "disegno digitale"] },
  { file: "day71-designer-tool-essential.svg", label: "Kit del designer", category: "lavoro", keywords: ["design", "strumenti", "grafica"] },
  { file: "day72-designer-tool-war.svg", label: "Attrezzi da designer", category: "lavoro", keywords: ["design", "strumenti", "creatività"] },
  { file: "day73-writing-tool.svg", label: "Strumenti di scrittura", category: "lavoro", keywords: ["penna", "scrittura", "ufficio"] },
  { file: "day74-stationary-set.svg", label: "Set cancelleria", category: "lavoro", keywords: ["ufficio", "penne", "matite"] },
  { file: "day75-stationary-set-2.svg", label: "Set cancelleria 2", category: "lavoro", keywords: ["ufficio", "scrivania"] },
  { file: "day76-watch-spectacle.svg", label: "Orologio e occhiali", category: "varie", keywords: ["orologio", "occhiali", "accessori"] },
  { file: "day77-pocket-knief.svg", label: "Coltellino tascabile", category: "varie", keywords: ["campeggio", "utensile"] },
  { file: "day78-wallet.svg", label: "Portafoglio", category: "varie", keywords: ["soldi", "carte"] },
  { file: "day79-coffee.svg", label: "Tazza di caffè", category: "cibo", keywords: ["bevanda", "tazza"] },
  { file: "day80-tea.svg", label: "Tè caldo", category: "cibo", keywords: ["bevanda", "tazza", "relax"] },
  { file: "day81-ice-cream.svg", label: "Gelato", category: "cibo", keywords: ["dolce", "estate"] },
  { file: "day82-burger.svg", label: "Hamburger", category: "cibo", keywords: ["fast food"] },
  { file: "day83-snowman.svg", label: "Pupazzo di neve", category: "feste", keywords: ["natale", "inverno", "neve"] },
  { file: "day84-reindeer.svg", label: "Renna", category: "feste", keywords: ["natale", "inverno"] },
  { file: "day85-socks.svg", label: "Calzini", category: "varie", keywords: ["vestiti", "comfort"] },
  { file: "day86-candle.svg", label: "Candela", category: "casa", keywords: ["luce", "atmosfera"] },
  { file: "day87-chritmas-ball.svg", label: "Pallina di Natale", category: "feste", keywords: ["natale", "decorazione", "albero"] },
  { file: "day88-jingle-bell.svg", label: "Campanella di Natale", category: "feste", keywords: ["natale", "decorazione"] },
  { file: "day89-christmas-gift.svg", label: "Regalo di Natale", category: "feste", keywords: ["natale", "regalo", "pacco"] },
  { file: "day90-santa.svg", label: "Babbo Natale", category: "feste", keywords: ["natale", "regali"] },
  { file: "day91-merry-christmas.svg", label: "Buon Natale", category: "feste", keywords: ["natale", "auguri", "festa"] },
  { file: "day92-freelancing.svg", label: "Freelance", category: "lavoro", keywords: ["lavoro autonomo", "smart working"] },
  { file: "day93-programing.svg", label: "Programmazione", category: "lavoro", keywords: ["codice", "sviluppo", "tech"] },
  { file: "day94-ui-ux.svg", label: "UI/UX design", category: "lavoro", keywords: ["ui", "ux", "interfaccia"] },
  { file: "day95-app-development.svg", label: "Sviluppo app", category: "lavoro", keywords: ["app", "mobile", "tech"] },
  { file: "day96-camping.svg", label: "Campeggio", category: "viaggio", keywords: ["tenda", "natura", "avventura"] },
  { file: "day97-champagne.svg", label: "Champagne", category: "cibo", keywords: ["brindisi", "festa", "celebrazione"] },
  { file: "day98-junk-boat.svg", label: "Barca a vela cinese", category: "viaggio", keywords: ["barca", "vela", "giunca"] },
  { file: "day99-pirate-boat.svg", label: "Nave pirata", category: "viaggio", keywords: ["nave", "pirata", "avventura"] },
  { file: "day100-the-snail.svg", label: "Lumaca", category: "animali", keywords: ["animale", "natura", "lento"] },
];
