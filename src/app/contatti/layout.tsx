import type { Metadata } from "next";

// ─────────────────────────────────────────────────────────────────────────────
// I DATI DI PAGINA DI /contatti (voce 36).
//
// ⚠️ ESISTE PERCHÉ `page.tsx` È UN COMPONENTE DEL BROWSER, e un componente del
// browser non può esportare `metadata`: senza questo file la pagina eredita
// titolo e canonical della HOME — cioè chiede ai motori di essere indicizzata
// come se fosse la home.
//
// ⚠️ E QUI IL CANONICAL NON BASTA: `noindex`. Questa pagina mostra le richieste
// di UNA persona; non deve finire nei motori né essere seguita. Per lo stesso
// motivo non sta in `sitemap.ts`: la sitemap elenca le pagine pubbliche, e il
// controllo SEO legge quell'elenco.
// ─────────────────────────────────────────────────────────────────────────────
export const metadata: Metadata = {
  title: "Richieste di contatto · Immaginia",
  description:
    "Chi vuole lavorare con te, e a chi hai scritto tu. La conversazione nasce solo quando accetti.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/contatti" },
};

export default function ContattiLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
