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
// ── E LA CONSEGUENZA CHE NON ERA SCRITTA (29/7, rel. 54) ──
// Servire dal nostro dominio vuol dire che **un file caricato da un utente e'
// una pagina di www.immaginia.com**. Con `image/svg+xml` fra i tipi accettati,
// chiunque avesse un account poteva pubblicare una finta pagina di accesso al
// nostro indirizzo: un SVG e' XML, puo' contenere `<script>` e `<foreignObject>`,
// e la CSP globale ha `script-src 'self' 'unsafe-inline'` — quello script viene
// dalla nostra origine, quindi e' autorizzato.
// Le intestazioni che neutralizzano la cosa stanno in `lib/server/file-headers.ts`,
// col perche' scritto per esteso.
import { NextResponse } from "next/server";

import { serveFile } from "@/lib/server/file-headers";
import { prenotaLettura, StorageBloccato } from "@/lib/server/storage-guard";
import { getStorage, isStorageConfigured } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(
  request: Request,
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

  // ── VOCE 135 (lettera 227): L'ARCHIVIO NON RISPONDE ──
  // Un'immagine rimossa dalla raccolta resta nel bucket, ma il suo
  // COLLEGAMENTO deve sparire per il cliente: «non trovato» con lo STESSO
  // corpo dell'oggetto assente — il collegamento sparisce senza confessare
  // l'archivio (D4). Solo per le chiavi `generate/`: le altre non pagano una
  // lettura in più. Tabella o colonna assente (migrazione non ancora passata)
  // → si passa come oggi: il dubbio non costa a chi guarda.
  if (chiave.startsWith("generate/")) {
    try {
      const { db } = await import("@/db/drizzle");
      const { sql } = await import("drizzle-orm");
      const r = await db.execute(
        sql`SELECT "rimossaIl" FROM "immagine_generata" WHERE "chiave" = ${chiave} LIMIT 1`,
      );
      const riga = (r as { rows?: Array<Record<string, unknown>> }).rows?.[0];
      if (riga && (riga["rimossaIl"] ?? null) !== null) {
        return NextResponse.json({ error: "non-trovato" }, { status: 404 });
      }
    } catch {
      // migrazione non passata o database giù: si comporta come ieri
    }
  }

  // ⚠️ IL TETTO SULLE LETTURE (Class B), 8/8. Ogni `GetObject` verso R2 e'
  // un'operazione fatturata: senza un tetto, «zero addebiti» non e'
  // dimostrabile nel caso peggiore. La riserva operativa resta al raccoglitore.
  //
  // ⚠️ E IL TETTO VALE SOLO PERCHE' UNA CHIAMATA E' UNA RICHIESTA (9/8).
  // Fino a stasera il client S3 riprovava da solo fino a **tre** volte — il
  // valore predefinito dell'SDK — mentre qui si contava **uno**: il tetto
  // dichiarava un limite e ne lasciava passare il triplo. Adesso il client ha
  // `maxAttempts: 1` (`lib/storage/s3-provider.ts`), quindi il numero contato
  // qui e' il numero che arriva in fattura. Se un giorno qualcuno rialza quel
  // valore, questo commento diventa falso e il tetto con lui.
  //
  // ⚠️ CHE COSA VEDE L'UTENTE quando il tetto e' raggiunto, e va detto perche'
  // e' la conseguenza necessaria della scelta «nessun addebito»: i file **non
  // presenti in cache** diventano temporaneamente non disponibili. Si risponde
  // 503 con `retry-after`, non 404: «torna piu' tardi» e' vero, «non esiste»
  // sarebbe una bugia che fa cancellare un progetto sano.
  // ⚠️ E I DUE MOTIVI SI DICONO SEPARATI (10/8). Un `catch` cieco rispondeva
  // «il tetto di lettura e' stato raggiunto» anche quando il tetto non
  // c'entrava niente: bastava che **Postgres non rispondesse**, perche' contare
  // una lettura significa scriverla. Chi fosse andato a cercare il guasto
  // avrebbe guardato il budget mentre il problema era il database — e le due
  // cose vogliono anche attese diverse: un tetto pieno dura fino al 16, un
  // singhiozzo di Neon dura secondi.
  try {
    await prenotaLettura("utente");
  } catch (errore) {
    const muto =
      errore instanceof StorageBloccato && errore.motivo === "contatore-irraggiungibile";
    if (muto) console.error("[files] contatore letture irraggiungibile:", errore.message);
    return NextResponse.json(
      muto
        ? { error: "contatore-irraggiungibile",
            messaggio: "Non riesco a contare le letture in questo momento: riprova fra pochi secondi." }
        : { error: "letture-sospese",
            messaggio: "Le immagini tornano disponibili a breve: il tetto di lettura e' stato raggiunto." },
      { status: 503, headers: { "retry-after": muto ? "5" : "600" } },
    );
  }

  const dati = await getStorage()
    .get(chiave)
    .catch(() => null);
  if (!dati) return NextResponse.json({ error: "non-trovato" }, { status: 404 });

  // Il video sulla tela (voce 159) si serve a FETTE: un <video> che cerca un
  // punto del filmato chiede un intervallo, e senza il 206 il seek salta e
  // Safari non parte (difetto del 18/8: «la forma esce, il video no»).
  const { stato, corpo, intestazioni } = serveFile(
    Buffer.from(dati),
    chiave,
    request.headers.get("range"),
  );
  return new NextResponse(Buffer.from(corpo), { status: stato, headers: intestazioni });
}
