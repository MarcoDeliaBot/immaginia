import { z } from "zod";
import { Hono } from "hono";
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { accounts, users } from "@/db/schema";
import { sendResetEmail, sendVerifyEmail } from "@/lib/send-email";
import {
  createResetToken,
  peekEmail,
  verifyResetToken,
} from "@/lib/reset-token";
import { createVerifyToken, verifyVerifyToken } from "@/lib/verify-token";
import { controllaAvatar, valoreAvatar } from "@/lib/avatar-source";
import { scollegaProvider } from "@/lib/server/scollega-provider";
import { segnaBetaStorica } from "@/lib/server/abbonamento";
import { registraCampagnaDaTestata } from "@/lib/server/campagna-registrazione";
import { getClientIp } from "@/lib/rate-limit";
import { consumeRateLimitCondiviso } from "@/lib/rate-limit-condiviso";
import { getDbTx } from "@/db/drizzle-tx";

const rateLimitFor = async (
  headers: Headers,
  scope: string,
  limit: number,
  windowMs: number,
) => {
  const ip = getClientIp(headers);
  const result = await consumeRateLimitCondiviso(`${scope}:${ip}`, limit, windowMs, getDbTx);
  return result.allowed ? null : result;
};

const app = new Hono()
  // ── Recupero password: invia il link di reset via email ──
  .post(
    "/forgot-password",
    zValidator("json", z.object({ email: z.string().email().max(254) })),
    async (c) => {
      const blocked = await rateLimitFor(
        c.req.raw.headers,
        "password-forgot",
        5,
        15 * 60_000,
      );
      if (blocked) {
        c.header("Retry-After", String(blocked.retryAfter));
        return c.json(
          { error: "rate-limit", retryAfter: blocked.retryAfter },
          429,
        );
      }
      const { email: rawEmail } = c.req.valid("json");
      const email = rawEmail.trim().toLowerCase();

      // Il tipo segue le colonne chieste, non la tabella intera: se un giorno
      // se ne aggiunge una, questa lettura non se la porta dietro per sbaglio.
      let query: {
        id: string;
        email: string;
        name: string | null;
        password: string | null;
      }[];
      try {
        // Colonne esplicite (27/7): `select()` portava via anche `image`, che
        // per chi ha caricato un avatar e' un data URL da centinaia di
        // kilobyte — letto a ogni tentativo di accesso, per un dato che qui non
        // si guarda nemmeno.
        query = await db
          .select({
            id: users.id,
            email: users.email,
            name: users.name,
            password: users.password,
          })
          .from(users)
          .where(sql`lower(${users.email}) = ${email}`);
      } catch {
        // Errore controllato e identico per qualunque email: nessuna
        // enumerazione account e nessuna eccezione non gestita nei log.
        return c.json({ error: "unavailable" }, 503);
      }
      const user = query[0];

      // Risposta identica se l'utente non esiste o è solo-OAuth:
      // mai rivelare quali email sono registrate.
      if (!user?.password) {
        return c.json({ data: { sent: true } });
      }

      const token = createResetToken(email, user.password);
      // Base URL del link di reset (18/7: Immaginia vive su immaginia.com).
      // Priorità: env esplicita → ORIGINE REALE della richiesta (host header,
      // quindi sempre il dominio da cui l'utente ha chiesto il reset, che sia
      // www.immaginia.com o l'anteprima Vercel) → dominio di produzione.
      const reqOrigin = (() => {
        try {
          return new URL(c.req.url).origin;
        } catch {
          return "";
        }
      })();
      const base =
        process.env.AUTH_URL ||
        process.env.NEXTAUTH_URL ||
        (reqOrigin && !reqOrigin.includes("localhost") ? reqOrigin : "") ||
        "https://www.immaginia.com";
      const link = `${base}/reset-password?token=${encodeURIComponent(token)}`;

      const sent = await sendResetEmail(email, link);
      if (!sent) {
        // servizio email non ancora configurato (manca RESEND_API_KEY)
        return c.json({ data: { sent: false, reason: "not-configured" } });
      }

      return c.json({ data: { sent: true } });
    },
  )
  // ── Recupero password: applica la nuova password dal link ──
  .post(
    "/reset-password",
    zValidator(
      "json",
      z.object({
        token: z.string().min(10),
        password: z.string().min(8).max(72),
      }),
    ),
    async (c) => {
      const blocked = await rateLimitFor(
        c.req.raw.headers,
        "password-reset",
        10,
        15 * 60_000,
      );
      if (blocked) {
        c.header("Retry-After", String(blocked.retryAfter));
        return c.json(
          { error: "rate-limit", retryAfter: blocked.retryAfter },
          429,
        );
      }
      const { token, password } = c.req.valid("json");

      const email = peekEmail(token);
      if (!email) {
        return c.json({ error: "invalid" }, 400);
      }

      const query = await db
        .select({
          id: users.id,
          email: users.email,
          name: users.name,
          password: users.password,
        })
        .from(users)
        .where(sql`lower(${users.email}) = ${email.toLowerCase()}`);
      const user = query[0];
      if (!user?.password) {
        return c.json({ error: "invalid" }, 400);
      }

      // verifica firma + scadenza contro l'hash ATTUALE (monouso)
      const verified = verifyResetToken(token, user.password);
      if (!verified) {
        return c.json({ error: "invalid" }, 400);
      }

      const hashedPassword = await bcrypt.hash(password, 12);
      await db
        .update(users)
        .set({ password: hashedPassword })
        .where(eq(users.email, verified));

      return c.json({ data: { ok: true } });
    },
  )
  // ── Verifica email ([A14]): conferma dal link (pubblica, il token basta) ──
  .post(
    "/verify-email",
    zValidator("json", z.object({ token: z.string().min(10) })),
    async (c) => {
      const blocked = await rateLimitFor(c.req.raw.headers, "verify-email", 20, 15 * 60_000);
      if (blocked) {
        c.header("Retry-After", String(blocked.retryAfter));
        return c.json({ error: "rate-limit", retryAfter: blocked.retryAfter }, 429);
      }
      const { token } = c.req.valid("json");
      const email = verifyVerifyToken(token);
      if (!email) return c.json({ error: "invalid" }, 400);

      try {
        // idempotente: se già verificata resta la data precedente
        await db
          .update(users)
          .set({ emailVerified: new Date() })
          .where(sql`lower(${users.email}) = ${email} AND ${users.emailVerified} IS NULL`);
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
      return c.json({ data: { verified: true } });
    },
  )
  .post(
    "/",
    zValidator(
      "json",
      z.object({
        name: z.string().trim().min(1).max(120),
        email: z.string().email().max(254),
        password: z.string().min(8).max(72),
      })
    ),
    async (c) => {
      const blocked = await rateLimitFor(
        c.req.raw.headers,
        "sign-up",
        10,
        60 * 60_000,
      );
      if (blocked) {
        c.header("Retry-After", String(blocked.retryAfter));
        return c.json(
          { error: "rate-limit", retryAfter: blocked.retryAfter },
          429,
        );
      }
      const { name, email: rawEmail, password } = c.req.valid("json");
      const email = rawEmail.trim().toLowerCase();

      const query = await db
        .select({
          id: users.id,
          email: users.email,
          name: users.name,
          password: users.password,
        })
        .from(users)
        .where(sql`lower(${users.email}) = ${email}`);

      if (query[0]) {
        return c.json({ error: "Email already in use" }, 400);
      }

      const hashedPassword = await bcrypt.hash(password, 12);
      const [creato] = await db
        .insert(users)
        .values({
          email,
          name: name.trim(),
          password: hashedPassword,
        })
        .returning({ id: users.id });
      // ── LA PROMESSA BETA (#92) ── chi si iscrive mentre la beta è aperta
      // conserva il Pro dopo la chiusura; chi arriva dopo no. Best-effort: se la
      // colonna raw non è ancora stata migrata la scrittura si ignora e la
      // registrazione NON fallisce (l'account è già creato).
      if (creato?.id) {
        await segnaBetaStorica(creato.id);
        // ── LETTERA 454 (voce 89): la provenienza del cookie, best-effort ──
        // Iscrizione organica (nessun cookie) = nessuna riga: è un dato.
        await registraCampagnaDaTestata(creato.id, c.req.header("cookie"));
      }
      
      return c.json(null, 200);
    },
  );


// ─────────────────────────────────────────────────────────────────────────────
// PROFILO (Marco 19/7): GET/PATCH /api/users/me + GET /handle-available.
// Base (name/image su schema) + campi via SQL raw (usage v5, e Tranche 1
// social v6: handle, bio, birthdate, gender, publicEmail, country, website,
// links). Pattern solito: i campi raw stanno FUORI dallo schema drizzle così
// il login non dipende mai da colonne nuove. Studio: docs/STUDIO-PROFILO-SOCIAL.
// ─────────────────────────────────────────────────────────────────────────────

// @handle: 3-30, minuscole/numeri/underscore. È l'URL del profilo (/u/handle).
const HANDLE_RE = /^[a-z0-9_]{3,30}$/;
// riservati: non devono confliggere con le rotte né spacciarsi per il sistema
const RESERVED = new Set([
  "admin", "api", "account", "dashboard", "editor", "demo", "video", "u",
  "esplora", "explore", "gallery", "settings", "login", "signin", "sign-in", "signup",
  "sign-up", "help", "support", "about", "terms", "privacy", "home", "new",
  "me", "user", "users", "immaginia", "www", "mail", "root", "null", "undefined",
  "pricing", "billing", "checkout", "profile", "feed", "notifications",
]);

const normUrl = (u: string): string => {
  const s = u.trim();
  if (!s) return "";
  return /^https?:\/\//i.test(s) ? s : `https://${s}`;
};

const meApp = new Hono()
  .get("/me", verifyAuth(), async (c) => {
    const auth = c.get("authUser");
    const id = auth.token?.id;
    if (!id) return c.json({ error: "Unauthorized" }, 401);
    try {
      const rows = await db
        .select({
          name: users.name,
          email: users.email,
          image: users.image,
          emailVerified: users.emailVerified,
          // ── C'È UNA PASSWORD? (voce 57) ──
          // ⚠️ Un SÌ/NO **calcolato dal database**, mai la colonna: l'impronta
          // della password non esce di qui, e non può finire per sbaglio in una
          // risposta JSON che la Dashboard legge in chiaro.
          // Serve alla schermata Account per dire *perché* un provider non si
          // può scollegare: senza, chi ha solo Google vedrebbe un pulsante che
          // non c'è e nessuna spiegazione del motivo.
          hasPassword: sql<boolean>`(${users.password} IS NOT NULL AND ${users.password} <> '')`,
        })
        .from(users)
        .where(eq(users.id, id));
      if (!rows.length) return c.json({ error: "not found" }, 404);
      // campi raw (v5 + v6): una SELECT, tutto null se non ancora migrato
      let extra: Record<string, unknown> = {};
      try {
        const r: any = await db.execute(sql`
          SELECT "usage", "handle", "bio",
                 to_char("birthdate", 'YYYY-MM-DD') AS "birthdate",
                 "gender", "publicEmail", "country", "website", "links"
          FROM "user" WHERE "id" = ${id} LIMIT 1
        `);
        extra = ((r?.rows ?? r ?? []) as any[])[0] ?? {};
      } catch {} // colonne non ancora migrate
      let links: string[] = [];
      try {
        links = extra.links ? JSON.parse(extra.links as string) : [];
      } catch {}
      // ── I PROVIDER GIÀ COLLEGATI (5/8, voci «Collega Google/GitHub») ──
      // ⚠️ SI SELEZIONA **SOLO** `provider`, E NON È PIGRIZIA: la riga di
      // `account` contiene `access_token`, `refresh_token`, `id_token`,
      // `scope` e `providerAccountId`. Un `.select()` senza argomenti li
      // porterebbe TUTTI dentro una risposta JSON che la Dashboard legge in
      // chiaro — cioè i token di Google in pasto a qualunque estensione del
      // browser. Alla UI serve un nome, e un nome soltanto esce di qui.
      // `tests/api-users-me-shape.test.ts` lo sorveglia.
      // Vengono da qui e non da una rotta nuova perché `/account` chiama già
      // questa: una seconda chiamata per tre stringhe sarebbe latenza in più
      // sulla stessa schermata. È una SELECT sola, e in caso di errore si
      // restituisce un elenco vuoto — l'unica conseguenza è che i pulsanti si
      // mostrano come «non collegato», che è il ripiego innocuo: il tentativo
      // di collegare un account già collegato non crea un doppione (la chiave
      // primaria è composta), lo rifiuta il database.
      let linkedProviders: string[] = [];
      try {
        const collegati = await db
          .select({ provider: accounts.provider })
          .from(accounts)
          .where(eq(accounts.userId, id));
        linkedProviders = [...new Set(collegati.map((r) => r.provider))];
      } catch {}
      return c.json({ data: { ...rows[0], ...extra, links, linkedProviders } });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  })
  // ── SCOLLEGA UN PROVIDER (voce 57) ──
  // ⚠️ **IL DIVIETO DI TOGLIERE L'ULTIMO METODO NON STA QUI, E NON STA NELLA
  // SCHERMATA.** Sta in `scollegaProvider`, dentro una coda sulla riga
  // dell'utente, perché questa rotta la può chiamare chiunque abbia una
  // sessione — con un `fetch` dalla console del browser, saltando del tutto
  // l'interfaccia. Un controllo nell'interfaccia sarebbe una decorazione.
  // Qui si traduce un esito in un numero, e basta.
  //
  // ⚠️ Si accetta **solo il nome del provider**, dall'indirizzo. NON si accetta
  // l'identificativo dell'account presso il provider, e non è una semplificazione:
  // la `unlinkAccount` dell'adapter Drizzle cancella per (provider,
  // providerAccountId) **senza guardare di chi è la riga**, quindi accettare
  // quel valore da fuori vorrebbe dire lasciar scollegare l'account di un altro.
  // Il proprietario esce dalla sessione, sempre.
  .delete("/me/collegamenti/:provider", verifyAuth(), async (c) => {
    const auth = c.get("authUser");
    const id = auth.token?.id;
    if (!id) return c.json({ error: "Unauthorized" }, 401);

    // Senza un tetto sui tentativi questa diventa la via più comoda per provare
    // a chiudere fuori qualcuno a forza di richieste.
    const blocked = await rateLimitFor(c.req.raw.headers, "scollega-provider", 30, 15 * 60_000);
    if (blocked) {
      // ⚠️ L'intestazione NON è cortesia: senza, chi riprova — una persona che
      // ripreme, o un'automazione — riparte subito e resta a girare a vuoto
      // contro un muro, senza sapere quanto deve aspettare. È la stessa scelta
      // già fatta nelle altre cinque rotte con tetto di questo file, e il
      // ragionamento per esteso sta in `mcp.ts`.
      c.header("Retry-After", String(blocked.retryAfter));
      return c.json({ error: "rate-limit", retryAfter: blocked.retryAfter }, 429);
    }

    try {
      const esito = await scollegaProvider(id, c.req.param("provider"));
      switch (esito.esito) {
        // «Già scollegato» è una RISPOSTA BUONA, non un errore: è quello che
        // vede il secondo clic di un doppio clic. Vedi `scollega-logica.ts`.
        case "fatto":
        case "gia-scollegato":
          return c.json({ esito: esito.esito, metodiRimasti: esito.metodiRimasti });
        case "ultimo-metodo":
          return c.json({ esito: esito.esito, metodiRimasti: esito.metodiRimasti }, 409);
        case "utente-sconosciuto":
          return c.json({ esito: esito.esito }, 404);
        default:
          // Nessun conteggio in questa risposta: a una richiesta malfatta non si
          // dice quante porte ha quell'account.
          return c.json({ esito: "provider-sconosciuto" }, 400);
      }
    } catch {
      // ⚠️ L'errore NON si stampa. Il messaggio di un errore SQL si porta dietro
      // il testo della query e i suoi parametri — cioè l'identificativo della
      // persona — e finirebbe nei registri di Vercel in chiaro.
      return c.json({ error: "unavailable" }, 503);
    }
  })
  // ── Verifica email ([A14]): invia il link di conferma all'utente loggato ──
  .post("/send-verification", verifyAuth(), async (c) => {
    const auth = c.get("authUser");
    const id = auth.token?.id;
    if (!id) return c.json({ error: "Unauthorized" }, 401);

    const blocked = await rateLimitFor(c.req.raw.headers, "send-verification", 4, 15 * 60_000);
    if (blocked) {
      c.header("Retry-After", String(blocked.retryAfter));
      return c.json({ error: "rate-limit", retryAfter: blocked.retryAfter }, 429);
    }

    let user: { email: string | null; emailVerified: Date | null } | undefined;
    try {
      const rows = await db
        .select({ email: users.email, emailVerified: users.emailVerified })
        .from(users)
        .where(eq(users.id, id));
      user = rows[0];
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
    if (!user?.email) return c.json({ error: "not-found" }, 404);
    if (user.emailVerified) {
      return c.json({ data: { sent: false, reason: "already-verified" } });
    }

    const token = createVerifyToken(user.email);
    const reqOrigin = (() => {
      try {
        return new URL(c.req.url).origin;
      } catch {
        return "";
      }
    })();
    const base =
      process.env.AUTH_URL ||
      process.env.NEXTAUTH_URL ||
      (reqOrigin && !reqOrigin.includes("localhost") ? reqOrigin : "") ||
      "https://www.immaginia.com";
    const link = `${base}/verify-email?token=${encodeURIComponent(token)}`;

    const sent = await sendVerifyEmail(user.email, link);
    return c.json({ data: { sent, reason: sent ? undefined : "not-configured" } });
  })
  // disponibilità @handle (per il feedback live nel form)
  .get("/handle-available", verifyAuth(), async (c) => {
    const auth = c.get("authUser");
    const id = auth.token?.id;
    const h = (c.req.query("handle") ?? "").toLowerCase().trim();
    if (!HANDLE_RE.test(h)) return c.json({ available: false, reason: "format" });
    if (RESERVED.has(h)) return c.json({ available: false, reason: "reserved" });
    try {
      const r: any = await db.execute(
        sql`SELECT "id" FROM "user" WHERE lower("handle") = ${h} LIMIT 1`,
      );
      const rows = (r?.rows ?? r ?? []) as any[];
      const taken = rows.length > 0 && rows[0].id !== id;
      return c.json({ available: !taken, reason: taken ? "taken" : "ok" });
    } catch {
      return c.json({ available: true, reason: "ok" }); // non migrata: non bloccare
    }
  })
  .patch(
    "/me",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        name: z.string().min(1).max(120).optional(),
        usage: z
          .enum(["small-business", "student", "teacher", "big-company", "nonprofit", "personal", ""])
          .optional(),
        image: z
          .string()
          .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/)
          .max(160_000)
          .optional()
          .or(z.literal("")),
        // ── Tranche 1 social (v6) ──
        handle: z.string().max(30).optional().or(z.literal("")),
        bio: z.string().max(300).optional().or(z.literal("")),
        birthdate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
        gender: z.enum(["female", "male", "nonbinary", "other", ""]).optional(),
        publicEmail: z.string().email().max(200).optional().or(z.literal("")),
        country: z.string().regex(/^[A-Z]{2}$/).optional().or(z.literal("")),
        website: z.string().max(200).optional().or(z.literal("")),
        links: z.array(z.string().max(200)).max(3).optional(),
      }),
    ),
    async (c) => {
      const auth = c.get("authUser");
      const id = auth.token?.id;
      if (!id) return c.json({ error: "Unauthorized" }, 401);
      const v = c.req.valid("json");

      // ── L'AVATAR SI RIFIUTA PRIMA DI TOCCARE IL DATABASE (30/7, voce D4) ──
      // Non e' una convalida di forma: e' il cancello che impedisce a
      // un'immagine intera di rientrare nella colonna `image`. Il motivo viaggia
      // nella risposta perche' «non valido» non dice a nessuno cosa cambiare.
      if (v.image !== undefined) {
        const esito = controllaAvatar(v.image);
        if (!esito.ok) {
          return c.json(
            { error: "avatar-invalido", motivo: esito.motivo, lunghezza: esito.lunghezza },
            400,
          );
        }
      }

      // handle: formato + riservati + UNICITÀ (case-insensitive) prima di salvare
      let handleNorm: string | null | undefined;
      if (v.handle !== undefined) {
        const h = v.handle.toLowerCase().trim();
        if (h === "") {
          handleNorm = null;
        } else {
          if (!HANDLE_RE.test(h)) return c.json({ error: "handle-format" }, 400);
          if (RESERVED.has(h)) return c.json({ error: "handle-reserved" }, 400);
          try {
            const r: any = await db.execute(
              sql`SELECT "id" FROM "user" WHERE lower("handle") = ${h} LIMIT 1`,
            );
            const rows = (r?.rows ?? r ?? []) as any[];
            if (rows.length && rows[0].id !== id)
              return c.json({ error: "handle-taken" }, 409);
          } catch {}
          handleNorm = h;
        }
      }

      // birthdate: non futura, anno plausibile (gating <14 arriverà col social)
      if (v.birthdate) {
        const d = new Date(v.birthdate + "T00:00:00Z");
        const y = d.getUTCFullYear();
        if (Number.isNaN(d.getTime()) || d.getTime() > Date.now() || y < 1900)
          return c.json({ error: "birthdate-invalid" }, 400);
      }

      try {
        // campi su schema (drizzle)
        const patch: Record<string, unknown> = {};
        if (v.name !== undefined) patch.name = v.name.trim();
        // ── L'AVATAR E' UN INDIRIZZO, NON UN'IMMAGINE (30/7, voce D4) ──
        // Il controllo sta in `lib/avatar-source.ts`, col perche' per esteso: un
        // data URL qui dentro e' l'incidente 494 del 22/7 (cookie oltre il
        // limite degli header, sito a 494 per quell'utente) e la voce D4
        // dell'audit sul traffico. Chi carica passa da `/api/upload` e salva
        // l'indirizzo che quello restituisce.
        if (v.image !== undefined) patch.image = valoreAvatar(v.image);
        if (Object.keys(patch).length)
          await db.update(users).set(patch).where(eq(users.id, id));

        // campi raw: SET dinamico coi soli campi presenti (valori parametrizzati)
        const sets: any[] = [];
        if (v.usage !== undefined) sets.push(sql`"usage" = ${v.usage || null}`);
        if (handleNorm !== undefined) sets.push(sql`"handle" = ${handleNorm}`);
        if (v.bio !== undefined) sets.push(sql`"bio" = ${v.bio.trim() || null}`);
        if (v.birthdate !== undefined) sets.push(sql`"birthdate" = ${v.birthdate || null}`);
        if (v.gender !== undefined) sets.push(sql`"gender" = ${v.gender || null}`);
        if (v.publicEmail !== undefined) sets.push(sql`"publicEmail" = ${v.publicEmail || null}`);
        if (v.country !== undefined) sets.push(sql`"country" = ${v.country || null}`);
        if (v.website !== undefined) sets.push(sql`"website" = ${normUrl(v.website) || null}`);
        if (v.links !== undefined) {
          const clean = v.links.map(normUrl).filter(Boolean).slice(0, 3);
          sets.push(sql`"links" = ${clean.length ? JSON.stringify(clean) : null}`);
        }
        if (sets.length) {
          try {
            await db.execute(
              sql`UPDATE "user" SET ${sql.join(sets, sql`, `)} WHERE "id" = ${id}`,
            );
          } catch {
            // colonne non migrate: name/image sono comunque salvati sopra
          }
        }
        return c.json({ ok: true });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  );

app.route("/", meApp);

export default app;
