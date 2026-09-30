// ─────────────────────────────────────────────────────────────────────────────
// LE CATEGORIE DEL CATALOGO FONT (voce 37, TRANCHE 2).
//
// Con 300+ famiglie la lista piatta non è più orientabile: qui dentro ogni
// famiglia ha la SUA categoria del selettore. I nomi vivono UNA volta sola —
// in una stringa per categoria, separati da «|» — e `catalogs/fonts.ts`
// deriva da qui la lista piatta. È la scelta che tiene il peso dei metadati
// al minimo (il tetto d'apertura dell'editor li conta TUTTI, differiti
// compresi): una stringa unica costa ~12 byte a famiglia, un oggetto per
// famiglia ne sarebbe costato il doppio o il triplo.
//
// Per aggiungere una famiglia: si scrive NELLA SUA CATEGORIA qua sotto, si
// rilancia `node scripts/prepara-font-public.mjs` (genera i CSS in
// public/fonts/), e basta: la lista piatta, la pagina /font e il pannello
// la ereditano. La curatela è la voce dominante: nessuna famiglia entra
// senza categoria.
//
// Le funzioni prendono i dati iniettati: la prova unitaria li verifica con
// dati finti e con quelli veri, senza copiare letterali.
// ─────────────────────────────────────────────────────────────────────────────

export type CategoriaFont =
  | "sans"
  | "serif"
  | "display"
  | "script"
  | "mono"
  | "ricorrenze"
  | "mondo";

/** Le categorie del selettore, nell'ordine in cui compaiono nella lista. */
export const CATEGORIE_FONT: readonly CategoriaFont[] = [
  "sans",
  "serif",
  "display",
  "script",
  "mono",
  "ricorrenze",
  "mondo",
];

/** Il separatore dei nomi dentro la stringa di categoria. */
const SEP = "|";

/**
 * I DATI: famiglia per categoria. Sans di lavoro, serif editoriali, display
 * d'impatto, scrittura a mano, monospazi per il codice, ricorrenze (Natale,
 * Halloween, matrimoni, poster vintage) e le cornici culturali (arabo,
 * devanagari, cirillico, greco). I font di sistema storici (Arial, Georgia…)
 * hanno la loro categoria civile come tutti.
 */
export const DATI_FONT: Record<CategoriaFont, string> = {
  sans: [
    // Il inventario storico (Arial per primo: prove e ordine lo danno per fermo)
    "Arial|Verdana|Helvetica|Tahoma|Trebuchet MS|Space Grotesk|Inter|Poppins|Montserrat|Roboto|Open Sans|Lato|Raleway|Nunito|Work Sans|Rubik|Manrope|DM Sans|Quicksand|Josefin Sans|Kanit|Barlow|Outfit|Plus Jakarta Sans|Heebo|Assistant|Saira|Overpass|Public Sans|Albert Sans|Be Vietnam Pro|Schibsted Grotesk|Instrument Sans|Jost|Sen|Epilogue|Mukta|Nunito Sans|Mulish|Karla|Libre Franklin|Cabin|Titillium Web|Exo 2|Archivo|Red Hat Display|Chivo|Comfortaa|Sora|Figtree|Urbanist|Hanken Grotesk|Onest|Lucida Sans Unicode|Geneva",
    // Ondata 37: sans di lavoro e geometrici per copertura di mercato
    "Fira Sans|Source Sans 3|IBM Plex Sans|Noto Sans|Inter Tight|Lexend|Readex Pro|Red Hat Text|Familjen Grotesk|Asap|Catamaran|Gabarito|Geologica|League Spartan|Prompt|Commissioner|Anek Latin|Wix Madefor Display|Kumbh Sans|Gothic A1|IBM Plex Sans Condensed|Noto Sans Display|Geist|Mona Sans|Spline Sans|Reddit Sans|Gantari|Alexandria|Encode Sans|Rethink Sans|Questrial|Didact Gothic|Ubuntu|Signika|Archivo Narrow|Shantell Sans",
  ].join(SEP),
  serif: [
    "Times New Roman|Georgia|Garamond|Palatino|Bookman|Playfair Display|Fraunces|DM Serif Text|Bodoni Moda|Arbutus Slab|Copse|Platypi|Scope One|Merriweather|Lora|PT Serif|Cormorant Garamond|EB Garamond|Libre Baskerville|Crimson Text|Noto Serif|Cormorant|Spectral|Source Serif 4|Newsreader|Bitter|Marcellus|Alegreya|Vollkorn|Domine|Frank Ruhl Libre|Gelasio|Piazzolla|Besley|Literata|Petrona|Zilla Slab",
    // Ondata 37: serif editoriali e storici
    "Instrument Serif|Young Serif|IBM Plex Serif|STIX Two Text|Faustina|Manuale|Roboto Serif|Noto Serif Display|Libre Caslon Text|IM Fell English|Crimson Pro|Baskervville|Prata|Abhaya Libre|Andada Pro|Caladea|Castoro|Fanwood Text|Ibarra Real Nova|Josefin Slab|Kreon|Lusitana|Playfair|Radley|Rufina|Tinos|Yrsa",
  ].join(SEP),
  display: [
    "Arial Black|Impact|Bebas Neue|Abril Fatface|Anton|Righteous|Alfa Slab One|Fredoka|Archivo Black|Staatliches|Oswald|Fjalla One|Cinzel|Bangers|Lilita One|Titan One|Bungee|Chewy|Luckiest Guy|Concert One|Rowdies|Paytone One|Sigmar One|Monoton|Shrikhand|Syne|Baloo 2|Monomakh",
    // Ondata 37: display d'impatto, tecnici e da manifesto
    "Bricolage Grotesque|Changa One|Bungee Shade|Bungee Inline|Orbitron|Audiowide|Michroma|Zen Dots|Graduate|Russo One|Play|Teko|Khand|Big Shoulders|Black Ops One|Bowlby One|Fugaz One|Krona One|Passion One|Poetsen One|Rammetto One|Tilt Warp|Ultra|Silkscreen|Press Start 2P|VT323|Ceviche One|Codystar|RocknRoll One|Saira Condensed",
  ].join(SEP),
  script: [
    "Brush Script MT|Lobster|Caveat|Comic Sans MS|Dancing Script|Great Vibes|Satisfy|Sacramento|Permanent Marker|Amatic SC|Indie Flower|Shadows Into Light|Courgette|Kaushan Script|Yellowtail|Cookie|Patrick Hand|Marck Script|Gochi Hand|Allura|Parisienne|Damion|Kalam|Pacifico",
    // Ondata 37: calligrafia fine e lettering a mano
    "Homemade Apple|Nothing You Could Do|Reenie Beanie|Rock Salt|Cedarville Cursive|Zeyada|La Belle Aurore|Tangerine|Pinyon Script|Herr Von Muellerhoff|Monsieur La Doulaise|Norican|Petit Formal Script|Rouge Script|Water Brush|Hurricane|Loved by the King|Sue Ellen Francisco|Dawning of a New Day|Kolker Brush|Ephesis|Imperial Script|Alex Brush|Yesteryear|Meddon|Mrs Saint Delafield",
  ].join(SEP),
  mono: [
    "Courier New|Lucida Console|Roboto Mono|JetBrains Mono|Source Code Pro|Space Mono|IBM Plex Mono|Inconsolata|Fira Code|DM Mono|Red Hat Mono",
    // Ondata 37: monospazi per il codice
    "Geist Mono|Victor Mono|Spline Sans Mono|Martian Mono|Reddit Mono|Noto Sans Mono|Ubuntu Mono|Overpass Mono|Anonymous Pro|PT Mono|Courier Prime|Cousine",
  ].join(SEP),
  // Ondata 37: le ricorrenze — Natale, Halloween, inviti e poster vintage
  ricorrenze:
    "Creepster|Eater|Nosifer|Jolly Lodger|Mountains of Christmas|UnifrakturMaguntia|Grenze Gotisch|Cinzel Decorative|Berkshire Swash|Special Elite|Train One|Eagle Lake",
  // Ondata 37: le cornici culturali — arabo, devanagari, cirillico, greco.
  // Il CJK (Noto Sans JP/KR/SC) era stato MISURATO e lasciato fuori (55-83 MB
  // a pacchetto): Marco ha deciso il 21/9 (lettera 451) di accoglierlo con la
  // strada a fette del dizionario — il pacchetto iniziale non cresce.
  mondo:
    "Cairo|Tajawal|Amiri|Vazirmatn|IBM Plex Sans Arabic|Noto Naskh Arabic|Hind|Rozha One|Eczar|Modak|PT Sans|Ruslan Display|Cardo|GFS Didot|Noto Sans JP|Noto Sans KR|Noto Sans SC",
};

/** La lista piatta del catalogo, nell'ordine delle categorie. */
export const listaFontDaDati = (
  dati: Record<CategoriaFont, string>,
): string[] => CATEGORIE_FONT.flatMap((c) => dati[c].split(SEP));

/** L'indice famiglia → categoria, costruito dai dati. */
export const indiceCategorieDaDati = (
  dati: Record<CategoriaFont, string>,
): Record<string, CategoriaFont> => {
  const indice: Record<string, CategoriaFont> = {};
  for (const c of CATEGORIE_FONT) {
    for (const f of dati[c].split(SEP)) indice[f] = c;
  }
  return indice;
};

/** I conteggi per categoria, nello stesso ordine di CATEGORIE_FONT. */
export const conteggiDaDati = (
  dati: Record<CategoriaFont, string>,
): number[] => CATEGORIE_FONT.map((c) => dati[c].split(SEP).length);

const INDICE = indiceCategorieDaDati(DATI_FONT);

/** La categoria di una famiglia del catalogo (undefined: non è nel catalogo). */
export const categoriaDi = (famiglia: string): CategoriaFont | undefined =>
  INDICE[famiglia];
