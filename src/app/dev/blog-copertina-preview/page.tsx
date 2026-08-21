// ─────────────────────────────────────────────────────────────────────────────
// ANTEPRIMA DELLA COPERTINA DEL BLOG (4/8, voce 24).
//
// ── PERCHÉ SERVE ──
// Il renderer dell'articolo legge da `articoloPubblico`, cioè dal database: per
// provare in browser che la copertina si veda servirebbe un articolo salvato, e
// una prova che dipende dai dati di produzione non è una prova ripetibile.
//
// Qui si rende **lo stesso componente** che usano `/blog` e `/blog/[slug]` — non
// una sua copia — con dati finti. Se un giorno `BlogCopertina` smettesse di
// mostrare l'immagine, questa pagina lo direbbe. Una pagina che ridisegnasse un
// `<img>` per conto suo resterebbe verde mentre il blog vero è rotto: è la
// «verifica che passa per il motivo sbagliato», e qui è evitata per costruzione.
//
// ── L'IMMAGINE È UN PERCORSO INTERNO ──
// `/og.png` esiste nel repository, quindi la prova non dipende dalla rete né da
// un caricamento che potrebbe sparire. È anche uno dei due casi che la
// sanificazione accetta, quindi esercita la strada vera.
// ─────────────────────────────────────────────────────────────────────────────
import { notFound } from "next/navigation";

import { BlogCopertina } from "@/app/(marketing)/blog/blog-copertina";

export const dynamic = "force-dynamic";

const COPERTINA = {
  src: "/og.png",
  alt: "Una copertina di prova, con il marchio di Immaginia",
};

export default function BlogCopertinaPreview() {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }

  return (
    <main data-testid="blog-copertina-preview" className="min-h-screen bg-background p-8">
      <h1 className="text-2xl font-bold text-foreground">Copertina — anteprima</h1>

      <section className="mt-8 max-w-3xl">
        <h2 className="text-[15px] font-semibold text-muted-foreground">Nell&apos;articolo</h2>
        <BlogCopertina copertina={COPERTINA} variante="articolo" />
      </section>

      <section className="mt-10 max-w-3xl">
        <h2 className="text-[15px] font-semibold text-muted-foreground">Nell&apos;indice</h2>
        <BlogCopertina copertina={COPERTINA} variante="indice" />
      </section>

      {/* Il caso «nessuna copertina» non deve rendere niente: un riquadro vuoto
          al posto dell'immagine sarebbe peggio dell'assenza. */}
      <section className="mt-10 max-w-3xl" data-testid="blog-copertina-assente">
        <h2 className="text-[15px] font-semibold text-muted-foreground">
          Senza copertina — qui sotto non deve esserci nulla
        </h2>
        <BlogCopertina copertina={undefined} variante="articolo" />
      </section>
    </main>
  );
}
