// SOCIAL S4 — MESSAGGI PRIVATI (solo tra amici): helper client.
// 401 = accedi; 403 = non siete amici (l'interfaccia lo spiega).

export interface Thread {
  handle: string;
  name: string | null;
  image: string | null;
  lastText: string;
  lastAt: string | null;
  unread: number;
}

export interface ChatMessage {
  id: string;
  text: string;
  mine: boolean;
  createdAt: string | null;
}

export interface ThreadView {
  messages: ChatMessage[];
  friend: boolean;
  other: { name: string | null; handle: string | null; image: string | null } | null;
}

const httpError = (status: number) => {
  const e = new Error(String(status));
  (e as any).status = status;
  return e;
};

export async function fetchThreads(): Promise<Thread[]> {
  const res = await fetch("/api/social/messages/threads");
  if (res.status === 401) throw httpError(401);
  if (!res.ok) return [];
  const json = await res.json();
  return (json?.threads ?? []) as Thread[];
}

export async function fetchThread(handle: string): Promise<ThreadView> {
  const res = await fetch(
    `/api/social/messages/${encodeURIComponent(handle)}`,
  );
  if (res.status === 401) throw httpError(401);
  if (res.status === 404) throw httpError(404);
  if (!res.ok) throw httpError(res.status);
  return res.json();
}

/**
 * VOCE 298 (lettera 220): segnalare un messaggio RICEVUTO alla moderazione.
 * Atterra nella stessa coda delle altre segnalazioni. `false` = non è andata:
 * il dialogo mostra l'errore suo.
 */
export async function segnalaMessaggio(
  id: string,
  reason: string,
  details: string,
): Promise<boolean> {
  const res = await fetch(
    `/api/social/messages/${encodeURIComponent(id)}/segnala`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason, ...(details ? { details } : {}) }),
    },
  );
  return res.ok;
}

export async function sendMessageRequest(
  handle: string,
  text: string,
): Promise<ChatMessage> {
  const res = await fetch(
    `/api/social/messages/${encodeURIComponent(handle)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    },
  );
  if (res.status === 401) throw httpError(401);
  if (res.status === 403) throw httpError(403);
  if (!res.ok) throw httpError(res.status);
  const json = await res.json();
  return json.message as ChatMessage;
}

export async function fetchUnreadMessages(): Promise<number> {
  try {
    const res = await fetch("/api/social/messages/unread-count");
    if (!res.ok) return 0;
    const json = await res.json();
    return Number(json?.unread ?? 0);
  } catch {
    return 0;
  }
}
