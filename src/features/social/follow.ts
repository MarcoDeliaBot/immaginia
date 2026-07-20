// SOCIAL S2 — segui/smetti di seguire un profilo (via @handle). Le pagine
// profilo sono pubbliche: da sloggato l'API risponde 401 → invito ad accedere.
// Ritorna lo stato reale (following + followerCount aggiornato).
export async function toggleFollowRequest(
  handle: string,
  currentlyFollowing: boolean,
): Promise<{ following: boolean; followerCount: number }> {
  const res = await fetch(`/api/social/follow/${encodeURIComponent(handle)}`, {
    method: currentlyFollowing ? "DELETE" : "POST",
  });
  if (res.status === 401) {
    const e = new Error("unauthorized");
    (e as any).status = 401;
    throw e;
  }
  if (!res.ok) throw new Error("failed");
  return res.json();
}
