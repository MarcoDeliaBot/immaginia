"use client";

// Rotta-arnese: `/account` passa da `protectServer()` e una prova in browser
// non la raggiunge senza una sessione VERA lato server. Qui si monta il
// componente VERO, non una copia — una finta pagina che somiglia a quella vera
// è il modo migliore per avere prove verdi su una schermata che non esiste.
// In produzione non esiste: `notFound()`.
import { notFound } from "next/navigation";

import { SpazioCard } from "@/app/(dashboard)/account/spazio-card";

export default function SpazioPreview() {
  if (process.env.NODE_ENV !== "development" && process.env.NEXT_PUBLIC_E2E !== "true") {
    notFound();
  }
  return (
    <main className="min-h-[100dvh] bg-muted p-6">
      <div className="mx-auto max-w-xl">
        <SpazioCard />
      </div>
    </main>
  );
}
