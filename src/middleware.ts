import NextAuth from "next-auth";

import authConfig from "@/auth.config";

// Il middleware usa soltanto la configurazione edge-safe. Il setup completo
// (adapter DB, bcrypt, Credentials) resta in auth.ts nel runtime Node.
export const { auth: middleware } = NextAuth(authConfig);
