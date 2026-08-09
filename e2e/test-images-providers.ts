import { BASE_URL } from "./e2e-base.mjs";
import { config } from "dotenv";
import {
  interleave,
  normPexels,
  normPixabay,
  proxied,
  signImageUrl,
  verifyImageSig,
  PROXY_ALLOWED_HOSTS,
} from "../src/features/images/providers";

// Il proxy firma con AUTH_SECRET: carico gli stessi .env che usa `next start`,
// così le firme del test combaciano con quelle del server (altrimenti 403).
config({ path: ".env" });
config({ path: ".env.local", override: true });

// SORGENTI IMMAGINI ([A8], 22/7): Pexels + Pixabay normalizzati nella stessa
// forma di Unsplash, mescolati, e serviti sul canvas via PROXY firmato (CORS
// aperto, niente taint). Qui: logica pura + controlli di sicurezza del proxy
// dal vivo (firma, host whitelist, content-type) contro il server locale.

const failures: string[] = [];
let total = 0;
const check = (c: boolean, m: string) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

// ── interleave: round-robin che mescola le sorgenti ──
check(
  JSON.stringify(interleave([[1, 3, 5], [2, 4], [6]])) === JSON.stringify([1, 2, 6, 3, 4, 5]),
  "interleave alterna gli elementi delle liste (round-robin)",
);
check(JSON.stringify(interleave([])) === "[]", "interleave di zero liste è vuoto");
check(
  JSON.stringify(interleave([[], ["a", "b"]])) === JSON.stringify(["a", "b"]),
  "interleave salta le liste vuote",
);

// ── Firma HMAC del proxy ──
const sampleUrl = "https://images.pexels.com/photos/1/x.jpg";
const sig = signImageUrl(sampleUrl);
check(sig.length === 24, "la firma ha lunghezza fissa (24)");
check(verifyImageSig(sampleUrl, sig), "verifyImageSig accetta la firma giusta");
check(!verifyImageSig(sampleUrl, sig + "z"), "rifiuta una firma manomessa");
check(!verifyImageSig(sampleUrl + "?a=1", sig), "rifiuta se l'URL cambia");
check(!verifyImageSig(sampleUrl, ""), "rifiuta una firma vuota");

// ── proxied(): URL same-origin firmato e verificabile ──
const p = proxied(sampleUrl);
check(p.startsWith("/api/images/proxy?u="), "proxied() punta all'endpoint proxy");
const parsed = new URL("http://x" + p);
check(parsed.searchParams.get("u") === sampleUrl, "proxied() incapsula l'URL originale");
check(
  verifyImageSig(parsed.searchParams.get("u")!, parsed.searchParams.get("s")!),
  "la firma dentro proxied() è valida",
);

// ── whitelist host ──
check(PROXY_ALLOWED_HOSTS.has("images.pexels.com"), "Pexels è tra gli host ammessi");
check(PROXY_ALLOWED_HOSTS.has("pixabay.com") && PROXY_ALLOWED_HOSTS.has("cdn.pixabay.com"), "Pixabay è tra gli host ammessi");
check(!PROXY_ALLOWED_HOSTS.has("example.com"), "un host qualsiasi NON è ammesso");

// ── normalizzazione: Pexels → StockImage ──
const px = normPexels({
  id: 42,
  url: "https://www.pexels.com/photo/42/",
  alt: "un gatto",
  photographer: "Mario",
  photographer_url: "https://www.pexels.com/@mario",
  src: { original: "o.jpg", large2x: "l2x.jpg", large: "l.jpg", medium: "m.jpg", tiny: "t.jpg" },
});
check(px.id === "pexels-42", "Pexels: id con prefisso sorgente");
check(px.urls.regular.startsWith("/api/images/proxy?u="), "Pexels: la foto sul canvas passa dal proxy");
check(px.urls.small === "m.jpg" && px.urls.thumb === "t.jpg", "Pexels: miniature dirette (medium/tiny)");
check(px.user.name === "Mario" && px.links.html.includes("pexels.com"), "Pexels: attribuzione autore + pagina");

// ── normalizzazione: Pixabay → StockImage ──
const pb = normPixabay({
  id: 7,
  pageURL: "https://pixabay.com/photos/x-7/",
  tags: "mare, sole",
  previewURL: "prev.jpg",
  webformatURL: "web.jpg",
  largeImageURL: "large.jpg",
  user: "Lucia",
});
check(pb.id === "pixabay-7", "Pixabay: id con prefisso sorgente");
check(pb.urls.regular.startsWith("/api/images/proxy?u="), "Pixabay: la foto sul canvas passa dal proxy");
check(pb.urls.small === "web.jpg" && pb.urls.thumb === "prev.jpg", "Pixabay: miniature dirette (webformat/preview)");
check(pb.user.name === "Lucia" && pb.links.html.includes("pixabay.com"), "Pixabay: attribuzione autore + pagina");

// ── PROXY dal vivo (server locale): sicurezza ──
void (async () => {
  // ⚠️ Dal modulo condiviso (9/8): una copia locale legge le variabili che si
  // ricorda chi l'ha scritta, e questa dimenticava `E2E_BASE_URL`. Con due
  // sessioni sulla stessa macchina significa bussare al server dell'altra.
  const BASE = BASE_URL;
  const get = async (path: string) => {
    try {
      const r = await fetch(BASE + path, { redirect: "manual" });
      const ct = r.headers.get("content-type") || "";
      // Il MOTIVO del rifiuto, non solo il numero. Un 403 puo' voler dire
      // «firma non valida» oppure «host non ammesso», e sono due cose diverse:
      // scambiarle fa passare la verifica anti-SSRF senza che verifichi niente.
      let error = "";
      if (ct.includes("application/json")) {
        try {
          error = String(((await r.json()) as { error?: unknown }).error ?? "");
        } catch {
          error = "";
        }
      }
      return {
        status: r.status,
        ct,
        error,
        acao: r.headers.get("access-control-allow-origin") || "",
      };
    } catch {
      return { status: 0, ct: "", error: "", acao: "" };
    }
  };

  // picsum firmato (host ammesso, foto pubblica) → 200 image/* con CORS aperto.
  // In sandbox l'uscita verso le CDN esterne è filtrata: se la foto non è
  // raggiungibile NEMMENO in diretta, il percorso felice non è verificabile
  // qui (in produzione l'uscita è aperta) → lo segnalo invece di fallire.
  const verificaPercorsoFelice = async () => {
    const good = "https://picsum.photos/id/237/300/200";
    let egressOk = false;
    try {
      const direct = await fetch(good, { signal: AbortSignal.timeout(6000) });
      egressOk = direct.status === 200;
    } catch {
      egressOk = false;
    }
    if (!egressOk) {
      console.log("  (uscita verso le CDN esterne filtrata in sandbox: salto il 200 del percorso felice; in produzione l'uscita è aperta)");
      return;
    }
    const goodRes = await get(`/api/images/proxy?u=${encodeURIComponent(good)}&s=${signImageUrl(good)}`);
    check(goodRes.status === 200 && goodRes.ct.startsWith("image/"), `foto ammessa e firmata → 200 immagine (era ${goodRes.status} ${goodRes.ct})`);
    check(goodRes.acao === "*", "il proxy risponde con CORS aperto (niente taint sul canvas)");
  };

  const live = await get("/api/health");
  if (live.status === 0) {
    console.log("  (server locale non raggiungibile: salto i controlli dal vivo del proxy)");
  } else {
    // firma sbagliata → 403, e dev'essere 403 PER LA FIRMA
    const bad = await get(`/api/images/proxy?u=${encodeURIComponent("https://picsum.photos/id/10/200")}&s=deadbeefdeadbeefdeadbeef`);
    check(
      bad.status === 403 && bad.error === "bad-signature",
      `firma non valida → 403 bad-signature (era ${bad.status} ${bad.error || "?"})`,
    );

    // Host non ammesso ma firma VALIDA → 403 anti-SSRF.
    //
    // ── PERCHE' SI GUARDA IL CORPO E NON SOLO IL NUMERO (27/7) ──
    // Questo test firma con `signImageUrl`, che senza AUTH_SECRET ricade sul
    // segreto di sviluppo. Se il server gira con un `.env` vero — cioe' sulla
    // macchina di chi sviluppa, non in CI — i due segreti NON combaciano e
    // ogni richiesta prende 403 «bad-signature». Guardando solo il numero,
    // questa riga passava lo stesso: leggeva un rifiuto di firma e lo
    // scambiava per un rifiuto di host. La verifica anti-SSRF piu' importante
    // del file non stava verificando NIENTE, e lo faceva in verde.
    const evil = "https://example.com/secret.png";
    const evilRes = await get(`/api/images/proxy?u=${encodeURIComponent(evil)}&s=${signImageUrl(evil)}`);
    if (evilRes.error === "bad-signature") {
      // Non e' un difetto del proxy: e' che questo processo e il server firmano
      // con segreti diversi. Da qui in poi nessun controllo dal vivo puo' dire
      // niente di vero, quindi si dichiara e ci si ferma invece di stampare
      // rossi che mandano a cercare un guasto che non c'e'.
      console.log(
        "  (il server usa un AUTH_SECRET diverso da questo processo: le firme non\n" +
          "   combaciano, quindi salto i controlli dal vivo del proxy. Per eseguirli\n" +
          "   davvero: AUTH_SECRET=<quello del server> npm run test:images-providers)",
      );
    } else {
      check(
        evilRes.status === 403 && evilRes.error === "host-not-allowed",
        `host fuori whitelist → 403 host-not-allowed anche con firma valida (era ${evilRes.status} ${evilRes.error || "?"})`,
      );
      await verificaPercorsoFelice();
    }

  }

  console.log(`\n${failures.length ? "✗" : "✓"} images-providers: ${total - failures.length}/${total}`);
  if (failures.length) {
    console.error(failures.join("\n"));
    process.exit(1);
  }
})();
