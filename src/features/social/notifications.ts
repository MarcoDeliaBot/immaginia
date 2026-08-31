// SOCIAL S4 — la campanella: helper client per le notifiche. Tutto resiliente
// (mai lanciare per un errore di rete: la campanella è un "di più", non deve
// rompere niente). L'utente non loggato riceve semplicemente zero notifiche.

export type NotifType =
  | "follow"
  | "like"
  | "comment"
  | "friend_request"
  | "friend_accept"
  | "support_reply"
  | "project_invite"
  | "project_stage"
  | "project_note"
  | "critique"
  | "contatto_richiesta"
  | "contatto_accettato"
  // Voce 170: una nota in un progetto condiviso si racconta alla campanella.
  | "project_note";

export interface Notification {
  id: string;
  type: NotifType;
  targetId: string | null;
  meta: string | null;
  read: boolean;
  createdAt: string | null;
  actorName: string | null;
  actorHandle: string | null;
  actorImage: string | null;
}

export async function fetchNotifications(): Promise<{
  notifications: Notification[];
  unread: number;
}> {
  try {
    const res = await fetch("/api/social/notifications");
    if (!res.ok) return { notifications: [], unread: 0 };
    return await res.json();
  } catch {
    return { notifications: [], unread: 0 };
  }
}

export async function fetchUnreadCount(): Promise<number> {
  try {
    const res = await fetch("/api/social/notifications/count");
    if (!res.ok) return 0;
    const j = await res.json();
    return Number(j?.unread ?? 0);
  } catch {
    return 0;
  }
}

export async function markAllRead(): Promise<void> {
  try {
    await fetch("/api/social/notifications/read", { method: "POST" });
  } catch {
    /* no-op */
  }
}

// dove porta il click di una notifica: like/commento → il design; follow e
// amicizia → il profilo di chi ha agito.
export function notifLink(n: Notification): string {
  if (n.type === "support_reply") {
    return n.targetId ? `/support?ticket=${encodeURIComponent(n.targetId)}` : "/support";
  }
  // Una critica porta al lavoro criticato, come like e commento: è lì che la
  // critica sta scritta, ed è lì che si risponde «mi è stata utile».
  if (n.type === "like" || n.type === "comment" || n.type === "critique") {
    return n.targetId ? `/d/${n.targetId}` : "/gallery";
  }
  // Team (26/7): un avviso di progetto porta alla bacheca, che è il posto da
  // cui si agisce. Portare al profilo di chi ti ha invitato sarebbe corretto e
  // inutile: da lì non si fa niente.
  if (n.type === "project_invite" || n.type === "project_stage") {
    return "/board";
  }
<<<<<<< HEAD
  // VOCE 170: una nota su un progetto condiviso porta DIRETTO al progetto
  // (nell'editor, dove si legge il contesto della nota).
  if (n.type === "project_note") {
    return n.targetId ? `/editor/${n.targetId}` : "/board";
=======
  // Voce 170: una nota porta DIRITTO al progetto dove la nota sta scritta.
  if (n.type === "project_note") {
    return n.targetId ? `/editor/${n.targetId}` : "/dashboard";
>>>>>>> origin/voce-245-stili
  }
  // Voce 36: una richiesta si DECIDE, quindi porta dove ci sono i pulsanti;
  // un si' porta dove si parla, cioe' nella conversazione.
  if (n.type === "contatto_richiesta") return "/contatti";
  if (n.type === "contatto_accettato") {
    return n.actorHandle ? `/messages?to=${n.actorHandle}` : "/contatti";
  }
  return n.actorHandle ? `/u/${n.actorHandle}` : "/gallery";
}

// tempo relativo compatto e localizzato; vuoto se la data non si parserizza.
export function timeAgo(iso: string | null, locale: string): string {
  if (!iso) return "";
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return "";
  const secs = Math.round((Date.now() - then) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale || "en", { style: "narrow" });
  if (secs < 60) return rtf.format(-secs, "second");
  const mins = Math.round(secs / 60);
  if (mins < 60) return rtf.format(-mins, "minute");
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return rtf.format(-hrs, "hour");
  const days = Math.round(hrs / 24);
  if (days < 30) return rtf.format(-days, "day");
  const months = Math.round(days / 30);
  if (months < 12) return rtf.format(-months, "month");
  return rtf.format(-Math.round(months / 12), "year");
}
