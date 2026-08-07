import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_APP_URL || "https://www.immaginia.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        // /api/storage-status è una diagnostica SENZA segreti (solo booleani):
        // eccezione mirata all'interno del blocco /api/ così è verificabile
        // dall'esterno. La regola più specifica vince sui parser conformi.
        allow: ["/", "/api/storage-status"],
        // Aree private/app: niente valore SEO, fuori dall'indice.
        // `/attestato/` (Quest V2, 24/7) è pubblico e condivisibile, ma non va
        // indicizzato: sono pagine personali con un token nell'URL.
        disallow: [
          "/api/",
          "/admin",
          "/dashboard",
          "/account",
          "/editor/",
          "/dev/",
          "/review/",
          "/attestato/",
          // `/invito/` (26/7): pagina personale con un token nell'indirizzo.
          // La pagina dichiara già `noindex`; questa è la seconda porta.
          "/invito/",
          // `/traguardi` (1/8): le sfide settimanali e i percorsi a metà di una
          // persona. Gli attestati, che sono fatti per essere condivisi, hanno
          // già la loro pagina pubblica.
          "/traguardi",
        ],
      },
      // ── I CRAWLER DELLE AI, NOMINATI (7/8, voce 70) ────────────────────────
      //
      // ⚠️ QUESTO BLOCCO NON CAMBIA CIO' CHE E' PERMESSO, e va detto subito
      // per non far credere il contrario a chi lo legge fra sei mesi: la
      // regola `*` qui sopra li ammetteva gia' tutti, perche' un crawler non
      // nominato ricade sul carattere jolly. Quello che cambia e' che adesso
      // la scelta e' **scritta** invece che subita: prima nessuno in questo
      // repository aveva mai nominato un assistente, e una decisione che
      // nessuno ha preso non si puo' nemmeno rivedere.
      //
      // Perche' ammetterli. Marco l'ha chiesto due volte (29/7 e 31/7): le
      // persone chiedono «un Canva gratuito in italiano» a un assistente prima
      // che a un motore. Se ci escludiamo da li', quella domanda la vince
      // qualcun altro — e a differenza di un annuncio, comparire in una
      // risposta non costa niente.
      //
      // ⛔ QUELLO CHE QUESTO BLOCCO NON DECIDE. Alcuni di questi crawler
      // servono a **rispondere** (OAI-SearchBot, PerplexityBot, ClaudeBot),
      // altri anche ad **addestrare** (GPTBot, Google-Extended). Sono due cose
      // diverse, e distinguerle e' una scelta di Marco, non mia: oggi restano
      // tutti come erano, cioe' ammessi. Il giorno che si vuole separare, si
      // separano qui — con le stesse `disallow` delle aree private, che
      // valgono per tutti e non si allentano per nessuno.
      ...[
        "GPTBot",
        "OAI-SearchBot",
        "ChatGPT-User",
        "ClaudeBot",
        "Claude-User",
        "PerplexityBot",
        "Perplexity-User",
        "Google-Extended",
        "Applebot-Extended",
        "CCBot",
        "meta-externalagent",
      ].map((userAgent) => ({
        userAgent,
        allow: ["/", "/api/storage-status"],
        // Le stesse aree private del blocco `*`: un assistente non deve
        // leggere la dashboard di qualcuno piu' di quanto possa farlo Google.
        disallow: [
          "/api/",
          "/admin",
          "/dashboard",
          "/account",
          "/editor/",
          "/dev/",
          "/review/",
          "/attestato/",
          "/invito/",
          "/traguardi",
        ],
      })),
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
