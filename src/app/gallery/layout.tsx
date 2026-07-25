import type { Metadata } from "next";

// La pagina galleria è un client component e non può esportare `metadata`:
// il layout lo fa per lei. Prima ereditava titolo, descrizione e canonical
// dalla home, quindi tre pagine diverse (/gallery, /demo, /sign-up) si
// presentavano a Google con lo STESSO titolo e canonical verso la home —
// cioè chiedevano di non essere indicizzate come pagine proprie. (audit 25/7)
export const metadata: Metadata = {
  title: "Galleria della community · Immaginia",
  description:
    "Esplora i progetti pubblicati dalla community di Immaginia: post, storie, poster e presentazioni da aprire, riusare come modello e personalizzare gratis.",
  alternates: { canonical: "/gallery" },
  openGraph: {
    title: "Galleria della community · Immaginia",
    description:
      "Progetti pubblici da esplorare, riusare come modello e personalizzare gratis.",
    url: "/gallery",
    type: "website",
    // Next NON eredita le immagini del layout radice quando la pagina
    // definisce il proprio openGraph: senza questa riga la condivisione
    // resta senza anteprima (audit SEO 25/7).
    images: ["/og.png"],
  },
};

export default function GalleryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
