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
import { scriviConTetto, sha256Di, StorageBloccato } from "@/lib/server/storage-guard";
import { chiaveCaricamento } from "@/features/storage/prenotazione-logica";
import { pianoPerLeQuote } from "@/lib/server/abbonamento";
import { getStorage, isStorageConfigured } from "@/lib/storage";
import { MAX_UPLOAD_MB, MAX_VIDEO_MB } from "@/lib/upload-limits";
import { tipoImmagineDaiByte } from "@/features/collaborazione/ospite";
import { ingressoOspite } from "@/lib/server/link-ospite";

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
  // Il video sulla tela (voce 159): mp4 e webm, non di piu'. La lista sta in
  // un punto solo (upload-limits, condiviso col browser) e qui se ne legge la
  // copia grezza: la rotta non deve importare il modulo per chiedersi cosa
  // accetta — la stessa lista decide l'attributo accept della barra.
  "video/mp4": "mp4",
  "video/webm": "webm",
};

export async function POST(request: Request) {
  // ── L'OSPITE CARICA NELLO SPAZIO DEL PROPRIETARIO (voce 248, tranche 2) ──
  // Decisione di Marco, che abroga l'A5 del disegno: i file dell'ospite vanno
  // nello spazio di chi ha condiviso, consumano la SUA quota, hanno il tetto
  // per file, e muoiono col progetto. Il gettone viaggia in `?token=` e si
  // rivalida QUI, con la stessa decisione delle altre porte (`ingressoOspite`).
  const gettone = new URL(request.url).searchParams.get("token");
  let chi: { id: string; email: string | null; ospite: boolean };
  if (gettone) {
    const ingresso = await ingressoOspite(gettone);
    if (!ingresso.ok) return NextResponse.json({ error: ingresso.errore }, { status: ingresso.stato });
    chi = { id: ingresso.link.userId, email: null, ospite: true };
  } else {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "non-autenticato" }, { status: 401 });
    }
    chi = { id: session.user.id, email: session.user.email ?? null, ospite: false };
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

  // ── L'OSPITE: SOLO IMMAGINI, E LO DICONO I BYTE ──
  // Lista bianca (png, jpeg, webp, gif) verificata sul contenuto reale: mai
  // dall'estensione del nome ne' dal Content-Type, che li sceglie chi carica.
  let tipo = file.type;
  let datiOspite: Buffer | null = null;
  if (chi.ospite) {
    datiOspite = Buffer.from(await file.arrayBuffer());
    const vero = tipoImmagineDaiByte(datiOspite);
    if (!vero) return NextResponse.json({ error: "tipo-non-ammesso", tipo: file.type }, { status: 415 });
    tipo = vero;
  }
  const estensione = TIPI[tipo];
  if (!estensione) {
    return NextResponse.json({ error: "tipo-non-ammesso", tipo: file.type }, { status: 415 });
  }
  // Il tetto segue il tipo: la foto e il video hanno limiti diversi, e
  // dirlo con lo stesso numero avrebbe voluto dire o fermare i filmati
  // normali o alzare il tetto anche alle foto.
  const tettoMb = tipo.startsWith("video/") ? MAX_VIDEO_MB : MAX_UPLOAD_MB;
  if (file.size > tettoMb * 1024 * 1024) {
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
  // ⚠️ DALL'8/8 IL LIMITE NON STA PIU' QUI. Sta in `scriviConTetto`, che e'
  // l'unica porta che scrive su R2: prenota globale e utente, prenota la
  // Class A, marca l'invio, e decide cosa fare se il PUT non risponde.
  // Il controllo qui davanti serviva a una porta sola su sette.
  const quota = spazioDelPiano(
    await pianoPerLeQuote(chi.id, chi.email),
  );

  try {
    const dati = datiOspite ?? Buffer.from(await file.arrayBuffer());
    // ⚠️ CHIAVE IMMUTABILE, derivata dal contenuto: due salvataggi dello stesso
    // file non producono due oggetti, e un PUT tardivo non puo' toccare un
    // oggetto gia' confermato. Il `userId` nel prefisso tiene la deduplica
    // dentro un utente: senza, due persone con la stessa foto si
    // contenderebbero la proprieta' della chiave.
    const chiave = chiaveCaricamento(chi.id, sha256Di(dati), estensione);
    const esito = await scriviConTetto({
      chiave,
      userId: chi.id,
      dati,
      contentType: tipo,
      quotaUtente: quota,
    });
    // SI TORNA UN INDIRIZZO NOSTRO, non quello del bucket (29/7): l'editor
    // carica con `crossOrigin: "anonymous"` e l'indirizzo scritto dentro i
    // progetti resta nostro.
    return NextResponse.json({ url: `/api/files/${esito.chiave}`, key: esito.chiave });
  } catch (errore) {
    if (errore instanceof StorageBloccato) {
      // ── ⚠️ SI MANDANO ANCHE I NUMERI, E LA CAUSA (10/8) ────────────────────
      // Prima uscivano solo `error` e `messaggio`, e il client componeva
      // «usi ${dati?.usato ?? 0} su ${dati?.totale ?? 0}» — cioe' **«usi 1 kB
      // su 1 kB»**, perche' il formattatore arrotonda lo zero per eccesso. Chi
      // lo leggeva pensava a un guasto, non a un limite.
      return NextResponse.json(
        {
          error: errore.motivo === "utente" ? "spazio-esaurito" : "storage-bloccato",
          motivo: errore.motivo,
          messaggio: errore.message,
          usato: errore.usato,
          totale: errore.quota,
        },
        { status: 507 },
      );
    }
    console.error("[upload] scrittura fallita", errore);
    return NextResponse.json({ error: "scrittura-fallita" }, { status: 502 });
  }
}
