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
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
