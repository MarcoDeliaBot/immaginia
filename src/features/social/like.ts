// SOCIAL S2 — toggle "mi piace" su un design pubblico. Le pagine social sono
// pubbliche: se l'utente non è loggato l'API risponde 401 → l'interfaccia
// invita ad accedere. Ritorna lo stato REALE dal server (liked + likeCount).
export async function toggleLikeRequest(
  projectId: string,
  currentlyLiked: boolean,
  context?: {
    source?: string;
    rankingVersion?: string;
    position?: number;
  },
): Promise<{ liked: boolean; likeCount: number }> {
  const res = await fetch(`/api/social/like/${encodeURIComponent(projectId)}`, {
    method: currentlyLiked ? "DELETE" : "POST",
    headers: {
      ...(context?.source
        ? { "x-immaginia-source": context.source }
        : {}),
      ...(context?.rankingVersion
        ? { "x-immaginia-ranking-version": context.rankingVersion }
        : {}),
      ...(context?.position
        ? { "x-immaginia-position": String(context.position) }
        : {}),
    },
  });
  if (res.status === 401) {
    const e = new Error("unauthorized");
    (e as any).status = 401;
    throw e;
  }
  if (!res.ok) throw new Error("failed");
  return res.json();
}
