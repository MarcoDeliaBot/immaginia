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
// `/sottotitoli` (27/7). Qui il pulsante NON porta alla demo: i sottotitoli
// vivono nello Studio Video (`/video`), che è già una superficie aperta senza
// account. La pagina esiste comunque per una ragione precisa: «sottotitoli
// automatici gratis» e «montare un video» sono due ricerche diverse, e la
// pagina di /video parla di montaggio.
//
// La cosa che va detta più forte è che l'audio non esce dal browser: è il
// motivo per cui questo strumento è diverso dai servizi a cui si carica il
// file, non un dettaglio tecnico.
// ─────────────────────────────────────────────────────────────────────────────

export async function generateMetadata(): Promise<Metadata> {
  const t = contenutiPerLingua(await linguaRichiesta());
  const testi = testiStrumento(t, "sottotitoli");
  return {
    title: testi.meta.title,
    description: testi.meta.description,
    alternates: {
      canonical: "/sottotitoli",
      languages: alternativePerPagina("sottotitoli"),
    },
    openGraph: {
      title: testi.meta.title,
      description: testi.meta.ogDescription,
      url: "/sottotitoli",
      type: "website",
      // Next non eredita le immagini del layout radice quando la pagina dichiara
      // il proprio openGraph: senza questa riga il link resta senza anteprima.
      images: ["/og.jpg"],
    },
  };
}


export default function SottotitoliPage() {
  return (
    <ToolLanding
      current="/sottotitoli"
      pagina="sottotitoli"
      testId="tool-sottotitoli"
      ctaHref="/video"
    />
  );
}
