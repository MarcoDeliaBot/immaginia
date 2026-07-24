import crypto from "crypto";

// ─────────────────────────────────────────────────────────────────────────────
// QUEST V2 · ATTESTATI VERIFICABILI (blocco 5 della coda autonoma, 24/7).
//
// Un attestato Immaginia non è un'immagine che chiunque può rifare in due
// minuti: è un **token firmato HMAC** che porta con sé chi lo ha ottenuto, per
// che cosa e quando. Chiunque abbia il link può verificarlo su
// `/attestato/<token>` senza login e senza chiedere niente a noi.
//
// Stesso approccio dei token di verifica email: nessuna tabella nuova, dominio
// di firma separato ("quest") così un token di un dominio non vale nell'altro.
// A differenza di quelli, un attestato **non scade**: certifica un fatto
// avvenuto, e i fatti non scadono.
// ─────────────────────────────────────────────────────────────────────────────

export type CertificateKind = "level" | "path";

export interface QuestCertificate {
  kind: CertificateKind;
  /** Nome del livello (chiave i18n) o percorso completato. */
  subject: string;
  /** Chi lo ha ottenuto: @handle pubblico, mai l'email. */
  handle: string;
  xp: number;
  /** Millisecondi epoch dell'emissione. */
  issuedAt: number;
}

const secret = () => {
  const value =
    process.env.AUTH_SECRET?.trim() || process.env.NEXTAUTH_SECRET?.trim();
  if (value) return value;
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET is required to sign Quest certificates");
  }
  return "immaginia-local-development-quest-secret-only";
};

const sign = (payload: string) =>
  crypto
    .createHmac("sha256", secret())
    .update(`quest|${payload}`)
    .digest("base64url");

const FIELD_SEPARATOR = "|";

/** I campi non possono contenere il separatore: lo togliamo alla fonte. */
const clean = (value: string, max: number) =>
  value.replace(/[|]/g, "").trim().slice(0, max);

export const createQuestCertificate = (
  certificate: QuestCertificate,
): string => {
  const payload = [
    certificate.kind,
    clean(certificate.subject, 60),
    clean(certificate.handle, 40),
    Math.max(0, Math.round(certificate.xp)),
    Math.round(certificate.issuedAt),
  ].join(FIELD_SEPARATOR);
  return `${Buffer.from(payload).toString("base64url")}.${sign(payload)}`;
};

/**
 * Verifica la firma e restituisce l'attestato, oppure `null`. Non lancia mai:
 * una pagina pubblica non deve poter essere abbattuta da un link storto.
 */
export const verifyQuestCertificate = (
  token: string,
): QuestCertificate | null => {
  try {
    const [encoded, signature] = String(token).split(".");
    if (!encoded || !signature) return null;

    const payload = Buffer.from(encoded, "base64url").toString();
    const [kind, subject, handle, xp, issuedAt] =
      payload.split(FIELD_SEPARATOR);
    if (!kind || !subject || !handle || !issuedAt) return null;
    if (kind !== "level" && kind !== "path") return null;

    const expected = sign(payload);
    const given = Buffer.from(signature);
    const mine = Buffer.from(expected);
    if (given.length !== mine.length || !crypto.timingSafeEqual(given, mine)) {
      return null;
    }

    const issued = Number(issuedAt);
    if (!Number.isFinite(issued) || issued <= 0) return null;

    return {
      kind,
      subject,
      handle,
      xp: Number(xp) || 0,
      issuedAt: issued,
    };
  } catch {
    return null;
  }
};
