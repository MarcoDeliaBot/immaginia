"use client";

import { notFound } from "next/navigation";

import { CritiqueSection } from "@/features/social/critique-section";

// ─────────────────────────────────────────────────────────────────────────────
// LA SEZIONE DELLE CRITICHE, GUARDABILE SENZA UN DISEGNO VERO (9/8)
//
// ── PERCHÉ ESISTE ──
// Le dodici stringhe di `critique.*` sono uscite da `en.ts` — il dizionario che
// OGNI pagina scarica — per pagare il peso della barra dell'editor legata
// all'account. Un gruppo estratto va registrato da chi lo mostra, e se qualcuno
// dimentica quella riga il risultato non è un errore: è il **nome grezzo della
// chiave** al posto del testo, davanti a chi legge.
//
// ⚠️ `smoke-i18n-estratti.mjs` apre una superficie per ogni gruppo e verifica
// che non compaia nessuna chiave grezza. La superficie vera è `/d/<id>`, che
// però vuole un disegno pubblicato: senza, la sezione non si monta e il
// controllo passerebbe **perché non c'è niente da leggere** — è la trappola già
// scritta accanto al gruppo `collab`. Qui la sezione si monta sempre.
//
// Rende solo in sviluppo o con `NEXT_PUBLIC_E2E`; in produzione risponde 404.
// ─────────────────────────────────────────────────────────────────────────────
export default function CriticaPreview() {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }
  return (
    <main className="mx-auto max-w-3xl p-8" data-testid="critica-preview">
      {/* Non proprietario e non collegato: è lo stato che mostra più testo —
          il modulo per scrivere, l'elenco vuoto e l'invito ad accedere. */}
      <CritiqueSection designId="anteprima" isOwner={false} isLoggedIn={false} />
    </main>
  );
}
