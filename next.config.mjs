import path from "path";
import { fileURLToPath } from "url";
import webpack from "next/dist/compiled/webpack/webpack-lib.js";

const projectDir = path.dirname(fileURLToPath(import.meta.url));

// ── Content-Security-Policy (Marco 23/7: hardening, l'audit sicurezza era la
// voce più bassa). Nota: la config headers() vale ANCHE in dev, quindi:
//  · in DEV il fast refresh di Next usa `eval` → serve 'unsafe-eval', e NON
//    mettiamo upgrade-insecure-requests (su http://localhost romperebbe);
//  · Next inietta script/stili inline (idratazione/RSC, Tailwind) → serve
//    'unsafe-inline'; la ML nel browser (transformers/onnxruntime WASM) richiede
//    'wasm-unsafe-eval'.
// La policy resta permissiva sugli inline (retrofit dei nonce sarebbe invasivo)
// ma aggiunge difese reali: frame-ancestors (anti-clickjacking), object-src
// 'none', base-uri e form-action bloccati, sorgenti di connect/img/font/worker
// vincolate. È un baseline solido, migliorabile a nonce in seguito.
const isDev = process.env.NODE_ENV !== "production";
// Lo staging serve una build di produzione su HTTP locale (8/9, voce 2h).
// Upgrade-insecure-requests trasformava i redirect delle miniature in
// https://localhost:3100: quella porta non parla TLS, quindi immagini sane
// diventavano ERR_SSL_PROTOCOL_ERROR. Si esclude SOLO HTTP su loopback;
// su Vercel la protezione resta sempre, anche con AUTH_URL errata o E2E=true.
const isLocalHttp = (() => {
  if (process.env.VERCEL || process.env.VERCEL_ENV) return false;
  try {
    const url = new URL(process.env.AUTH_URL ?? "");
    return url.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  } catch {
    return false;
  }
})();
const cspDirectives = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "form-action 'self'",
  // ── `googletagmanager.com` per Google Analytics (3/8, voce 31) ────────────
  // Senza questa origine il tag NON PARTE: la CSP lo blocca prima ancora che
  // il consenso c'entri qualcosa, e in console si legge un errore che sembra
  // un difetto del codice. Va aperto lo `script-src`; `connect-src` è già
  // `https:`, quindi le chiamate di misurazione passano senza toccare altro.
  //
  // ⚠️ Aprire un'origine nella CSP significa che uno script di terzi PUÒ
  // essere caricato, non che venga caricato: chi decide resta il consenso, in
  // `features/marketing/consenso.tsx`. Le due cose sono separate apposta —
  // qui si dice cosa è permesso, lì cosa succede davvero.
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ""} https://va.vercel-scripts.com https://www.googletagmanager.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https: wss:",
  "worker-src 'self' blob:",
  "media-src 'self' blob: data: https:",
  "manifest-src 'self'",
  "frame-src 'self'",
  ...(isDev || isLocalHttp ? [] : ["upgrade-insecure-requests"]),
];
const contentSecurityPolicy = cspDirectives.join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  { key: "Origin-Agent-Cluster", value: "?1" },
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains",
  },
];

// ── 146-bis: l'embed vive negli iframe altrui ───────────────────────────────
// `/d/:id/embed` è fatta per essere incorniciata da un sito esterno: per la
// SOLA rotta la CSP porta `frame-ancestors *` al posto di 'self' e NON c'è
// X-Frame-Options (SAMEORIGIN rende l'iframe bianco ovunque fuorché su
// immaginia.com — misurato in produzione il 4/9). Ogni altra direttiva resta
// identica; tutte le altre rotte tengono la policy piena qui sotto.
const embedCspDirectives = cspDirectives.map((direttiva) =>
  direttiva.startsWith("frame-ancestors ")
    ? "frame-ancestors *"
    : direttiva,
);
const embedSecurityHeaders = securityHeaders
  .filter((header) => header.key !== "X-Frame-Options")
  .map((header) =>
    header.key === "Content-Security-Policy"
      ? { key: header.key, value: embedCspDirectives.join("; ") }
      : header,
  );

/** @type {import('next').NextConfig} */
const nextConfig = {
  // ── LA RICEVUTA DI DEPLOY COTTA NEL BUNDLE (voce 137, 16/8) ──
  // Il commit e l'istante della costruzione entrano nel bundle NEL MOMENTO IN
  // CUI SI COSTRUISCE: chi serve le richieste sa dire, da solo, che versione
  // è. Su Vercel le due variabili VERCEL_* esistono solo durante il build di
  // produzione; altrove restano vuote e la ricevuta risulta non disponibile,
  // che è il comportamento voluto (vedi `src/lib/server/deploy-receipt.ts`).
  // DEPLOY_BUILT_AT si valuta adesso, cioè all'avvio del build.
  env: {
    DEPLOY_COMMIT: process.env.VERCEL_GIT_COMMIT_SHA ?? "",
    DEPLOY_ENV: process.env.VERCEL_ENV ?? "",
    DEPLOY_BUILT_AT: new Date().toISOString(),
  },
  // ── LA CARTELLA DI BUILD SI PUO' SPOSTARE (7/8) ──
  // Vuota, questa variabile non cambia niente: resta `.next`, quindi su Vercel
  // e per chiunque lavori da solo il comportamento e' identico.
  //
  // Serve quando sulla stessa macchina lavorano DUE sessioni. `.next` e' una
  // sola, e chi ricostruisce la sovrascrive **sotto il server dell'altro**: il
  // sintomo e' otto suite che cadono insieme in `TimeoutError` senza che
  // nessuno abbia toccato il codice, ed e' scritto tre volte nei gotcha di
  // CLAUDE.md («next dev cancella la build di next start», «npm run check
  // DISTRUGGE la build E2E», «due sessioni non possono fare staging insieme»).
  //
  // `e2e-base.mjs` ha gia' risolto meta' del problema — l'indirizzo del server
  // — con lo stesso gesto: una variabile d'ambiente e un valore predefinito
  // che non cambia niente. Questa e' l'altra meta'. Insieme:
  //   NEXT_DIST_DIR=.next-verifica npm run build
  //   NEXT_DIST_DIR=.next-verifica npx next start -p 3300
  //   BASE_URL=http://localhost:3300 node e2e/test-<nome>.mjs
  // ⚠️ Va messa su TUTTI E TRE i comandi: `next start` legge da qui dove
  // cercare la build, quindi partire senza la variabile fa servire `.next` —
  // cioe' proprio la build dell'altra sessione che si voleva evitare.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Evita che un lockfile estraneo nella home allarghi il tracing del build.
  outputFileTracingRoot: projectDir,
  // ── I DUE FILE DI FONT DELL'ATTESTATO (30/7) ──
  // La rotta che disegna l'immagine dell'attestato li legge dal disco. Cosa
  // finisce nel pacchetto serverless lo decide un'analisi statica, e un
  // `readFileSync` con un percorso composto a runtime non la supera: in locale
  // funziona, in produzione il file non c'e'. Qui si dice esplicitamente di
  // portarseli dietro. Senza, la rotta ripiega sul carattere predefinito —
  // quindi il difetto non si vedrebbe come un errore, ma come un'immagine
  // stampata male: il tipo di guasto peggiore, quello silenzioso.
  outputFileTracingIncludes: {
    "/attestato/[token]/og-image": ["./public/font/*.woff"],
    // L'export Planner autenticato legge i TTF dal filesystem e ne verifica
    // l'hash prima di passarli a jsPDF. Il percorso e composto a runtime: senza
    // inclusione esplicita Vercel pubblicherebbe gli asset statici, ma non li
    // porterebbe necessariamente nella funzione serverless Hono.
    "/api/[[...route]]": ["./public/planner-fonts/*.ttf"],
  },
  async headers() {
    // 146-bis: la voce dell'embed sta DOPO la regola generale. Misurato sul
    // box il 5/9: Next applica TUTTE le regole che combaciano e l'ULTIMA
    // vince per chiave (con l'eccezione prima, la risposta portava comunque
    // la generale — routes-manifest.json corretto ma risposta sbagliata).
    // La CSP dell'embed copre quindi quella generale; X-Frame-Options resta
    // dalla regola generale ma è inerente su questa rotta: dove la CSP porta
    // frame-ancestors, i browser ignorano X-Frame-Options (spec HTML/MDN).
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/d/:id/embed", headers: embedSecurityHeaders },
    ];
  },
  webpack: (config, { isServer }) => {
    // transformers.js self-hostato (Livelli Magici / Rimuovi sfondo / Upscale):
    // 1) forziamo il build WEB della libreria anche nella compilazione SSR
    //    (l'entry "node" trascina onnxruntime-node/asyncify che webpack non
    //    risolve; il nostro import è dinamico e non viene mai eseguito lato
    //    server, quindi il build web è corretto ovunque);
    // 2) usiamo SOLO il backend WASM: il bundle wasm-only di onnxruntime ha il
    //    loader inline e nessun import verso le varianti webgpu/asyncify.
    //    I file .wasm sono serviti da /public/ort/ (env.wasmPaths).
    // Percorsi ASSOLUTI: gli alias su file interni ai pacchetti devono
    // scavalcare il campo "exports" (che non li espone come subpath).
    config.resolve.alias = {
      ...config.resolve.alias,
      "@huggingface/transformers$": path.join(
        projectDir,
        "node_modules/@huggingface/transformers/dist/transformers.web.js",
      ),
      "onnxruntime-web$": path.join(
        projectDir,
        "node_modules/onnxruntime-web/dist/ort.wasm.bundle.min.mjs",
      ),
      // transformers.web.js importa anche il subpath "onnxruntime-web/webgpu":
      // lo mappiamo sullo stesso bundle wasm-only (stessa API; noi usiamo
      // sempre device "wasm") così webpack ne bundla UNA sola copia pulita.
      "onnxruntime-web/webgpu$": path.join(
        projectDir,
        "node_modules/onnxruntime-web/dist/ort.wasm.bundle.min.mjs",
      ),
    };
    // Dentro ort.*.mjs ci sono `new URL("…", import.meta.url)` di auto-
    // riferimento (per i worker thread): webpack li emetterebbe come asset e
    // Terser fallirebbe su import.meta. A runtime non servono — il .wasm viene
    // da env.wasmPaths (/ort/) e i thread sono 1 (niente COOP/COEP) — quindi
    // disattiviamo il parsing degli URL SOLO per i file di onnxruntime.
    config.module.rules.push({
      test: /onnxruntime-web[\\/]dist[\\/].+\.mjs$/,
      parser: { url: false },
    });
    if (!isServer) {
      // pptxgenjs (export PowerPoint) importa "node:fs"/"node:https" con
      // guardie runtime per Node: nel browser non servono. Togliamo lo
      // schema "node:" e diciamo a webpack di non risolvere quei moduli.
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(/^node:/, (resource) => {
          resource.request = resource.request.replace(/^node:/, "");
        }),
      );
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        https: false,
        http: false,
        image_size: false,
      };
      // (l'alias di onnxruntime-web vive nel blocco GLOBALE sopra, in forma
      // ASSOLUTA: la forma relativa qui sovrascriveva quella giusta e veniva
      // bloccata dal campo "exports" del pacchetto — scoperto con paddle-ocr)
    }
    return config;
  },
  // Slug della galleria pubblica: /gallery (neutro/inglese, prodotto mondiale —
  // Marco 20/7). Reindirizzo il vecchio /esplora così i link già condivisi
  // continuano a funzionare.
  async redirects() {
    return [
      // ── DOMINIO CANONICO (incidente 22/7): il sito rispondeva sia su
      // immaginia.com sia su www.immaginia.com SENZA redirect. Risultato:
      // cookie di sessione duplicati sui due host (fino al 494
      // REQUEST_HEADER_TOO_LARGE) e login che "non segue" (fai login su un
      // host, apri /admin sull'altro e risulti sloggato). Da ora UNA sola
      // casa: tutto l'apex viene rediretto permanentemente su www. ──
      {
        source: "/:path*",
        has: [{ type: "host", value: "immaginia.com" }],
        destination: "https://www.immaginia.com/:path*",
        permanent: true,
      },
      { source: "/esplora", destination: "/gallery", permanent: true },
    ];
  },
  images: {
    // Next 14 non riceve più patch per l'Image Optimizer. In beta serviamo le
    // immagini remote direttamente: evitiamo cache disco senza limiti e la
    // superficie SSRF dell'endpoint /_next/image finché passeremo a Next 15+.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "picsum.photos",
      },
      {
        // Foto di riserva picsum servite via Fastly
        protocol: "https",
        hostname: "fastly.picsum.photos",
      },
      {
        // Miniature Pexels ([A8]) — le foto sul canvas passano dal proxy firmato
        protocol: "https",
        hostname: "images.pexels.com",
      },
      {
        // Miniature Pixabay ([A8])
        protocol: "https",
        hostname: "pixabay.com",
      },
      {
        protocol: "https",
        hostname: "cdn.pixabay.com",
      },
      {
        protocol: "https",
        hostname: "utfs.io",
      },
      {
        // Dominio dei file dalla v7 di uploadthing (1/8): i file NUOVI stanno
        // qui, i vecchi restano su utfs.io. Senza questa riga next/image
        // rifiuterebbe ogni immagine caricata da oggi in poi - e il difetto si
        // vedrebbe solo aprendo una scheda, cioe' tardi.
        protocol: "https",
        hostname: "**.ufs.sh",
      },
      {
        protocol: "https",
        hostname: "replicate.delivery",
      },
      {
        protocol: "https",
        hostname: "canva-clone-ali.vercel.app",
      },
    ],
  },
};

export default nextConfig;
