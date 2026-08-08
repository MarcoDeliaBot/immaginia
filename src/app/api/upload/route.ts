// ─────────────────────────────────────────────────────────────────────────────
// CARICARE UNA FOTO SUL NOSTRO SPAZIO (29/7 — Marco: «non ha funzionato il
// caricamento, l'immagine era di 476 KB»).
//
// ── PERCHÉ NON PASSIAMO PIÙ DA UPLOADTHING ──
// 476 KB contro un limite di 16 MB: non era la misura. Falliva il servizio
// esterno, e da fuori non è nemmeno diagnosticabile — risponde uguale a una
// chiave scaduta, a una quota finita e a una richiesta non autorizzata.
//
// Nel frattempo abbiamo già uno spazio nostro, configurato e funzionante: è
// quello da cui arrivano TUTTE le immagini del sito (`/api/storage-status`
// risponde `configured: true`). Tenere il caricamento su un servizio terzo
// mentre la consegna passa dal nostro significa avere due punti di rottura per
// una cosa sola, e uno dei due non lo governiamo.
//
// ── COSA CONTROLLA, E PERCHÉ IN QUEST'ORDINE ──
// 1. sessione: chi carica deve avere un account. Senza, un endpoint di
//    caricamento pubblico è spazio gratis per chiunque;
// 2. tipo: solo immagini vere, dedotte dal contenuto dichiarato;
// 3. misura: prima di leggere il file in memoria, non dopo — leggere 200 MB
//    per poi rifiutarli è il modo di far cadere il server invece del file.
// ─────────────────────────────────────────────────────────────────────────────
import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { ciSta, spazioDelPiano } from "@/features/storage/quota";
import { registraFile, spazioUsato } from "@/lib/server/spazio";
import { pianoPerLeQuote } from "@/lib/server/abbonamento";
import { getStorage, isStorageConfigured } from "@/lib/storage";
import { MAX_UPLOAD_MB } from "@/lib/upload-limits";

export const runtime = "nodejs";
// Il caricamento non si può mettere in cache: ogni chiamata è un file diverso.
export const dynamic = "force-dynamic";

// ── NIENTE SVG, E NON E' UNA FUNZIONE TOLTA (29/7, rel. 54) ──
// Un SVG non e' un'immagine come le altre: e' un documento XML che puo'
// contenere `<script>` e `<foreignObject>` con dentro HTML. Dal 29/7 i file si
// servono dal NOSTRO dominio, quindi accettarlo qui significava permettere a
// chiunque avesse un account di pubblicare una pagina eseguibile su
// www.immaginia.com — cioe' esattamente cio' che Google Safe Browsing chiama
// «pagina ingannevole».
//
// Non si perde niente: l'editor importa gli SVG **leggendoli sul computer**
// (`navbar.tsx` → `input.accept = ".svg"` → `loadSVGFromString`), e non passa
// mai da questo endpoint. Verificato prima di toglierlo, non dopo.
//
// I file gia' nel bucket non li tocca questa riga: quelli sono neutralizzati
// dalla CSP per-risposta in `lib/server/file-headers.ts`.
const TIPI: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "non-autenticato" }, { status: 401 });
  }
  if (!isStorageConfigured()) {
    // Messaggio esplicito: se manca una variabile d'ambiente lo deve leggere
    // chi può metterla, non l'utente che si vede un errore generico.
    return NextResponse.json({ error: "storage-non-configurato" }, { status: 503 });
  }

  const modulo = await request.formData().catch(() => null);
  const file = modulo?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "file-mancante" }, { status: 400 });
  }

  const estensione = TIPI[file.type];
  if (!estensione) {
    return NextResponse.json({ error: "tipo-non-ammesso", tipo: file.type }, { status: 415 });
  }
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
    return NextResponse.json(
      { error: "troppo-grande", mb: Math.round(file.size / 1024 / 1024) },
      { status: 413 },
    );
  }

  // Il nome dell'utente NON finisce nella chiave: i file sono pubblici, e un
  // indirizzo che contiene «preventivo-mario-rossi.jpg» racconta a chiunque
  // cose che il proprietario non ha scelto di raccontare.
  // -- LO SPAZIO SI CONTROLLA PRIMA DI SCRIVERE (v33, 31/7) --
  // Fino a oggi non c'era nessun limite: un account gratuito poteva caricare
  // all'infinito, e con la pubblicita' accesa sarebbero stati gigabyte pagati
  // da noi senza che nessuno se ne accorgesse fino alla fattura.
  //
  // Il controllo sta QUI e non nel browser: il browser lo fa per gentilezza,
  // per dirlo prima di far aspettare, ma un controllo che vive solo nel
  // browser non e' un limite -- e' un suggerimento.
  const usato = await spazioUsato(session.user.id);
  // ⚠️ IL PIANO, non un sì/no: con un booleano l'Ultra riceveva 5 GB mentre la
  // pagina gliene prometteva 100 (voce 84, misurata l'8/8).
  // ⚠️ E il piano che vale QUI è `pianoPerLeQuote`, non `pianoDi`: il secondo
  // risponde «ultra» a chiunque finché la beta è aperta, e darebbe 100 GB a
  // ogni iscritto. Un modello regalato è marketing, cento gigabyte regalati
  // sono una bolletta — e questa riga è l'unico posto dove la differenza si
  // paga per davvero.
  const totale = spazioDelPiano(
    await pianoPerLeQuote(session.user.id, session.user.email),
  );
  if (!ciSta(usato, totale, file.size)) {
    // Si dice QUANTO: «spazio esaurito» senza numeri non fa capire se serve
    // cancellare una foto o cinquanta.
    return NextResponse.json(
      { error: "spazio-esaurito", usato, totale, serve: file.size },
      { status: 507 },
    );
  }

  const chiave = `uploads/${session.user.id}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${estensione}`;

  try {
    const dati = new Uint8Array(await file.arrayBuffer());
    await getStorage().put(chiave, dati, { contentType: file.type });
    // Si registra DOPO la scrittura riuscita: contare un file che non c'e'
    // toglierebbe spazio a qualcuno per niente.
    await registraFile(session.user.id, chiave, file.size);
    // SI TORNA UN INDIRIZZO NOSTRO, non quello del bucket (29/7): l'editor
    // carica con `crossOrigin: "anonymous"` e un dominio esterno senza
    // intestazione CORS fa fallire l'immagine IN SILENZIO — niente sul foglio,
    // niente nei livelli, nessun errore. Dalla stessa origine il problema non
    // esiste, e l'indirizzo scritto dentro i progetti resta nostro: cambiare
    // fornitore domani sara' una modifica di codice, non una migrazione di
    // tutti i disegni (gia' pagata il 28/7).
    return NextResponse.json({ url: `/api/files/${chiave}`, key: chiave });
  } catch (errore) {
    // Il dettaglio resta nei log del server: all'utente non serve, e a un
    // eventuale curioso non va dato.
    console.error("[upload] scrittura fallita", errore);
    return NextResponse.json({ error: "scrittura-fallita" }, { status: 502 });
  }
}
