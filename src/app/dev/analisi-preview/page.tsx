"use client";

// SOLO SVILUPPO / E2E: l'analisi delle condivisioni senza sessione vera, così
// le prove del browser possono verificarla (stessa ragione di
// `/dev/account-preview`, voce 32). In produzione risponde 404.
import { notFound } from "next/navigation";

import { AnalisiCondivisioniClient } from "@/app/(dashboard)/analisi-condivisioni/analisi-client";

export default function AnalisiPreviewPage() {
  if (process.env.NODE_ENV !== "development" && process.env.NEXT_PUBLIC_E2E !== "true") {
    notFound();
  }
  return <AnalisiCondivisioniClient />;
}
