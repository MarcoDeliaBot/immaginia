"use client";

// ─────────────────────────────────────────────────────────────────────────────
// SOLO SVILUPPO E PROVE: la pagina dei traguardi senza la sessione (1/8).
//
// ── PERCHÉ SERVE ──
// `/traguardi` sta dietro `protectServer()`. La prima versione della prova in
// browser puntava lì, e senza sessione la pagina rimandava a `/sign-in`: la
// prova era **verde senza aver guardato niente**. È la trappola scritta in
// CLAUDE.md — *una verifica che passa per il motivo sbagliato è peggio di una
// che manca* — e stavo per consegnarla.
//
// Qui il componente vero gira senza sessione, con l'API mockata dalla prova.
// La protezione resta verificata a parte, sulla rotta vera: sono due cose
// diverse e vanno provate tutte e due.
//
// In produzione risponde 404, come tutte le `/dev/*`.
// ─────────────────────────────────────────────────────────────────────────────
import { notFound } from "next/navigation";

import { TraguardiClient } from "@/app/(dashboard)/traguardi/traguardi-client";

export default function TraguardiPreviewPage() {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }

  return (
    <div className="mx-auto flex w-full max-w-screen-md flex-col px-4 py-6">
      <TraguardiClient />
    </div>
  );
}
