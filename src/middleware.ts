import NextAuth from "next-auth";
import { NextResponse } from "next/server";

import authConfig from "@/auth.config";
import { PATHNAME_HEADER } from "@/lib/request-locale";
import { isLandingLocale } from "@/lib/landing-locales";
import { decisionePercorso } from "@/lib/percorso-lingua";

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
  // ── LE DECISIONI DI LINGUA stanno in `lib/percorso-lingua.ts` (233/236) ──
  // Il middleware le esegue: 308 per i vecchi percorsi tradotti, rewrite più
  // cookie per le pagine localizzate, e — nuovo — la semina del cookie anche
  // sulla HOME `/{locale}` (voce 40): chi apre `/ja_jp` deve entrare
  // nell'applicazione trovando la lingua promessa, non quella del browser.
  // ⚠️ `nextUrl.pathname` conserva la forma PERCENT-ENCODED: la decisione si
  // prende in chiaro, con ripiego sulla forma grezza se la sequenza è malformata.
  let percorsoInChiaro = percorso;
  try {
    percorsoInChiaro = decodeURIComponent(percorso);
  } catch {
    // Una sequenza percent malformata non deve abbattere il middleware.
  }
  const decisione =
    decisionePercorso(percorsoInChiaro) ??
    decisionePercorso(percorso);

  if (decisione?.tipo === "redirect") {
    return NextResponse.redirect(new URL(decisione.a, request.nextUrl), 308);
  }

  // ── LETTERA 426 (voce 73): IL BIGLIETTO DI TRASLOCO DELL'ALBERO MODELLI ──
  // Le pagine /modelli vivono ora sotto i cinque prefissi (it, en, es, fr,
  // de): ogni URL vecchia SENZA prefisso risponde 301 PERMANENTE verso la sua
  // nuova casa — chi arriva da Google non tocca un 404, per sempre.
  // La regola è STRUTTURALE (i segmenti dopo «modelli» viaggiano intatti,
  // qualsiasi profondità): niente liste a mano di centinaia di URL.
  // La lingua: il negoziatore di casa (cookie immaginia.lang, poi
  // Accept-Language), con ripiego su «it» — dichiarato in ricevuta.
  const segmenti = percorsoInChiaro.split("/").filter(Boolean);
  if (segmenti[0] === "modelli") {
    const LINGUE_MODELLI = ["it", "en", "es", "fr", "de"];
    const cookieLang = request.cookies.get("immaginia.lang")?.value ?? "";
    const accettate = (request.headers.get("accept-language") ?? "")
      .split(",")
      .map((parte) => parte.split(";")[0].trim().slice(0, 2).toLowerCase());
    const lingua =
      (LINGUE_MODELLI.includes(cookieLang) ? cookieLang : null) ??
      accettate.find((codice) => LINGUE_MODELLI.includes(codice)) ??
      "it";
    const coda = segmenti.slice(1).join("/");
    return NextResponse.redirect(
      new URL(`/${lingua}/modelli${coda ? "/" + coda : ""}`, request.nextUrl),
      301,
    );
  }

  if (decisione?.tipo === "rewrite") {
    const risposta = NextResponse.rewrite(new URL(decisione.a, request.nextUrl), {
      request: { headers },
    });
    risposta.cookies.set("immaginia.lang", decisione.lingua, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
    return risposta;
  }

  // VOCE 294 (lettera 229): la pagina dell'onestà segue la roadmap — stesso
  // rewrite, stesso cookie. Niente slug tradotti in questa tranche (il suo
  // contenuto è en+it; le altre lingue ricadono sull'inglese della pagina).
  const parti = percorso.split("/").filter(Boolean);
  if (parti.length === 2 && parti[1] === "onesta" && isLandingLocale(parti[0])) {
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

  if (decisione?.tipo === "cookie") {
    const risposta = NextResponse.next({ request: { headers } });
    risposta.cookies.set("immaginia.lang", decisione.lingua, {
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
