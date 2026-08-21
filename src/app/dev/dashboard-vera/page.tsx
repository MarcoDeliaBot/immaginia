"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LA DASHBOARD AUTENTICATA, PROVABILE (4/8 — chiesta da Marco).
//
// ── PERCHÉ SENZA DI QUESTA NON SI VERIFICA NIENTE ──
// Tre giri di correzioni mobile sono stati misurati su `/account` e su
// `/dev/dashboard-preview`. Il primo è **una pagina sola**; il secondo **non
// eredita il layout `(dashboard)`**, quindi non ha né testata né barra: le due
// superfici che davano problemi. Tutto il resto — `/board`, `/brand-kit`,
// `/analytics`, `/attivita` — senza sessione **reindirizza al login**, e una
// misura fatta su una pagina di login dice zero difetti perché non c'è niente
// da misurare. È esattamente il motivo per cui il banner dei cookie coperto
// dalla barra è arrivato a Marco invece che a un gate.
//
// ── PERCHÉ UN `SessionProvider` ANNIDATO, E NON `page.route` ──
// `CLAUDE.md` lo scrive dal 3/8, misurato: intercettare `**/api/auth/session**`
// **non fa niente**. Il layout radice fa `await auth()` sul server e passa la
// sessione già risolta al provider, quindi il client non la chiede mai a
// nessuno — contando le richieste ne partono **zero**. L'unico modo che
// funziona è mettere una sessione finta in un provider annidato, qui dentro.
//
// ── ⚠️ NON È RAGGIUNGIBILE IN PRODUZIONE ──
// Fuori da `development` e da `NEXT_PUBLIC_E2E` questa pagina fa `notFound()`,
// come tutte le rotte-arnese `/dev/*`. E i dati sono **inventati**: nessun
// progetto vero, nessuna email vera, nessun identificativo che esista.
// ─────────────────────────────────────────────────────────────────────────────
import { SessionProvider } from "next-auth/react";
import { notFound } from "next/navigation";

import DashboardLayout from "@/app/(dashboard)/layout";
import { ResumeCard } from "@/app/(dashboard)/cockpit/resume-card";

/** Una sessione finta. Nessun dato vero: vedi la testa del file. */
const SESSIONE = {
  user: {
    id: "utente-di-prova",
    name: "Persona Di Prova",
    email: "prova@example.invalid",
    image: null,
  },
  expires: "2099-01-01T00:00:00.000Z",
};

/**
 * Un progetto con un nome **lungo apposta**.
 *
 * ⚠️ Il difetto che Marco ha fotografato era proprio questo: «B&B Firenze —
 * post 1080×1080 FINA…» usciva dal bordo. Un nome corto non avrebbe mai fatto
 * comparire il difetto, e la prova sarebbe passata su un caso che non succede.
 */
const PROGETTO = {
  id: "progetto-di-prova",
  name: "B&B Firenze — post 1080×1080 FINALE definitivo rivisto",
  width: 1080,
  height: 1080,
  thumbnailUrl: null as string | null,
  updatedAt: new Date("2026-08-03T21:20:00Z").toISOString(),
};

export default function DashboardVeraPreview() {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }

  return (
    <SessionProvider session={SESSIONE as never}>
      <DashboardLayout>
        {/* Il marcatore che le prove pretendono: se una pagina reindirizza al
            login questo non c'è, e l'asserzione fallisce invece di dichiarare
            «nessun difetto» su una schermata vuota. */}
        <div data-testid="dashboard-autenticata">
          <h1 className="text-[22px] font-bold text-foreground">
            Buonasera, Persona.
          </h1>
          <div className="mt-4">
            <ResumeCard
              project={PROGETTO as never}
              onDuplicate={() => {}}
              onPublish={() => {}}
              duplicating={false}
            />
          </div>
        </div>
      </DashboardLayout>
    </SessionProvider>
  );
}
