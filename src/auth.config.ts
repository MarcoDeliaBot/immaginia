import { z } from "zod";
import bcrypt from "bcryptjs";
import type { NextAuthConfig } from "next-auth";
import { eq } from "drizzle-orm";
import { JWT } from "next-auth/jwt";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { DrizzleAdapter } from "@auth/drizzle-adapter";

import { db } from "@/db/drizzle";
import { users } from "@/db/schema";

const CredentialsSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

declare module "next-auth/jwt" {
  interface JWT {
    id: string | undefined;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id: string | undefined;
  }
}

export default {
  adapter: DrizzleAdapter(db),
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const validatedFields = CredentialsSchema.safeParse(credentials);

        if (!validatedFields.success) {
          return null;
        }

        const { email, password } = validatedFields.data;

        const query = await db
          .select()
          .from(users)
          .where(eq(users.email, email));

        const user = query[0];

        if (!user || !user.password) {
          return null;
        }

        const passwordsMatch = await bcrypt.compare(
          password,
          user.password,
        );

        if (!passwordsMatch) {
          return null;
        }

        return user;
      },
    }), 
    ...(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_ID !== "placeholder"
      ? [GitHub]
      : []),
    ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_ID !== "placeholder"
      ? [Google]
      : []),
  ],
  pages: {
    signIn: "/sign-in",
    error: "/sign-in"
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    session({ session, token }) {
      if (token.id) {
        session.user.id = token.id;
      }
      // nome/avatar sempre dal token (che si rinfresca su update())
      if (token.name !== undefined) session.user.name = token.name as string | null;
      if (token.picture !== undefined) session.user.image = token.picture as string | null;

      return session;
    },
    async jwt({ token, user, trigger }) {
      if (user) {
        token.id = user.id;  
      }
      // Profilo (19/7): dopo un salvataggio la pagina /account chiama
      // update() → qui rileggiamo nome/avatar dal DB così la sessione
      // (e l'avatar in navbar) si aggiornano SENZA rifare il login.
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
          // DB momentaneamente giù: la sessione resta con i valori vecchi
        }
      }

      return token;
    }
  },
} satisfies NextAuthConfig
