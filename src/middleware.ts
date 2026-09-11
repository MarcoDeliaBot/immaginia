import NextAuth from "next-auth";
import { NextResponse } from "next/server";

import authConfig from "@/auth.config";
import { PATHNAME_HEADER } from "@/lib/request-locale";
import { isLandingLocale } from "@/lib/landing-locales";

// Il middleware usa soltanto la configurazione edge-safe. Il setup completo
// (adapter DB, bcrypt, Credentials) resta in auth.ts nel runtime Node.
const { auth } = NextAuth(authConfig);

// In App Router i layout NON ricevono il percorso richiesto: è una scelta di
// Next per poterli mettere in cache. Ma il layout radice deve sapere su quale
// homepage locale siamo, per servire il `<html lang>` giusto (25/7). Qui il
// percorso finisce in un header della richiesta, che il layout legge.
//
// `authConfig` non ha un callback `authorized`, quindi questo middleware non
// eseguiva né esegue redirect: avvolgerlo aggiunge l'header senza toccare il
// comportamento di autenticazione.
export const middleware = auth((request) => {
  const headers = new Headers(request.headers);
  headers.set(PATHNAME_HEADER, request.nextUrl.pathname);
  const percorso = request.nextUrl.pathname;
  // ── /{locale}/roadmap → /roadmap con cookie della lingua (19/8) ──────
  // La logica è quella della home: /it_it/roadmap, /pt_pt/roadmap.
  // Il percorso è sempre "roadmap" — cambia il prefisso della lingua,
  // che è lo stesso che usa la home page. Il middleware riscrive sulla
  // rotta vera e semina il cookie, così il client serve la lingua giusta.
  // ── I 26 VECCHI PERCORSI TRADOTTI non muoiono: redirect 308 (19/8) ─────
  // Erano dichiarati come hreflang in produzione e Google li ha indicizzati.
  // Cancellarli senza redirect avrebbe fatto 26 × 404 in un colpo.
const REDIRECT_PERCORSI = {
  "/percorso": "/it_it/roadmap",
  "/feuille-de-route": "/fr_fr/roadmap",
  "/hoja-de-ruta": "/es_es/roadmap",
  "/roteiro": "/pt_pt/roadmap",
  "/full-de-ruta": "/ca_es/roadmap",
  "/fahrplan": "/de_de/roadmap",
  "/färdplan": "/sv_se/roadmap",
  "/veikart": "/no_no/roadmap",
  "/tiekartta": "/fi_fi/roadmap",
  "/teekaart": "/et_ee/roadmap",
  "/ceļa-karte": "/lv_lv/roadmap",
  "/mapa-drogowa": "/pl_pl/roadmap",
  "/harta-e-rrugës": "/sq_al/roadmap",
  "/foaia-de-parcurs": "/ro_ro/roadmap",
  "/пътна-карта": "/bg_bg/roadmap",
  "/χάρτης-πορείας": "/el_gr/roadmap",
  "/mappa-tal-triq": "/mt_mt/roadmap",
  "/ütemterv": "/hu_hu/roadmap",
  "/карта-шляху": "/uk_ua/roadmap",
  "/дарожная-карта": "/be_by/roadmap",
  "/дорожная-карта": "/ru_ru/roadmap",
  "/bide-mapa": "/eu_es/roadmap",
  "/خريطة-الطريق": "/ar_sa/roadmap",
  "/ロードマップ": "/ja_jp/roadmap",
  "/로드맵": "/ko_kr/roadmap",
  "/路线图": "/zh_cn/roadmap",
};

  // ⚠️ `nextUrl.pathname` conserva la forma PERCENT-ENCODED per i caratteri non
  // ASCII, mentre le chiavi della tabella qui sopra sono scritte in chiaro.
  // Senza decodificare, tredici percorsi su ventisei — cirillico, greco, arabo,
  // CJK e i latini accentati (`/färdplan`, `/ütemterv`, `/ceļa-karte`) — non
  // combaciavano con niente e rispondevano 404: esattamente il danno che questi
  // redirect esistono per evitare. Misurato in produzione il 19/8: 13 su 26.
  // Il difetto era invisibile perche' la meta' ASCII funzionava, e provando
  // qualche percorso a campione si finisce sempre per provare quelli.
  let percorsoInChiaro = percorso;
  try {
    percorsoInChiaro = decodeURIComponent(percorso);
  } catch {
    // Una sequenza percent malformata non deve abbattere il middleware: si
    // prosegue con la forma grezza, che semplicemente non combacera' con nulla.
  }
  const redirect: string | undefined =
    (REDIRECT_PERCORSI as Record<string, string>)[percorso] ??
    (REDIRECT_PERCORSI as Record<string, string>)[percorsoInChiaro];
  if (redirect) {
    return NextResponse.redirect(new URL(redirect, request.nextUrl), 308);
  }

  const parti = percorso.split("/").filter(Boolean);
  // VOCE 294 (lettera 229): la pagina dell'onestà segue la roadmap — stesso
  // rewrite, stesso cookie. Niente slug tradotti in questa tranche.
  const PAGINE_PER_LINGUA = new Set(["roadmap", "onesta"]);
  if (parti.length === 2 && PAGINE_PER_LINGUA.has(parti[1]) && isLandingLocale(parti[0])) {
    const locale = parti[0];
    const lingua = locale.split("_")[0];
    const risposta = NextResponse.rewrite(new URL(`/${parti[1]}`, request.nextUrl), {
      request: { headers },
    });
    risposta.cookies.set("immaginia.lang", lingua, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
    return risposta;
  }
  return NextResponse.next({ request: { headers } });
});

// Next 15.5 supporta stabilmente il runtime Node nel middleware: Auth.js/Jose
// può quindi usare CompressionStream senza warning o polyfill Edge. Escludiamo
// API e asset statici, che autenticano già nelle rispettive route e non devono
// pagare il costo del middleware a ogni modello/font/immagine.
export const config = {
  runtime: "nodejs",
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|models|ort|tessdata|assets).*)",
  ],
};
