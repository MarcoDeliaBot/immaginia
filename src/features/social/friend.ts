// SOCIAL S2 — amicizia (richiesta→accetta). POST = invia richiesta o accetta
// (se l'altro ha già chiesto a te); DELETE = annulla / rifiuta / rimuovi amico.
// Ritorna il friendStatus reale: none | pending_out | pending_in | friends.
export async function friendAction(
  handle: string,
  method: "POST" | "DELETE",
): Promise<{ friendStatus: string }> {
  const res = await fetch(`/api/social/friend/${encodeURIComponent(handle)}`, {
    method,
  });
  if (res.status === 401) {
    const e = new Error("unauthorized");
    (e as any).status = 401;
    throw e;
  }
  if (!res.ok) throw new Error("failed");
  return res.json();
}

export interface FriendRequest {
  id: string;
  name?: string | null;
  handle?: string | null;
  image?: string | null;
}

export async function fetchFriendRequests(): Promise<FriendRequest[]> {
  try {
    const res = await fetch("/api/social/friend/requests");
    if (!res.ok) return [];
    const json = await res.json();
    return json?.requests ?? [];
  } catch {
    return [];
  }
}
