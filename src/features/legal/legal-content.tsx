"use client";

import Link from "next/link";
import { Briciole } from "@/components/briciole";
import { ArrowLeft } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { CONTENT } from "@/features/legal/legal-testi";


interface LegalPageProps {
  doc: "privacy" | "terms";
}

export const LegalPage = ({ doc }: LegalPageProps) => {
  const { lang } = useI18n();
  const locale: "it" | "en" = lang === "it" ? "it" : "en";
  const data = CONTENT[doc][locale];
  const otherHref = doc === "privacy" ? "/termini" : "/privacy";
  const otherLabel =
    doc === "privacy"
      ? locale === "it"
        ? "Termini di Servizio"
        : "Terms of Service"
      : locale === "it"
        ? "Informativa sulla Privacy"
        : "Privacy Policy";
  const backLabel = locale === "it" ? "Torna al sito" : "Back to site";
  const authNote =
    locale === "it"
      ? "Versione autoritativa: italiano. Le altre lingue sono fornite per comodità."
      : "Authoritative version: Italian. Other languages are provided for convenience.";

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-3xl px-5 pt-6"><Briciole percorso={`/${doc === "privacy" ? "privacy" : "termini"}`} className="flex flex-wrap items-center gap-1.5 text-[14px] text-muted-foreground" /></div>
      <div className="mx-auto max-w-3xl px-6 py-10 md:py-16">
        {/* Contrasto di notte (22/8): il fondo passa alla tavolozza scura e
            il viola scritto a mano resta il 700 — 2,60. violet-400 fa 6,80 ed
            e' sempre viola. Vale anche per il rimando in fondo alla pagina.
            Di giorno il 700 fa 6,70 sulla carta chiara: non si tocca. */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[15px] font-medium text-violet-700 hover:underline dark:text-violet-400"
        >
          <ArrowLeft className="size-4" />
          {backLabel}
        </Link>

        <h1 className="mt-8 text-3xl md:text-4xl font-bold tracking-tight">
          {data.title}
        </h1>
        <p className="mt-2 text-[15px] text-muted-foreground">{data.updated}</p>

        <p className="mt-8 text-[17px] md:text-lg leading-relaxed text-foreground">
          {data.intro}
        </p>

        <div className="mt-10 space-y-9">
          {data.sections.map((section) => (
            <section key={section.h}>
              <h2 className="text-xl md:text-2xl font-semibold tracking-tight">
                {section.h}
              </h2>
              <div className="mt-3 space-y-3">
                {section.p.map((paragraph, i) => (
                  <p
                    key={i}
                    className="text-[17px] md:text-lg leading-relaxed text-foreground"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Contrasto WCAG (24/7): era slate-400 a 13px — sotto 4.5:1 e al limite
            della regola "mai micro-testo". Trovato dall'audit esteso a dieci
            pagine: prima /termini e /privacy non erano controllate affatto. */}
        <p className="mt-12 text-[14px] leading-6 text-muted-foreground">{authNote}</p>

        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t pt-6 text-[15px]">
          <Link href={otherHref} className="text-violet-700 hover:underline dark:text-violet-400">
            {otherLabel}
          </Link>
          <Link href="/" className="text-muted-foreground hover:underline">
            {backLabel}
          </Link>
          <a
            href="mailto:info@immaginia.com"
            className="text-muted-foreground hover:underline"
          >
            info@immaginia.com
          </a>
        </div>
      </div>
    </main>
  );
};
