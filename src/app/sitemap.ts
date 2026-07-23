import type { MetadataRoute } from "next";

import {
  CATEGORIES,
  getAllTemplates,
} from "@/features/templates/catalog";

// Rigenerata ogni ora (ISR): così i template nuovi entrano nella sitemap.
export const revalidate = 3600;

const SITE = process.env.NEXT_PUBLIC_APP_URL || "https://www.immaginia.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${SITE}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/modelli`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE}/gallery`, lastModified: now, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE}/roadmap`, lastModified: now, changeFrequency: "weekly", priority: 0.5 },
    { url: `${SITE}/rimuovi-sfondo`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/demo`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/sign-up`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE}/termini`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ];

  const categoryPages: MetadataRoute.Sitemap = CATEGORIES.map((c) => ({
    url: `${SITE}/modelli/${c.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  let templatePages: MetadataRoute.Sitemap = [];
  try {
    const all = await getAllTemplates();
    templatePages = all.map((t) => ({
      url: `${SITE}/modelli/${t.categorySlug}/${t.slug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    }));
  } catch {
    // Neon irraggiungibile (build): la sitemap si completa alla prima ISR.
  }

  return [...staticPages, ...categoryPages, ...templatePages];
}
