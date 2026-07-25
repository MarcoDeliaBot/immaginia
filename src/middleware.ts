import NextAuth from "next-auth";
import { NextResponse } from "next/server";

import authConfig from "@/auth.config";
import { PATHNAME_HEADER } from "@/lib/request-locale";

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
