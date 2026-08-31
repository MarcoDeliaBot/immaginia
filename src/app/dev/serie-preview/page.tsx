"use client";

// SOLO SVILUPPO / E2E: il pannello della generazione in serie senza sessione
// vera (stessa ragione di `/dev/account-preview`, voce 32). In produzione
// risponde 404.
import { notFound } from "next/navigation";

import { SeriePannello } from "@/features/serie/serie-pannello";

if (process.env.NODE_ENV === "production") notFound();

export default function SeriePreviewPage() {
  return (
    <div className="min-h-screen bg-muted p-10">
      <SeriePannello projectId="e2e-reale" nome="Progetto di prova" onClose={() => {}} />
    </div>
  );
}
