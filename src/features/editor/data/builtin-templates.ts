// ── Template built-in (#79, parità LidoJS) ───────────────────────────────
// Design professionali versionati nel repo: niente DB, disponibili anche
// in demo e offline. Costruiti nell'editor reale con i font bundled
// (scripts: /tmp/build_templates.js → JSON fabric + thumbnail PNG in
// public/templates/). Il formato json è il fabric JSON "piatto" che
// editor.loadJson() normalizza da sé (normalizeProjectJson).

import megaSale from "./templates/mega-sale.json";
import coffeeMenu from "./templates/coffee-menu.json";
import growBusiness from "./templates/grow-business.json";
import modernLiving from "./templates/modern-living.json";
import summerFest from "./templates/summer-fest.json";
import quotePost from "./templates/quote-post.json";
// I 4 seguenti derivano da Davronov-Alimardon/canva-clone (Apache-2.0,
// vedi THIRD-PARTY-NOTICES.md). Adattamenti: l'immagine di car-sale
// (hostata sull'account UploadThing dell'autore, non affidabile) è stata
// sostituita con una nostra cornice porta-foto full-page.
import dvCarSale from "./templates/davronov-car-sale.json";
import { CATALOGO_141B } from "./catalogo-141b";
import dvComingSoon from "./templates/davronov-coming-soon.json";
import dvFlashSale from "./templates/davronov-flash-sale.json";
import dvTravel from "./templates/davronov-travel.json";
// ── I QUATTRO NATI L'8/8 (voce 33) ──────────────────────────────────────────
// La frase pubblica «e ne nascono ogni giorno» è una decisione di Marco e non
// si tocca: il lavoro è farla diventare vera. Questi quattro sono i primi da
// **ventidue giorni** — l'ultimo modello era del 17 luglio.
//
// ⚠️ Costruiti DENTRO l'editor vero, come i dieci di prima, non scrivendo il
// JSON a mano: un JSON scritto a mano ha coordinate che nessuno ha mai visto
// rendere, e il primo che lo apre trova il testo fuori dal foglio.
//
// Usano gli effetti costruiti oggi — ombra a blocco, testo ad arco, texture
// dentro le lettere, estrusione 3D — quindi mostrano anche che cosa sa fare
// l'editor invece di limitarsi a riempire il catalogo.
import saldiBlocco from "./templates/saldi-blocco.json";
import festivalArco from "./templates/festival-arco.json";
import citazioneOnda from "./templates/citazione-onda.json";
import menuRilievo from "./templates/menu-rilievo.json";
// ── I TRE HERO (voce 15, 16/8) ──────────────────────────────────────────────
// Le dimensioni 1920x1080 sono la hero di una pagina web, e il catalogo le
// classifica da solo (categorySlugOf deriva la categoria dalle misure).
// Costruiti con livelli veri — testo, rettangoli, nessuna immagine piatta —
// e verificati rendendoli nell'editor vero: le miniature non sono disegnate,
// sono ritagli del render vero (il criterio della voce: mai coordinate che
// nessuno ha visto rendere).
import heroLancio from "./templates/hero-lancio.json";
import heroConferenza from "./templates/hero-conferenza.json";
import heroStudio from "./templates/hero-studio.json";
import { MODELLI_HERO } from "../utils/modelli-hero";
// ── I TRE DELLA RISTORAZIONE (voce 227, 25/8) ────────────────────────
// Nati dalle due foto che ha mandato Marco: una margherita e un piatto di
// spaghetti. UNA foto sola per modello, tutto il resto è testo modificabile:
// è la lezione del tentativo con dieci slot foto, che senza dieci ritagli
// non esisteva.
//
// ⚠️ La foto NON sta su un host di terzi — è la lezione di car-sale, la cui
// immagine su UploadThing non era affidabile: sta nel repo, sotto
// public/templates/foto/, e il `src` è un percorso della nostra origine.
// Coordinate e miniature vengono dal render VERO nell'editor vero
// (scripts/renders-ristorazione.mjs), non da coordinate scritte a mano.
import margheritaSpiegata from "./templates/margherita-spiegata.json";
import offertaMartedi from "./templates/offerta-martedi.json";
import spaghettiPomodoro from "./templates/spaghetti-pomodoro.json";
// ── I CINQUE NATI NEL DATABASE (voce 233, 26/8) ─────────────────────────────
// Esistevano SOLO nella tabella `project` di produzione — le cinque «rimaste»
// della riparazione della 191 — con la miniatura SVG del vecchio seed:
// /api/img/template/<id> rispondeva 422 e su /modelli si vedeva il buco.
// Marco ha deciso di portarli DENTRO il repo, non solo di fotografarli: il
// json e' l'export vero della tabella (la tela che la gente apre davvero),
// non una ricostruzione a mano — mai coordinate che nessuno ha visto rendere.
//
// ⚠️ Gli id NON sono `builtin-*`: sono gli UUID con cui queste righe esistono
// in produzione, tenuti APPOSTA. Con lo stesso id la semina li trova «gia'
// presenti» invece di creare doppioni, la riga del database continua a
// governare nome e stato come per ogni built-in, e gli indirizzi pubblici
// /modelli/<categoria>/<slug> restano quelli di oggi.
import storiaSaldi40 from "./templates/storia-saldi-40.json";
import volantinoGrandeApertura from "./templates/volantino-grande-apertura.json";
import slidePitch169 from "./templates/slide-pitch-16-9.json";
import copertinaPodcast from "./templates/copertina-podcast.json";
import menuDelGiornoA4 from "./templates/menu-del-giorno-a4.json";
import grigliaQuadretti from "./templates/griglia-quadretti.json";
import grigliaPuntinata from "./templates/griglia-puntinata.json";
import grigliaIsometrica from "./templates/griglia-isometrica.json";

// ── LETTERA 407 (voce 261): LA CATEGORIA DI MERCATO DEI BUILT-IN ────────────
// CRITERIO (scritto, non implicito): la categoria si assegna SOLO quando il
// NOME del template dichiara un mestiere presente nelle categorie di mercato
// (ristorazione, negozi, immobiliare, eventi — vedi CATEGORIE_MERCATO della
// griglia voce 261). I template GENERICI — la carta stampabile, le citazioni,
// i lotti generati per formato, gli hero neutri — NON portano il campo e
// restano nel gruppo di FORMATO: il ripiego è il comportamento di oggi e non
// fa sparire nessuno dal catalogo.

export type BuiltinTemplate = {
  id: string;
  name: string;
  json: string;
  width: number;
  height: number;
  isPro: boolean;
  thumbnailUrl: string;
  /**
   * LETTERA 407 (voce 261): la CATEGORIA DI MERCATO del template, quando il
   * nome dichiara un mestiere (ristorazione, negozi, eventi…). Assente = il
   * template resta nel gruppo di FORMATO (categorySlugOf), com'è sempre stato:
   * nessun template sparisce dal catalogo. Gli slug validi sono quelli di
   * CATEGORIES in `src/features/templates/categorie.ts`.
   */
  categoriaMercato?: string;
};

const asJson = (o: unknown) => JSON.stringify(o);

import gen0 from "./templates/gen-post-instagram-centrato-scuro-e-bianco.json";
import gen1 from "./templates/gen-post-instagram-hero-testo-carta-e-inchiostro.json";
import gen2 from "./templates/gen-post-instagram-hero-testo-panna-e-rosso.json";
import gen3 from "./templates/gen-post-instagram-split-alto-basso-verde-e-crema.json";
import gen4 from "./templates/gen-post-instagram-tre-righe-notte-e-viola.json";
import gen5 from "./templates/gen-poster-a4-centrato-carta-e-inchiostro.json";
import gen6 from "./templates/gen-poster-a4-centrato-panna-e-rosso.json";
import gen7 from "./templates/gen-poster-a4-hero-testo-notte-e-viola.json";
import gen8 from "./templates/gen-poster-a4-split-alto-basso-scuro-e-bianco.json";
import gen9 from "./templates/gen-poster-a4-tre-righe-verde-e-crema.json";
import gen10 from "./templates/gen-slide-16-9-centrato-notte-e-viola.json";
import gen11 from "./templates/gen-slide-16-9-hero-testo-verde-e-crema.json";
import gen12 from "./templates/gen-slide-16-9-split-alto-basso-carta-e-inchiostro.json";
import gen13 from "./templates/gen-slide-16-9-split-alto-basso-panna-e-rosso.json";
import gen14 from "./templates/gen-slide-16-9-tre-righe-scuro-e-bianco.json";
import gen15 from "./templates/gen-storia-9-16-centrato-verde-e-crema.json";
import gen16 from "./templates/gen-storia-9-16-hero-testo-scuro-e-bianco.json";
import gen17 from "./templates/gen-storia-9-16-split-alto-basso-notte-e-viola.json";
import gen18 from "./templates/gen-storia-9-16-tre-righe-carta-e-inchiostro.json";
import gen19 from "./templates/gen-storia-9-16-tre-righe-panna-e-rosso.json";

// ── VOCE 141-t2: IL LOTTO GENERATO (20) — vedi il blocco nel catalogo ──
const GEN_LARGHEZZE = [1080,1080,1080,1080,1080,1240,1240,1240,1240,1240,1920,1920,1920,1920,1920,1080,1080,1080,1080,1080] as const;
const GEN_ALTEZZE = [1080,1080,1080,1080,1080,1748,1748,1748,1748,1748,1080,1080,1080,1080,1080,1920,1920,1920,1920,1920] as const;
const GEN_SLUGS = ["post-instagram-centrato-scuro-e-bianco","post-instagram-hero-testo-carta-e-inchiostro","post-instagram-hero-testo-panna-e-rosso","post-instagram-split-alto-basso-verde-e-crema","post-instagram-tre-righe-notte-e-viola","poster-a4-centrato-carta-e-inchiostro","poster-a4-centrato-panna-e-rosso","poster-a4-hero-testo-notte-e-viola","poster-a4-split-alto-basso-scuro-e-bianco","poster-a4-tre-righe-verde-e-crema","slide-16-9-centrato-notte-e-viola","slide-16-9-hero-testo-verde-e-crema","slide-16-9-split-alto-basso-carta-e-inchiostro","slide-16-9-split-alto-basso-panna-e-rosso","slide-16-9-tre-righe-scuro-e-bianco","storia-9-16-centrato-verde-e-crema","storia-9-16-hero-testo-scuro-e-bianco","storia-9-16-split-alto-basso-notte-e-viola","storia-9-16-tre-righe-carta-e-inchiostro","storia-9-16-tre-righe-panna-e-rosso"] as const;
const GEN_NOMI = ["Post Instagram · Centrato · Scuro e Bianco","Post Instagram · Hero Testo · Carta e Inchiostro","Post Instagram · Hero Testo · Panna e Rosso","Post Instagram · Split Alto Basso · Verde e Crema","Post Instagram · Tre Righe · Notte e Viola","Poster A4 · Centrato · Carta e Inchiostro","Poster A4 · Centrato · Panna e Rosso","Poster A4 · Hero Testo · Notte e Viola","Poster A4 · Split Alto Basso · Scuro e Bianco","Poster A4 · Tre Righe · Verde e Crema","Slide 16:9 · Centrato · Notte e Viola","Slide 16:9 · Hero Testo · Verde e Crema","Slide 16:9 · Split Alto Basso · Carta e Inchiostro","Slide 16:9 · Split Alto Basso · Panna e Rosso","Slide 16:9 · Tre Righe · Scuro e Bianco","Storia 9 16 · Centrato · Verde e Crema","Storia 9 16 · Hero Testo · Scuro e Bianco","Storia 9 16 · Split Alto Basso · Notte e Viola","Storia 9 16 · Tre Righe · Carta e Inchiostro","Storia 9 16 · Tre Righe · Panna e Rosso"] as const;
const GEN_JSONS = [gen0,gen1,gen2,gen3,gen4,gen5,gen6,gen7,gen8,gen9,gen10,gen11,gen12,gen13,gen14,gen15,gen16,gen17,gen18,gen19] as const;
const GEN_GENERATI: BuiltinTemplate[] = GEN_SLUGS.map((slug, i) => ({
  id: `builtin-gen-${slug}`,
  name: GEN_NOMI[i],
  json: asJson(GEN_JSONS[i]),
  width: GEN_LARGHEZZE[i],
  height: GEN_ALTEZZE[i],
  isPro: false,
  thumbnailUrl: `/templates/gen-${slug}.svg`,
}));

const MERCATO_DEI_BUILTIN: Record<string, string> = {
  "builtin-coffee-menu": "ristorazione",
  "builtin-menu-rilievo": "ristorazione",
  "builtin-spaghetti-pomodoro": "ristorazione",
  "builtin-mega-sale": "negozi",
  "builtin-dv-flash-sale": "negozi",
  "builtin-dv-car-sale": "negozi",
  "builtin-saldi-blocco": "negozi",
  "builtin-offerta-martedi": "negozi",
  "builtin-hero-lancio": "negozi",
  "builtin-grow-business": "negozi",
  "builtin-modern-living": "immobiliare",
  "builtin-summer-fest": "eventi",
  "builtin-festival-arco": "eventi",
  "builtin-hero-conferenza": "eventi",

  // ── LETTERA 490: le famiglie del catalogo 141b con un mercato CHIARO ──
  // (il contenuto ci appartiene: un menù è ristorazione, una palestra è
  // palestra; chi non appartiene chiaramente a una delle sei resta sul
  // ripiego — non si forza. Le famiglie senza mercato chiaro: dentista,
  // fattoria, corso-cucina, associazione, fotografo, idraulico,
  // agriturismo, grafico, pensione-cani, sartoria, chiosco-spiaggia,
  // ricerche-storiche, internet-point, ceramiche, scuola-musica,
  // autolavaggio, centro-copie, informatica-corsi, lavanderia,
  // horto-urbano.)
  "builtin-cat-trattoria-post-instagram": "ristorazione",
  "builtin-cat-trattoria-poster-a4": "ristorazione",
  "builtin-cat-trattoria-slide-16-9": "ristorazione",
  "builtin-cat-trattoria-storia-9-16": "ristorazione",
  "builtin-cat-pizzeria-post-instagram": "ristorazione",
  "builtin-cat-pizzeria-poster-a4": "ristorazione",
  "builtin-cat-pizzeria-slide-16-9": "ristorazione",
  "builtin-cat-pizzeria-storia-9-16": "ristorazione",
  "builtin-cat-hamburgeria-post-instagram": "ristorazione",
  "builtin-cat-hamburgeria-poster-a4": "ristorazione",
  "builtin-cat-hamburgeria-slide-16-9": "ristorazione",
  "builtin-cat-hamburgeria-storia-9-16": "ristorazione",
  "builtin-cat-bistro-post-instagram": "ristorazione",
  "builtin-cat-bistro-poster-a4": "ristorazione",
  "builtin-cat-bistro-slide-16-9": "ristorazione",
  "builtin-cat-bistro-storia-9-16": "ristorazione",
  "builtin-cat-ristorante-pesce-post-instagram": "ristorazione",
  "builtin-cat-ristorante-pesce-poster-a4": "ristorazione",
  "builtin-cat-ristorante-pesce-slide-16-9": "ristorazione",
  "builtin-cat-ristorante-pesce-storia-9-16": "ristorazione",
  "builtin-cat-palestra-quotes-post-instagram": "palestra",
  "builtin-cat-palestra-quotes-poster-a4": "palestra",
  "builtin-cat-palestra-quotes-slide-16-9": "palestra",
  "builtin-cat-palestra-quotes-storia-9-16": "palestra",
  "builtin-cat-yoga-post-instagram": "palestra",
  "builtin-cat-yoga-poster-a4": "palestra",
  "builtin-cat-yoga-slide-16-9": "palestra",
  "builtin-cat-yoga-storia-9-16": "palestra",
  "builtin-cat-pilates-post-instagram": "palestra",
  "builtin-cat-pilates-poster-a4": "palestra",
  "builtin-cat-pilates-slide-16-9": "palestra",
  "builtin-cat-pilates-storia-9-16": "palestra",
  "builtin-cat-barbiere-post-instagram": "bellezza",
  "builtin-cat-barbiere-poster-a4": "bellezza",
  "builtin-cat-barbiere-slide-16-9": "bellezza",
  "builtin-cat-barbiere-storia-9-16": "bellezza",
  "builtin-cat-parrucchiere-post-instagram": "bellezza",
  "builtin-cat-parrucchiere-poster-a4": "bellezza",
  "builtin-cat-parrucchiere-slide-16-9": "bellezza",
  "builtin-cat-parrucchiere-storia-9-16": "bellezza",
  "builtin-cat-conferenza-tech-post-instagram": "eventi",
  "builtin-cat-conferenza-tech-poster-a4": "eventi",
  "builtin-cat-conferenza-tech-slide-16-9": "eventi",
  "builtin-cat-conferenza-tech-storia-9-16": "eventi",
  "builtin-cat-baberse-songwriter-post-instagram": "eventi",
  "builtin-cat-baberse-songwriter-poster-a4": "eventi",
  "builtin-cat-baberse-songwriter-slide-16-9": "eventi",
  "builtin-cat-baberse-songwriter-storia-9-16": "eventi",
  "builtin-cat-camerieri-eventi-post-instagram": "eventi",
  "builtin-cat-camerieri-eventi-poster-a4": "eventi",
  "builtin-cat-camerieri-eventi-slide-16-9": "eventi",
  "builtin-cat-camerieri-eventi-storia-9-16": "eventi",
  "builtin-cat-libreria-post-instagram": "negozi",
  "builtin-cat-libreria-poster-a4": "negozi",
  "builtin-cat-libreria-slide-16-9": "negozi",
  "builtin-cat-libreria-storia-9-16": "negozi",
  "builtin-cat-fiorista-post-instagram": "negozi",
  "builtin-cat-fiorista-poster-a4": "negozi",
  "builtin-cat-fiorista-slide-16-9": "negozi",
  "builtin-cat-fiorista-storia-9-16": "negozi",
  "builtin-cat-panificio-post-instagram": "negozi",
  "builtin-cat-panificio-poster-a4": "negozi",
  "builtin-cat-panificio-slide-16-9": "negozi",
  "builtin-cat-panificio-storia-9-16": "negozi",
  "builtin-cat-vivaio-post-instagram": "negozi",
  "builtin-cat-vivaio-poster-a4": "negozi",
  "builtin-cat-vivaio-slide-16-9": "negozi",
  "builtin-cat-vivaio-storia-9-16": "negozi",
  // I builtin con un mercato evidente dal contenuto (misurato sui testi):
  "builtin-hero-modello-ristorante": "ristorazione",
  "builtin-hero-modello-palestra": "palestra",
  "builtin-hero-modello-conferenza": "eventi",
  "builtin-margherita-spiegata": "ristorazione",
  "d1c0317e-8d03-419b-9970-b2f11b8adae5": "negozi", // Storia · Saldi -40%
  "efc84cc3-3063-411c-b9eb-8e1151f8c5dd": "negozi", // Volantino · Grande apertura
  "505b555e-7481-4618-ad53-1586371aca75": "ristorazione", // Menù del giorno · A4
};

const BUILTIN_TEMPLATES_GREZZI: BuiltinTemplate[] = [
  // ── VOCE 141-t2: I GENERATI (20) — ogni JSON è uscito da generaLayout e ha
  // passato il cancello di resa (verificaLayout, ri-girato dalla prova): il
  // lotto è deterministico e le miniature sono render del motore, non disegnate.
  ...GEN_GENERATI,

  // ── CARTA E GRIGLIE STAMPABILI (voce 56, incarico 137) ──
  // Un solo oggetto per modello: rect a piena pagina con fill pattern SVG.
  // Gratis: è carta. La categoria la deriva categorySlugOf dalle misure
  // (2480×3508 verticale → poster-e-volantini), nessun campo nuovo.
  {
    id: "builtin-griglia-quadretti",
    name: "Quadretti 5 mm — A4",
    json: asJson(grigliaQuadretti),
    width: 2480,
    height: 3508,
    isPro: false,
    thumbnailUrl: "/templates/griglia-quadretti.svg",
  },
  {
    id: "builtin-griglia-puntinata",
    name: "Puntinata 5 mm — A4",
    json: asJson(grigliaPuntinata),
    width: 2480,
    height: 3508,
    isPro: false,
    thumbnailUrl: "/templates/griglia-puntinata.svg",
  },
  {
    id: "builtin-griglia-isometrica",
    name: "Isometrica 10 mm — A4",
    json: asJson(grigliaIsometrica),
    width: 2480,
    height: 3508,
    isPro: false,
    thumbnailUrl: "/templates/griglia-isometrica.svg",
  },
  {
    id: "builtin-mega-sale",
    name: "Mega Sale — Instagram post",
    json: asJson(megaSale),
    width: 1080,
    height: 1080,
    isPro: true,
    thumbnailUrl: "/templates/mega-sale.png",
  },
  {
    id: "builtin-summer-fest",
    name: "Summer Fest — poster",
    json: asJson(summerFest),
    width: 794,
    height: 1123,
    isPro: true,
    thumbnailUrl: "/templates/summer-fest.png",
  },
  {
    id: "builtin-coffee-menu",
    name: "Coffee menu",
    json: asJson(coffeeMenu),
    width: 1080,
    height: 1350,
    isPro: true,
    thumbnailUrl: "/templates/coffee-menu.png",
  },
  {
    id: "builtin-grow-business",
    name: "Grow your business — banner",
    json: asJson(growBusiness),
    width: 1200,
    height: 628,
    isPro: false,
    thumbnailUrl: "/templates/grow-business.png",
  },
  {
    id: "builtin-modern-living",
    name: "Modern Living — real estate",
    json: asJson(modernLiving),
    width: 794,
    height: 1123,
    isPro: false,
    thumbnailUrl: "/templates/modern-living.png",
  },
  {
    id: "builtin-quote-post",
    name: "Quote — Instagram post",
    json: asJson(quotePost),
    width: 1080,
    height: 1080,
    isPro: false,
    thumbnailUrl: "/templates/quote-post.png",
  },
  {
    id: "builtin-dv-flash-sale",
    name: "Flash Sale — poster",
    json: asJson(dvFlashSale),
    width: 900,
    height: 1200,
    isPro: false,
    thumbnailUrl: "/templates/davronov-flash-sale.png",
  },
  {
    id: "builtin-dv-car-sale",
    name: "Car Sale — poster",
    json: asJson(dvCarSale),
    width: 900,
    height: 1200,
    isPro: false,
    thumbnailUrl: "/templates/davronov-car-sale.png",
  },
  {
    id: "builtin-dv-travel",
    name: "Travel — poster",
    json: asJson(dvTravel),
    width: 900,
    height: 1200,
    isPro: false,
    thumbnailUrl: "/templates/davronov-travel.png",
  },
  {
    id: "builtin-dv-coming-soon",
    name: "Coming Soon — poster",
    json: asJson(dvComingSoon),
    width: 900,
    height: 1200,
    isPro: false,
    thumbnailUrl: "/templates/davronov-coming-soon.png",
  },
  {
    id: "builtin-saldi-blocco",
    name: "Saldi — poster",
    json: asJson(saldiBlocco),
    width: 1080,
    height: 1350,
    isPro: false,
    thumbnailUrl: "/templates/saldi-blocco.png",
  },
  {
    id: "builtin-festival-arco",
    name: "Festival — poster",
    json: asJson(festivalArco),
    width: 1080,
    height: 1350,
    isPro: false,
    thumbnailUrl: "/templates/festival-arco.png",
  },
  {
    id: "builtin-citazione-onda",
    name: "Citazione — post",
    json: asJson(citazioneOnda),
    width: 1080,
    height: 1080,
    isPro: false,
    thumbnailUrl: "/templates/citazione-onda.png",
  },
  {
    id: "builtin-menu-rilievo",
    name: "Menu ristorante — poster",
    json: asJson(menuRilievo),
    width: 1080,
    height: 1350,
    isPro: false,
    thumbnailUrl: "/templates/menu-rilievo.png",
  },
  {
    id: "builtin-hero-lancio",
    name: "Hero lancio prodotto — web",
    json: asJson(heroLancio),
    width: 1920,
    height: 1080,
    isPro: false,
    thumbnailUrl: "/templates/hero-lancio.png",
  },
  {
    id: "builtin-hero-conferenza",
    name: "Hero conferenza — web",
    json: asJson(heroConferenza),
    width: 1920,
    height: 1080,
    isPro: false,
    thumbnailUrl: "/templates/hero-conferenza.png",
  },
  {
    id: "builtin-hero-studio",
    name: "Hero studio minimal — web",
    json: asJson(heroStudio),
    width: 1920,
    height: 1080,
    isPro: false,
    thumbnailUrl: "/templates/hero-studio.png",
  },
  // ── VOCE 15, tranche 1: SEI MODELLI HERO generati dal generatore parametrico
  // (voce 141) con il cancello di resa in costruzione — vedi utils/modelli-hero.ts.
  ...MODELLI_HERO.map((m) => ({
    id: m.id,
    name: m.nome,
    json: m.json,
    width: m.width,
    height: m.height,
    isPro: m.isPro,
    thumbnailUrl: m.thumbnailUrl,
  })),
  {
    id: "builtin-margherita-spiegata",
    name: "La margherita spiegata — post",
    json: asJson(margheritaSpiegata),
    width: 1080,
    height: 1350,
    isPro: false,
    thumbnailUrl: "/templates/margherita-spiegata.jpg",
  },
  {
    id: "builtin-offerta-martedi",
    name: "Offerta del martedì — post",
    json: asJson(offertaMartedi),
    width: 1080,
    height: 1350,
    isPro: false,
    thumbnailUrl: "/templates/offerta-martedi.jpg",
  },
  {
    id: "builtin-spaghetti-pomodoro",
    name: "Spaghetti al pomodoro — post",
    json: asJson(spaghettiPomodoro),
    width: 1080,
    height: 1350,
    isPro: false,
    thumbnailUrl: "/templates/spaghetti-pomodoro.jpg",
  },
  {
    id: "d1c0317e-8d03-419b-9970-b2f11b8adae5",
    name: "Storia · Saldi -40%",
    json: asJson(storiaSaldi40),
    width: 1080,
    height: 1920,
    isPro: false,
    thumbnailUrl: "/templates/storia-saldi-40.jpg",
  },
  {
    id: "efc84cc3-3063-411c-b9eb-8e1151f8c5dd",
    name: "Volantino · Grande apertura",
    json: asJson(volantinoGrandeApertura),
    width: 1240,
    height: 1748,
    isPro: false,
    thumbnailUrl: "/templates/volantino-grande-apertura.jpg",
  },
  {
    id: "18cf1245-12c5-45f1-ba60-898f6691530d",
    name: "Slide · Pitch 16:9",
    json: asJson(slidePitch169),
    width: 1920,
    height: 1080,
    isPro: false,
    thumbnailUrl: "/templates/slide-pitch-16-9.jpg",
  },
  {
    id: "9bb1bc82-cd7d-46c8-a5a2-6dae607fa5b1",
    name: "Copertina · Podcast",
    json: asJson(copertinaPodcast),
    width: 1080,
    height: 1080,
    isPro: false,
    thumbnailUrl: "/templates/copertina-podcast.jpg",
  },
  {
    id: "505b555e-7481-4618-ad53-1586371aca75",
    name: "Menù del giorno · A4",
    json: asJson(menuDelGiornoA4),
    width: 1240,
    height: 1754,
    isPro: false,
    thumbnailUrl: "/templates/menu-del-giorno-a4.jpg",
  },
];

export const BUILTIN_TEMPLATES: BuiltinTemplate[] = [
  ...BUILTIN_TEMPLATES_GREZZI,
  ...CATALOGO_141B,
].map((t) => ({ ...t, categoriaMercato: MERCATO_DEI_BUILTIN[t.id] }));
