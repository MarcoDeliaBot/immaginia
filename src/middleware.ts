import NextAuth from "next-auth";
import { NextResponse } from "next/server";

import authConfig from "@/auth.config";
import { PATHNAME_HEADER } from "@/lib/request-locale";
import { PAROLA_ROADMAP as PAROLA, ROADMAP_LOCALIZZATI } from "@/lib/percorsi-locali";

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
  // I PERCORSI PARLANO LA LINGUA DI CHI LEGGE (19/8, richiesta di Marco):
  // /feuille-de-route, /percorso, /карта-шляху… riscrivono sulla rotta vera
  // e seminano il cookie della lingua, cosi' la pagina si serve gia' nella
  // lingua del percorso. Il percorso originale resta negli header.
  let percorso = request.nextUrl.pathname;
  try {
    percorso = decodeURIComponent(percorso);
  } catch {
    /* percent-codifica rotta: si prosegue col percorso com'e' */
  }
  const linguaPercorso = ROADMAP_LOCALIZZATI[percorso];
  const headers = new Headers(request.headers);
  headers.set(PATHNAME_HEADER, request.nextUrl.pathname);
  // Il CANONICO porta al SUO percorso (19/8, dopo la segnalazione di Marco:
  // «la path non è cambiata»). Chi ha gia' scelto una lingua (cookie) e quella
  // lingua ha un suo indirizzo, viene portato li': l'indirizzo cambia davanti
  // agli occhi di chi lo legge. Senza cookie (motori, prima visita) resta il
  // canonico inglese, con gli hreflang che dichiarano tutte le altre.
  if (percorso === "/roadmap") {
    const linguaCookie = request.cookies.get("immaginia.lang")?.value;
    const suoPercorso = linguaCookie ? ROADMAP_LOCALIZZATI[`/${PAROLA[linguaCookie] ?? ""}`] : undefined;
    if (linguaCookie && PAROLA[linguaCookie] && PAROLA[linguaCookie] !== PAROLA.en) {
      const dest = new URL(`/${PAROLA[linguaCookie]}`, request.nextUrl);
      return NextResponse.redirect(dest, 307);
    }
  }
  if (linguaPercorso && percorso !== "/roadmap") {
    const risposta = NextResponse.rewrite(new URL("/roadmap", request.nextUrl), {
      request: { headers },
    });
    risposta.cookies.set("immaginia.lang", linguaPercorso, {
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
