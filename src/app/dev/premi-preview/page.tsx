"use client";

// ─────────────────────────────────────────────────────────────────────────────
// ANTEPRIMA DELLA PAGINA PREMI (9/8) — rotta-arnese, come `/dev/bacheca-preview`.
//
// ── PERCHÉ SERVE ──
// `/premi` passa da `protectServer()`: senza una sessione VERA lato server
// rimanda al login, quindi nessuna prova in browser la raggiunge. E mentire
// sulla sessione con `page.route("**/api/auth/session**")` non funziona — il
// layout radice la risolve sul server e il client non la chiede mai a nessuno
// (misurato il 3/8: partono zero richieste). Qui il componente vero è montato
// da solo, e la prova può rispondere a `/api/premi` con quello che vuole.
//
// ── COSA C'È DA GUARDARE, E PERCHÉ VALE UNA ROTTA ──
// Fino al 9/8 il numero grande era il totale **maturato**: chi aveva incassato
// i suoi tre mesi in un buono continuava a leggere «3» per sempre. La prova
// chiede all'API un saldo già speso a metà e controlla che la pagina mostri
// **quello che resta**, non quello che è stato guadagnato. È una differenza di
// una parola nel codice e di una promessa rotta sullo schermo.
//
// In produzione non esiste: `notFound()`.
// ─────────────────────────────────────────────────────────────────────────────
import { notFound } from "next/navigation";

import { PremiClient } from "@/app/(dashboard)/premi/premi-client";

export default function PremiPreview() {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }

  return (
    <main className="min-h-[100dvh] bg-muted p-6">
      <div className="mx-auto max-w-screen-md">
        <PremiClient />
      </div>
    </main>
  );
}
