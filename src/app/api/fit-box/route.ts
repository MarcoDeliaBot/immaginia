// ─────────────────────────────────────────────────────────────────────────────
// ADATTA IL RIQUADRO, FATTO SUL SERVER (29/7).
//
// ── PERCHÉ NON SI PUÒ FARE NEL BROWSER ──
// Stringere il riquadro vuol dire guardare quali pixel sono trasparenti. Nel
// browser, leggere i pixel di un'immagine arrivata da un altro dominio è
// vietato: disegnarla su una tela la "sporca", e ogni lettura fallisce. Non è
// un difetto nostro ed è la stessa regola che nascondeva le anteprime dei
// livelli — solo che lì l'immagine si poteva mostrare senza leggerla, qui no.
//
// Sul server quella regola non esiste: il file si scarica e si guarda. Il
// risultato torna come immagine NOSTRA, quindi da quel momento il livello è
// same-origin e ogni altro strumento (anteprime comprese) funziona su di lui.
//
// ── LE DUE COSE CHE PROTEGGONO QUESTA ROTTA ──
// · Sessione obbligatoria: senza, sarebbe uno scaricatore di file altrui a
//   spese nostre.
// · Solo host già consentiti al proxy immagini: un indirizzo arbitrario
//   permetterebbe di far bussare il nostro server dove vuole chi lo chiede
//   (SSRF). La lista è la stessa che protegge il proxy dal 27/7.
// ─────────────────────────────────────────────────────────────────────────────

import { NextResponse } from "next/server";
import sharp from "sharp";

import { auth } from "@/auth";
import { PROXY_ALLOWED_HOSTS } from "@/features/images/providers";
import { getStorage, isStorageConfigured } from "@/lib/storage";
import { scriviConTetto, sha256Di } from "@/lib/server/storage-guard";
import { chiaveFitBox } from "@/features/storage/prenotazione-logica";
import { spazioDelPiano } from "@/features/storage/quota";
import { pianoPerLeQuote } from "@/lib/server/abbonamento";
import { prenotaLettura } from "@/lib/server/storage-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Sotto questa opacità un pixel è "vuoto": lascia vivere ombre e riflessi. */
const SOGLIA = 10;
const PESO_MASSIMO = 20 * 1024 * 1024;

/**
 * Gli host che servono immagini NOSTRE.
 *
 * ── PERCHÉ NON BASTAVA LA LISTA DEL PROXY (29/7) ──
 * Quella lista contiene le CDN di foto libere — Pexels, Unsplash, Pixabay — ed
 * è nata per impedire che il nostro server vada a bussare a un indirizzo
 * qualsiasi. Giusta per il suo scopo, cieca per questo: le immagini dei
 * progetti stanno sul NOSTRO spazio (o, quelle vecchie, sul servizio di
 * caricamento che usavamo prima), e nessuno dei due era nell'elenco. Risultato:
 * il server rifiutava proprio i file dei nostri utenti, e Marco leggeva
 * «controlla la connessione» mentre la connessione non c'entrava niente.
 *
 * Qui si aprono solo i domini da cui arrivano cose nostre: restano fuori tutti
 * gli altri, quindi la protezione contro le richieste pilotate resta intera.
 */
const hostNostro = (host: string): boolean => {
  if (/^pub-[a-z0-9]+\.r2\.dev$/i.test(host)) return true;
  if (host === "utfs.io" || host.endsWith(".utfs.io")) return true;
  if (host.endsWith(".ufs.sh")) return true;
  try {
    const pubblico = process.env.STORAGE_PUBLIC_URL;
    if (pubblico && new URL(pubblico).hostname === host) return true;
  } catch {
    /* variabile assente o malformata: si resta col resto dell'elenco */
  }
  return false;
};

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "non-autenticato" }, { status: 401 });
  }
  if (!isStorageConfigured()) {
    return NextResponse.json({ error: "storage-non-configurato" }, { status: 503 });
  }

  const corpo = (await request.json().catch(() => null)) as { url?: string } | null;
  const indirizzo = corpo?.url;
  if (!indirizzo) return NextResponse.json({ error: "url-mancante" }, { status: 400 });

  let assoluto: URL;
  try {
    assoluto = new URL(indirizzo, process.env.NEXTAUTH_URL ?? "http://localhost:3000");
  } catch {
    return NextResponse.json({ error: "url-non-valido" }, { status: 400 });
  }

  // Un indirizzo nostro si legge dallo spazio; uno esterno si scarica, ma solo
  // se il suo host è già fra quelli consentiti al proxy.
  let originale: Buffer | null = null;
  if (assoluto.pathname.startsWith("/api/files/")) {
    const chiave = decodeURIComponent(assoluto.pathname.replace("/api/files/", ""));
    // ⚠️ Anche questa lettura si conta (8/8): la trovata dalla scansione
    // automatica delle letture. Se il tetto Class B e' pieno non si legge —
    // l'immagine originale resta irraggiungibile e la richiesta fallisce,
    // che e' il comportamento gia' previsto quando l'oggetto non c'e'.
    const dati = await prenotaLettura("utente")
      .then(() => getStorage().get(chiave))
      .catch(() => null);
    originale = dati ? Buffer.from(dati) : null;
  } else if (hostNostro(assoluto.hostname) || PROXY_ALLOWED_HOSTS.has(assoluto.hostname)) {
    const risposta = await fetch(assoluto.toString(), { redirect: "error" }).catch(() => null);
    if (risposta?.ok) {
      const bytes = await risposta.arrayBuffer();
      if (bytes.byteLength <= PESO_MASSIMO) originale = Buffer.from(bytes);
    }
  } else {
    return NextResponse.json({ error: "host-non-consentito" }, { status: 403 });
  }

  if (!originale) return NextResponse.json({ error: "non-scaricabile" }, { status: 502 });

  try {
    const immagine = sharp(originale);
    const prima = await immagine.metadata();
    // `trim` toglie il bordo uniforme: con `background` trasparente e una
    // soglia bassa, toglie il vuoto e lascia ombre e riflessi.
    const ritagliata = await sharp(originale)
      .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: SOGLIA })
      .png()
      .toBuffer({ resolveWithObject: true });

    const dopo = ritagliata.info;
    const dx = -(dopo.trimOffsetLeft ?? 0);
    const dy = -(dopo.trimOffsetTop ?? 0);
    if (!prima.width || !prima.height) {
      return NextResponse.json({ error: "non-leggibile" }, { status: 422 });
    }
    if (dopo.width >= prima.width && dopo.height >= prima.height) {
      return NextResponse.json({ ok: false, motivo: "niente-da-stringere" });
    }

    // ⚠️ Passa dal tetto come tutte le altre porte (8/8). Prima scriveva
    // direttamente, senza quota e senza registrazione, e con una chiave che
    // conteneva un timestamp: nessuna sovrascrittura, quindi crescita
    // illimitata.
    //
    // ⚠️ E DAL 9/8 LA CHIAVE VIENE DAL CONTENUTO, non piu' da un identificativo
    // a caso. Il commento che stava qui diceva «il contenuto ritagliato e'
    // sempre diverso, quindi un hash non deduplicherebbe niente»: **era
    // falso**. Il ritaglio e' deterministico — stessa immagine, stessa cornice,
    // stessi byte — e in tutto questo percorso non c'era nessuna sorgente di
    // casualita' a parte l'UUID stesso. Quindi due clic sullo stesso ritaglio
    // producevano DUE oggetti da mezzo megabyte, dentro la quota di quella
    // persona, per sempre.
    //
    // Adesso il secondo clic trova la riga gia' confermata e `scriviConTetto`
    // salta il PUT: zero byte e zero operazioni.
    const dati = Buffer.from(ritagliata.data);
    const chiave = chiaveFitBox(session.user.id, sha256Di(dati));
    await scriviConTetto({
      chiave,
      userId: session.user.id,
      dati,
      contentType: "image/png",
      quotaUtente: spazioDelPiano(
        await pianoPerLeQuote(session.user.id, session.user.email),
      ),
    });

    return NextResponse.json({
      ok: true,
      url: `/api/files/${chiave}`,
      dx,
      dy,
      guadagno: Math.round(
        100 - ((dopo.width * dopo.height) / (prima.width * prima.height)) * 100,
      ),
    });
  } catch (errore) {
    console.error("[fit-box] ritaglio fallito", errore);
    return NextResponse.json({ error: "ritaglio-fallito" }, { status: 500 });
  }
}
