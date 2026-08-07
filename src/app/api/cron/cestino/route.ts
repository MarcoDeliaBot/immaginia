// ─────────────────────────────────────────────────────────────────────────────
// LA CORSA GIORNALIERA CHE SVUOTA IL CESTINO (voce 79, 8/8)
//
// Marco aveva chiesto «i prodotti che sono nel cestino vengano cancellati dopo
// 60 giorni e **automatizzi tutto** con questa regola». Senza questa rotta
// l'automatismo non c'e': la cancellazione partirebbe solo quando qualcuno
// preme il pulsante nel pannello, o quando un utente butta qualcosa nel
// cestino e ne innesca la pulizia dei propri. Un cestino che si svuota **se
// qualcuno passa di li'** non e' un cestino che si svuota dopo 60 giorni.
//
// ── SI CHIUDE A CHIAVE, E SE LA CHIAVE MANCA NON FA NIENTE ──
// Questa e' una rotta che DISTRUGGE dati, raggiungibile da Internet. Vercel
// chiama i lavori pianificati con `Authorization: Bearer $CRON_SECRET`, ma
// **solo se quella variabile esiste**: senza, la chiamata arriva nuda — e la
// stessa chiamata nuda puo' farla chiunque conosca l'indirizzo.
//
// Quindi la scelta e' **fallire chiusi**: niente `CRON_SECRET` configurato →
// la rotta rifiuta e lo dice, invece di lavorare senza protezione. Il costo di
// sbagliarsi nelle due direzioni non e' paragonabile: se rifiuta a torto, il
// cestino si svuota dal pannello e qualcuno se ne accorge; se accettasse a
// torto, un estraneo cancellerebbe i progetti degli altri con una `curl`.
//
// ⚠️ Il confronto e' a **tempo costante**: `a === b` su stringhe si ferma al
// primo carattere diverso, e la differenza di tempo si misura da fuori.
//
// ── QUELLO CHE QUESTA ROTTA NON PUO' FARE ──
// Non puo' cancellare niente prima del **6 ottobre 2026**, e non per una
// impostazione: la condizione di scadenza parte dal piu' tardi fra la data di
// cancellazione e il giorno dell'avviso (`cestino-scadenza.ts`). Fino ad
// allora questa corsa girera' ogni notte trovando zero — e lo registrera' lo
// stesso, perche' «non c'era niente» e «non ha girato» sono due fatti diversi.
// ─────────────────────────────────────────────────────────────────────────────
import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { potaCestino } from "@/lib/server/cestino-pota";

export const dynamic = "force-dynamic";
/** Cancellare venticinque progetti con i loro file non sta in dieci secondi. */
export const maxDuration = 60;

/** Confronto che non lascia misurare quanto ci ha messo a dire di no. */
const uguali = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  // ⚠️ `timingSafeEqual` **lancia** se le lunghezze differiscono, e lanciare
  // rivela proprio quello che si voleva nascondere. La lunghezza si confronta
  // prima, e da sola non dice granche'.
  return x.length === y.length && timingSafeEqual(x, y);
};

export const GET = async (richiesta: Request) => {
  const atteso = process.env.CRON_SECRET;
  if (!atteso) {
    // Fallire chiusi. E dire perche': un 401 muto qui verrebbe letto come «la
    // chiave e' sbagliata» invece che «la chiave non esiste».
    return NextResponse.json(
      {
        ok: false,
        errore:
          "CRON_SECRET non e' configurata: la corsa che cancella resta spenta finche' non c'e' una chiave.",
      },
      { status: 503 },
    );
  }

  const dato = richiesta.headers.get("authorization") ?? "";
  if (!uguali(dato, `Bearer ${atteso}`)) {
    return NextResponse.json({ ok: false, errore: "non autorizzato" }, { status: 401 });
  }

  const esito = await potaCestino("cron");
  return NextResponse.json(esito);
};
