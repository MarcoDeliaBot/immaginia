// ─────────────────────────────────────────────────────────────────────────────
// I DATI STRUTTURATI DELLA HOME (7/8) — chi siamo, per le macchine.
//
// ── IL BUCO CHE CHIUDE ──
// Misurato il 7/8 sulla produzione: la home aveva **zero** blocchi
// `application/ld+json`. Le altre pagine ne hanno uno (le briciole di pane),
// ma in tutto il repository non esisteva nessuno schema `Organization`,
// `WebSite` o `SoftwareApplication` — cioe' le tre cose che dicono a un motore
// e a un assistente **chi siamo, come ci si cerca dentro e che cosa siamo**.
// Senza, Immaginia per una macchina e' una pagina qualunque con un titolo.
//
// ── PERCHE' NON SI SCRIVE A MANO NELLA PAGINA ──
// Nove home, una per lingua. Scritto nella pagina, lo stesso oggetto verrebbe
// costruito nove volte e divergerebbe alla prima modifica — e' il difetto dei
// due cataloghi di icone, e prima ancora dei tre elenchi di suite. Qui c'e'
// una funzione, la pagina la chiama.
//
// ── LA REGOLA CHE VALE PIU' DI TUTTE: NON SI DICHIARA CIO' CHE NON SI FA ──
// Un dato strutturato e' una promessa fatta a una macchina, e le macchine non
// perdonano come le persone: un `SearchAction` verso una ricerca che non
// esiste, o un prezzo per un piano che non si puo' comprare, sono penalizzati
// e restano nell'indice per settimane. Quindi:
//   · il `SearchAction` c'e' perche' la ricerca esiste davvero — `/gallery`
//     legge `?q=` (verificato in `gallery/page.tsx`, riga 64);
//   · il prezzo si DERIVA da `PIANI_A_PAGAMENTO_ATTIVI`, la stessa costante
//     che governa `/prezzi` e `/immaginia-vs-canva`. Finche' e' `false` si
//     dichiara `price: "0"`, che oggi e' la verita': la beta e' aperta e non
//     si puo' comprare niente. Il giorno che diventa `true`, questa riga
//     cambia da sola invece di restare indietro. E' l'unico modo per cui un
//     dato strutturato non diventi la prossima bugia viva.
// ─────────────────────────────────────────────────────────────────────────────

const SITE = process.env.NEXT_PUBLIC_APP_URL || "https://www.immaginia.com";

/**
 * Il blocco della home, per una lingua.
 *
 * Tre entita' in un grafo solo (`@graph`) invece di tre script separati: si
 * possono collegare con `@id`, cosi' la macchina sa che l'organizzazione che
 * pubblica il sito e quella che sviluppa l'applicazione sono la stessa. Tre
 * blocchi sciolti glielo lascerebbero indovinare.
 */
export const datiStrutturatiHome = (
  locale: string,
  lingua: string,
  /** ⚠️ Arriva da chi chiama (il server), non si legge qui: questo file lo
   *  importa una pagina, e la modalita' sta in una variabile solo-server. */
  venditeAperte = false,
) => {
  const home = `${SITE}/${locale}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE}/#organizzazione`,
        name: "Immaginia",
        url: SITE,
        logo: `${SITE}/og.png`,
        description:
          "Studio creativo italiano: editor grafico online, strumenti professionali e AI, con una community di chi crea.",
      },
      {
        "@type": "WebSite",
        "@id": `${SITE}/#sito`,
        url: home,
        name: "Immaginia",
        inLanguage: lingua,
        publisher: { "@id": `${SITE}/#organizzazione` },
        // La ricerca ESISTE: `/gallery` legge `?q=`. Se un giorno sparisse,
        // questa voce va tolta nello stesso commit.
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE}/gallery?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE}/#applicazione`,
        name: "Immaginia",
        applicationCategory: "DesignApplication",
        // Gira nel browser: dichiararlo evita che venga trattata come un'app
        // da scaricare, e ci toglie dal confronto con chi ha uno store.
        operatingSystem: "Web",
        url: home,
        inLanguage: lingua,
        publisher: { "@id": `${SITE}/#organizzazione` },
        description:
          "Editor grafico online gratuito: post per i social, volantini, presentazioni e stampa, con rimozione dello sfondo, generazione di immagini e video.",
        offers: {
          "@type": "Offer",
          // ⚠️ DERIVATO, non scritto. Vedi il commento in cima.
          price: venditeAperte ? undefined : "0",
          priceCurrency: "EUR",
          availability: "https://schema.org/InStock",
        },
      },
    ],
  };
};
