// SOCIAL S3 — commenti sotto un design pubblico. La lista è PUBBLICA (nessun
// login per leggere); aggiungere/segnalare richiede l'accesso → 401 se sloggato,
// l'interfaccia invita ad accedere. Cancellare un commento: solo il suo autore
// (l'admin modera altrove, da /admin). Tutte le chiamate ritornano dati reali
// dal server così l'ottimismo dell'UI si riconcilia sempre col vero.

export interface Comment {
  id: string;
  text: string;
  createdAt: string | null;
  userId: string;
  authorName: string | null;
  authorHandle: string | null;
  authorImage: string | null;
  mine: boolean;
}

const unauthorized = () => {
  const e = new Error("unauthorized");
  (e as any).status = 401;
  return e;
};

// ⚠️ ACCOUNT LIMITATO (31/7, rel. 86). Il 403 con `account-limitato` esiste dalla
// rel. 85 e nessuno lo leggeva: `addComment` faceva `throw new Error("failed")`
// per QUALUNQUE risposta non ok, e chi era stato limitato vedeva lo stesso
// messaggio di un server caduto. Il motivo scritto dal moderatore NON viaggia
// fin qui apposta: è una nota interna, non un messaggio per chi la subisce.
const limitato = () => {
  const e = new Error("account-limitato");
  (e as any).status = 403;
  return e;
};

export async function fetchComments(designId: string): Promise<Comment[]> {
  const res = await fetch(
    `/api/social/comments/${encodeURIComponent(designId)}`,
  );
  if (!res.ok) return [];
  const json = await res.json();
  return (json?.comments ?? []) as Comment[];
}

export async function addComment(
  designId: string,
  text: string,
): Promise<Comment> {
  const res = await fetch(
    `/api/social/comments/${encodeURIComponent(designId)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    },
  );
  if (res.status === 401) throw unauthorized();
  // Si guarda il CORPO e non solo il numero: 403 su questa rotta vuol dire anche
  // «bloccato da chi possiede il design». Leggere lo stato e scrivere OK è il
  // difetto che questo progetto ha già pagato una volta (proxy immagini, 27/7).
  if (res.status === 403) {
    const body = await res.json().catch(() => ({}) as { error?: string });
    if (body?.error === "account-limitato") throw limitato();
  }
  if (!res.ok) throw new Error("failed");
  const json = await res.json();
  return json.comment as Comment;
}

export async function deleteComment(commentId: string): Promise<void> {
  const res = await fetch(
    `/api/social/comment/${encodeURIComponent(commentId)}`,
    { method: "DELETE" },
  );
  if (res.status === 401) throw unauthorized();
  if (!res.ok) throw new Error("failed");
}

export async function reportComment(commentId: string): Promise<void> {
  const res = await fetch(
    `/api/social/comment/${encodeURIComponent(commentId)}/report`,
    { method: "POST" },
  );
  if (res.status === 401) throw unauthorized();
  if (!res.ok) throw new Error("failed");
}
