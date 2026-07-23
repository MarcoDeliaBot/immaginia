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
        disallow: ["/api/", "/admin", "/dashboard", "/account", "/editor/", "/dev/", "/review/"],
      },
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
