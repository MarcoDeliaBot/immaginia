import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  LANDING_LOCALE_CODES,
  isLandingLocale,
  landingLanguageAlternates,
  landingLocale,
} from "@/lib/landing-locales";

import { JsonLd } from "@/components/json-ld";
import { datiStrutturatiHome } from "@/lib/dati-strutturati";

import { LocalizedLandingPage } from "../localized-landing";

export const dynamicParams = false;

export const generateStaticParams = () =>
  LANDING_LOCALE_CODES.map((locale) => ({ locale }));

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLandingLocale(locale)) return {};
  const config = landingLocale(locale);
  return {
    title: config.title,
    description: config.description,
    alternates: {
      canonical: `/${locale}`,
      languages: landingLanguageAlternates,
    },
    openGraph: {
      type: "website",
      url: `/${locale}`,
      title: config.title,
      description: config.description,
      locale: config.language.replace("-", "_"),
      images: ["/og.jpg"],
    },
  };
}

export default async function LocaleLanding({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLandingLocale(locale)) notFound();
  // ── I dati strutturati (7/8) ─────────────────────────────────────────────
  // Fuori dal `div` della landing, non dentro: quel nodo e' HTML iniettato con
  // `dangerouslySetInnerHTML` e non accetta figli React. Sta qui e non nel
  // componente condiviso perche' e' la PAGINA a conoscere la lingua giusta —
  // e uno schema con la lingua sbagliata dichiara alle macchine nove volte la
  // stessa cosa, che e' peggio di non dichiararla.
  return (
    <>
      <JsonLd data={datiStrutturatiHome(locale, landingLocale(locale).language)} />
      <LocalizedLandingPage locale={locale} />
    </>
  );
}
