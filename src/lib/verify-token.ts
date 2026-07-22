import crypto from "crypto";

// ─────────────────────────────────────────────────────────────────────────────
// Verifica email ([A14]) — token firmati HMAC, SENZA tabelle extra (stesso
// approccio dei token di reset password). Il token porta email + scadenza ed è
// firmato con AUTH_SECRET; il prefisso "verify" impedisce di riusare un token
// di reset come token di verifica (domini separati). Scadenza: 48 ore.
// La verifica è idempotente (ri-cliccare = "già verificata"), quindi non serve
// legare la firma a un campo mutevole.
// ─────────────────────────────────────────────────────────────────────────────

const secret = () => {
  const value =
    process.env.AUTH_SECRET?.trim() || process.env.NEXTAUTH_SECRET?.trim();
  if (value) return value;
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET is required to create email verification tokens");
  }
  return "immaginia-local-development-verify-secret-only";
};

const sign = (payload: string) =>
  crypto.createHmac("sha256", secret()).update(`verify|${payload}`).digest("base64url");

export const createVerifyToken = (email: string, ttlHours = 48): string => {
  const exp = Date.now() + ttlHours * 3_600_000;
  const payload = `${email.trim().toLowerCase()}|${exp}`;
  return `${Buffer.from(payload).toString("base64url")}.${sign(payload)}`;
};

/** Verifica firma + scadenza; ritorna l'email (minuscola) o null. */
export const verifyVerifyToken = (token: string): string | null => {
  try {
    const [p64, sig] = token.split(".");
    if (!p64 || !sig) return null;

    const payload = Buffer.from(p64, "base64url").toString();
    const [email, expStr] = payload.split("|");
    if (!email || !expStr || Date.now() > Number(expStr)) return null;

    const expected = sign(payload);
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    return email;
  } catch {
    return null;
  }
};
