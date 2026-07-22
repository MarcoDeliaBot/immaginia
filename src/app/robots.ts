import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_APP_URL || "https://www.immaginia.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Aree private/app: niente valore SEO, fuori dall'indice.
        disallow: ["/api/", "/admin", "/dashboard", "/account", "/editor/", "/dev/", "/review/"],
      },
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
