import { ConsensoEPixel } from "@/features/marketing/consenso";
import { idGa, pezziGa } from "@/features/marketing/ga-host";
import { idGaConfigurato, leggiIdGaSalvato } from "@/lib/server/misura-store";
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { SessionProvider } from "next-auth/react";
import { Analytics } from "@vercel/analytics/react";

import { SubscriptionAlert } from "@/features/subscriptions/components/subscription-alert";

import { auth } from "@/auth";
import { Modals } from "@/components/modals";
import { CartelloProva } from "@/components/cartello-prova";
import { Toaster } from "@/components/ui/sonner";
import { Providers } from "@/components/providers";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { ProductAnalytics } from "@/components/product-analytics";
import { PATHNAME_HEADER, htmlDirFromPath, htmlLangDaCookie } from "@/lib/request-locale";

import "./fonts.css";
import "./globals.css";

// Metadata in inglese (lingua nativa del prodotto); la UI si adatta
// alla lingua scelta dall'utente lato client (src/lib/i18n).
// 18/7: Immaginia vive su www.immaginia.com → metadataBase per URL assoluti
// corretti (anteprime social, canonical, icone) quando si condivide il sito.
const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL || "https://www.immaginia.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Immaginia — Create, publish and grow",
  description:
    "A complete creative studio with professional editing, AI tools and community. Every feature is free during the open beta.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Immaginia",
    title: "Immaginia — Create, publish and grow",
    description:
      "A complete creative studio with professional editing, AI tools and community. Every feature is free during the open beta.",
    // Anteprima social BRAND (Marco 22/7): senza og:image WhatsApp&co.
    // ripiegavano sull'icona residua del template di partenza.
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "Immaginia — Create, publish and grow during the open beta.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Immaginia — Create, publish and grow",
    description:
      "A complete creative studio with professional editing, AI tools and community. Every feature is free during the open beta.",
    images: ["/og.png"],
  },
  // PWA (#49): installabile su desktop e telefono
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
};

export const viewport = {
  themeColor: "#7C3AED",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();
  // `<html lang>` deve dire la verità: su /it_it il contenuto è italiano, e
  // servire lang="en" faceva leggere il testo con fonetica inglese agli
  // screen reader (WCAG 3.1.1) oltre a contraddire hreflang. Il percorso
  // arriva dal middleware, perché i layout non lo ricevono da Next. (25/7)
  const requestHeaders = await headers();
  // Il cookie lo scrive il selettore di lingua insieme a localStorage: e' l'unico
  // modo perche' il SERVER sappia che lingua leggerai, e quindi perche' Chrome
  // non ti proponga di tradurre una pagina gia' nella tua lingua (29/7).
  const scelta = (await cookies()).get("immaginia.lang")?.value;
  const pathname = requestHeaders.get(PATHNAME_HEADER);
  // ⚠️ In cache (cinque minuti): siamo nel layout radice, cioe' su ogni pagina.
  // Senza cache sarebbe una query per ogni visita — il modo esatto in cui il
  // 26/7 e' finita la quota di Neon. E l'host lo decide il SERVER, che ce l'ha
  // gia' negli header: farlo nel browser costava 776 byte in piu'.
  const ga = pezziGa(
    idGa(requestHeaders.get("host") ?? undefined, idGaConfigurato(await leggiIdGaSalvato())),
  );
  const documentLang = htmlLangDaCookie(pathname, scelta);
  const documentDir = htmlDirFromPath(pathname, scelta);

  return (
    <SessionProvider session={session}>
      <html lang={documentLang} dir={documentDir}>
        <body>
          {/* PRIMA DI TUTTO IL RESTO, e nel layout RADICE: un sito di prova che
              si riconosce solo in alcune pagine non si riconosce. Rende `null`
              in produzione, quindi sul sito vero non arriva niente al browser. */}
          <CartelloProva />
          <Providers>
            <Toaster />
            <Modals />
            <SubscriptionAlert />
            {children}
          </Providers>
          <ServiceWorkerRegister />
          <ProductAnalytics />
          {process.env.VERCEL ? <Analytics /> : null}
          {/* Il consenso e il pixel stanno nel layout RADICE: il pixel deve poter
            vedere ogni pagina pubblica, e il banner deve poter comparire ovunque
            si atterri da un annuncio — non solo sulla home. */}
        <ConsensoEPixel ga={ga} />
      </body>
      </html>
    </SessionProvider>
  );
}
