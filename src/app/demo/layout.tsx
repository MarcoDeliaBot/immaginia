import type { Metadata } from "next";

// Come per /gallery: la demo è un client component (monta l'editor Fabric) e
// non può esportare `metadata`. Senza questo layout ereditava titolo e
// canonical della home. (audit SEO 25/7)
export const metadata: Metadata = {
  title: "Prova l'editor senza registrarti · Immaginia",
  description:
    "Apri l'editor completo di Immaginia direttamente nel browser: testi, forme, immagini, filtri e strumenti AI, senza account e senza installare nulla.",
  alternates: { canonical: "/demo" },
  openGraph: {
    title: "Prova l'editor senza registrarti · Immaginia",
    description:
      "L'editor completo nel browser: nessun account, nessuna installazione.",
    url: "/demo",
    type: "website",
    // Next NON eredita le immagini del layout radice quando la pagina
    // definisce il proprio openGraph: senza questa riga la condivisione
    // resta senza anteprima (audit SEO 25/7).
    images: ["/og.jpg"],
  },
};

export default function DemoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
