import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";

import { unsplash } from "@/lib/unsplash";

const DEFAULT_COUNT = 50;
const DEFAULT_COLLECTION_IDS = ["317099"];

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
    links: { html: "https://picsum.photos" },
    user: { name: "Lorem Picsum" },
  };
});

const app = new Hono()
  .get("/", verifyAuth(), async (c) => {
    const key = process.env.NEXT_PUBLIC_UNSPLASH_ACCESS_KEY;
    if (!key || key === "placeholder" || key === "dummy") {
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
      return c.json({ data: response });
    } catch {
      return c.json({ data: FALLBACK_IMAGES });
    }
  });

export default app;
