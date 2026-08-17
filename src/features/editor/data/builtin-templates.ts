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
// ── I TRE HERO (voce 15) ────────────────────────────────────────────────────
// 1920×1080 è il formato «Hero Full HD» del registro dei formati
// (`features/hero/formati-hero.ts`): la testata a tutta larghezza di una
// pagina web. Il catalogo pubblico li classifica da solo — `categorySlugOf`
// deduce la categoria dalle proporzioni, e 16:9 finisce fra «presentazioni e
// banner».
//
// ⚠️ NON sono JSON scritti a mano, e la differenza è tutta la voce. Nascono da
// `scripts/renders-hero.mjs`, che li COSTRUISCE dentro l'editor vero (`/demo`,
// `window.__ed`) e li serializza con `canvas.toJSON(JSON_KEYS)`: le misure del
// testo le calcola Fabric coi font veri caricati, il foglio è quello che crea
// l'editor, e la miniatura è il ritaglio del foglio — non una fotografia della
// finestra. Per cambiarne uno si cambia il layout NELLO SCRIPT e lo si
// rilancia: modificare il JSON a mano rimetterebbe in circolo le coordinate
// che nessuno ha mai visto rendere.
//
// «Completamente modificabile» è il criterio della voce, e qui vuol dire che
// ogni pezzo è un livello suo, con un nome leggibile nel pannello livelli:
// fondo, decorazioni, occhiello, titolo, sottotitolo, pulsante (rettangolo e
// scritta SEPARATI, così il colore si cambia senza rifare il testo), note.
// Niente immagini cotte dentro: l'unico spazio per una fotografia è una
// cornice porta-foto VUOTA dentro «Hero lancio prodotto».
//
// I testi stanno tutti nella zona sicura di una hero web
// (`features/hero/zone-sicure.ts`): è la parte che sopravvive a 16:9, 3:2 e
// 4:3, cioè a come i temi ritagliano la stessa immagine su schermi diversi.
// Lo pretende `tests/hero-templates.test.ts`, insieme al contrasto WCAG.
import heroLancio from "./templates/hero-lancio.json";
import heroConferenza from "./templates/hero-conferenza.json";
import heroStudio from "./templates/hero-studio.json";

export type BuiltinTemplate = {
  id: string;
  name: string;
  json: string;
  width: number;
  height: number;
  isPro: boolean;
  thumbnailUrl: string;
};

const asJson = (o: unknown) => JSON.stringify(o);

export const BUILTIN_TEMPLATES: BuiltinTemplate[] = [
  {
    id: "builtin-mega-sale",
    name: "Mega Sale — Instagram post",
    json: asJson(megaSale),
    width: 1080,
    height: 1080,
    isPro: false,
    thumbnailUrl: "/templates/mega-sale.png",
  },
  {
    id: "builtin-summer-fest",
    name: "Summer Fest — poster",
    json: asJson(summerFest),
    width: 794,
    height: 1123,
    isPro: false,
    thumbnailUrl: "/templates/summer-fest.png",
  },
  {
    id: "builtin-coffee-menu",
    name: "Coffee menu",
    json: asJson(coffeeMenu),
    width: 1080,
    height: 1350,
    isPro: false,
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
    name: "Hero evento — web",
    json: asJson(heroConferenza),
    width: 1920,
    height: 1080,
    isPro: false,
    thumbnailUrl: "/templates/hero-conferenza.png",
  },
  {
    id: "builtin-hero-studio",
    name: "Hero studio creativo — web",
    json: asJson(heroStudio),
    width: 1920,
    height: 1080,
    isPro: false,
    thumbnailUrl: "/templates/hero-studio.png",
  },
];
