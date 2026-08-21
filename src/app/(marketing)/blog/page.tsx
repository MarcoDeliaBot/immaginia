import type { Metadata } from "next";
import { Briciole } from "@/components/briciole";
import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";
import { tuttiGliArticoli } from "@/lib/server/blog-store";
import { BlogCopertina } from "./blog-copertina";

// ─────────────────────────────────────────────────────────────────────────────
// L'INDICE DEL BLOG (29/7 — richiesta di Marco).
//
// `lang` sull'elemento e non solo nei metadati: il 29/7 abbiamo scoperto che
// dichiarare la lingua sbagliata fa proporre la traduzione a chi non ne ha
// bisogno, e fa leggere male ai lettori di schermo. Qui gli articoli portano
// ognuno la propria — vedi `lang` sul link.
// ─────────────────────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  title: "Blog · Immaginia",
  description:
    "Come si fa una grafica che funziona: misure dei social, sfondi, testi leggibili. Guide pratiche da chi costruisce un editor grafico gratuito.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "Blog · Immaginia",
    description: "Guide pratiche su grafica, social e immagini. Gratis, senza account.",
    url: "/blog",
    // Next NON eredita le immagini del layout radice quando la pagina definisce
    // il proprio `openGraph`: senza questa riga la condivisione resta senza
    // anteprima. Difetto trovato dall'audit SEO il 25/7, e non si ripaga.
    images: ["/og.png"],
  },
};

const dataItaliana = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("it-IT", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

// ── LA PORTA DEL PANNELLO (30/7) ──
// Fino a ieri questa pagina leggeva SOLO il modulo dati, e la roadmap lo
// scriveva chiaro: «finche' non legge anche il database, scrivere dal pannello
// non pubblica niente — la classica funzione senza porta, per la quarta volta».
// Adesso legge tutti e due, col modulo come seme (le pagine funzionano anche a
// database muto) e il pannello che vince a parita' di slug.
//
// La lettura e' in cache con la sua etichetta: una lettura per visitatore,
// moltiplicata per ogni crawler, e' come e' finita la quota Neon il 26/7.
export default async function BlogIndexPage() {
  const articoli = await tuttiGliArticoli();

  return (
    <main lang="it" data-testid="blog-index" className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-5 pt-6"><Briciole percorso="/blog" className="flex flex-wrap items-center gap-1.5 text-[14px] text-muted-foreground" /></div>
      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-16">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
          <Wordmark href="/" className="text-2xl" />
          <nav className="flex flex-wrap items-center gap-3 text-[15px] font-semibold">
            <Link href="/changelog" className="text-muted-foreground hover:text-foreground">
              Novità
            </Link>
            <Link href="/roadmap" className="text-muted-foreground hover:text-foreground">
              Roadmap
            </Link>
            <Link
              href="/sign-up"
              className="rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2.5 text-primary-foreground transition hover:brightness-110"
            >
              Prova gratis
            </Link>
          </nav>
        </header>

        <h1 className="mt-10 text-4xl font-black leading-tight tracking-tight text-foreground sm:text-5xl">
          Guide pratiche, scritte mentre costruiamo
        </h1>
        <p className="mt-5 text-[18px] leading-8 text-muted-foreground">
          Le misure giuste, gli errori che facciamo e come li correggiamo. Niente
          annunci: cose che servono a chi deve consegnare una grafica.
        </p>

        {/* Un blog vuoto e' peggio di un blog assente: dice che il progetto e'
            fermo. Se non ci sono articoli si scrive perche', invece di lasciare
            una pagina bianca. */}
        {articoli.length === 0 ? (
          <p
            data-testid="blog-empty"
            className="mt-10 rounded-2xl border border-border bg-muted p-6 text-[17px] leading-7 text-muted-foreground"
          >
            Il primo articolo sta arrivando. Nel frattempo, le novita&apos; del
            prodotto sono su <Link href="/changelog" className="font-semibold text-marchio-testo underline">Novita&apos;</Link>.
          </p>
        ) : (
          <ul className="mt-10 space-y-5">
            {articoli.map((a) => (
              <li key={a.slug}>
                <Link
                  href={`/blog/${a.slug}`}
                  lang={a.lang}
                  data-testid="blog-card"
                  className="block rounded-2xl border border-border p-6 transition hover:border-violet-300 hover:shadow-[0_8px_24px_rgba(33,37,52,0.06)]"
                >
                  <BlogCopertina copertina={a.copertina} variante="indice" />
                  <p className="text-min font-semibold uppercase tracking-wide text-muted-foreground">
                    {dataItaliana(a.data)}
                  </p>
                  <h2 className="mt-2 text-[24px] font-bold leading-tight text-foreground">
                    {a.titolo}
                  </h2>
                  <p className="mt-2 text-[17px] leading-7 text-muted-foreground">{a.descrizione}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
