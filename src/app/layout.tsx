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

export const metadata: Metadata = {
  title: "Immaginia — La magia delle immagini",
  description:
    "Tutto quello che Canva ti fa pagare. Gratis. Editor grafico + fotoritocco professionale + AI, fatto in Italia.",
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
      <html lang="it">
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
