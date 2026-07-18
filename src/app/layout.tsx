import type { Metadata } from "next";
import { SessionProvider } from "next-auth/react";
import { Analytics } from "@vercel/analytics/react";

import { SubscriptionAlert } from "@/features/subscriptions/components/subscription-alert";

import { auth } from "@/auth";
import { Modals } from "@/components/modals";
import { Toaster } from "@/components/ui/sonner";
import { Providers } from "@/components/providers";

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
  title: "Immaginia — Design magic, made simple",
  description:
    "Everything Canva charges you for. Free. Graphic editor + pro photo retouching + AI. Made in Italy.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Immaginia",
    title: "Immaginia — Design magic, made simple",
    description:
      "Everything Canva charges you for. Free. Graphic editor + pro photo retouching + AI. Made in Italy.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Immaginia — Design magic, made simple",
    description:
      "Everything Canva charges you for. Free. Graphic editor + pro photo retouching + AI. Made in Italy.",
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

  return (
    <SessionProvider session={session}>
      <html lang="en">
        <body>
          <Providers>
            <Toaster />
            <Modals />
            <SubscriptionAlert />
            {children}
          </Providers>
          <Analytics />
        </body>
      </html>
    </SessionProvider>
  );
}
