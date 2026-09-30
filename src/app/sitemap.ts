import type { MetadataRoute } from "next";

import { tuttiGliArticoli } from "@/lib/server/blog-store";

import {
  CATEGORIES,
  getAllTemplates,
} from "@/features/templates/catalog";
import {
  LANDING_LOCALES,
  LANDING_LOCALE_CODES,
  landingLanguageAlternates,
} from "@/lib/landing-locales";
import { PAGINE_LOCALIZZATE } from "@/lib/percorso-lingua";

// Rigenerata ogni ora (ISR): così i template nuovi entrano nella sitemap.
export const revalidate = 3600;

const SITE = process.env.NEXT_PUBLIC_APP_URL || "https://www.immaginia.com";

// La priorità di ogni pagina localizzata (voce 183 t3, lettera 266): prezzi
// eredita lo 0,9 che la voce singola gli dava da sempre; roadmap resta 0,5;
// le altre 0,6.
const PRIORITA: Record<string, number> = {
  prezzi: 0.9,
  "rimuovi-sfondo": 0.6,
  beta: 0.6,
  roadmap: 0.5,
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  // Gli articoli comprendono quelli scritti dal pannello (30/7): senza questa
  // riga un articolo pubblicato non finirebbe in sitemap, quindi l'audit SEO
  // non lo guarderebbe mai e i motori non lo troverebbero. E' esattamente il
  // difetto che il 27/7 e' costato una superficie intera (lo Studio Video).
  // La lettura e' quella IN CACHE dello store, non una per richiesta.
  const articoli = await tuttiGliArticoli();

  const staticPages: MetadataRoute.Sitemap = [
    ...LANDING_LOCALE_CODES.map((locale) => ({
      url: `${SITE}/${locale}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: locale === "en_us" ? 1 : 0.9,
      alternates: {
        languages: Object.fromEntries(
          Object.entries(landingLanguageAlternates).map(([language, path]) => [
            language,
            `${SITE}${path}`,
          ]),
        ),
      },
    })),
    // LETTERA 426 (voce 73): l'albero /modelli vive in cinque lingue. Le
    // vecchie URL senza prefisso ESCONO dalla sitemap e rispondono 301 dal
    // middleware; le cinque forme canoniche si dichiarano a vicenda
    // (hreflang) con x-default sulla casa italiana.
    ...["it", "en", "es", "fr", "de"].map((locale) => ({
      url: `${SITE}/${locale}/modelli`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.9,
      alternates: {
        languages: Object.fromEntries([
          ...["it", "en", "es", "fr", "de"].map((l) => [l, `${SITE}/${l}/modelli`]),
          ["x-default", `${SITE}/it/modelli`],
        ]),
      },
    })),
    { url: `${SITE}/gallery`, lastModified: now, changeFrequency: "daily", priority: 0.7 },
    // Nella sitemap NELLO STESSO COMMIT della pagina: il 27/7 lo Studio Video
    // e' rimasto fuori dai motori per giorni perche' l'audit SEO legge questo
    // elenco, e cio' che non c'e' qui non viene mai controllato.
    // `/beta` è entrata in PAGINE_LOCALIZZATE (voce 183 t3, lettera 266): le
    // sue 37 voci vengono dal flatMap qui sotto.
    // `/prezzi` è entrata nel gruppo TOO (voce 183 t4, lettera 290): i suoi
    // testi ora esistono per lingua in `landing-contenuti.ts`, e la voce
    // singola a 0,9 — che prima mentiva con un hreflang assente — esce: la
    // priorità 0,9 resta nel map `PRIORITA` qui sopra.
    { url: `${SITE}/immaginia-vs-canva`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    ...PAGINE_LOCALIZZATE.flatMap((slug) =>
      LANDING_LOCALE_CODES.map((locale) => ({
        url: `${SITE}/${locale}/${slug}`,
        lastModified: now,
        changeFrequency: (slug === "roadmap" ? "weekly" : "monthly") as "weekly" | "monthly",
        // La priorità è della PAGINA, non del gruppo: prezzi 0,9 era il valore
        // che la sitemap singola gli dava; roadmap resta 0,5 (voce 183).
        priority: PRIORITA[slug] ?? 0.6,
        alternates: {
          languages: Object.fromEntries([
            ...LANDING_LOCALE_CODES.map((code) => [
              LANDING_LOCALES[code].language,
              `${SITE}/${code}/${slug}`,
            ]),
            ["x-default", `${SITE}/en_us/${slug}`],
          ]),
        },
      })),
    ),
    // La pagina dell'onestà (voce 294, lettera 229): è IT+EN, non localizzata —
    // voce singola a 0,5/mensile come la roadmap prima della 236.
    { url: `${SITE}/onesta`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/changelog`, lastModified: now, changeFrequency: "weekly", priority: 0.4 },
    // ── IL BLOG (29/7) ──
    // L indice E ogni articolo. L audit SEO LEGGE QUESTA LISTA: una pagina che
    // non compare qui non viene mai controllata — e il 27/7 e costato una
    // superficie intera (lo Studio Video, senza titolo ne canonical, con
    // l audit che riportava 26/26 verdi). Gli articoli si aggiungono da soli
    // perche l elenco si deriva dai dati, non si scrive a mano.
    { url: `${SITE}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    ...articoli.map((a) => ({
      url: `${SITE}/blog/${a.slug}`,
      lastModified: new Date(`${a.data}T12:00:00Z`),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    // Pagine-strumento: una porta d'ingresso per strumento, perché «collage
    // online» e «diagramma di flusso» sono ricerche diverse fra loro e diverse
    // da «programma di grafica». `/video` era assente da questo elenco fino al
    // 27/7 — e l'audit SEO legge PROPRIO questo elenco, quindi non l'ha mai
    // controllata: una superficie intera fuori dai motori e fuori dal gate.
    { url: `${SITE}/rimuovi-sfondo`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/genera-immagini`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    // collage, diagrammi, sottotitoli: 37 voci ciascuno col gruppo sopra (236)
    { url: `${SITE}/video`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/converti-video-audio`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    // La vetrina del collegamento AI (24/8): due lingue VERE (it/en), ognuna
    // dichiara l'altra come alternativa. Le altre trenta restano da fare.
    {
      url: `${SITE}/integrazioni`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
      alternates: {
        languages: { it: `${SITE}/integrazioni`, en: `${SITE}/integrations` },
      },
    },
    {
      url: `${SITE}/integrations`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
      alternates: {
        languages: { it: `${SITE}/integrazioni`, en: `${SITE}/integrations` },
      },
    },
    { url: `${SITE}/demo`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/sign-up`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE}/termini`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ];

  // LETTERA 426: le categorie, cinque superfici ciascuna.
  const categoryPages: MetadataRoute.Sitemap = CATEGORIES.flatMap((c) =>
    ["it", "en", "es", "fr", "de"].map((locale) => ({
      url: `${SITE}/${locale}/modelli/${c.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  );

  let templatePages: MetadataRoute.Sitemap = [];
  try {
    const all = await getAllTemplates();
    // ⚠️ LA DATA VERA, NON `now` (7/8, misurato). Fino a oggi ogni pagina di
    // questa sitemap dichiarava `lastModified: now`: settantasette indirizzi
    // che affermano di essere cambiati **ogni giorno**, comprese le pagine
    // legali ferme da settimane. Una data che vale sempre non porta
    // informazione, e un motore che se ne accorge smette di leggerla — quindi
    // il giorno in cui un modello cambia DAVVERO non lo distingue da ieri.
    // I built-in restano su `now` perché non hanno una data propria: nascono
    // col codice, e mentire su di loro non aggiungerebbe niente.
    // LETTERA 426: i template, cinque superfici ciascuno (la data vera resta).
    templatePages = all.flatMap((t) =>
      ["it", "en", "es", "fr", "de"].map((locale) => ({
        url: `${SITE}/${locale}/modelli/${t.categorySlug}/${t.slug}`,
        lastModified: t.aggiornatoIl ? new Date(t.aggiornatoIl) : now,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
    );
  } catch {
    // Neon irraggiungibile (build): la sitemap si completa alla prima ISR.
  }

  return [...staticPages, ...categoryPages, ...templatePages];
}
