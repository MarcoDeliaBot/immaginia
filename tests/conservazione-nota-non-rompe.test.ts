// ─────────────────────────────────────────────────────────────────────────────
// PRENDERE NOTA DI UN GUASTO NON PUÒ PRODURRE UN GUASTO (voce 131, 15/8).
//
// ── IL DIFETTO CHE QUESTO FILE INCHIODA ──
// In `ai.ts` la riga che registra un salvataggio non riuscito stava **fuori**
// dal `try`, con accanto un commento che spiegava perché era sicuro:
//
//     «Il modulo inghiotte gia' i propri errori, quindi aspettarla non
//      aggiunge nessun modo di far fallire una consegna riuscita.»
//
// È vero della funzione e falso del **modo in cui la si raggiunge**. La nota si
// prende con un `import()` dinamico, e quel modulo carica `@/db/drizzle`, che
// solleva **durante il caricamento** quando `DATABASE_URL` esiste ma è vuota.
// Un `import()` che non si carica torna una promessa rifiutata, e quel rifiuto
// risaliva da `tieni` fino alla rotta.
//
// Esito: con quella configurazione ogni generazione riuscita rispondeva 500.
// L'immagine c'era, il fornitore era già stato pagato, e andava persa — per non
// essere riusciti a prendere nota che non si era riusciti a conservarla. Cioè
// esattamente il difetto che la voce 131 esiste per chiudere, ricreato dalla
// riga scritta per segnalarlo.
//
// ── COME SI PROVA SENZA UN DATABASE ──
// In tre pezzi, e il primo è quello che rende gli altri due qualcosa di più di
// un esercizio: `risolviConnessione` è esportata e pura, quindi si può mostrare
// **davvero** che il caricamento di quel modulo solleva in quello stato,
// invece di supporlo.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { risolviConnessione } from "../src/db/drizzle";
import { conEsitoIntatto } from "../src/lib/conservazione-generata";

describe("il pericolo è reale, non ipotetico", () => {
  it("⚠️ CONTROLLO POSITIVO: con DATABASE_URL vuota il modulo solleva al caricamento", () => {
    // `db/drizzle.ts` esegue `neon(risolviConnessione(process.env.DATABASE_URL))`
    // al livello più esterno del file: se questa solleva, solleva l'`import()`.
    assert.throws(() => risolviConnessione(""), /vuota|VUOTA/);
    assert.throws(() => risolviConnessione("   "), /vuota|VUOTA/);
  });

  it("e nel caso normale non solleva: il controllo sa distinguere", () => {
    // Senza questo, il test qui sopra passerebbe anche se `risolviConnessione`
    // sollevasse sempre — e non proverebbe niente sul caso vuoto.
    assert.equal(
      risolviConnessione("postgresql://u:p@host/db"),
      "postgresql://u:p@host/db",
    );
    assert.ok(risolviConnessione(undefined).startsWith("postgresql://"));
  });
});

describe("una nota che fallisce non si porta via l'esito", () => {
  const FALLITA = { stato: "fallita", motivo: "spazio-pieno" } as const;

  it("⚠️ IL CASO VERO: la nota è un `import()` che non si carica", async () => {
    // È la forma esatta del codice in `ai.ts`: una promessa rifiutata perché il
    // modulo non si è potuto caricare. Prima della correzione questo rifiuto
    // usciva dalla funzione e la consegna moriva con lui.
    let chiamata = false;
    const esito = await conEsitoIntatto(FALLITA, () => {
      chiamata = true;
      return Promise.reject(new Error("Cannot find module '@/db/drizzle'"));
    });
    assert.ok(chiamata, "la nota si prova comunque: non è che si sia smesso di provarci");
    assert.deepEqual(esito, FALLITA);
  });

  it("e anche se solleva PRIMA di restituire una promessa", async () => {
    // Un `import()` di uno specificatore malformato solleva in modo sincrono:
    // un `try` messo solo intorno all'`await` non lo prenderebbe.
    const esito = await conEsitoIntatto(FALLITA, () => {
      throw new Error("solleva subito, senza promessa");
    });
    assert.deepEqual(esito, FALLITA);
  });

  it("⚠️ e la nota viene ASPETTATA, non lasciata per strada", async () => {
    // Su Vercel la funzione muore con la risposta: una nota presa dopo non è
    // una nota. Se non si aspettasse, qui `scritta` sarebbe ancora `false`.
    let scritta = false;
    await conEsitoIntatto(FALLITA, async () => {
      await new Promise((r) => setTimeout(r, 5));
      scritta = true;
    });
    assert.ok(scritta, "l'esito non deve tornare prima che la nota sia scritta");
  });

  it("quando la nota riesce, l'esito è comunque quello di partenza", async () => {
    assert.deepEqual(await conEsitoIntatto(FALLITA, async () => {}), FALLITA);
    // E vale per qualunque esito, non solo per un guasto: nella riprova si
    // annota anche il lieto fine, e nemmeno quello può cambiare la risposta.
    assert.equal(await conEsitoIntatto(200, async () => {}), 200);
    assert.equal(
      await conEsitoIntatto(200, () => Promise.reject(new Error("no"))),
      200,
    );
  });
});
