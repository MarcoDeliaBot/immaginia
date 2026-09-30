// /{locale}/modelli — indice SEO dei modelli (LEVA 1), in cinque lingue
// (lettera 426, voce 73). Il catalogo è UNO: i nomi restano quelli del
// catalogo; le schelette dell'interfaccia parlano la lingua della superficie
// (modelli-i18n.ts). Il vecchio /modelli senza prefisso risponde 301 dal
// middleware (lettera 426, biglietto di trasloco).
import type { Metadata } from "next";
import Link from "next/link";

import "../../immaginia-landing.css";
import "./modelli.css";
import {
  CATEGORIES,
  dimLabel,
  getAllTemplates,
  getCategory,
  getNonEmptyCategories,
} from "@/features/templates/catalog";
import { CATEGORIE_MERCATO } from "@/lib/griglia-mercato";
import { SiteHeader, SiteFooter, JsonLd } from "./_chrome";
import { Briciole } from "@/components/briciole";
import { TemplateSearch, type SearchItem } from "./_search";
import { contenutoPubblicatoDiPagina } from "@/lib/server/contenuto-pagina";
import {
  BlocchiPagina,
  testoSezione,
} from "@/lib/page-content-react";
import {
  LINGUE_MODELLI,
  TESTI_MODELLI,
  linguaModelli,
} from "./modelli-i18n";

export const revalidate = 300; // ISR: la vetrina si aggiorna coi nuovi template

export const dynamicParams = false; // solo le cinque superfici: le altre 404

const SITE = process.env.NEXT_PUBLIC_APP_URL || "https://www.immaginia.com";

export function generateStaticParams() {
  return LINGUE_MODELLI.map((locale) => ({ locale }));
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
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const testi = TESTI_MODELLI[linguaModelli(locale)];
  const percorso = `/${locale}/modelli`;
  return {
    title: testi.metaTitolo,
    description: testi.metaDescrizione,
    alternates: {
      canonical: percorso,
      languages: alternatesLingue("/modelli"),
    },
    openGraph: {
      title: testi.metaTitolo,
      description: testi.metaDescrizione,
      url: `${SITE}${percorso}`,
      type: "website",
      // Next NON eredita le immagini del layout radice quando la pagina
      // definisce il proprio openGraph: senza questa riga la condivisione
      // resta senza anteprima (audit SEO 25/7).
      images: ["/og.jpg"],
    },
  };
}

export default async function ModelliIndex({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const lingua = linguaModelli(locale);
  const testi = TESTI_MODELLI[lingua];
  const prefisso = `/${locale}`;
  // Contenuto pubblicato dal pannello (voce 90, 13/8): il catalogo è UNO per
  // tutte le lingue — i testi pubblicati restano quelli del catalogo.
  const [all, categories, contenuto] = await Promise.all([
    getAllTemplates(),
    getNonEmptyCategories(),
    contenutoPubblicatoDiPagina("modelli"),
  ]);

  const items: SearchItem[] = all.map((t) => {
    const cat = getCategory(t.categorySlug);
    const mercatoNome = t.mercato
      ? CATEGORIE_MERCATO.find((c) => c.id === t.mercato)?.nome
      : undefined;
    return {
      id: t.id,
      name: t.name,
      thumb: t.thumb,
      href: `${prefisso}/modelli/${t.categorySlug}/${t.slug}`,
      category: mercatoNome ?? cat?.title ?? "Modello",
      dim: dimLabel(t.width, t.height),
      isPro: t.isPro,
      mercato: t.mercato,
      mercatoNome,
    };
  });

  // I chip delle categorie di mercato: SOLO quelle con almeno un template
  // (un chip vuoto è una porta che non porta da nessuna parte).
  const chipsMercato = CATEGORIE_MERCATO.map((c) => ({
    id: c.id,
    nome: c.nome,
    conteggio: all.filter((t) => t.mercato === c.id).length,
  })).filter((c) => c.conteggio > 0);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: testi.hero,
    description: testi.metaDescrizione,
    url: `${SITE}${prefisso}/modelli`,
    hasPart: (categories.length ? categories : CATEGORIES).map((c) => ({
      "@type": "CollectionPage",
      name: c.title,
      url: `${SITE}${prefisso}/modelli/${c.slug}`,
    })),
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <SiteHeader />
      <main className="mod-main">
        <div className="container">
          <Briciole percorso={`${prefisso}/modelli`} className="mod-crumbs" />

          <header className="mod-head">
            <span className="eyebrow">{testi.eyebrow}</span>
            <h1>
              {testoSezione(
                contenuto,
                "hero",
                "heading",
                testi.hero,
              )}
            </h1>
            <p className="lead">
              {testoSezione(
                contenuto,
                "hero",
                "body",
                testi.heroLead,
              )}
            </p>
          </header>

          {/* categorie */}
          <section className="sec" style={{ paddingTop: 24 }}>
            <div className="cat-grid" data-testid="cat-grid">
              {categories.map((c) => {
                const n = all.filter((t) => t.categorySlug === c.slug).length;
                return (
                  <Link key={c.slug} href={`${prefisso}/modelli/${c.slug}`} className="cat-card">
                    <h2>{c.title}</h2>
                    <p>{c.metaDescription}</p>
                    <span className="cat-count">
                      {n} {n === 1 ? testi.modelloUno : testi.modelloMolti} →
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* ricerca + griglia completa */}
          <section className="sec" style={{ paddingTop: 0 }}>
            <div className="sec-head">
              <h2>{testi.tutti}</h2>
            </div>
            <TemplateSearch items={items} chips={chipsMercato} />
          </section>

          <BlocchiPagina contenuto={contenuto} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
