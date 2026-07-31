import { createHash, randomBytes } from "node:crypto";

import { and, eq, gt, isNull } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { ensureMcpTables } from "@/db/ensure-product-tables";
import { apiTokens } from "@/db/schema";
import { consumeRateLimit, getClientIp } from "@/lib/rate-limit";

export const API_TOKEN_PREFIX = "img_pat_";
// ── GLI AMBITI DI UN TOKEN ───────────────────────────────────────────────────
// `projects:write` (31/7) permette di CREARE progetti e template. Aggiungerlo
// qui **non lo regala ai token già emessi**, ed è voluto: gli ambiti si
// salvano dentro la riga del token al momento della creazione, e
// `parseApiTokenScopes` filtra ciò che trova contro questo elenco. Un token
// vecchio continua a portare i suoi due ambiti e basta.
//
// La conseguenza va detta perché sembra un difetto e non lo è: per far creare
// progetti a un'automazione serve **un token nuovo**. Il contrario — allargare
// i poteri di una chiave già in giro senza che nessuno l'abbia deciso — è il
// modo in cui si scopre troppo tardi chi ce l'aveva.
export const API_TOKEN_SCOPES = [
  "projects:read",
  "projects:write",
  "commands:write",
  // ── I TICKET (31/7, voce 19) ──
  // Due ambiti distinti, e la distinzione e' il punto: `tickets:read` fa
  // leggere le conversazioni, `tickets:draft` fa scrivere BOZZE. Non esiste un
  // ambito che manda una risposta, perche' non esiste una rotta che lo faccia:
  // la decisione di Marco e' «prepara, io confermo», e un permesso che non c'e'
  // e' l'unico che non si puo' usare per sbaglio.
  "tickets:read",
  "tickets:draft",
  // ── GLI UTENTI E LA MODERAZIONE (1/8, voci 21 e 20) ──
  // Stessa forma dei ticket, e per lo stesso motivo. `users:read` e' l'unico
  // innocuo: legge gli account SENZA gli indirizzi email, perche' un indirizzo
  // che esce di li' e' uscito per sempre.
  //
  // Gli altri due dicono `propose` e non `write`, ed e' una promessa
  // mantenuta dalle rotte: non esiste nessuna via per cui un token applichi da
  // solo una limitazione, un cambio di ruolo o una mail. Scrivono una riga «in
  // attesa» e si fermano li'. Un ambito chiamato `users:write` avrebbe fatto
  // credere il contrario a chiunque lo legga fra sei mesi.
  "users:read",
  "users:propose",
  "moderation:propose",
] as const;
export type ApiTokenScope = (typeof API_TOKEN_SCOPES)[number];

export const hashApiToken = (token: string) =>
  createHash("sha256").update(token, "utf8").digest("hex");

export const createApiTokenSecret = () => {
  const token = `${API_TOKEN_PREFIX}${randomBytes(32).toString("base64url")}`;
  return {
    token,
    tokenHash: hashApiToken(token),
    prefix: `${token.slice(0, 16)}…`,
  };
};

export interface ApiTokenIdentity {
  tokenId: string;
  userId: string;
  scopes: ApiTokenScope[];
  expiresAt: Date;
}

export const parseApiTokenScopes = (raw: string): ApiTokenScope[] => {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((scope): scope is ApiTokenScope =>
        (API_TOKEN_SCOPES as readonly string[]).includes(scope),
      );
    }
  } catch {}
  return [];
};

export type ApiTokenAuthResult =
  | { ok: true; identity: ApiTokenIdentity }
  | { ok: false; status: 401 | 403 | 429; error: string; retryAfter?: number };

const readBearer = (headers: Headers): string | null => {
  const header = headers.get("authorization") ?? "";
  const match = header.match(/^Bearer\s+(img_pat_[A-Za-z0-9_-]{43})$/);
  return match?.[1] ?? null;
};

export const authenticateApiToken = async (
  headers: Headers,
  requiredScope: ApiTokenScope,
): Promise<ApiTokenAuthResult> => {
  const raw = readBearer(headers);
  if (!raw) return { ok: false, status: 401, error: "invalid_token" };

  const preAuthRate = consumeRateLimit(
    `api-token-auth:${getClientIp(headers)}`,
    180,
    60_000,
  );
  if (!preAuthRate.allowed) {
    return {
      ok: false,
      status: 429,
      error: "rate_limited",
      retryAfter: preAuthRate.retryAfter,
    };
  }

  await ensureMcpTables();
  const tokenHash = hashApiToken(raw);
  const rows = await db
    .select({
      id: apiTokens.id,
      userId: apiTokens.userId,
      scopes: apiTokens.scopes,
      expiresAt: apiTokens.expiresAt,
    })
    .from(apiTokens)
    .where(
      and(
        eq(apiTokens.tokenHash, tokenHash),
        isNull(apiTokens.revokedAt),
        gt(apiTokens.expiresAt, new Date()),
      ),
    )
    .limit(1);
  const row = rows[0];
  if (!row) return { ok: false, status: 401, error: "invalid_token" };

  const scopes = parseApiTokenScopes(row.scopes);
  if (!scopes.includes(requiredScope)) {
    return { ok: false, status: 403, error: "insufficient_scope" };
  }

  const limit = requiredScope === "commands:write" ? 30 : 120;
  const rate = consumeRateLimit(
    `api-token:${row.id}:${getClientIp(headers)}:${requiredScope}`,
    limit,
    60_000,
  );
  if (!rate.allowed) {
    return {
      ok: false,
      status: 429,
      error: "rate_limited",
      retryAfter: rate.retryAfter,
    };
  }

  // Fire-and-forget: l'uso del tool non fallisce se il timestamp non si aggiorna.
  void db
    .update(apiTokens)
    .set({ lastUsedAt: new Date() })
    .where(eq(apiTokens.id, row.id))
    .catch(() => {});

  return {
    ok: true,
    identity: {
      tokenId: row.id,
      userId: row.userId,
      scopes,
      expiresAt: row.expiresAt,
    },
  };
};
