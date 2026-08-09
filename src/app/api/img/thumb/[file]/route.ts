// ─────────────────────────────────────────────────────────────────────────────
// Serve la miniatura di un progetto letta da STORAGE A OGGETTI (R2), non da
// Postgres (Marco 23/7: taglio egress Neon). Route DEDICATA e FUORI dalla
// catch-all `force-dynamic`, così gli header di cache vengono onorati: Vercel
// legge il byte da R2 una volta e poi serve dall'edge. R2→Vercel non ha costi di
// egress; Neon non viene toccato per le miniature.
//
// Il nome file include l'estensione (es. <id>.jpg) → così la route conosce il
// content-type senza doverlo dedurre. La chiave su R2 è `thumbs/<file>`.
// ─────────────────────────────────────────────────────────────────────────────
import { prenotaLettura, StorageBloccato } from "@/lib/server/storage-guard";
import { getStorage } from "@/lib/storage";

const CACHE =
  "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800";

const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  // id + estensione, niente path traversal
  if (!file || file.length > 120 || !/^[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(file)) {
    return new Response("bad-file", { status: 400 });
  }
  const ext = file.split(".").pop()!.toLowerCase();

  const storage = getStorage();
  if (!storage.isConfigured()) {
    // storage non ancora collegato: 404 pulito (il chiamante ha comunque il
    // fallback base64 nel DB per i progetti vecchi).
    return new Response("not-configured", { status: 404 });
  }
  // ⚠️ ANCHE QUESTA LETTURA SI CONTA (8/8). Prima no, ed era il buco piu' grosso
  // del contatore Class B: le miniature sono il percorso piu' battuto del
  // prodotto, quindi il tetto sorvegliava una frazione delle letture vere e
  // dichiarava di sorvegliarle tutte. Un metro che misura il pezzo sbagliato e'
  // peggio di nessun metro, perche' ci si crede.
  //
  // ⚠️ Il costo di contarle e' vicino a zero: `prenotaLettura` prende un BLOCCO
  // di operazioni per volta, quindi tocca Postgres una volta ogni cento letture
  // e non una per lettura. E la cache dell'edge (trenta giorni) fa si' che qui
  // arrivino solo i buchi di cache, non tutte le visite.
  try {
    await prenotaLettura("utente");
  } catch (errore) {
    // Tetto pieno: si dice «torna piu' tardi», non «non esiste». Un 404
    // insegnerebbe alla cache e ai client che la miniatura non c'e'.
    // ⚠️ E se invece a non rispondere e' il CONTATORE (Postgres), lo si dice
    // con un nome diverso e un'attesa corta: sono due guasti diversi, e fino a
    // stamattina arrivavano identici (10/8). Il corpo e' la parte che si
    // legge davvero — lo stato 503 e' lo stesso in tutti e due i casi.
    const muto =
      errore instanceof StorageBloccato && errore.motivo === "contatore-irraggiungibile";
    if (muto) console.error("[thumb] contatore letture irraggiungibile:", errore.message);
    return new Response(muto ? "counter-unreachable" : "read-budget", {
      status: 503,
      headers: { "retry-after": muto ? "5" : "600", "cache-control": "no-store" },
    });
  }

  try {
    const bytes = await storage.get(`thumbs/${file}`);
    if (!bytes) return new Response("not-found", { status: 404 });
    return new Response(Buffer.from(bytes), {
      headers: {
        "Content-Type": MIME[ext] ?? "image/jpeg",
        "Cache-Control": CACHE,
        "CDN-Cache-Control": CACHE,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("unavailable", { status: 503 });
  }
}
