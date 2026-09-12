import type { Metadata } from "next";

import { ToolLanding } from "@/features/marketing/tool-landing";
import { alternativePerPagina } from "@/lib/percorso-lingua";
import { contenutiPerLingua, testiStrumento } from "@/features/marketing/tool-landing-contenuti";
import { cookies, headers } from "next/headers";
import { PATHNAME_HEADER, htmlLangDaCookie } from "@/lib/request-locale";

// La stessa lettura della roadmap: percorso, poi cookie, poi inglese.
const linguaRichiesta = async () => {
  const intestazioni = await headers();
  const biscotti = await cookies();
  return htmlLangDaCookie(
    intestazioni.get(PATHNAME_HEADER),
    biscotti.get("immaginia.lang")?.value,
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// `/collage` (27/7). Una porta d'ingresso per uno strumento che esiste da ieri
// e a cui si arrivava solo aprendo un progetto e trovando il pannello Cornici.
//
// Il pulsante porta alla **demo** con il pannello già aperto: è l'unica
// superficie dell'editor che si apre senza account, e chi cerca «fare un
// collage online» vuole farlo, non registrarsi prima di sapere se gli serve.
// ─────────────────────────────────────────────────────────────────────────────

export async function generateMetadata(): Promise<Metadata> {
  const t = contenutiPerLingua(await linguaRichiesta());
  const testi = testiStrumento(t, "collage");
  return {
    title: testi.meta.title,
    description: testi.meta.description,
    alternates: {
      canonical: "/collage",
      languages: alternativePerPagina("collage"),
    },
    openGraph: {
      title: testi.meta.title,
      description: testi.meta.ogDescription,
      url: "/collage",
      type: "website",
      // Next non eredita le immagini del layout radice quando la pagina dichiara
      // il proprio openGraph: senza questa riga il link resta senza anteprima.
      images: ["/og.jpg"],
    },
  };
}


export default function CollagePage() {
  return (
    <ToolLanding
      current="/collage"
      pagina="collage"
      testId="tool-collage"
      ctaHref="/demo?strumento=frames"
    />
  );
}
