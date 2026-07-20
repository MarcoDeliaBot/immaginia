// SOCIAL S4 — hashtag di un design: l'AUTORE li modifica dal dettaglio /d/<id>.
// Login + proprietà controllati lato server (401 / 404 se non è tuo).

const unauthorized = () => {
  const e = new Error("unauthorized");
  (e as any).status = 401;
  return e;
};

// pulizia lato client, coerente col server: minuscolo, senza '#', alfanumerico.
export function cleanTag(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^#+/, "")
    .replace(/[^a-z0-9à-ÿ-]/gi, "")
    .slice(0, 25);
}

export async function saveTags(designId: string, tags: string[]): Promise<string[]> {
  const res = await fetch(
    `/api/social/design/${encodeURIComponent(designId)}/tags`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tags }),
    },
  );
  if (res.status === 401) throw unauthorized();
  if (!res.ok) throw new Error("failed");
  const json = await res.json();
  return (json?.tags ?? []) as string[];
}
