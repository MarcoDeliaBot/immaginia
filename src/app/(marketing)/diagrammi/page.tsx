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
// `/diagrammi` (27/7). Come `/collage`: lo strumento c'era, la porta no.
// I diagrammi sono la ricerca più lontana dal nostro nome — chi cerca «fare un
// diagramma di flusso online» non sta cercando un programma di grafica — quindi
// è la pagina che ha più bisogno di esistere per conto suo.
// ─────────────────────────────────────────────────────────────────────────────

export async function generateMetadata(): Promise<Metadata> {
  const t = contenutiPerLingua(await linguaRichiesta());
  const testi = testiStrumento(t, "diagrammi");
  return {
    title: testi.meta.title,
    description: testi.meta.description,
    alternates: {
      canonical: "/diagrammi",
      languages: alternativePerPagina("diagrammi"),
    },
    openGraph: {
      title: testi.meta.title,
      description: testi.meta.ogDescription,
      url: "/diagrammi",
      type: "website",
      // Next non eredita le immagini del layout radice quando la pagina dichiara
      // il proprio openGraph: senza questa riga il link resta senza anteprima.
      images: ["/og.jpg"],
    },
  };
}


export default function DiagrammiPage() {
  return (
    <ToolLanding
      current="/diagrammi"
      pagina="diagrammi"
      testId="tool-diagrammi"
      ctaHref="/demo?strumento=diagram"
    />
  );
}
