// ─────────────────────────────────────────────────────────────────────────────
// I FILE CARICATI, SERVITI DAL NOSTRO DOMINIO (29/7).
//
// ── PERCHÉ ESISTE, invece di puntare direttamente al bucket ──
// Marco: «non compare sul foglio, e non compare niente neanche nei livelli».
// Quel «neanche nei livelli» è la diagnosi: se l'oggetto non nasce, il file non
// è mai stato LETTO. L'editor carica le immagini con `crossOrigin: "anonymous"`
// — deve farlo, altrimenti al momento dell'esportazione il foglio risulta
// "sporco" e il browser rifiuta di produrre il PNG. Ma con quell'attributo, un
// file servito da un altro dominio che non risponde con l'intestazione CORS
// **fallisce in silenzio**: nessun errore visibile, solo un'immagine che non
// arriva.
//
// Configurare il CORS sul bucket sarebbe la strada classica. Non è la strada
// giusta qui, per due ragioni concrete: dipende da una console esterna che
// gestisce Marco (e ogni dipendenza da lui è un giorno di attesa), e lascia
// l'indirizzo del bucket scritto dentro i progetti — cambiando fornitore
// domani si riscrivono di nuovo tutti i disegni, come già successo il 28/7.
//
// Servendo dal nostro dominio: stessa origine, il CORS non entra in gioco, e
// l'indirizzo dentro i progetti è NOSTRO — cambiare fornitore diventa una
// modifica di questo file, non una migrazione di dati.
// ─────────────────────────────────────────────────────────────────────────────
import { NextResponse } from "next/server";

import { getStorage, isStorageConfigured } from "@/lib/storage";

export const runtime = "nodejs";

const TIPI: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ chiave: string[] }> },
) {
  if (!isStorageConfigured()) {
    return NextResponse.json({ error: "storage-non-configurato" }, { status: 503 });
  }
  const { chiave: parti } = await params;
  const chiave = (parti ?? []).join("/");

  // Nessuna risalita: `..` porterebbe fuori dal bucket.
  //
  // Il vincolo «solo uploads/» e' caduto il 29/7: le immagini gia' dentro ai
  // progetti — comprese le 30 riparate il 28/7 — stanno sotto altri prefissi, e
  // devono poter passare da qui, altrimenti restano su un dominio esterno e
  // continuano a "sporcare" il foglio (niente anteprime nei livelli, niente
  // lettura dei pixel). Il bucket contiene solo file nostri, gia' pubblici.
  if (!chiave || chiave.includes("..") || chiave.startsWith("/")) {
    return NextResponse.json({ error: "chiave-non-valida" }, { status: 400 });
  }

  const dati = await getStorage()
    .get(chiave)
    .catch(() => null);
  if (!dati) return NextResponse.json({ error: "non-trovato" }, { status: 404 });

  const estensione = chiave.split(".").pop()?.toLowerCase() ?? "";
  return new NextResponse(Buffer.from(dati), {
    headers: {
      "content-type": TIPI[estensione] ?? "application/octet-stream",
      // La chiave contiene già un identificativo irripetibile: il contenuto di
      // un indirizzo non cambia mai, quindi si può tenere per sempre.
      "cache-control": "public, max-age=31536000, immutable",
      // Utile a chi incorpora un disegno pubblico da un altro sito.
      "access-control-allow-origin": "*",
    },
  });
}
