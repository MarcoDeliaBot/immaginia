import type { Metadata } from "next";

import {
  DEFAULT_LANDING_LOCALE,
  LANDING_LOCALES,
  LANDING_LOCALE_CODES,
} from "@/lib/landing-locales";
import { SiteFooter, SiteHeader } from "@/features/marketing/site-chrome";
import { cookies, headers } from "next/headers";
import { PATHNAME_HEADER, htmlLangDaCookie } from "@/lib/request-locale";
import { contenutiPerLingua } from "./contenuti";
import "./page.css";
import "../immaginia-landing.css";

// ─────────────────────────────────────────────────────────────────────────────
// LA PAGINA DELL'ONESTÀ (voce 294, lettera 229).
//
// Due sezioni: «Cosa non faremo MAI» e «Cosa non abbiamo (ancora), e perché».
// La struttura è quella della roadmap: lingua dallo stesso helper
// (`htmlLangDaCookie`), alternates per i 36 locale, telaio condiviso.
// Qui dentro non c'è una lettura del database: è una pagina che promette.
// ─────────────────────────────────────────────────────────────────────────────

// ⚠️ GLI HREFLANG VOGLIONO IL CODICE LINGUA, NON LA CHIAVE DEL LOCALE:
// stessa forma di ALTERNATE_ROADMAP (vedi il perché lì, riga 26).
const ALTERNATE_ONESTA = Object.fromEntries([
  ...LANDING_LOCALE_CODES.map((code) => [
    LANDING_LOCALES[code].language,
    `/${code}/onesta`,
  ]),
  ["x-default", `/${DEFAULT_LANDING_LOCALE}/onesta`],
]);

// ⚠️ La lingua si legge dallo STESSO helper della roadmap (`htmlLangDaCookie`):
// due letture diverse della stessa domanda finirebbero per divergere.
const linguaRichiesta = async () => {
  const intestazioni = await headers();
  const biscotti = await cookies();
  return htmlLangDaCookie(
    intestazioni.get(PATHNAME_HEADER),
    biscotti.get("immaginia.lang")?.value,
  );
};

export async function generateMetadata(): Promise<Metadata> {
  const t = contenutiPerLingua(await linguaRichiesta());
  return {
    title: t.metaTitle,
    description: t.metaDescription,
    alternates: {
      canonical: "/onesta",
      languages: ALTERNATE_ONESTA,
    },
    openGraph: {
      title: t.metaTitle,
      description: t.metaDescription,
      url: "/onesta",
      images: ["/og.jpg"],
    },
  };
}

export default async function PaginaOnesta() {
  const lingua = await linguaRichiesta();
  const t = contenutiPerLingua(lingua);

  return (
    <>
      <SiteHeader />
      <main
        lang={lingua ?? "en"}
        data-testid="pagina-onesta"
        className="container"
        style={{ padding: "56px 16px 72px" }}
      >
        <header style={{ maxWidth: 780, margin: "0 auto 40px" }}>
          <h1 style={{ fontSize: 40, lineHeight: 1.15, margin: "0 0 14px" }}>
            {t.titolo}
          </h1>
          <p style={{ fontSize: 18, lineHeight: 1.6, margin: 0, opacity: 0.85 }}>
            {t.sottotitolo}
          </p>
        </header>

        <section
          data-testid="onesta-mai"
          className="sec"
          style={{ maxWidth: 820, margin: "0 auto 40px" }}
        >
          <h2 style={{ fontSize: 26, margin: "0 0 8px" }}>{t.maiTitolo}</h2>
          <p style={{ margin: "0 0 18px", opacity: 0.8 }}>{t.maiIntro}</p>
          <ol className="onesta-elenco">
            {t.mai.map((riga) => (
              <li key={riga.title}>
                <h3>{riga.title}</h3>
                <p className="perche">{riga.why}</p>
              </li>
            ))}
          </ol>
        </section>

        <section
          data-testid="onesta-ancora"
          className="sec"
          style={{ maxWidth: 820, margin: "0 auto" }}
        >
          <h2 style={{ fontSize: 26, margin: "0 0 8px" }}>{t.ancoraTitolo}</h2>
          <p style={{ margin: "0 0 18px", opacity: 0.8 }}>{t.ancoraIntro}</p>
          <ol className="onesta-elenco">
            {t.ancora.map((riga) => (
              <li key={riga.title}>
                <h3>{riga.title}</h3>
                <p className="perche">
                  {riga.why}
                  {riga.link ? (
                    <>
                      {" "}
                      <a href={riga.link}>→</a>
                    </>
                  ) : null}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <p className="onesta-nota">{t.notaPromessa}</p>
      </main>
      <SiteFooter />
    </>
  );
}
