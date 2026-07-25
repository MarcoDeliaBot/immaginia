// /modelli/[slug] — pagina CATEGORIA (es. /modelli/poster-e-volantini).
import type { Metadata } from "next";

import {
  SEO_DESCRIPTION_MAX,
  SEO_TITLE_MAX,
  clampMeta,
} from "@/lib/seo-meta";
import Link from "next/link";
import { notFound } from "next/navigation";

import "../../immaginia-landing.css";
import "../modelli.css";
import {
  CATEGORIES,
  dimLabel,
  getCategory,
  getNonEmptyCategories,
  getTemplatesByCategory,
} from "@/features/templates/catalog";
import { SiteHeader, SiteFooter, JsonLd } from "../_chrome";

export const revalidate = 300;

const SITE = process.env.NEXT_PUBLIC_APP_URL || "https://www.immaginia.com";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = getCategory(slug);
  if (!cat) return { title: "Modelli · Immaginia" };
  return {
    title: clampMeta(cat.metaTitle, SEO_TITLE_MAX),
    description: clampMeta(cat.metaDescription, SEO_DESCRIPTION_MAX),
    alternates: { canonical: `/modelli/${cat.slug}` },
    openGraph: {
      title: clampMeta(cat.metaTitle, SEO_TITLE_MAX),
      description: clampMeta(cat.metaDescription, SEO_DESCRIPTION_MAX),
      url: `${SITE}/modelli/${cat.slug}`,
      type: "website",
      // Next non eredita le immagini del layout radice quando la pagina
      // definisce il proprio openGraph: senza, condividere una categoria di
      // modelli non mostrava alcuna anteprima (audit 25/7).
      images: ["/og.png"],
    },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cat = getCategory(slug);
  if (!cat) notFound();

  const [templates, otherCats] = await Promise.all([
    getTemplatesByCategory(slug),
    getNonEmptyCategories(),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE },
          { "@type": "ListItem", position: 2, name: "Modelli", item: `${SITE}/modelli` },
          { "@type": "ListItem", position: 3, name: cat.title, item: `${SITE}/modelli/${cat.slug}` },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: cat.faq.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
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
            <Link href="/modelli">Modelli</Link>
            <span className="sep">/</span>
            <span>{cat.title}</span>
          </nav>

          <header className="mod-head">
            <span className="eyebrow">{cat.title}</span>
            <h1>{cat.h1}</h1>
            <p className="lead">{cat.intro}</p>
          </header>

          <section className="sec" style={{ paddingTop: 20 }}>
            {templates.length === 0 ? (
              <p className="mod-empty">
                Presto nuovi modelli in questa categoria. Intanto{" "}
                <Link href="/modelli" className="text-magia">
                  esplora tutti i modelli
                </Link>
                .
              </p>
            ) : (
              <div className="tpl-grid" data-testid="category-grid">
                {templates.map((t) => (
                  <Link
                    key={t.id}
                    href={`/modelli/${cat.slug}/${t.slug}`}
                    className="tpl"
                    data-testid="category-card"
                  >
                    {t.isPro && <span className="pro-tag">PRO</span>}
                    <div className="thumb real">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={t.thumb} alt={t.name} loading="lazy" />
                    </div>
                    <div className="cap">
                      <span>{t.name}</span>
                      <small>{dimLabel(t.width, t.height)}</small>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* FAQ */}
          <section className="sec" style={{ paddingTop: 0 }}>
            <div className="sec-head">
              <h2>Domande frequenti</h2>
            </div>
            <div className="faq">
              {cat.faq.map((f, i) => (
                <details key={i} open={i === 0}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </section>

          {/* altre categorie (link interni) */}
          <section className="sec" style={{ paddingTop: 0 }}>
            <div className="sec-head">
              <h2>Altre categorie</h2>
            </div>
            <div className="row" style={{ flexWrap: "wrap", gap: 12 }}>
              {otherCats
                .filter((c) => c.slug !== cat.slug)
                .map((c) => (
                  <Link key={c.slug} href={`/modelli/${c.slug}`} className="pill pill-magia">
                    {c.title}
                  </Link>
                ))}
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
