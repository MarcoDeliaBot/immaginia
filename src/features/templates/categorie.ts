// ─────────────────────────────────────────────────────────────────────────────
// LE CATEGORIE DEL CATALOGO, PURissime (voce 275, 31/8).
//
// ── PERCHÉ SONO USCITE DA `catalog.ts` ──
// Il capitolato della voce 275 vuole le unitarie «con controprove: indebolita
// la funzione, la prova è rossa», e la decisione chiusa «Crea nuovo = le stesse
// categorie del catalogo» va provata CONFRONTANDO gli slug, non riscrivendoli
// nella prova. Ma `catalog.ts` importa `db` e `next/cache`: importarlo in una
// prova unitaria richiede `mock.module` (flag che il runner condiviso non
// passa) o un drizzle finto. Queste definizioni sono pure da sempre — il
// database non c'entra con il rapporto larghezza/altezza — quindi prendono un
// file loro, importabile da chiunque senza finte.
//
// `catalog.ts` le RIESPORTA: nessun chiamante cambia una riga, e il file
// grande resta la fonte unica per le pagine /modelli.
// ─────────────────────────────────────────────────────────────────────────────

export type TemplateFaq = { q: string; a: string };

export type Category = {
  slug: string;
  /** nome breve (nav, breadcrumb, card) */
  title: string;
  /** titolo H1 keyword-rich della pagina categoria */
  h1: string;
  metaTitle: string;
  metaDescription: string;
  /** paragrafo introduttivo ricco di parole chiave */
  intro: string;
  faq: TemplateFaq[];
};

// ── FAQ comuni riusabili ──────────────────────────────────────────────
const FAQ_GRATIS: TemplateFaq = {
  q: "I modelli sono davvero gratis?",
  a: "Sì. Personalizzi e scarichi ogni modello gratuitamente, senza filigrana e senza abbonamento. Immaginia è gratis per creare: paghi solo se vuoi funzioni extra come l'AI premium o il brand kit.",
};
const FAQ_INSTALL: TemplateFaq = {
  q: "Devo installare un programma?",
  a: "No, Immaginia funziona direttamente nel browser. Apri il modello, modifica testi, colori e immagini e scarica il risultato — da computer, tablet o telefono.",
};
const FAQ_BUSINESS: TemplateFaq = {
  q: "Posso usarli per la mia attività?",
  a: "Certo. Puoi usare i modelli per uso personale e commerciale: promozioni, social, locandine, menu. Sono un punto di partenza da rendere tuo.",
};
const FAQ_STAMPA: TemplateFaq = {
  q: "Posso stamparli?",
  a: "Sì. Scarica in alta risoluzione (PNG, JPG o PDF) e stampa dove preferisci. I formati verticali A4 e 3:4 sono pensati anche per la stampa.",
};

// ── LE 4 CATEGORIE (dedotte dal formato) ──────────────────────────────
export const CATEGORIES: Category[] = [
  {
    slug: "post-instagram",
    title: "Post per Instagram",
    h1: "Post Instagram gratis da personalizzare",
    metaTitle: "Post Instagram gratis da personalizzare · Immaginia",
    metaDescription:
      "Modelli di post Instagram gratis, quadrati 1080×1080, da modificare online in pochi minuti. Senza filigrana, senza abbonamento: personalizza e scarica con Immaginia.",
    intro:
      "Crea post per Instagram che catturano lo sguardo partendo da un modello già pronto. Scegli un template quadrato, cambia testi, colori e immagini nell'editor gratuito di Immaginia e scarica in alta risoluzione — senza filigrana e senza pagare nulla.",
    faq: [FAQ_GRATIS, FAQ_INSTALL, FAQ_BUSINESS],
  },
  {
    slug: "storie-e-reel",
    title: "Storie e Reel",
    h1: "Storie Instagram e Reel gratis da modificare",
    metaTitle: "Storie e Reel Instagram gratis da personalizzare · Immaginia",
    metaDescription:
      "Modelli di storie e reel verticali 1080×1920 gratis, da personalizzare online. Testi, colori e immagini tuoi in pochi clic. Senza filigrana, con Immaginia.",
    intro:
      "Racconta con le storie: parti da un modello verticale a schermo intero, adatta testi e immagini al tuo stile e pubblica. L'editor gratuito di Immaginia ti fa creare storie e copertine per i reel senza filigrana e senza abbonamento.",
    faq: [FAQ_GRATIS, FAQ_INSTALL, FAQ_BUSINESS],
  },
  {
    slug: "poster-e-volantini",
    title: "Poster e Volantini",
    h1: "Volantini e poster gratis da personalizzare e stampare",
    metaTitle: "Volantini e poster gratis da personalizzare · Immaginia",
    metaDescription:
      "Modelli di volantini, poster e locandine gratis in formato A4 e 3:4, da modificare online e stampare. Senza filigrana, senza abbonamento, con Immaginia.",
    intro:
      "Promuovi eventi, offerte e attività con volantini e poster professionali. Scegli un modello verticale, personalizza testi e immagini nell'editor gratuito di Immaginia e scarica in alta risoluzione, pronto per la stampa — senza filigrana.",
    faq: [FAQ_GRATIS, FAQ_STAMPA, FAQ_BUSINESS],
  },
  {
    slug: "presentazioni-e-banner",
    title: "Presentazioni e Banner",
    h1: "Presentazioni e banner gratis da personalizzare",
    metaTitle: "Presentazioni e banner gratis da personalizzare · Immaginia",
    metaDescription:
      "Modelli orizzontali gratis per presentazioni, banner e copertine, da modificare online in pochi minuti. Senza filigrana, senza abbonamento, con Immaginia.",
    intro:
      "Dai forma alle tue idee con presentazioni e banner in formato orizzontale. Parti da un modello, cambia testi, colori e immagini nell'editor gratuito di Immaginia e scarica il risultato — senza filigrana e senza costi.",
    faq: [FAQ_GRATIS, FAQ_INSTALL, FAQ_BUSINESS],
  },
];

/**
 * LETTERA 407 (voce 261): le categorie DI MERCATO, come pagine vere (h1,
 * meta, FAQ) ma in lista LORO. `CATEGORIES` resta l'elenco delle quattro di
 * formato — è il contratto che «Crea nuovo» dell'Admin offre e che la prova
 * `admin-template-avanzata` protegge. `getCategory` le trova ENTRAMBE: la
 * pagina /modelli/[slug] di un gruppo di mercato deve rendere come le altre.
 */
export const CATEGORIE_MERCATO: Category[] = [
  {
    slug: "ristorazione",
    title: "Ristorazione",
    h1: "Modelli gratis per ristoranti, pizzerie e bar",
    metaTitle: "Modelli gratis per ristoranti e pizzerie · Immaginia",
    metaDescription:
      "Modelli gratis per ristorazione: menu, volantini del giorno e post per social di ristoranti e pizzerie, da modificare online e stampare. Senza filigrana, con Immaginia.",
    intro:
      "Fai vedere i tuoi piatti ai clienti giusti: menu, menù del giorno, volantini e post per i social pensati per ristoranti, pizzerie e bar. Personalizza testi, colori e foto nell'editor gratuito di Immaginia e scarica il risultato pronto per la stampa o per il feed.",
    faq: [FAQ_GRATIS, FAQ_STAMPA, FAQ_BUSINESS],
  },
  {
    slug: "palestra",
    title: "Palestra e Sport",
    h1: "Modelli gratis per palestre e sport",
    metaTitle: "Modelli gratis per palestre e sport · Immaginia",
    metaDescription:
      "Modelli gratis per palestre e centri sportivi: promozioni, orari e post motivazionali da modificare online in pochi minuti. Senza filigrana, con Immaginia.",
    intro:
      "Promuovi la tua palestra o il tuo centro sportivo con modelli pronti: offerte d'iscrizione, orari dei corsi e post motivazionali. Cambia testi, colori e immagini nell'editor gratuito di Immaginia e pubblica in pochi minuti.",
    faq: [FAQ_GRATIS, FAQ_INSTALL, FAQ_BUSINESS],
  },
  {
    slug: "immobiliare",
    title: "Immobiliare",
    h1: "Modelli gratis per il settore immobiliare",
    metaTitle: "Modelli gratis per agenzie immobiliari · Immaginia",
    metaDescription:
      "Modelli gratis per il settore immobiliare: annunci di case, vetrine di agenzia e post social da modificare online. Senza filigrana, con Immaginia.",
    intro:
      "Metti in luce l'immobile giusto: annunci, vetrine e post social per agenzie immobiliari, pronti da personalizzare con foto, prezzi e contatti nell'editor gratuito di Immaginia.",
    faq: [FAQ_GRATIS, FAQ_BUSINESS],
  },
  {
    slug: "bellezza",
    title: "Bellezza e benessere",
    h1: "Modelli gratis per parrucchieri, estetica e benessere",
    metaTitle: "Modelli gratis per bellezza e benessere · Immaginia",
    metaDescription:
      "Modelli gratis per parrucchieri, centri estetici e benessere: promozioni, listini e post social da modificare online. Senza filigrana, con Immaginia.",
    intro:
      "Fai conoscere il tuo salone o centro benessere: promozioni, listini e post social pensati per la bellezza, pronti da personalizzare nell'editor gratuito di Immaginia e scaricare in alta qualità.",
    faq: [FAQ_GRATIS, FAQ_BUSINESS],
  },
  {
    slug: "eventi",
    title: "Eventi e matrimoni",
    h1: "Modelli gratis per eventi, feste e matrimoni",
    metaTitle: "Modelli gratis per eventi e matrimoni · Immaginia",
    metaDescription:
      "Modelli gratis per eventi, feste e matrimoni: inviti, manifesti e annunci da modificare online e stampare. Senza filigrana, con Immaginia.",
    intro:
      "Dall'inaugurazione al matrimonio: inviti, manifesti e annunci per eventi di ogni tipo, pronti da personalizzare con data, luogo e colori nell'editor gratuito di Immaginia.",
    faq: [FAQ_GRATIS, FAQ_STAMPA],
  },
  {
    slug: "negozi",
    title: "Negozi e promozioni",
    h1: "Modelli gratis per negozi e promozioni",
    metaTitle: "Modelli gratis per negozi e promozioni · Immaginia",
    metaDescription:
      "Modelli gratis per negozi: saldi, sconti, aperture e promozioni da modificare online e stampare. Senza filigrana, senza abbonamento, con Immaginia.",
    intro:
      "Annuncia saldi, aperture e offerte del giorno con modelli pensati per i negozi: personalizza testi, colori e immagini nell'editor gratuito di Immaginia e fai correre la voce — in strada e sui social.",
    faq: [FAQ_GRATIS, FAQ_STAMPA, FAQ_BUSINESS],
  },
];

export const getCategory = (slug: string): Category | undefined =>
  CATEGORIES.find((c) => c.slug === slug) ??
  CATEGORIE_MERCATO.find((c) => c.slug === slug);

// ── categoria dedotta dal formato (rapporto largh/alt) ────────────────
export const categorySlugOf = (width: number, height: number): string => {
  const r = width / (height || 1);
  if (r >= 1.5) return "presentazioni-e-banner"; // orizzontale (16:9, banner)
  if (r >= 0.9) return "post-instagram"; // quadrato
  if (r <= 0.62) return "storie-e-reel"; // verticale alto (9:16)
  return "poster-e-volantini"; // verticale (A4, 3:4, 4:5)
};

/**
 * LETTERA 407 (voce 261): lo slug del gruppo di un template. Se il template
 * porta una CATEGORIA DI MERCATO che esiste, quella vince — un volantino di
 * pizzeria non deve finire nella stessa pagina di un manifesto solo perché
 * hanno la stessa larghezza. Senza campo, o con una categoria che non esiste,
 * resta il comportamento di oggi: la deduzione dal formato.
 */
export const slugCategoriaDi = (
  mercato: string | undefined,
  width: number,
  height: number,
): string =>
  (mercato && CATEGORIE_MERCATO.some((c) => c.slug === mercato) ? mercato : categorySlugOf(width, height));

// ── slug leggibile e accent-safe dal nome ─────────────────────────────
export const slugify = (s: string): string =>
  (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64) || "modello";

// etichetta formato leggibile ("1080 × 1080")
export const dimLabel = (w: number, h: number): string => `${w} × ${h}`;
