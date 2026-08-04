// ─────────────────────────────────────────────────────────────────────────────
// L'ANTEPRIMA SOCIAL DI UN ARTICOLO (4/8, voce 24).
//
// ── PERCHÉ UNA ROTTA E NON LA FOTO GREZZA ──
// La tentazione era mettere `images: [a.copertina.src]` nei metadati e finirla
// lì. Non regge, per una ragione misurabile: **le anteprime social hanno una
// misura**, 1200×630. La copertina arriva dal pannello e può essere quadrata,
// verticale, o 4000 pixel di lato. Puntando la foto grezza si ottiene, a
// seconda della piattaforma, un ritaglio deciso da altri — di solito al centro,
// cioè proprio dove di solito non c'è il soggetto — oppure niente affatto,
// perché sopra una certa dimensione l'anteprima viene scartata in silenzio.
//
// Qui la misura è **garantita**: l'immagine si compone sul server a 1200×630 e
// la copertina la riempie con `cover`. Quello che si vede è deciso da noi.
//
// ── ⚠️ DUE DIFETTI TROVATI DALLA PROVA IN BROWSER, NON DAL TIPO ──
// La prima versione di questo file compilava, passava `tsc` e il lint, e in
// browser rispondeva **niente**: `curl` tornava stato 000, zero byte. Le cause
// erano due, e nessuna delle due si vedeva leggendo il codice.
//
// **(1) Satori vuole un URL ASSOLUTO.** `<img src="/og.png">` in una
// `ImageResponse` fallisce con «Image source must be an absolute URL»: il
// browser sa risolvere un percorso relativo perché conosce la pagina che lo
// contiene, qui invece si disegna fuori da qualunque pagina. Un percorso
// interno — che la sanificazione accetta, ed è giusto che accetti — va quindi
// riportato all'origine pubblica prima di arrivare qui.
//
// **(2) L'errore non era catturabile dove lo aspettavo.** `new ImageResponse()`
// non disegna niente: prepara uno stream, e il disegno avviene mentre la
// risposta viene consumata — cioè **dopo** che il `try` è finito. Il `catch`
// non vedeva nulla e la connessione moriva a metà, che per un crawler è peggio
// di un errore: non è un'immagine brutta, è un link che non risponde. Quindi i
// byte si materializzano **dentro** il try con `arrayBuffer()`: da lì in poi un
// fallimento è un fallimento normale, e il fallback funziona davvero.
//
// ── E SE LA COPERTINA NON C'È, O NON SI CARICA ──
// Non un errore: l'immagine generica del sito. Un 404 su questa rotta farebbe
// apparire il link come rotto — la stessa lezione già scritta in
// `attestato/[token]/og-image`, dove un token manomesso dà un'immagine che
// spiega, non un errore.
//
// ── ZERO SORPRESE SUGLI INDIRIZZI ──
// `articoloPubblico` passa da `sanificaArticolo`, quindi `copertina.src` è già
// stato ristretto agli host dei nostri caricamenti: qui non arriva un indirizzo
// arbitrario da scaricare. È una proprietà del dato, non di questo file.
// ─────────────────────────────────────────────────────────────────────────────
import { ImageResponse } from "next/og";

import { CANONICAL_ORIGIN } from "@/lib/deep-links";
import { articoloPubblico } from "@/lib/server/blog-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** La misura che le piattaforme si aspettano. Non è una preferenza. */
const LARGHEZZA = 1200;
const ALTEZZA = 630;

/** L'immagine generica del sito, come indirizzo assoluto. */
const GENERICA = `${CANONICAL_ORIGIN}/og.png`;

const generica = () => Response.redirect(GENERICA, 302);

/**
 * L'indirizzo con cui Satori può scaricare l'immagine.
 *
 * Un percorso interno diventa assoluto sull'origine **pubblica**, non su quella
 * della richiesta: in locale `localhost:3100` non servirebbe un'immagine che
 * esiste solo in produzione, e in produzione dietro proxy l'host della
 * richiesta può non essere quello vero.
 */
const assoluto = (src: string) =>
  src.startsWith("/") ? `${CANONICAL_ORIGIN}${src}` : src;

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const a = await articoloPubblico(slug);
    if (!a?.copertina) return generica();

    const immagine = new ImageResponse(
      (
        // ⚠️ Sfondo e non un `<img>`: Satori disegna `backgroundImage` esattamente
        // come un'immagine, e un `<img>` qui costava una disabilitazione ESLint —
        // il cui tetto è bloccante. Stesso risultato, un debito in meno.
        <div
          style={{
            display: "flex",
            width: "100%",
            height: "100%",
            backgroundColor: "#0f1115",
            backgroundImage: `url(${assoluto(a.copertina.src)})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
      ),
      { width: LARGHEZZA, height: ALTEZZA },
    );

    // ⚠️ Qui, non dopo: vedi il punto (2) in testa al file.
    const byte = await immagine.arrayBuffer();
    return new Response(byte, {
      headers: {
        "content-type": "image/png",
        // Un'anteprima social viene richiesta una volta per condivisione, e
        // ricontrollata a ogni ricondivisione: senza cache si ridisegna ogni
        // volta un'immagine che non cambia mai.
        "cache-control": "public, max-age=3600, s-maxage=86400",
      },
    });
  } catch {
    // Una copertina che non si scarica non deve rompere la condivisione.
    return generica();
  }
}
