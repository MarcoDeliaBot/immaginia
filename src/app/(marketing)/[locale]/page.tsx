import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  LANDING_LOCALE_CODES,
  isLandingLocale,
  landingLanguageAlternates,
  landingLocale,
} from "@/lib/landing-locales";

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
      images: ["/og.png"],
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
  return <LocalizedLandingPage locale={locale} />;
}
