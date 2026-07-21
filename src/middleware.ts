import NextAuth from "next-auth";

import authConfig from "@/auth.config";

// Il middleware usa soltanto la configurazione edge-safe. Il setup completo
// (adapter DB, bcrypt, Credentials) resta in auth.ts nel runtime Node.
export const { auth: middleware } = NextAuth(authConfig);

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
