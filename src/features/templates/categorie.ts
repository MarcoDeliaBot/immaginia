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

export const getCategory = (slug: string): Category | undefined =>
  CATEGORIES.find((c) => c.slug === slug);

// ── categoria dedotta dal formato (rapporto largh/alt) ────────────────
export const categorySlugOf = (width: number, height: number): string => {
  const r = width / (height || 1);
  if (r >= 1.5) return "presentazioni-e-banner"; // orizzontale (16:9, banner)
  if (r >= 0.9) return "post-instagram"; // quadrato
  if (r <= 0.62) return "storie-e-reel"; // verticale alto (9:16)
  return "poster-e-volantini"; // verticale (A4, 3:4, 4:5)
};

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
