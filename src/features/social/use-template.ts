// SOCIAL S3 — "Usa come modello": crea un progetto TUO dallo snapshot pubblico
// e restituisce l'id del nuovo progetto (poi si apre l'editor). Serve il login
// (per creare il progetto): da sloggato l'API dà 401 → si manda ad accedere.
export async function createFromDesign(
  id: string,
): Promise<{ projectId: string }> {
  const res = await fetch(`/api/social/use/${encodeURIComponent(id)}`, {
    method: "POST",
  });
  if (res.status === 401) {
    const e = new Error("unauthorized");
    (e as any).status = 401;
    throw e;
  }
  if (!res.ok) throw new Error("failed");
  return res.json();
}
