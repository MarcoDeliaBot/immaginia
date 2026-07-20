import type { NextAuthConfig } from "next-auth";

// Configurazione deliberatamente edge-safe: viene importata dal middleware e
// dalle API Hono. Database, bcrypt e Credentials vivono in auth.ts, che gira
// soltanto nel runtime Node.
export default {
  providers: [],
  pages: {
    signIn: "/sign-in",
    error: "/sign-in",
  },
  session: {
    strategy: "jwt",
  },
} satisfies NextAuthConfig;
