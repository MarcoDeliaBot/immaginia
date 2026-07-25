// /modelli/[slug]/[template] — pagina di un SINGOLO modello (foglia SEO).
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  SEO_DESCRIPTION_MAX,
  SEO_TITLE_MAX,
  clampMeta,
} from "@/lib/seo-meta";

import "../../../immaginia-landing.css";
import "../../modelli.css";
import {
  dimLabel,
  getAllTemplates,
  getCategory,
  getTemplate,
  getTemplatesByCategory,
} from "@/features/templates/catalog";
import { OpenTemplateButton } from "@/features/templates/open-template-button";
import { SiteHeader, SiteFooter, JsonLd } from "../../_chrome";

export const revalidate = 300;

const SITE = process.env.NEXT_PUBLIC_APP_URL || "https://www.immaginia.com";

const abs = (url: string) => (url.startsWith("http") ? url : `${SITE}${url}`);

export async function generateStaticParams() {
  const all = await getAllTemplates(); // a build: solo built-in; il resto via ISR
  return all.map((t) => ({ slug: t.categorySlug, template: t.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; template: string }>;
}): Promise<Metadata> {
  const { slug, template } = await params;
  const t = await getTemplate(slug, template);
  const cat = getCategory(slug);
  if (!t || !cat) return { title: "Modello · Immaginia" };
  // Audit SEO 25/7: questi due modelli producevano titoli di 62-75 caratteri e
  // descrizioni di 164-182 su TUTTE le pagine modello — oltre le soglie in cui
  // Google tronca (60 e 160), quindi nei risultati apparivano mozzati a metà
  // parola. `clampMeta` accorcia sul confine di parola e solo quando serve, per
  // non sacrificare i nomi corti che stavano già bene.
  const title = clampMeta(
    `${t.metaName} — modello gratis · Immaginia`,
    SEO_TITLE_MAX,
  );
  const description = clampMeta(
    `Personalizza «${t.metaName}» (${dimLabel(t.width, t.height)}): cambia testi, colori e immagini e scarica in alta risoluzione. Senza filigrana.`,
    SEO_DESCRIPTION_MAX,
  );
  return {
    title,
    description,
    alternates: { canonical: `/modelli/${slug}/${template}` },
    openGraph: {
      title,
      description,
      url: `${SITE}/modelli/${slug}/${template}`,
      type: "article",
      images: [{ url: abs(t.thumb), width: t.width, height: t.height, alt: t.name }],
    },
    twitter: { card: "summary_large_image", title, description, images: [abs(t.thumb)] },
  };
}

export default async function TemplatePage({
  params,
}: {
  params: Promise<{ slug: string; template: string }>;
}) {
  const { slug, template } = await params;
  const t = await getTemplate(slug, template);
  const cat = getCategory(slug);
  if (!t || !cat) notFound();

  const related = (await getTemplatesByCategory(slug))
    .filter((x) => x.slug !== t.slug)
    .slice(0, 8);

  const faq = [
    {
      q: `Come personalizzo il modello «${t.name}»?`,
      a: "Clicca «Modifica gratis»: si apre l'editor di Immaginia con questo modello. Cambia testi, colori, immagini e font, poi scarica in PNG, JPG o PDF ad alta risoluzione.",
    },
    ...cat.faq,
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        name: t.name,
        headline: `${t.name} — modello gratis da personalizzare`,
        image: abs(t.thumb),
        url: `${SITE}/modelli/${slug}/${template}`,
        inLanguage: "it",
        isAccessibleForFree: true,
        genre: cat.title,
        width: `${t.width}px`,
        height: `${t.height}px`,
        author: { "@type": "Organization", name: "Immaginia" },
        publisher: { "@type": "Organization", name: "Immaginia" },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE },
          { "@type": "ListItem", position: 2, name: "Modelli", item: `${SITE}/modelli` },
          { "@type": "ListItem", position: 3, name: cat.title, item: `${SITE}/modelli/${slug}` },
          { "@type": "ListItem", position: 4, name: t.name, item: `${SITE}/modelli/${slug}/${template}` },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faq.map((f) => ({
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
            <Link href={`/modelli/${slug}`}>{cat.title}</Link>
            <span className="sep">/</span>
            <span>{t.name}</span>
          </nav>

          <section className="sec tpl-detail" style={{ paddingTop: 24 }}>
            <div className="tpl-preview">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={t.thumb} alt={`Anteprima del modello ${t.name}`} />
            </div>

            <div className="tpl-actions">
              <span className="eyebrow">{cat.title}</span>
              <h1>{t.name} — modello gratis da personalizzare</h1>
              <p className="lead">
                Rendi tuo il modello «{t.name}» in pochi minuti: cambia testi,
                colori e immagini nell’editor gratuito di Immaginia e scarica in
                alta risoluzione. Senza filigrana e senza abbonamento.
              </p>

              <div className="tpl-cta-row">
                <OpenTemplateButton
                  templateId={t.id}
                  className="btn btn-magia btn-lg"
                >
                  Modifica gratis
                </OpenTemplateButton>
                <Link href={`/modelli/${slug}`} className="btn btn-ghost btn-lg">
                  Altri {cat.title.toLowerCase()}
                </Link>
              </div>

              <div className="tpl-facts">
                <span className="pill">Formato {dimLabel(t.width, t.height)}</span>
                <span className="pill pill-magia">Gratis, senza filigrana</span>
                {t.isPro && <span className="pill pill-scintilla">Contiene elementi PRO</span>}
              </div>

              <div className="tpl-why">
                <div>
                  <span className="ok">✓</span> Gratis da modificare e scaricare,
                  senza abbonamento.
                </div>
                <div>
                  <span className="ok">✓</span> Nessuna filigrana sul risultato
                  finale.
                </div>
                <div>
                  <span className="ok">✓</span> Funziona nel browser: niente da
                  installare.
                </div>
                <div>
                  <span className="ok">✓</span> Esporti in alta risoluzione (PNG,
                  JPG, PDF).
                </div>
              </div>
            </div>
          </section>

          {/* correlati */}
          {related.length > 0 && (
            <section className="sec" style={{ paddingTop: 0 }}>
              <div className="sec-head">
                <h2>Modelli correlati</h2>
              </div>
              <div className="tpl-grid" data-testid="related-grid">
                {related.map((r) => (
                  <Link
                    key={r.id}
                    href={`/modelli/${slug}/${r.slug}`}
                    className="tpl"
                  >
                    {r.isPro && <span className="pro-tag">PRO</span>}
                    <div className="thumb real">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={r.thumb} alt={r.name} loading="lazy" />
                    </div>
                    <div className="cap">
                      <span>{r.name}</span>
                      <small>{dimLabel(r.width, r.height)}</small>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* FAQ */}
          <section className="sec" style={{ paddingTop: 0 }}>
            <div className="sec-head">
              <h2>Domande frequenti</h2>
            </div>
            <div className="faq">
              {faq.map((f, i) => (
                <details key={i} open={i === 0}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
