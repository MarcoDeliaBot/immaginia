import crypto from "crypto";

// ─────────────────────────────────────────────────────────────────────────────
// INVITI AL TEAM PER CHI NON HA ANCORA UN ACCOUNT (26/7, punto 2 della coda).
//
// Finora si potevano invitare solo persone già registrate: si cercava l'utente
// e gli si dava un ruolo. Chi non aveva un account restava fuori, e l'unico modo
// era chiedergli «prima iscriviti, poi ti invito» — due passaggi e un'attesa in
// mezzo, cioè il punto in cui la gente si perde.
//
// **Nessuna tabella nuova.** Il token è firmato con HMAC e porta dentro tutto
// quello che serve (progetto, email, ruolo, scadenza), esattamente come i token
// di verifica email e di reset password che già usiamo. Una tabella di inviti
// andrebbe creata, migrata, ripulita dagli inviti scaduti e tenuta in sincronia
// con le rimozioni dei membri: costo permanente per un dato che vive due giorni.
//
// **Il token è legato all'email.** Chi apre il link deve essere entrato con
// *quell'* indirizzo per accettare. Senza questo vincolo un link inoltrato per
// sbaglio — o finito in una chat di gruppo — darebbe accesso al progetto a
// chiunque lo apra, col ruolo scritto dentro. È la differenza fra un invito e
// una chiave lasciata sotto lo zerbino.
//
// Il prefisso «invite» separa il dominio: un token di reset password non può
// essere speso come invito, e viceversa.
// ─────────────────────────────────────────────────────────────────────────────

import { isProjectRole, type ProjectRole } from "@/lib/project-workflow";

const secret = () => {
  const value =
    process.env.AUTH_SECRET?.trim() || process.env.NEXTAUTH_SECRET?.trim();
  if (value) return value;
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET is required to create team invite tokens");
  }
  return "immaginia-local-development-invite-secret-only";
};

const sign = (payload: string) =>
  crypto.createHmac("sha256", secret()).update(`invite|${payload}`).digest("base64url");

export interface InvitePayload {
  projectId: string;
  email: string;
  role: ProjectRole;
}

/**
 * Sette giorni: abbastanza perché un invito sopravviva a un fine settimana,
 * poco perché un link dimenticato in una casella non resti valido per mesi.
 */
export const INVITE_TTL_HOURS = 168;

export const createInviteToken = (
  { projectId, email, role }: InvitePayload,
  ttlHours = INVITE_TTL_HOURS,
): string => {
  const exp = Date.now() + ttlHours * 3_600_000;
  // Il separatore `|` non può comparire nei campi: gli id sono UUID, il ruolo
  // è di un elenco chiuso, e l'email non lo ammette. Nessuna ambiguità.
  const payload = `${projectId}|${email.trim().toLowerCase()}|${role}|${exp}`;
  return `${Buffer.from(payload).toString("base64url")}.${sign(payload)}`;
};

export type InviteRead =
  | { ok: true; invite: InvitePayload }
  | { ok: false; motivo: "illeggibile" | "scaduto" | "manomesso" };

/**
 * Legge un token, e quando non va **dice perché**.
 *
 * «Scaduto» e «manomesso» meritano risposte diverse: al primo si chiede un
 * invito nuovo, al secondo non si offre nulla. Un unico «link non valido»
 * costringerebbe chi ha aspettato una settimana a indovinare.
 */
export const readInviteToken = (token: string): InviteRead => {
  try {
    const [p64, sig] = token.split(".");
    if (!p64 || !sig) return { ok: false, motivo: "illeggibile" };

    const payload = Buffer.from(p64, "base64url").toString();
    const parti = payload.split("|");
    if (parti.length !== 4) return { ok: false, motivo: "illeggibile" };
    const [projectId, email, role, expStr] = parti;

    // La firma si controlla PRIMA della scadenza: dire «scaduto» a un token
    // inventato confermerebbe che il formato era indovinato bene.
    const expected = sign(payload);
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { ok: false, motivo: "manomesso" };
    }

    const exp = Number(expStr);
    if (!Number.isFinite(exp) || Date.now() > exp) {
      return { ok: false, motivo: "scaduto" };
    }
    if (!projectId || !email || !isProjectRole(role)) {
      return { ok: false, motivo: "illeggibile" };
    }
    // Il proprietario non si regala con un link: è già una regola del
    // pannello ruoli, e vale a maggior ragione qui.
    if (role === "owner") return { ok: false, motivo: "manomesso" };

    return { ok: true, invite: { projectId, email, role } };
  } catch {
    return { ok: false, motivo: "illeggibile" };
  }
};

/** L'indirizzo da mettere nell'email. Relativo se non si conosce il dominio. */
export const inviteUrl = (token: string, base?: string): string => {
  const path = `/invito/${encodeURIComponent(token)}`;
  const origin = (base ?? "").replace(/\/+$/, "");
  return origin ? `${origin}${path}` : path;
};

/**
 * Chi è entrato può accettare questo invito?
 *
 * Il confronto è sull'email, non sull'id: l'invito è stato scritto per una
 * persona, e chiunque altro apra il link non è quella persona — anche se ha un
 * account legittimo.
 */
export const canAcceptInvite = (
  invite: InvitePayload,
  sessionEmail: string | null | undefined,
): boolean =>
  Boolean(sessionEmail) &&
  sessionEmail!.trim().toLowerCase() === invite.email.trim().toLowerCase();
