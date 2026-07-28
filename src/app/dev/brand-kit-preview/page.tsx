"use client";

// SOLO SVILUPPO / E2E: la pagina del Brand Kit senza `protectServer()`, così le
// prove del browser possono guardarla senza una sessione vera. Le richieste a
// `/api/brand` si intercettano con `page.route`, come nelle altre suite.
// In produzione risponde 404.
//
// Esiste per la lezione del 28/7 (punto 1f): la sezione template non era
// montata in nessuna anteprima, quindi non l'ha guardata nessuno per giorni e
// dentro c'era un guasto che faceva sparire l'intera riga. Una superficie nuova
// nasce con il posto in cui la si guarda.
import { notFound } from "next/navigation";

import { BrandKitClient } from "@/app/(dashboard)/brand-kit/brand-kit-client";
import { DashboardHeader } from "@/app/(dashboard)/dashboard-header";
import { DashboardSearchProvider } from "@/app/(dashboard)/dashboard-search";
import { Sidebar } from "@/app/(dashboard)/sidebar";

export default function BrandKitPreview() {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }

  // Stessa struttura del layout vero — testata a tutta larghezza, barra sotto:
  // se l'anteprima diverge dal layout, si finisce per verificare una pagina che
  // in produzione non esiste (sbagliato una volta, il 27/7).
  return (
    <DashboardSearchProvider>
      <div className="flex min-h-[100dvh] flex-col overflow-x-clip bg-muted">
        <DashboardHeader />
        <div className="flex min-h-0 flex-1">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col lg:pl-[var(--sidebar-w,196px)]">
            <main className="min-w-0 flex-1 overflow-x-clip bg-white px-3 pb-12 pt-4 sm:px-5 lg:rounded-tl-2xl lg:px-7 lg:pt-6">
              <BrandKitClient />
            </main>
          </div>
        </div>
      </div>
    </DashboardSearchProvider>
  );
}
