import { notFound } from "next/navigation";

import { AcquistaClient } from "@/app/acquista/acquista-client";

// ─────────────────────────────────────────────────────────────────────────────
// LA SCHERMATA D'ORDINE, GUARDABILE ADESSO (8/8)
//
// ── PERCHÉ SERVE ──
// `/acquista` oggi mostra sempre «i piani non sono ancora attivi»: i prezzi su
// Stripe non esistono e `PIANI_A_PAGAMENTO_ATTIVI` è spento. Giusto così — ma
// vuol dire che il modulo vero, con le due caselle e il pulsante, **non lo
// vede nessuna prova**. E su una schermata che decide se un contratto è
// vincolante, «compila e speriamo» non è un metodo.
//
// Qui il modulo si monta nello stato «pronto», con dei valori finti, e le prove
// del browser possono verificare quello che conta: che le caselle nascano
// **non spuntate**, che il pulsante sia spento finché la prima non si spunta, e
// che le quattro informazioni dell'art. 51 comma 2 stiano davvero sopra il
// pulsante invece che dentro un pannello da aprire.
//
// ⚠️ Non è una scorciatoia: è il pattern che questo progetto usa già per le
// superfici che dipendono da uno stato che in prova non c'è. Rende **solo** in
// sviluppo e con `NEXT_PUBLIC_E2E`; in produzione risponde 404, quindi non
// esiste un indirizzo pubblico che mostri un ordine finto.
// ─────────────────────────────────────────────────────────────────────────────
export default function AcquistaPreview() {
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_E2E !== "true") {
    notFound();
  }
  return (
    <AcquistaClient stato="pronto" piano="pro" periodicita="annuale" importo="79" />
  );
}
