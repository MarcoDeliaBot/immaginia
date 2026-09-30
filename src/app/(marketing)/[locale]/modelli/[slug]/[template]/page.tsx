// /{locale}/modelli/[slug]/[template] — pagina di un SINGOLO modello (foglia
// SEO) in cinque lingue (lettera 426). I dati del modello restano quelli del
// catalogo UNO; le schelette dell'interfaccia parlano la lingua della
// superficie. Il vecchio /modelli/[slug]/[template] risponde 301 dal
// middleware.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  SEO_DESCRIPTION_MAX,
  SEO_TITLE_MAX,
  clampMeta,
} from "@/lib/seo-meta";

import "../../../../immaginia-landing.css";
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
import { Briciole } from "@/components/briciole";
import {
  LINGUE_MODELLI,
  TESTI_MODELLI,
  linguaModelli,
} from "../../modelli-i18n";

export const revalidate = 300;

// ⚠️ NIENTE dynamicParams=false: come per la categoria sopra — a build il
// catalogo dal database può essere vuoto, e false avrebbe 404ato TUTTE le
// pagine modello per sempre senza ISR. I locale estranei li boccia la pagina.

const SITE = process.env.NEXT_PUBLIC_APP_URL || "https://www.immaginia.com";

const abs = (url: string) => (url.startsWith("http") ? url : `${SITE}${url}`);

export async function generateStaticParams() {
  const all = await getAllTemplates(); // a build: solo built-in; il resto via ISR
  return all.flatMap((t) =>
    LINGUE_MODELLI.map((locale) => ({
      locale,
      slug: t.categorySlug,
      template: t.slug,
    })),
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
  params: Promise<{ locale: string; slug: string; template: string }>;
}): Promise<Metadata> {
  const { locale, slug, template } = await params;
  const testi = TESTI_MODELLI[linguaModelli(locale)];
  const t = await getTemplate(slug, template);
  const cat = getCategory(slug);
  if (!t || !cat) return { title: testi.metaTemplateSuffix };
  // Audit SEO 25/7: questi due modelli producevano titoli di 62-75 caratteri e
  // descrizioni di 164-182 su TUTTE le pagine modello — oltre le soglie in cui
  // Google tronca (60 e 160), quindi nei risultati apparivano mozzati a metà
  // parola. `clampMeta` accorcia sul confine di parola e solo quando serve, per
  // non sacrificare i nomi corti che stavano già bene.
  const titoloSuffisso = testi.h1Suffisso
    .replace(testi.h1Suffisso.split(" ")[0], "template");
  const title = clampMeta(
    `${t.metaName} — ${titoloSuffisso.charAt(0).toUpperCase()}${titoloSuffisso.slice(1)}`,
    SEO_TITLE_MAX,
  );
  const descrizione = clampMeta(
    testi.metaTemplateDescrizione
      .replace("{nome}", t.metaName)
      .replace("{dim}", dimLabel(t.width, t.height)),
    SEO_DESCRIPTION_MAX,
  );
  const percorso = `/${locale}/modelli/${slug}/${template}`;
  return {
    title,
    description: descrizione,
    alternates: {
      canonical: percorso,
      languages: alternatesLingue(`/modelli/${slug}/${template}`),
    },
    openGraph: {
      title,
      description: descrizione,
      url: `${SITE}${percorso}`,
      type: "article",
      images: [{ url: abs(t.thumb), width: t.width, height: t.height, alt: t.name }],
    },
    twitter: { card: "summary_large_image", title, description: descrizione, images: [abs(t.thumb)] },
  };
}

export default async function TemplatePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string; template: string }>;
}) {
  const { locale, slug, template } = await params;
  const lingua = linguaModelli(locale);
  const testi = TESTI_MODELLI[lingua];
  const prefisso = `/${locale}`;
  const t = await getTemplate(slug, template);
  if (!(LINGUE_MODELLI as readonly string[]).includes(locale)) notFound();
  const cat = getCategory(slug);
  if (!t || !cat) notFound();

  const related = (await getTemplatesByCategory(slug))
    .filter((x) => x.slug !== t.slug)
    .slice(0, 8);

  const faq = [
    {
      q: `${testi.modifica}: ${t.name}?`,
      a: testi.leadTemplate.replace("{nome}", t.name),
    },
    ...cat.faq,
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        name: t.name,
        headline: `${t.name} — ${testi.h1Suffisso}`,
        image: abs(t.thumb),
        url: `${SITE}${prefisso}/modelli/${slug}/${template}`,
        inLanguage: locale,
        isAccessibleForFree: true,
        genre: cat.title,
        width: `${t.width}px`,
        height: `${t.height}px`,
        author: { "@type": "Organization", name: "Immaginia" },
        publisher: { "@type": "Organization", name: "Immaginia" },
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
          <Briciole
            percorso={`${prefisso}/modelli/${slug}/${template}`}
            intermedio={cat.title}
            foglia={t.name}
            className="mod-crumbs"
          />

          <section className="sec tpl-detail" style={{ paddingTop: 24 }}>
            <div className="tpl-preview">
{/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={t.thumb} alt={`Anteprima del modello ${t.name}`} />
            </div>

            <div className="tpl-actions">
              <span className="eyebrow">{cat.title}</span>
              <h1>{t.name} — {testi.h1Suffisso}</h1>
              <p className="lead">
                {testi.leadTemplate.replace("{nome}", t.name)}
              </p>

              <div className="tpl-cta-row">
                <OpenTemplateButton
                  templateId={t.id}
                  className="btn btn-magia btn-lg"
                >
                  {testi.modifica}
                </OpenTemplateButton>
                <Link href={`${prefisso}/modelli/${slug}`} className="btn btn-ghost btn-lg">
                  {testi.altre}: {cat.title}
                </Link>
              </div>

              <div className="tpl-facts">
                <span className="pill">{testi.formato} {dimLabel(t.width, t.height)}</span>
                <span className="pill pill-magia">{testi.gratis}</span>
                {t.isPro && <span className="pill pill-scintilla">{testi.pro}</span>}
              </div>

              <div className="tpl-why">
                <div>
                  <span className="ok">✓</span> {testi.why1}
                </div>
                <div>
                  <span className="ok">✓</span> {testi.why2}
                </div>
                <div>
                  <span className="ok">✓</span> {testi.why3}
                </div>
                <div>
                  <span className="ok">✓</span> {testi.why4}
                </div>
              </div>
            </div>
          </section>

          {/* correlati */}
          {related.length > 0 && (
            <section className="sec" style={{ paddingTop: 0 }}>
              <div className="sec-head">
                <h2>{testi.correlati}</h2>
              </div>
              <div className="tpl-grid" data-testid="related-grid">
                {related.map((r) => (
                  <Link
                    key={r.id}
                    href={`${prefisso}/modelli/${slug}/${r.slug}`}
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
              <h2>{testi.faq}</h2>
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
