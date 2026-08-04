// ─────────────────────────────────────────────────────────────────────────────
// LA COPERTINA DI UN ARTICOLO, IN UN POSTO SOLO (4/8, voce 24).
//
// ── PERCHÉ UN COMPONENTE E NON DUE `<img>` COPIATI ──
// La copertina compare in **tre** superfici: in cima all'articolo, come
// miniatura nell'indice, e — indirettamente — nell'anteprima social. Due `<img>`
// scritti a mano nelle due pagine si sarebbero separati alla prima modifica,
// come è già successo ai due cataloghi di icone (3/8): stessa cosa in due posti,
// nessuno che li tiene allineati.
//
// C'è una seconda ragione, più concreta: la **prova in browser**. Il renderer
// dell'articolo legge da `articoloPubblico`, cioè dal database, e per provarlo
// servirebbe un articolo salvato. Con un componente, la pagina di anteprima
// `/dev/blog-copertina-preview` esercita **questo codice**, non una sua copia —
// e una prova che guarda una copia non prova niente.
//
// ── LE DUE VARIANTI, E PERCHÉ L'`alt` CAMBIA ──
// · `articolo`: l'immagine porta contenuto → `alt` vero, e caricamento `eager`
//   perché sta sopra la piega.
// · `indice`: l'immagine è **decorativa** → `alt=""`, perché il titolo subito
//   dopo dice già dove porta la scheda, e ripetere la descrizione farebbe
//   sentire due volte la stessa cosa a chi usa un lettore di schermo.
//   `lazy`, perché nell'elenco ce ne sono molte sotto la piega.
//
// In tutte e due `aspect-[1200/630]` riserva lo spazio prima che l'immagine
// arrivi: senza, il testo sotto scivola quando si carica, e chi sta leggendo
// perde la riga. Le misure vere non le sappiamo — l'indirizzo arriva dal
// pannello — ma la forma sì, ed è quella dell'anteprima social.
// ─────────────────────────────────────────────────────────────────────────────
// ── ⚠️ `next/image` E NON UN `<img>` A MANO, e la ragione è un budget ──
// Un `<img>` qui costava **due disabilitazioni ESLint**, e il tetto su quelle è
// bloccante (46). Alzarlo per una funzione nuova è esattamente la mossa che il
// progetto si è vietato per iscritto col peso dell'editor. `next/image` non
// costa niente in più: il progetto ha `unoptimized: true` in `next.config.mjs`,
// quindi rende un `<img>` normale — e in cambio pretende `width`/`height`, che
// sono proprio ciò che serve a non far ballare il testo mentre l'immagine
// arriva. Gli host permessi sono già in `remotePatterns`: sono gli stessi che
// la sanificazione accetta.
import Image from "next/image";

import type { Copertina } from "@/lib/blog";

/** La forma dell'anteprima social. Le stesse misure della rotta `og-image`. */
const LARGHEZZA = 1200;
const ALTEZZA = 630;

export const BlogCopertina = ({
  copertina,
  variante,
}: {
  copertina: Copertina | undefined;
  variante: "articolo" | "indice";
}) => {
  if (!copertina) return null;

  if (variante === "indice") {
    return (
      <Image
        src={copertina.src}
        alt=""
        width={LARGHEZZA}
        height={ALTEZZA}
        loading="lazy"
        data-testid="blog-card-copertina"
        className="mb-4 aspect-[1200/630] w-full rounded-xl border border-slate-200 object-cover"
      />
    );
  }

  return (
    <figure className="mt-8" data-testid="blog-copertina">
      <Image
        src={copertina.src}
        alt={copertina.alt}
        width={LARGHEZZA}
        height={ALTEZZA}
        loading="eager"
        className="aspect-[1200/630] w-full rounded-2xl border border-slate-200 object-cover"
      />
    </figure>
  );
};
