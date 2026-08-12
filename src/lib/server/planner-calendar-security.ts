import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
} from "node:crypto";

const PREFIX = "planner-calendar:v1:";
const PURPOSE = "immaginia/planner-calendar/v1";

export class PlannerCalendarSecretError extends Error {
  constructor(public readonly code: "secret-not-configured" | "secret-invalid") {
    super(code);
    this.name = "PlannerCalendarSecretError";
  }
}

const configuredSecret = () => {
  const value = process.env.PLANNER_CALENDAR_ENCRYPTION_KEY?.trim()
    || process.env.AUTH_SECRET?.trim();
  if (!value || value.length < 32) throw new PlannerCalendarSecretError("secret-not-configured");
  return value;
};

const keyFor = (purpose: string) => createHmac("sha256", configuredSecret())
  .update(`${PURPOSE}:${purpose}`)
  .digest();

export const plannerCalendarHash = (value: string, purpose = "lookup") =>
  createHmac("sha256", keyFor(purpose)).update(value).digest("base64url");

export const plannerCalendarSeal = (plain: string, purpose: string) => {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFor(purpose), iv);
  cipher.setAAD(Buffer.from(`${PURPOSE}:${purpose}`, "utf8"));
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return `${PREFIX}${iv.toString("base64url")}.${cipher.getAuthTag().toString("base64url")}.${encrypted.toString("base64url")}`;
};

export const plannerCalendarOpen = (stored: string, purpose: string) => {
  if (!stored.startsWith(PREFIX)) throw new PlannerCalendarSecretError("secret-invalid");
  try {
    const [iv, tag, data] = stored.slice(PREFIX.length).split(".");
    if (!iv || !tag || !data) throw new Error("bad-envelope");
    const decipher = createDecipheriv("aes-256-gcm", keyFor(purpose), Buffer.from(iv, "base64url"));
    decipher.setAAD(Buffer.from(`${PURPOSE}:${purpose}`, "utf8"));
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([
      decipher.update(Buffer.from(data, "base64url")),
      decipher.final(),
    ]).toString("utf8");
  } catch (error) {
    if (error instanceof PlannerCalendarSecretError) throw error;
    throw new PlannerCalendarSecretError("secret-invalid");
  }
};

export const plannerCalendarRandomToken = (bytes = 32) => randomBytes(bytes).toString("base64url");

export const plannerCalendarOpaqueUuid = (value: string, purpose: string) => {
  const bytes = createHmac("sha256", keyFor(`opaque-id:${purpose}`)).update(value).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

export const plannerCalendarPkceChallenge = (verifier: string) =>
  createHash("sha256").update(verifier).digest("base64url");

export interface CalendarReferencePayload {
  userId: string;
  connectionId: string;
  calendarId: string;
  expiresAt: number;
}

export const sealCalendarReference = (payload: CalendarReferencePayload) =>
  Buffer.from(plannerCalendarSeal(JSON.stringify(payload), "calendar-reference"), "utf8").toString("base64url");

export const openCalendarReference = (token: string, userId: string, now = Date.now()) => {
  try {
    const stored = Buffer.from(token, "base64url").toString("utf8");
    const raw = JSON.parse(plannerCalendarOpen(stored, "calendar-reference")) as Partial<CalendarReferencePayload>;
    if (
      typeof raw.userId !== "string"
      || typeof raw.connectionId !== "string"
      || typeof raw.calendarId !== "string"
      || typeof raw.expiresAt !== "number"
      || raw.userId !== userId
      || raw.expiresAt < now
    ) return null;
    return raw as CalendarReferencePayload;
  } catch {
    return null;
  }
};
