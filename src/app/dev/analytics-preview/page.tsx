"use client";

// SOLO SVILUPPO / E2E: la pagina dei numeri senza `protectServer()`, così le
// prove del browser possono guardarla senza sessione. Le richieste a
// `/api/analytics/mine` si intercettano con `page.route`.
// In produzione risponde 404.
//
// Esiste per la lezione del punto 1f: la sezione template non era montata in
// nessuna anteprima, quindi non l'ha guardata nessuno per giorni e dentro
// c'era un guasto che faceva sparire l'intera riga.
import { notFound } from "next/navigation";
import { SessionProvider } from "next-auth/react";

import { AnalyticsClient } from "@/app/(dashboard)/analytics/analytics-client";
import { DashboardHeader } from "@/app/(dashboard)/dashboard-header";
import { DashboardSearchProvider } from "@/app/(dashboard)/dashboard-search";
import { Sidebar } from "@/app/(dashboard)/sidebar";

export default function AnalyticsPreview() {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }

  // Stessa struttura del layout vero: se l'anteprima diverge, si finisce per
  // verificare una pagina che in produzione non esiste (sbagliato il 27/7).
  //
  // ── ⚠️ E UNA SESSIONE FINTA, PERCHE' SENZA NON SI PUO' PROVARE (3/8) ──────
  // `UserButton` — e quindi tutto il menu dell'avatar — rende `null` senza
  // sessione, quindi su questa anteprima non si disegnava affatto.
  //
  // La strada ovvia era simulare `/api/auth/session` da Playwright, ed e' cio'
  // che fanno una quarantina di suite. **Non funziona, ed e' stato misurato**:
  // contando le richieste con `page.on("request")` ne partono ZERO. Il motivo
  // e' nel layout radice — `const session = await auth()` e
  // `<SessionProvider session={session}>`: quando la sessione arriva gia'
  // risolta dal server, il client non la chiede piu' a nessuno. Intercettare
  // una richiesta che non parte e' un finto aggancio: non fallisce, non fa
  // niente.
  //
  // Il posto giusto e' qui. Un `SessionProvider` annidato vince sul suo
  // sottoalbero, questa rotta risponde 404 in produzione, e la sessione finta
  // resta confinata all'anteprima invece di vivere dentro le prove.
  return (
    <SessionProvider
      session={{
        user: { name: "Anteprima", email: "anteprima@immaginia.test" },
        expires: "2099-01-01T00:00:00.000Z",
      }}
    >
    <DashboardSearchProvider>
      <div className="flex min-h-[100dvh] flex-col overflow-x-clip bg-muted">
        <DashboardHeader />
        <div className="flex min-h-0 flex-1">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col lg:pl-[var(--sidebar-w,196px)]">
            <main className="min-w-0 flex-1 overflow-x-clip bg-white px-3 pb-12 pt-4 sm:px-5 lg:rounded-tl-2xl lg:px-7 lg:pt-6">
              <AnalyticsClient />
            </main>
          </div>
        </div>
      </div>
    </DashboardSearchProvider>
    </SessionProvider>
  );
}
