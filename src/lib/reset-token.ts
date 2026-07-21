import crypto from "crypto";

// ─────────────────────────────────────────────────────────────────────────────
// Recupero password — token firmati HMAC, SENZA tabelle extra.
//
// Il trucco di sicurezza: la firma include un frammento dell'HASH della
// password attuale. Appena la password cambia, tutti i token emessi prima
// smettono di essere validi → ogni link è automaticamente MONOUSO.
// Scadenza: 30 minuti. Segreto: AUTH_SECRET (NEXTAUTH_SECRET solo legacy).
// ─────────────────────────────────────────────────────────────────────────────

const secret = () => {
  const value =
    process.env.AUTH_SECRET?.trim() || process.env.NEXTAUTH_SECRET?.trim();

  if (value) return value;

  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET is required to create password reset tokens");
  }

  // Solo sviluppo locale: mai usato da build/preview/produzione.
  return "immaginia-local-development-reset-secret-only";
};

const sign = (payload: string, passwordHash: string) =>
  crypto
    .createHmac("sha256", secret())
    .update(`${payload}|${passwordHash.slice(-24)}`)
    .digest("base64url");

export const createResetToken = (
  email: string,
  passwordHash: string,
  ttlMinutes = 30,
): string => {
  const exp = Date.now() + ttlMinutes * 60_000;
  const payload = `${email}|${exp}`;
  return `${Buffer.from(payload).toString("base64url")}.${sign(payload, passwordHash)}`;
};

/** Legge l'email dal token SENZA verificarlo (serve per cercare l'utente). */
export const peekEmail = (token: string): string | null => {
  try {
    const [p64] = token.split(".");
    const payload = Buffer.from(p64, "base64url").toString();
    const email = payload.split("|")[0];
    return email && email.includes("@") ? email : null;
  } catch {
    return null;
  }
};

/** Verifica firma + scadenza contro l'hash password ATTUALE dell'utente. */
export const verifyResetToken = (
  token: string,
  passwordHash: string,
): string | null => {
  try {
    const [p64, sig] = token.split(".");
    if (!p64 || !sig) return null;

    const payload = Buffer.from(p64, "base64url").toString();
    const [email, expStr] = payload.split("|");
    if (!email || !expStr || Date.now() > Number(expStr)) return null;

    const expected = sign(payload, passwordHash);
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    return email;
  } catch {
    return null;
  }
};
