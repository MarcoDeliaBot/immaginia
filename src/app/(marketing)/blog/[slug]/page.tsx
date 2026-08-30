import type { Metadata } from "next";
import { Briciole } from "@/components/briciole";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Wordmark } from "@/components/brand/wordmark";
import { ARTICOLI } from "@/lib/blog";
import { articoloPubblico } from "@/lib/server/blog-store";
import { BloccoArticolo } from "../blog-blocks";
import { BlogCopertina } from "../blog-copertina";

// ─────────────────────────────────────────────────────────────────────────────
// UN ARTICOLO.
//
// Statico: `generateStaticParams` costruisce le pagine al build, quindi una
// visita non tocca il database. Non e' un'ottimizzazione — e' la regola nata il
// 26/7, quando le pagine pubbliche che leggevano a ogni visita hanno esaurito
// la quota di Neon. Un articolo che diventa virale non deve poter far cadere il
// prodotto.
//
// `lang` sull'elemento: gli articoli possono essere in lingue che l'interfaccia
// non parla (oggi 32, tutte europee). Dichiarare la lingua sbagliata fa
// proporre la traduzione a chi non ne ha bisogno e fa leggere male ai lettori
// di schermo — difetto gia' pagato il 29/7.
// ─────────────────────────────────────────────────────────────────────────────

// I soli articoli del SEME si costruiscono al build; quelli scritti dal
// pannello nascono dopo, quindi arrivano su richiesta e restano in cache. Non e'
// una rinuncia: `dynamicParams` (predefinito) li serve lo stesso, e la lettura
// e' quella in cache dello store — non una per visitatore.
export const generateStaticParams = () => ARTICOLI.map((a) => ({ slug: a.slug }));

export const generateMetadata = async ({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> => {
  const { slug } = await params;
  const a = await articoloPubblico(slug);
  if (!a) return { title: "Articolo non trovato · Immaginia" };
  return {
    title: `${a.titolo} · Immaginia`,
    description: a.descrizione,
    alternates: { canonical: `/blog/${a.slug}` },
    openGraph: {
      title: a.titolo,
      description: a.descrizione,
      url: `/blog/${a.slug}`,
      type: "article",
      publishedTime: a.data,
      // ⚠️ La rotta, non la foto grezza (4/8, voce 24): garantisce 1200×630 —
      // vedi il perché in `og-image/route.tsx`. Senza copertina quella rotta
      // rimanda all'immagine generica, quindi qui non serve un ramo.
      images: [
        {
          url: `/blog/${a.slug}/og-image`,
          width: 1200,
          height: 630,
          alt: a.copertina?.alt ?? a.titolo,
        },
      ],
    },
  };
};

const dataLeggibile = (iso: string, lang: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString(lang, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

export default async function ArticoloPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const a = await articoloPubblico(slug);
  if (!a) notFound();

  return (
    <main lang={a.lang} data-testid="blog-article" className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-5 pt-6"><Briciole percorso={`/blog/${a.slug}`} foglia={a.titolo} className="flex flex-wrap items-center gap-1.5 text-[14px] text-muted-foreground" /></div>
      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-16">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
          <Wordmark href="/" className="text-2xl" />
          <Link
            href="/blog"
            className="text-[15px] font-semibold text-muted-foreground hover:text-foreground"
          >
            ← Tutti gli articoli
          </Link>
        </header>

        <article className="mt-10">
          <p className="text-min font-semibold uppercase tracking-wide text-muted-foreground">
            {dataLeggibile(a.data, a.lang)}
          </p>
          <h1 className="mt-3 text-4xl font-black leading-tight tracking-tight text-foreground sm:text-5xl">
            {a.titolo}
          </h1>
          <p className="mt-5 text-[19px] leading-8 text-muted-foreground">{a.descrizione}</p>

          {/* Il perché delle scelte (spazio riservato, `alt`, `eager`) sta nel
              componente: è condiviso con l'indice e con la pagina di anteprima. */}
          <BlogCopertina copertina={a.copertina} variante="articolo" />

          {/* I tag dell'articolo (voce 265): sotto l'immagine, prima del corpo.
              Sono i termini con cui l'articolo si ritrova — non categorie, non
              navighabili: una riga che descrive, e aiuta chi cerca. */}
          {a.tags && a.tags.length > 0 && (
            <p className="mt-3 flex flex-wrap gap-2">
              {a.tags.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-border px-3 py-1 text-[13px] text-muted-foreground"
                >
                  {t}
                </span>
              ))}
            </p>
          )}

          <div className="mt-8">
            {a.corpo.map((blocco, i) => (
              <BloccoArticolo key={`${blocco.tipo}-${i}`} blocco={blocco} />
            ))}
          </div>
        </article>

        {/* L'invito sta in FONDO, dopo la risposta. In cima sarebbe una
            richiesta prima di aver dato niente — e chi arriva da una ricerca e'
            venuto per la misura, non per iscriversi. */}
        <aside className="mt-12 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 p-7 text-primary-foreground">
          {/* ⚠️ IL TESTO E' GENERICO, E LO E' DIVENTATO IL 13/8 (voce 74).
              Diceva «Queste misure sono gia' dentro Immaginia / Scegli il
              social, non i pixel»: scritto quando di articoli ce n'era uno
              solo, ed esatto per quello. Al secondo articolo — i formati di
              esportazione — la stessa frase prometteva una cosa che l'articolo
              non aveva mai nominato, proprio sotto il testo di chi era appena
              arrivato da una ricerca su PNG e JPG. Un invito che parla d'altro
              non e' un invito, e' rumore. Adesso vale per qualunque articolo,
              ed e' il motivo per cui non nomina piu' il contenuto di nessuno. */}
          <p className="text-[21px] font-bold leading-tight">
            Tutto questo si fa dentro Immaginia
          </p>
          <p className="mt-2 text-[16px] leading-7 text-primary-foreground/90">
            Editor grafico completo, nel browser. Gratis, senza installare
            niente.
          </p>
          {/* Riquadro chiaro sopra il gradiente del marchio: quel gradiente e' identico
              di giorno e di notte, percio' qui il colore fisso e' quello giusto. */}
          <Link
            href="/demo"
            className="mt-5 inline-block rounded-xl bg-card px-6 py-3 text-[16px] font-bold text-marchio-testo transition hover:bg-card/90"
          >
            Provalo adesso
          </Link>
        </aside>
      </div>
    </main>
  );
}
