// /{locale}/modelli/[slug] — pagina CATEGORIA in cinque lingue (lettera 426).
// I testi di catalogo (titolo, h1, intro, FAQ, meta) restano quelli del
// catalogo UNO; le schelette dell'interfaccia parlano la lingua della
// superficie (modelli-i18n.ts). Il vecchio /modelli/[slug] risponde 301 dal
// middleware.
import type { Metadata } from "next";

import {
  SEO_DESCRIPTION_MAX,
  SEO_TITLE_MAX,
  clampMeta,
} from "@/lib/seo-meta";
import Link from "next/link";
import { notFound } from "next/navigation";

import "../../../immaginia-landing.css";
import "../modelli.css";
import {
  CATEGORIES,
  dimLabel,
  getCategory,
  getNonEmptyCategories,
  getTemplatesByCategory,
} from "@/features/templates/catalog";
import { SiteHeader, SiteFooter, JsonLd } from "../_chrome";
import { Briciole } from "@/components/briciole";
import {
  LINGUE_MODELLI,
  TESTI_MODELLI,
  linguaModelli,
} from "../modelli-i18n";

export const revalidate = 300;

// ⚠️ NIENTE dynamicParams=false qui: a build il catalogo dal database può
// essere vuoto (Neon irraggiungibile: il catch della sitemap lo documenta) —
// con false TUTTE le categorie diventerebbero 404 per sempre, senza ISR.
// Le pagine costruite a build sono quelle del catalogo di build; le altre
// nascono a richiesta, com'era prima della lettera. Il locale sconosciuto lo
// boccia la pagina stessa (linguaModelli + notFound sotto).

const SITE = process.env.NEXT_PUBLIC_APP_URL || "https://www.immaginia.com";

export function generateStaticParams() {
  return CATEGORIES.flatMap((c) =>
    LINGUE_MODELLI.map((locale) => ({ locale, slug: c.slug })),
  );
}

const alternatesLingue = (albero: string) =>
  Object.fromEntries([
    ...LINGUE_MODELLI.map((l) => [l, `${SITE}/${l}${albero}`]),
    // x-default sulla casa italiana: è il ripiego del biglietto di trasloco.
    ["x-default", `${SITE}/it${albero}`],
  ]);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const testi = TESTI_MODELLI[linguaModelli(locale)];
  const cat = getCategory(slug);
  if (!cat) return { title: testi.metaTitolo };
  const percorso = `/${locale}/modelli/${cat.slug}`;
  return {
    title: clampMeta(cat.metaTitle, SEO_TITLE_MAX),
    description: clampMeta(cat.metaDescription, SEO_DESCRIPTION_MAX),
    alternates: {
      canonical: percorso,
      languages: alternatesLingue(`/modelli/${cat.slug}`),
    },
    openGraph: {
      title: clampMeta(cat.metaTitle, SEO_TITLE_MAX),
      description: clampMeta(cat.metaDescription, SEO_DESCRIPTION_MAX),
      url: `${SITE}${percorso}`,
      type: "website",
      // Next non eredita le immagini del layout radice quando la pagina
      // definisce il proprio openGraph: senza, condividere una categoria di
      // modelli non mostrava alcuna anteprima (audit 25/7).
      images: ["/og.jpg"],
    },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const lingua = linguaModelli(locale);
  const testi = TESTI_MODELLI[lingua];
  const prefisso = `/${locale}`;
  if (!(LINGUE_MODELLI as readonly string[]).includes(locale)) notFound();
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
          <Briciole
            percorso={`${prefisso}/modelli/${cat.slug}`}
            foglia={cat.title}
            className="mod-crumbs"
          />

          <header className="mod-head">
            <span className="eyebrow">{cat.title}</span>
            <h1>{cat.h1}</h1>
            <p className="lead">{cat.intro}</p>
          </header>

          <section className="sec" style={{ paddingTop: 20 }}>
            {templates.length === 0 ? (
              <p className="mod-empty">
                {testi.vuoto}
                <Link href={`${prefisso}/modelli`} className="text-magia">
                  {testi.vuotoLink}
                </Link>
                .
              </p>
            ) : (
              <div className="tpl-grid" data-testid="category-grid">
                {templates.map((t) => (
                  <Link
                    key={t.id}
                    href={`${prefisso}/modelli/${cat.slug}/${t.slug}`}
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
              <h2>{testi.faq}</h2>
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
              <h2>{testi.altre}</h2>
            </div>
            <div className="row" style={{ flexWrap: "wrap", gap: 12 }}>
              {otherCats
                .filter((c) => c.slug !== cat.slug)
                .map((c) => (
                  <Link key={c.slug} href={`${prefisso}/modelli/${c.slug}`} className="pill pill-magia">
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
