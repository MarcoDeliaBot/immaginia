import { z } from "zod";
import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { unsplash } from "@/lib/unsplash";

const DEFAULT_COUNT = 50;
const DEFAULT_COLLECTION_IDS = ["317099"]; // Unsplash Editorial

const hasRealKey = () => {
  const key = process.env.NEXT_PUBLIC_UNSPLASH_ACCESS_KEY;
  return Boolean(key && key !== "placeholder" && key !== "dummy");
};

// Galleria di riserva (picsum.photos, libera, senza chiave): il pannello
// Immagini funziona anche senza Unsplash configurato.
const FALLBACK_IMAGES = Array.from({ length: 24 }, (_, i) => {
  const seed = 100 + i * 7;
  return {
    id: `fallback-${seed}`,
    urls: {
      small: `https://picsum.photos/seed/${seed}/400/300`,
      regular: `https://picsum.photos/seed/${seed}/1200/900`,
      thumb: `https://picsum.photos/seed/${seed}/200/150`,
    },
    alt_description: "Foto libera",
    links: { html: "https://picsum.photos", download_location: "" },
    user: { name: "Lorem Picsum", links: { html: "https://picsum.photos" } },
  };
});

// Esclude le foto "Unsplash+" (a pagamento: arriverebbero col watermark).
const senzaPremium = <T,>(photos: T[]): T[] =>
  photos.filter(
    (p) =>
      !(p as { premium?: boolean }).premium &&
      !(p as { plus?: boolean }).plus,
  );

const app = new Hono()
  .get("/", verifyAuth(), async (c) => {
    if (!hasRealKey()) {
      return c.json({ data: FALLBACK_IMAGES });
    }

    try {
      const images = await unsplash.photos.getRandom({
        collectionIds: DEFAULT_COLLECTION_IDS,
        count: DEFAULT_COUNT,
      });

      if (images.errors) {
        return c.json({ data: FALLBACK_IMAGES });
      }

      let response = images.response;
      if (!Array.isArray(response)) response = [response];
      return c.json({ data: senzaPremium(response) });
    } catch {
      return c.json({ data: FALLBACK_IMAGES });
    }
  })
  // Ricerca libera: alimenta la barra di ricerca del pannello Immagini.
  .get(
    "/search",
    verifyAuth(),
    zValidator("query", z.object({ q: z.string().min(1).max(100) })),
    async (c) => {
      const { q } = c.req.valid("query");

      if (!hasRealKey()) {
        return c.json({ data: FALLBACK_IMAGES });
      }

      try {
        const result = await unsplash.search.getPhotos({
          query: q,
          perPage: 40,
        });

        if (result.errors || !result.response) {
          return c.json({ data: FALLBACK_IMAGES });
        }

        return c.json({ data: senzaPremium(result.response.results) });
      } catch {
        return c.json({ data: FALLBACK_IMAGES });
      }
    },
  )
  // Linee guida Unsplash: quando una foto viene USATA va segnalato il
  // "download" all'API. Obbligatorio per l'upgrade a produzione (5000 req/h).
  .get(
    "/track",
    verifyAuth(),
    zValidator("query", z.object({ url: z.string() })),
    async (c) => {
      const { url } = c.req.valid("query");

      // Solo verso l'API Unsplash: niente proxy aperti.
      if (!hasRealKey() || !url.startsWith("https://api.unsplash.com/")) {
        return c.json({ success: true });
      }

      try {
        await unsplash.photos.trackDownload({ downloadLocation: url });
      } catch {
        // fire-and-forget: l'uso della foto non deve mai fallire per questo
      }
      return c.json({ success: true });
    },
  );

export default app;
