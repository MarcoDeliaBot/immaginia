// /modelli — indice SEO dei modelli (LEVA 1). Categorie navigabili + ricerca.
import type { Metadata } from "next";
import Link from "next/link";

import "../immaginia-landing.css";
import "./modelli.css";
import {
  CATEGORIES,
  dimLabel,
  getAllTemplates,
  getCategory,
  getNonEmptyCategories,
} from "@/features/templates/catalog";
import { SiteHeader, SiteFooter, JsonLd } from "./_chrome";
import { TemplateSearch, type SearchItem } from "./_search";

export const revalidate = 300; // ISR: la vetrina si aggiorna coi nuovi template

const SITE = process.env.NEXT_PUBLIC_APP_URL || "https://www.immaginia.com";

export const metadata: Metadata = {
  // 60 caratteri: oltre, Google tronca nei risultati (audit 25/7)
  title: "Modelli gratis da personalizzare · Immaginia",
  description:
    "Modelli grafici gratis da modificare online: post Instagram, storie, volantini, poster e presentazioni. Senza filigrana e senza abbonamento.",
  alternates: { canonical: "/modelli" },
  openGraph: {
    title: "Modelli gratis da personalizzare · Immaginia",
    description:
      "Post, storie, volantini, poster e presentazioni: modelli gratis da modificare online, senza filigrana.",
    url: `${SITE}/modelli`,
    type: "website",
    // Next NON eredita le immagini del layout radice quando la pagina
    // definisce il proprio openGraph: senza questa riga la condivisione
    // resta senza anteprima (audit SEO 25/7).
    images: ["/og.png"],
  },
};

export default async function ModelliIndex() {
  const [all, categories] = await Promise.all([
    getAllTemplates(),
    getNonEmptyCategories(),
  ]);

  const items: SearchItem[] = all.map((t) => {
    const cat = getCategory(t.categorySlug);
    return {
      id: t.id,
      name: t.name,
      thumb: t.thumb,
      href: `/modelli/${t.categorySlug}/${t.slug}`,
      category: cat?.title ?? "Modello",
      dim: dimLabel(t.width, t.height),
      isPro: t.isPro,
    };
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Modelli gratis da personalizzare",
    description:
      "Modelli grafici gratis da modificare online: post, storie, volantini, poster, presentazioni.",
    url: `${SITE}/modelli`,
    hasPart: (categories.length ? categories : CATEGORIES).map((c) => ({
      "@type": "CollectionPage",
      name: c.title,
      url: `${SITE}/modelli/${c.slug}`,
    })),
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <SiteHeader />
      <main className="mod-main">
        <div className="container">
          <nav className="mod-crumbs" aria-label="Percorso">
            <Link href="/">Home</Link>
            <span className="sep">/</span>
            <span>Modelli</span>
          </nav>

          <header className="mod-head">
            <span className="eyebrow">Modelli gratis</span>
            <h1>Modelli gratis da personalizzare</h1>
            <p className="lead">
              Parti da un modello già pronto e rendilo tuo in pochi minuti:
              post, storie, volantini, poster e presentazioni. Tutto gratis,
              senza filigrana e senza abbonamento — modifichi online e scarichi
              in alta risoluzione con Immaginia.
            </p>
          </header>

          {/* categorie */}
          <section className="sec" style={{ paddingTop: 24 }}>
            <div className="cat-grid" data-testid="cat-grid">
              {categories.map((c) => {
                const n = all.filter((t) => t.categorySlug === c.slug).length;
                return (
                  <Link key={c.slug} href={`/modelli/${c.slug}`} className="cat-card">
                    <h2>{c.title}</h2>
                    <p>{c.metaDescription}</p>
                    <span className="cat-count">
                      {n} {n === 1 ? "modello" : "modelli"} →
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* ricerca + griglia completa */}
          <section className="sec" style={{ paddingTop: 0 }}>
            <div className="sec-head">
              <h2>Tutti i modelli</h2>
            </div>
            <TemplateSearch items={items} />
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
