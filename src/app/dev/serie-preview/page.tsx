"use client";

// SOLO SVILUPPO / E2E: il pannello della generazione in serie senza sessione
// vera (stessa ragione di `/dev/account-preview`, voce 32). In produzione
// risponde 404.
//
// La chiusura specchia il chiamante vero (projects-view): `onClose` e
// `onFatto` smontano il pannello — prima la pagina lo teneva aperto per
// sempre e la prova del pannello non poteva vedere il batch finire.
import { useState } from "react";
import { notFound } from "next/navigation";

import { SeriePannello } from "@/features/serie/serie-pannello";

export default function SeriePreviewPage() {
  const [aperto, setAperto] = useState(true);
  if (process.env.NODE_ENV !== "development" && process.env.NEXT_PUBLIC_E2E !== "true") {
    notFound();
  }

  return (
    <div className="min-h-screen bg-muted p-10">
      {aperto ? (
        <SeriePannello
          projectId="e2e-reale"
          nome="Progetto di prova"
          onClose={() => setAperto(false)}
          onFatto={() => setAperto(false)}
        />
      ) : (
        <button
          type="button"
          data-testid="serie-riapri"
          onClick={() => setAperto(true)}
          className="rounded-xl border px-4 py-2 text-sm font-medium hover:bg-background"
        >
          Riapri il pannello
        </button>
      )}
    </div>
  );
}
