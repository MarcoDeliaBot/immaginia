"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IL LAYOUT CONDIVISO DELLA DASHBOARD, AUTENTICATO E PROVABILE (4/8).
//
// ── CHE COSA È DAVVERO, DETTO SENZA GONFIARLO ──
// Anteprima autenticata del **layout condiviso** attraverso undici varianti.
// Solo il contenuto esplicitamente montato è reale; le altre varianti
// verificano sessione, testata, barra laterale e area del contenuto.
//
// ⚠️ La prima versione di questo commento diceva «tutte le schermate,
// provabili» e «si monta il componente vero della schermata chiesta»: falso
// per dieci varianti su undici. Una descrizione gonfiata di uno strumento di
// verifica è un difetto suo: fa credere coperto ciò che non lo è, e chi
// riprende il lavoro smette di cercare la prova che manca.
//
// ── PERCHÉ UNA ROTTA SOLA CON UN PARAMETRO ──
// Undici pagine di anteprima sarebbero undici copie da tenere allineate, cioè
// il difetto dei due cataloghi di icone moltiplicato per undici.
//
// ⚠️ NIENTE INTERFACCE RIDISEGNATE. Se una schermata comparisse qui con del
// markup scritto apposta, la prova guarderebbe una copia e resterebbe verde
// mentre la pagina vera è rotta: è la «verifica che passa per il motivo
// sbagliato», e in questo file sarebbe sistematica.
//
// ── NON RAGGIUNGIBILE IN PRODUZIONE ──
// Fuori da `development` e `NEXT_PUBLIC_E2E` fa `notFound()`. I dati sono
// inventati: nessun progetto vero, nessuna email vera.
// ─────────────────────────────────────────────────────────────────────────────
import { SessionProvider } from "next-auth/react";
import { notFound, useParams } from "next/navigation";

import DashboardLayout from "@/app/(dashboard)/layout";
import { ResumeCard } from "@/app/(dashboard)/cockpit/resume-card";

const SESSIONE = {
  user: {
    id: "utente-di-prova",
    name: "Persona Di Prova",
    email: "prova@example.invalid",
    image: null,
  },
  expires: "2099-01-01T00:00:00.000Z",
};

/** Nome lungo APPOSTA: con uno corto il ritaglio non si vedrebbe mai. */
const PROGETTO = {
  id: "progetto-di-prova",
  name: "B&B Firenze — post 1080×1080 FINALE definitivo rivisto",
  width: 1080,
  height: 1080,
  thumbnailUrl: null as string | null,
  updatedAt: new Date("2026-08-03T21:20:00Z").toISOString(),
};

/**
 * Le undici varianti richiamabili.
 *
 * ⚠️ **Una sola monta contenuto reale** (`home`, con `ResumeCard`). Le altre
 * dieci provano l'involucro: sessione, testata, barra laterale, area del
 * contenuto. Va detto invece di far finta — i loro componenti pretendono dati
 * che arrivano dal server (elenchi, conteggi, permessi) e inventarli qui
 * vorrebbe dire provare un caso che non succede. L'involucro, però, è
 * esattamente ciò che dava problemi su telefono: è la parte che serviva.
 */
const SCHERMATE = ["home", "progetti", "template", "ai-studio", "brand-kit",
  "pubblica", "comunita", "account", "bacheca", "analytics", "attivita"] as const;

export default function SchermataPreview() {
  const params = useParams<{ schermata: string }>();
  const nome = String(params?.schermata ?? "");

  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }
  if (!SCHERMATE.includes(nome as (typeof SCHERMATE)[number])) notFound();

  return (
    <SessionProvider session={SESSIONE as never}>
      <DashboardLayout>
        {/* ⚠️ I DUE MARCATORI CHE RENDONO VALIDA UNA PROVA.
            `dashboard-autenticata` dice che non siamo finiti sul login;
            `schermata-<nome>` dice CHE COSA è stato caricato. Senza il secondo,
            una prova su «Analytics» resterebbe verde guardando la Home — ed è
            l'errore che ho fatto per tre giri. */}
        <div data-testid="dashboard-autenticata" data-schermata={nome}>
          <h1 data-testid={`schermata-${nome}`} className="text-[22px] font-bold text-foreground">
            {nome}
          </h1>
          {nome === "home" && (
            <div className="mt-4">
              <ResumeCard
                project={PROGETTO as never}
                onDuplicate={() => {}}
                onPublish={() => {}}
                duplicating={false}
              />
            </div>
          )}
          {/* Contenuto lungo: serve a misurare la densità e a far comparire i
              difetti che si vedono solo scorrendo. */}
          <div className="mt-4 space-y-3">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="rounded-xl border border-border p-4">
                <p className="truncate text-[15px] font-semibold text-foreground">
                  Elemento di prova con un nome molto lungo che deve troncarsi
                  invece di uscire dal bordo dello schermo — {i + 1}
                </p>
                <p className="mt-1 text-min text-muted-foreground">
                  Riga secondaria, per misurare spaziature e densità.
                </p>
              </div>
            ))}
          </div>
        </div>
      </DashboardLayout>
    </SessionProvider>
  );
}
