import { z } from "zod";
import { Hono } from "hono";
import type { Context } from "hono";
import { zValidator } from "@hono/zod-validator";

import { unsplash } from "@/lib/unsplash";
import { getClientIp } from "@/lib/rate-limit";
import { consumeRateLimitCondiviso } from "@/lib/rate-limit-condiviso";
import { getDbTx } from "@/db/drizzle-tx";
import {
  anyExtraProvider,
  extraCurated,
  extraSearch,
  interleave,
  PROXY_ALLOWED_HOSTS,
  verifyImageSig,
  type StockImage,
  pexelsVideoCurated,
  pexelsVideoSearch,
  type StockVideo,
  pexelsEnabled,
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

// ─────────────────────────────────────────────────────────────────────────────
// LE FOTO SI VEDONO ANCHE SENZA ACCOUNT (9/8)
//
// `/demo` e' l'UNICA superficie dell'editor senza account, ed e' dove mandano
// tutte le pagine-strumento e la pagina degli annunci `/prova`. Fino a oggi le
// due rotte di lettura avevano `verifyAuth()`, quindi chi arrivava li' apriva
// il pannello «Immagini» e non vedeva niente: la prima cosa che uno prova —
// mettere una foto — sembrava rotta.
//
// ⚠️ E NON ERA UNA NOSTRA DECISIONE. Cercato: quel `verifyAuth()` arriva dal
// commit `8d35886`, «Nascita di Immaginia: fondazione dal fork canva-clone».
// E' un pezzo del progetto da cui siamo partiti, che nessuno ha mai rivisto.
// La beffa e' che qui sotto c'e' gia' una galleria di riserva libera per
// quando nessun fornitore risponde, e con il lucchetto davanti non si vedeva
// mai.
//
// ⚠️ APRIRE SENZA UN FRENO SAREBBE STATO PEGGIO. Queste rotte spendono la
// nostra quota di Unsplash/Pexels/Pixabay, e su questo file non c'era nessun
// limitatore — ce l'hanno `ai.ts`, `feedback.ts`, `collaboration.ts`, `mcp.ts`.
// Quindi il lucchetto se ne va e al suo posto arriva un limite per indirizzo:
// 60 richieste ogni 5 minuti bastano a chiunque stia scegliendo una foto
// (scorrendo il pannello se ne consumano una decina) e fermano chi raccoglie.
// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ Torna i secondi di attesa, non la risposta: se costruisse lui il `c.json`
// il tipo della rotta diventerebbe un'unione e il client tipizzato non saprebbe
// piu' che `data` esiste. La risposta la scrive ogni rotta, com'e' scritto in
// `feedback.ts`.
const freno = async (c: Context, quante: number): Promise<number | null> => {
  const ip = getClientIp(c.req.raw.headers);
  const rate = await consumeRateLimitCondiviso(`images:${ip}`, quante, 5 * 60_000, getDbTx);
  c.header("X-RateLimit-Remaining", String(rate.remaining));
  if (rate.allowed) return null;
  c.header("Retry-After", String(rate.retryAfter));
  return rate.retryAfter;
};

const app = new Hono()
  // "batch" serve solo al client per chiedere un'altra infornata di foto casuali
  .get("/", zValidator("query", z.object({ batch: z.string().optional() })), async (c) => {
    const attesa = await freno(c, 60);
    if (attesa !== null)
      return c.json({ error: "rate-limit", retryAfter: attesa }, 429);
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
    zValidator(
      "query",
      z.object({
        q: z.string().min(1).max(100),
        page: z.string().optional(),
      }),
    ),
    async (c) => {
      const attesa = await freno(c, 60);
      if (attesa !== null)
        return c.json({ error: "rate-limit", retryAfter: attesa }, 429);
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
    zValidator("query", z.object({ url: z.string() })),
    async (c) => {
      // ⚠️ Anche questa perde il lucchetto, e non e' una svista: le linee guida
      // di Unsplash pretendono che l'uso di una foto venga segnalato SEMPRE, e
      // con `verifyAuth()` la segnalazione di chi usa la demo falliva in
      // silenzio — cioe' segnalavamo meno usi di quelli veri proprio sulla
      // superficie che ne fa di piu'. Il freno qui e' piu' largo (120): meglio
      // segnalare troppo che rischiare l'accesso in produzione.
      const attesa = await freno(c, 120);
      if (attesa !== null)
        return c.json({ error: "rate-limit", retryAfter: attesa }, 429);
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
  )
  // 163: la scheda Video del pannello è ACCESA DAL SERVER — questo booleano
  // segue la chiave (niente valori esposti, niente chiamate a Pexels qui).
  .get("/videos/abilitato", async (c) => {
    return c.json({ data: { abilitato: pexelsEnabled() } });
  })
    // ── I VIDEO DI PEXELS (voce 237, 26/8) ─────────────────────────────────────
  // Stessa chiave, stesso limitatore e stessa forma della ricerca foto. La
  //丝orgente è dichiarata a schermo come vuole Pexels: «Videos by Pexels».
  .get(
    "/videos/search",
    async (c) => {
      const ip = getClientIp(c.req.raw.headers);
      const rate = await consumeRateLimitCondiviso(`videos:${ip}`, 40, 5 * 60_000, getDbTx);
      if (!rate.allowed) {
        c.header("Retry-After", String(rate.retryAfter));
        return c.json({ error: "rate-limit" }, 429);
      }
      if (!pexelsEnabled()) {
        // senza chiave: galleria di riserva vuota ma risposta onesta, come le foto
        return c.json({ data: [] as StockVideo[] });
      }
      const q = (c.req.query("q") ?? "").trim().slice(0, 100);
      const risultati = q ? await pexelsVideoSearch(q) : await pexelsVideoCurated();
      return c.json({ data: risultati });
    },
  )
  // Il PROXY dei filmati: come quello delle foto, ma content-type video e
  // RANGE passato attraverso — senza, lo scorrimento dentro un filmato
  // scaricato tutto d'un fiato sembra un guasto.
  .get(
    "/videos/proxy",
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
      const range = c.req.header("range");
      try {
        const upstream = await fetch(u, {
          redirect: "follow",
          headers: range ? { Range: range } : undefined,
          signal: AbortSignal.timeout(60_000),
        });
        if (!upstream.ok && upstream.status !== 206) {
          return c.json({ error: "upstream" }, 502);
        }
        const ct = upstream.headers.get("content-type") || "video/mp4";
        if (!ct.startsWith("video/") && !ct.startsWith("application/octet-stream")) {
          return c.json({ error: "not-video" }, 415);
        }
        const teste = new Headers({
          "content-type": ct,
          "access-control-allow-origin": "*",
          "accept-ranges": "bytes",
          "cache-control": "public, max-age=86400",
        });
        for (const nome of ["content-length", "content-range"]) {
          const valore = upstream.headers.get(nome);
          if (valore) teste.set(nome, valore);
        }
        return new Response(upstream.body, { status: upstream.status, headers: teste });
      } catch {
        return c.json({ error: "fetch-failed" }, 502);
      }
    },
  );

export default app;
