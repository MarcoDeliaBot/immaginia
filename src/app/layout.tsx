import { ConsensoEPixel } from "@/features/marketing/consenso";
import { venditeAperteAlPubblico } from "@/lib/server/modalita-vendite";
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
import { CHIAVE_TEMA, SCRIPT_TEMA, attributiPerIlServer } from "@/lib/tema/nucleo";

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
  const biscotti = await cookies();
  const scelta = biscotti.get("immaginia.lang")?.value;
  // ── IL TEMA, LETTO DAL SERVER (voce 132) ──
  // Il cookie e' l'unica copia della scelta che il SERVER possa vedere:
  // `localStorage` qui non esiste. Con una scelta esplicita l'HTML esce di
  // gia' del colore giusto — anche a JavaScript disattivato — e lo script
  // qui sotto diventa una conferma invece di una correzione. Con «Sistema»
  // il server non inventa niente, perche' dal cookie non c'e' modo di sapere
  // se il sistema operativo di chi legge e' al buio: quel caso lo chiude lo
  // script, prima del primo disegno.
  const attributiTema = attributiPerIlServer(biscotti.get(CHIAVE_TEMA)?.value);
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

  // ⚠️ `suppressHydrationWarning` su `<html>` (qui sotto) NON e' un modo di
  // zittire un avviso scomodo. Lo script del tema MODIFICA `<html>` prima che
  // React idrati — e' tutto il suo mestiere — quindi server e browser hanno per
  // forza attributi diversi su QUEL nodo. Senza la dichiarazione React avvisa a
  // ogni caricamento e, in sviluppo, puo' riportare la radice a com'era: cioe'
  // rimettere esattamente il lampo del tema sbagliato che la voce 132 toglie.
  // Vale solo per quel nodo e non si propaga ai figli.
  // (Sta qui e non come commento JSX sopra il tag perche' Next cerca `<html>` e
  // `<body>` fra i figli del layout radice: non gli si mettono fratelli.)
  return (
    <SessionProvider session={session}>
      <html
        lang={documentLang}
        dir={documentDir}
        suppressHydrationWarning
        {...attributiTema}
      >
        {/* ── ⚠️ «C'È UNA SESSIONE?» SCRITTO NEL DOM, E NON È UN VEZZO (9/8) ──
            L'editor deve sapere se chi lo apre ha un account: senza, chiamava
            `/api/preferenze/barra-editor` anche su `/demo` — 401 all'apertura e
            una scrittura a ogni clic verso un account che non esiste.
            La via ovvia era `useSession()` dentro il gancio della barra, ed è
            stata scritta e poi **tolta**: `use-rail-prefs.ts` è l'unico file
            dell'editor che tocchi `next-auth/react`, e importarlo lì porta la
            libreria dentro il pacchetto dell'editor — misurato, **+213 byte
            compressi**, che sfondavano il tetto. Il tetto non si alza.
            Qui il dato c'è già (`await auth()` due righe sopra), costa un
            attributo, e si legge in modo **sincrono** — che è anche ciò che
            serve al gancio, fatto apposta per non far lampeggiare la barra. */}
        {/* ⚠️ L'ESITO, non la variabile. `MODALITA_VENDITE` vive solo sul
            server (niente prefisso pubblico, quindi non entra nel pacchetto
            JavaScript): qui esce un attributo che dice soltanto se il
            pubblico puo' comprare. In `collaudo` vale «chiuse» come a
            vendite spente — il browser non deve nemmeno sapere che esiste
            un collaudo in corso. Stesso mestiere di `data-auth`. */}
        <body
          data-auth={session ? "1" : "0"}
          data-vendite={venditeAperteAlPubblico() ? "aperte" : "chiuse"}
        >
          {/* ── ⚠️ PRIMA DI QUALUNQUE ALTRA COSA: IL TEMA (voce 132) ──
              Poche righe in linea, senza rete da aspettare, in cima al corpo
              della pagina — la stessa posizione che la console Admin usa dall'8/8
              e l'unica che l'App Router garantisca prima del contenuto.
              `next/script` con `beforeInteractive` non serve e non basterebbe:
              e' pensato per i tag esterni.
              Un tema applicato da React e' un tema applicato DOPO il montaggio,
              e in quei millisecondi chi ha scelto Notte prende una lastra bianca
              in faccia a ogni caricamento. Il contenuto e' una costante nostra
              (`lib/tema/nucleo.ts`), non arriva da nessun dato: la CSP del sito
              ha `script-src 'self' 'unsafe-inline'`, quindi passa.
              Che giri DAVVERO prima del contenuto lo misura
              `tests/tema-primo-disegno.test.ts`. */}
          <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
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
