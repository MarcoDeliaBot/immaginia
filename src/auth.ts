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
import { registraAccesso } from "@/lib/server/last-seen";
import { segnaBetaStorica } from "@/lib/server/abbonamento";
import { registraCampagnaDaTestata } from "@/lib/server/campagna-registrazione";

const CredentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

declare module "@auth/core/jwt" {
  interface JWT {
    id: string | undefined;
  }
}

// L'adapter Drizzle crea gli utenti OAuth (Google/GitHub) e NON conosce la
// colonna raw `betaStorico`, quindi la scriviamo noi subito dopo la creazione:
// chi si iscrive mentre la beta è aperta è coperto dalla promessa beta storica
// (voce #92), chi arriva dopo no — stesso interruttore della registrazione con
// password e della migrate.
const adapterBase = DrizzleAdapter(db);
const creaUtenteBase = adapterBase.createUser;

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  adapter: {
    ...adapterBase,
    createUser: creaUtenteBase
      ? async (data) => {
          const utente = await creaUtenteBase(data);
          await segnaBetaStorica(utente.id);
          // ── LETTERA 454 (voce 89): la provenienza anche per OAuth ──
          // L'adapter non vede la richiesta: la testata Cookie arriva da
          // next/headers (siamo in una richiesta viva). Best-effort: fuori
          // da una richiesta (o cookie assente) = nessuna riga, è un dato.
          try {
            const { headers } = await import("next/headers");
            const testata = await headers();
            await registraCampagnaDaTestata(utente.id, testata.get("cookie"));
          } catch {
            /* fuori richiesta: niente campagna, la registrazione è fatta */
          }
          return utente;
        }
      : undefined,
  },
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

        // egress-ok: la sessione porta nome, email e avatar. Il peso vero qui e'
        // l'avatar salvato come data URL, e si toglie spostando gli avatar su
        // storage (voce D4 della roadmap), non restringendo questa lettura.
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
      // ── ULTIMO ACCESSO (29/7, richiesta di Marco) ──
      // Qui e non in `events.signIn`: chi resta collegato per giorni non fa
      // piu' un login, quindi «ultimo accesso» diventerebbe «ultima volta che
      // ha digitato la password» — un dato che invecchia mentre la persona sta
      // usando il prodotto in quel momento. La diga che impedisce a questa riga
      // di diventare una UPDATE per richiesta sta dentro `registraAccesso`
      // (una scrittura ogni sei ore per persona), e un errore li' non deve mai
      // impedire l'accesso: vedi la testa di `lib/server/last-seen.ts`.
      if (token.id) await registraAccesso(token.id);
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
      // ── INCIDENTE 494 (22/7): il token JWT viaggia nei COOKIE a ogni
      // richiesta. L'avatar del profilo è una data-URL base64 (decine di KB):
      // se finisce qui dentro, il cookie sfonda il limite header di Vercel e
      // TUTTO il sito risponde 494 REQUEST_HEADER_TOO_LARGE per quell'utente,
      // a ogni login. Nel token restano solo dati piccoli; l'immagine la
      // serve GET /api/users/me (la navbar la carica da lì). ──
      const pic = token.picture;
      if (typeof pic === "string" && (pic.startsWith("data:") || pic.length > 600)) {
        token.picture = null;
      }
      return token;
    },
    redirect({ url, baseUrl }) {
      // Atterraggio SEMPRE sull'host canonico www: se AUTH_URL (o un link)
      // punta all'apex, il post-login sbatterebbe sull'apex (e, con cookie
      // sporchi, sul 494) prima del redirect 308. Normalizziamo alla fonte.
      try {
        const target = new URL(url, baseUrl);
        if (target.hostname === "immaginia.com") {
          target.hostname = "www.immaginia.com";
        }
        const base = new URL(baseUrl);
        const allowed =
          target.hostname === base.hostname ||
          target.hostname === "www.immaginia.com" ||
          target.hostname === `www.${base.hostname}`;
        return allowed ? target.toString() : baseUrl;
      } catch {
        return baseUrl;
      }
    },
  },
  trustHost: true,
});
