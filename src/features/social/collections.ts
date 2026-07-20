// SOCIAL S4 — RACCOLTE (alla Pinterest): helper client. Salvare richiede il
// login → 401 fa scattare l'invito ad accedere. Fetch grezzo (le rotte /social
// aggiunte come statement singoli non sono nel tipo RPC del client Hono).

export interface Collection {
  id: string;
  name: string;
  itemCount: number;
  /** questo design è già dentro? (presente quando si passa designId) */
  has: boolean;
}

const unauthorized = () => {
  const e = new Error("unauthorized");
  (e as any).status = 401;
  return e;
};

export async function fetchCollections(designId?: string): Promise<Collection[]> {
  const url = designId
    ? `/api/social/collections?designId=${encodeURIComponent(designId)}`
    : "/api/social/collections";
  const res = await fetch(url);
  if (res.status === 401) throw unauthorized();
  if (!res.ok) return [];
  const json = await res.json();
  return (json?.collections ?? []) as Collection[];
}

export async function createCollection(name: string): Promise<Collection> {
  const res = await fetch("/api/social/collections", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  if (res.status === 401) throw unauthorized();
  if (!res.ok) throw new Error("failed");
  const json = await res.json();
  return json.collection as Collection;
}

export async function deleteCollection(id: string): Promise<void> {
  const res = await fetch(`/api/social/collections/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (res.status === 401) throw unauthorized();
  if (!res.ok) throw new Error("failed");
}

export async function addToCollection(
  collectionId: string,
  designId: string,
): Promise<void> {
  const res = await fetch(
    `/api/social/collections/${encodeURIComponent(collectionId)}/items`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ designId }),
    },
  );
  if (res.status === 401) throw unauthorized();
  if (!res.ok) throw new Error("failed");
}

export async function removeFromCollection(
  collectionId: string,
  designId: string,
): Promise<void> {
  const res = await fetch(
    `/api/social/collections/${encodeURIComponent(collectionId)}/items/${encodeURIComponent(designId)}`,
    { method: "DELETE" },
  );
  if (res.status === 401) throw unauthorized();
  if (!res.ok) throw new Error("failed");
}

export async function fetchCollectionItems(
  collectionId: string,
  page = 1,
): Promise<{ data: any[]; nextPage: number | null }> {
  const res = await fetch(
    `/api/social/collections/${encodeURIComponent(collectionId)}/items?page=${page}&limit=24`,
  );
  if (res.status === 401) throw unauthorized();
  if (!res.ok) return { data: [], nextPage: null };
  return res.json();
}
