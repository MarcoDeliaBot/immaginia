import NextAuth from "next-auth";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { DrizzleAdapter } from "@auth/drizzle-adapter";

import authConfig from "@/auth.config";
import { db } from "@/db/drizzle";
import { users } from "@/db/schema";
import {
  clearRateLimit,
  consumeRateLimit,
  getClientIp,
} from "@/lib/rate-limit";

const CredentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

declare module "@auth/core/jwt" {
  interface JWT {
    id: string | undefined;
  }
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  adapter: DrizzleAdapter(db),
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const validatedFields = CredentialsSchema.safeParse(credentials);
        if (!validatedFields.success) return null;

        const { email, password } = validatedFields.data;
        const normalizedEmail = email.trim().toLowerCase();
        const ip = getClientIp(request.headers);
        const ipKey = `sign-in-ip:${ip}`;
        const accountKey = `sign-in-account:${ip}:${normalizedEmail}`;
        if (!consumeRateLimit(ipKey, 60, 15 * 60_000).allowed) return null;
        if (!consumeRateLimit(accountKey, 12, 15 * 60_000).allowed) return null;

        const query = await db
          .select()
          .from(users)
          .where(sql`lower(${users.email}) = ${normalizedEmail}`);
        const user = query[0];
        if (!user?.password) return null;

        const valid = await bcrypt.compare(password, user.password);
        if (valid) clearRateLimit(accountKey);
        return valid ? user : null;
      },
    }),
    ...(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_ID !== "placeholder"
      ? [GitHub]
      : []),
    ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_ID !== "placeholder"
      ? [Google]
      : []),
  ],
  callbacks: {
    session({ session, token }) {
      if (token.id) session.user.id = token.id;
      if (token.name !== undefined) session.user.name = token.name as string | null;
      if (token.picture !== undefined) session.user.image = token.picture as string | null;
      return session;
    },
    async jwt({ token, user, trigger }) {
      if (user) token.id = user.id;
      if (trigger === "update" && token.id) {
        try {
          const rows = await db
            .select({ name: users.name, image: users.image })
            .from(users)
            .where(eq(users.id, token.id));
          if (rows[0]) {
            token.name = rows[0].name;
            token.picture = rows[0].image;
          }
        } catch {
          // DB momentaneamente giù: la sessione resta con i valori precedenti.
        }
      }
      return token;
    },
  },
  trustHost: true,
});
