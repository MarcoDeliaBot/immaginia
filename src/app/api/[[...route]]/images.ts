import { z } from "zod";
import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { unsplash } from "@/lib/unsplash";
import {
  anyExtraProvider,
  extraCurated,
  extraSearch,
  interleave,
  PROXY_ALLOWED_HOSTS,
  verifyImageSig,
  type StockImage,
} from "@/features/images/providers";

const DEFAULT_COUNT = 40;
const DEFAULT_COLLECTION_IDS = ["317099"]; // Unsplash Editorial
const MAX_RANDOM_BATCHES = 5; // quante "infornate" di tendenza servire al più

const hasRealKey = () => {
  const key = process.env.NEXT_PUBLIC_UNSPLASH_ACCESS_KEY;
  return Boolean(key && key !== "placeholder" && key !== "dummy");
};

// Galleria di riserva (picsum.photos, libera, senza chiave): il pannello
// Immagini funziona anche senza Unsplash configurato.
const FALLBACK_IMAGES: StockImage[] = Array.from({ length: 24 }, (_, i) => {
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

// Unsplash "random" (di tendenza), robusto: [] su qualsiasi errore/assenza chiave
const unsplashRandom = async (): Promise<StockImage[]> => {
  if (!hasRealKey()) return [];
  try {
    const images = await unsplash.photos.getRandom({
      collectionIds: DEFAULT_COLLECTION_IDS,
      count: DEFAULT_COUNT,
    });
    if (images.errors) return [];
    let response = images.response;
    if (!Array.isArray(response)) response = [response];
    return senzaPremium(response) as unknown as StockImage[];
  } catch {
    return [];
  }
};

const app = new Hono()
  // "batch" serve solo al client per chiedere un'altra infornata di foto casuali
  .get("/", verifyAuth(), zValidator("query", z.object({ batch: z.string().optional() })), async (c) => {
    const batch = Math.max(1, parseInt(c.req.valid("query").batch ?? "1", 10) || 1);

    // Unsplash + Pexels + Pixabay in parallelo, mescolate. Ogni sorgente attiva
    // si aggiunge da sola (in base alle chiavi presenti su Vercel).
    const [uns, extra] = await Promise.all([
      unsplashRandom(),
      anyExtraProvider() ? extraCurated(20, batch) : Promise.resolve([] as StockImage[]),
    ]);

    const merged = interleave([uns, extra].filter((l) => l.length > 0));
    // Nessuna sorgente configurata/raggiungibile → galleria di riserva libera.
    // Stessa forma di /search (data/total/nextPage) per un solo tipo lato client.
    return c.json({
      data: merged.length ? merged : FALLBACK_IMAGES,
      total: null as number | null,
      nextPage: (batch < MAX_RANDOM_BATCHES ? batch + 1 : null) as number | null,
    });
  })
  // Ricerca libera con paginazione: alimenta la barra di ricerca del pannello.
  // L'API Unsplash serve al massimo 30 foto per pagina (e 50 pagine).
  .get(
    "/search",
    verifyAuth(),
    zValidator(
      "query",
      z.object({
        q: z.string().min(1).max(100),
        page: z.string().optional(),
      }),
    ),
    async (c) => {
      const { q, page: rawPage } = c.req.valid("query");
      const page = Math.max(1, Math.min(50, parseInt(rawPage ?? "1", 10) || 1));

      // Unsplash (se configurato) + Pexels/Pixabay (se configurati), in parallelo
      const unsplashSearch = async (): Promise<{
        images: StockImage[];
        total: number | null;
        hasMore: boolean;
      }> => {
        if (!hasRealKey()) return { images: [], total: null, hasMore: false };
        try {
          const result = await unsplash.search.getPhotos({ query: q, page, perPage: 24 });
          if (result.errors || !result.response) return { images: [], total: null, hasMore: false };
          const { results, total, total_pages } = result.response;
          return {
            images: senzaPremium(results) as unknown as StockImage[],
            total,
            hasMore: page < Math.min(total_pages, 50),
          };
        } catch {
          return { images: [], total: null, hasMore: false };
        }
      };

      const [uns, extra] = await Promise.all([
        unsplashSearch(),
        anyExtraProvider()
          ? extraSearch(q, page, 20)
          : Promise.resolve({ images: [] as StockImage[], hasMore: false }),
      ]);

      const merged = interleave([uns.images, extra.images].filter((l) => l.length > 0));
      if (!merged.length) {
        // Su pagina 1 senza risultati: riserva libera; oltre: fine elenco
        return c.json({
          data: page === 1 ? FALLBACK_IMAGES : ([] as StockImage[]),
          total: uns.total,
          nextPage: null as number | null,
        });
      }

      return c.json({
        data: merged,
        total: uns.total, // il conteggio mostrato resta quello di Unsplash
        nextPage: uns.hasMore || extra.hasMore ? page + 1 : null,
      });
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
  )
  // PROXY foto ([A8]): serve una foto di CDN pubblica come SAME-ORIGIN con CORS
  // aperto, così l'immagine può finire sul canvas senza "sporcare" la tela
  // (export sempre possibile). SENZA sessione di proposito: fabric la carica in
  // modalità anonima. Sicurezza: firma HMAC (solo URL generati da noi) + lista
  // ristretta di host + solo content-type immagine + niente redirect + tetto peso.
  .get(
    "/proxy",
    zValidator("query", z.object({ u: z.string().url(), s: z.string().min(8) })),
    async (c) => {
      const { u, s } = c.req.valid("query");
      if (!verifyImageSig(u, s)) return c.json({ error: "bad-signature" }, 403);

      let host = "";
      try {
        host = new URL(u).hostname;
      } catch {
        return c.json({ error: "bad-url" }, 400);
      }
      if (!PROXY_ALLOWED_HOSTS.has(host)) return c.json({ error: "host-not-allowed" }, 403);

      try {
        // La firma HMAC garantisce che solo URL generati da NOI (CDN fidate)
        // arrivino qui: la superficie SSRF è già chiusa a monte. Seguiamo i
        // redirect (picsum → fastly) e ri-validiamo l'host FINALE nella lista.
        const upstream = await fetch(u, {
          redirect: "follow",
          signal: AbortSignal.timeout(8000),
        });
        if (upstream.status !== 200) return c.json({ error: "upstream" }, 502);
        try {
          if (!PROXY_ALLOWED_HOSTS.has(new URL(upstream.url).hostname)) {
            return c.json({ error: "redirect-host" }, 403);
          }
        } catch {
          return c.json({ error: "bad-final-url" }, 502);
        }
        const ct = upstream.headers.get("content-type") || "";
        if (!ct.startsWith("image/")) return c.json({ error: "not-image" }, 415);
        const buf = Buffer.from(await upstream.arrayBuffer());
        if (buf.length > 20_000_000) return c.json({ error: "too-large" }, 413);
        return new Response(buf, {
          status: 200,
          headers: {
            "content-type": ct,
            "access-control-allow-origin": "*",
            "cache-control": "public, max-age=86400, s-maxage=604800, immutable",
          },
        });
      } catch {
        return c.json({ error: "fetch-failed" }, 502);
      }
    },
  );

export default app;
