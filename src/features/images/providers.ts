import crypto from "crypto";

// ─────────────────────────────────────────────────────────────────────────────
// SORGENTI IMMAGINI ([A8], 22/7) — oltre a Unsplash, il pannello Immagini e il
// pannello Sfondi possono attingere a PEXELS e PIXABAY (entrambe gratuite, con
// chiave). Ogni sorgente si attiva DA SOLA quando la sua chiave è su Vercel;
// senza chiavi resta tutto com'era (Unsplash o galleria di riserva picsum).
//
// Forma comune (StockImage) identica a quella di Unsplash così la UI non cambia.
// Le foto Pexels/Pixabay passano per un PROXY firmato same-origin per l'uso sul
// canvas: garantisce l'header CORS e non "sporca" mai la tela (export sempre ok).
// ─────────────────────────────────────────────────────────────────────────────

export type StockImage = {
  id: string;
  urls: { small?: string; regular: string; thumb?: string };
  alt_description?: string | null;
  links: { html: string; download_location?: string };
  user: { name: string; links?: { html: string } };
};

// ── Firma HMAC del proxy (stesso segreto di reset-token) ──────────────────
const proxySecret = () => {
  const value =
    process.env.AUTH_SECRET?.trim() || process.env.NEXTAUTH_SECRET?.trim();
  if (value) return value;
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET is required to sign image proxy URLs");
  }
  return "immaginia-local-development-image-proxy-secret";
};

export const signImageUrl = (url: string) =>
  crypto.createHmac("sha256", proxySecret()).update(url).digest("base64url").slice(0, 24);

export const verifyImageSig = (url: string, sig: string) => {
  try {
    const expected = signImageUrl(url);
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
};

// Solo questi host possono essere richiesti al proxy (niente SSRF): sono le CDN
// pubbliche delle foto libere. Un redirect fuori da questa lista viene respinto.
export const PROXY_ALLOWED_HOSTS = new Set([
  "images.pexels.com",
  "videos.pexels.com",
  "pixabay.com",
  "cdn.pixabay.com",
  "images.unsplash.com",
  "picsum.photos",
  "fastly.picsum.photos",
]);

/** URL same-origin firmato che serve la foto della CDN con CORS aperto. */
export const proxied = (url: string) =>
  `/api/images/proxy?u=${encodeURIComponent(url)}&s=${signImageUrl(url)}`;

// ── Utilità ───────────────────────────────────────────────────────────────
const withTimeout = (ms: number) => AbortSignal.timeout(ms);

const clean = <T>(v: T | undefined | null): v is T => v !== undefined && v !== null;

/** Alterna gli elementi di più liste (round-robin) per mescolare le sorgenti. */
export const interleave = <T>(lists: T[][]): T[] => {
  const out: T[] = [];
  const max = Math.max(0, ...lists.map((l) => l.length));
  for (let i = 0; i < max; i += 1) {
    for (const list of lists) {
      if (i < list.length) out.push(list[i]);
    }
  }
  return out;
};

export const pexelsEnabled = () => Boolean(process.env.PEXELS_API_KEY?.trim());
export const pixabayEnabled = () => Boolean(process.env.PIXABAY_API_KEY?.trim());

// ── PEXELS ──────────────────────────────────────────────────────────────────
type PexelsPhoto = {
  id: number;
  url: string;
  alt?: string;
  photographer: string;
  photographer_url: string;
  src: {
    original: string;
    large2x?: string;
    large?: string;
    medium?: string;
    small?: string;
    tiny?: string;
  };
};

export const normPexels = (p: PexelsPhoto): StockImage => ({
  id: `pexels-${p.id}`,
  urls: {
    small: p.src.medium ?? p.src.small ?? p.src.large,
    regular: proxied(p.src.large2x ?? p.src.large ?? p.src.original),
    thumb: p.src.tiny ?? p.src.small,
  },
  alt_description: p.alt || "Pexels",
  links: { html: p.url, download_location: "" },
  user: { name: p.photographer, links: { html: p.photographer_url } },
});

const pexelsFetch = async (path: string): Promise<PexelsPhoto[]> => {
  const key = process.env.PEXELS_API_KEY?.trim();
  if (!key) return [];
  try {
    const res = await fetch(`https://api.pexels.com/v1/${path}`, {
      headers: { Authorization: key },
      signal: withTimeout(6000),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as { photos?: PexelsPhoto[]; next_page?: string };
    return Array.isArray(json.photos) ? json.photos : [];
  } catch {
    return [];
  }
};

export const pexelsCurated = async (perPage = 24, page = 1): Promise<StockImage[]> =>
  (await pexelsFetch(`curated?per_page=${perPage}&page=${page}`)).map(normPexels);

export const pexelsSearch = async (
  q: string,
  page: number,
  perPage = 24,
): Promise<{ images: StockImage[]; hasMore: boolean }> => {
  const photos = await pexelsFetch(
    `search?query=${encodeURIComponent(q)}&per_page=${perPage}&page=${page}`,
  );
  return { images: photos.map(normPexels), hasMore: photos.length >= perPage };
};

// ── PEXELS VIDEO (voce 237, 26/8 — da Polotno: «Videos by Pexels») ─────────
// La STESSA chiave delle foto (PEXELS_API_KEY copre anche /videos/). La forma
// e' pensata per la griglia: un'anteprima immagine, la durata da mostrare sul
// badge, e UN SOLO file mp4 — il migliore sotto i 1920 px di larghezza, cosi'
// chi sceglie "HD" non scarica il 4K per un riquadro sulla tela.
export type StockVideo = {
  id: string;
  duration: number;
  image: string;
  user: { name: string };
  url: string;
  file: string;
  width: number;
  height: number;
};

type PexelsVideoFile = {
  link: string;
  width: number;
  height: number;
  quality: string;
  file_type: string;
};

type PexelsVideo = {
  id: number;
  duration: number;
  image: string;
  user: { name: string };
  url: string;
  video_files: PexelsVideoFile[];
};

const miglioreFileVideo = (files: PexelsVideoFile[]): PexelsVideoFile | null => {
  const mp4 = files.filter(
    (f) => f.file_type === "video/mp4" && f.width > 0 && f.width <= 1920,
  );
  if (!mp4.length) return null;
  return mp4.reduce((migliore, f) => (f.width > migliore.width ? f : migliore));
};

const normPexelsVideo = (v: PexelsVideo): StockVideo | null => {
  const file = miglioreFileVideo(v.video_files ?? []);
  if (!file) return null;
  return {
    id: `pexels-v-${v.id}`,
    duration: v.duration,
    image: v.image,
    user: { name: v.user?.name ?? "Pexels" },
    url: v.url,
    file: proxied(file.link),
    width: file.width,
    height: file.height,
  };
};

export const pexelsVideoSearch = async (
  query: string,
  perPage = 24,
): Promise<StockVideo[]> => {
  const key = process.env.PEXELS_API_KEY?.trim();
  if (!key) return [];
  try {
    const res = await fetch(
      `https://api.pexels.com/videos/search?per_page=${perPage}&query=${encodeURIComponent(query)}`,
      { headers: { Authorization: key }, signal: withTimeout(8000) },
    );
    if (!res.ok) return [];
    const json = (await res.json()) as { videos?: PexelsVideo[] };
    return (json.videos ?? [])
      .map(normPexelsVideo)
      .filter((v): v is StockVideo => v !== null);
  } catch {
    return [];
  }
};

export const pexelsVideoCurated = async (perPage = 24): Promise<StockVideo[]> => {
  const key = process.env.PEXELS_API_KEY?.trim();
  if (!key) return [];
  try {
    const res = await fetch(
      `https://api.pexels.com/videos/popular?per_page=${perPage}`,
      { headers: { Authorization: key }, signal: withTimeout(8000) },
    );
    if (!res.ok) return [];
    const json = (await res.json()) as { videos?: PexelsVideo[] };
    return (json.videos ?? [])
      .map(normPexelsVideo)
      .filter((v): v is StockVideo => v !== null);
  } catch {
    return [];
  }
};

// ── PIXABAY ───────────────────────────────────────────────────────────────
type PixabayHit = {
  id: number;
  pageURL: string;
  tags: string;
  previewURL: string;
  webformatURL: string;
  largeImageURL: string;
  user: string;
};

export const normPixabay = (h: PixabayHit): StockImage => ({
  id: `pixabay-${h.id}`,
  urls: {
    small: h.webformatURL,
    regular: proxied(h.largeImageURL),
    thumb: h.previewURL,
  },
  alt_description: h.tags || "Pixabay",
  links: { html: h.pageURL, download_location: "" },
  user: { name: h.user, links: { html: h.pageURL } },
});

const pixabayFetch = async (
  params: string,
): Promise<{ hits: PixabayHit[]; totalHits: number }> => {
  const key = process.env.PIXABAY_API_KEY?.trim();
  if (!key) return { hits: [], totalHits: 0 };
  try {
    const res = await fetch(
      `https://pixabay.com/api/?key=${key}&image_type=photo&safesearch=true&${params}`,
      { signal: withTimeout(6000) },
    );
    if (!res.ok) return { hits: [], totalHits: 0 };
    const json = (await res.json()) as { hits?: PixabayHit[]; totalHits?: number };
    return { hits: Array.isArray(json.hits) ? json.hits : [], totalHits: json.totalHits ?? 0 };
  } catch {
    return { hits: [], totalHits: 0 };
  }
};

export const pixabayCurated = async (perPage = 24, page = 1): Promise<StockImage[]> => {
  const { hits } = await pixabayFetch(
    `editors_choice=true&order=popular&per_page=${perPage}&page=${page}`,
  );
  return hits.map(normPixabay);
};

export const pixabaySearch = async (
  q: string,
  page: number,
  perPage = 24,
): Promise<{ images: StockImage[]; hasMore: boolean }> => {
  const { hits, totalHits } = await pixabayFetch(
    `q=${encodeURIComponent(q)}&per_page=${perPage}&page=${page}`,
  );
  return { images: hits.map(normPixabay), hasMore: page * perPage < totalHits };
};

// ── Aggregatori (usati dalla rotta) ───────────────────────────────────────
/** Foto "di tendenza" da tutte le sorgenti EXTRA attive (Pexels/Pixabay). */
export const extraCurated = async (perPageEach = 20, page = 1): Promise<StockImage[]> => {
  const results = await Promise.all(
    [
      pexelsEnabled() ? pexelsCurated(perPageEach, page) : null,
      pixabayEnabled() ? pixabayCurated(perPageEach, page) : null,
    ].filter(clean),
  );
  return interleave(results);
};

/** Ricerca su tutte le sorgenti EXTRA attive, mescolate. */
export const extraSearch = async (
  q: string,
  page: number,
  perPageEach = 20,
): Promise<{ images: StockImage[]; hasMore: boolean }> => {
  const results = await Promise.all(
    [
      pexelsEnabled() ? pexelsSearch(q, page, perPageEach) : null,
      pixabayEnabled() ? pixabaySearch(q, page, perPageEach) : null,
    ].filter(clean),
  );
  return {
    images: interleave(results.map((r) => r.images)),
    hasMore: results.some((r) => r.hasMore),
  };
};

export const anyExtraProvider = () => pexelsEnabled() || pixabayEnabled();
