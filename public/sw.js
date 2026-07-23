// ─────────────────────────────────────────────────────────────────────────────
// Service worker Immaginia — PWA "offline minimo" (#49, 23/7).
//
// Obiettivo conservativo: apertura più veloce (asset immutabili in cache) e
// NIENTE schermata di errore del browser quando la rete cade — mai dati stale.
//   · asset immutabili di Next (/_next/static/, hashati) + icone → cache-first;
//   · navigazioni (pagine HTML) → network-first, fallback /offline.html;
//   · TUTTO il resto (API, dati utente, immagini remote) → rete pura, MAI in
//     cache, così non si servono mai progetti/sessioni sbagliati o vecchi.
// Bump di CACHE ad ogni modifica: l'activate ripulisce le versioni vecchie.
// ─────────────────────────────────────────────────────────────────────────────
const CACHE = "imm-sw-v1";
const OFFLINE_URL = "/offline.html";
const CORE = [OFFLINE_URL, "/icon-192.png", "/icon-512.png", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(CORE))
      .then(() => self.skipWaiting())
      .catch(() => {}),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return; // niente cross-origin

  // Navigazioni: prova la rete, se offline mostra la pagina offline (non la
  // schermata di errore del browser). Non cachiamo l'HTML (dati dinamici).
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  // Asset immutabili di Next + core: cache-first (sono hashati → mai stale).
  const cacheable =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/ort/") ||
    CORE.includes(url.pathname);
  if (cacheable) {
    event.respondWith(
      caches.match(req).then(
        (cached) =>
          cached ||
          fetch(req)
            .then((res) => {
              if (res && res.ok) {
                const copy = res.clone();
                caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
              }
              return res;
            })
            .catch(() => cached),
      ),
    );
    return;
  }

  // Tutto il resto: rete pura. Nessuna cache = nessun dato utente stale.
});
