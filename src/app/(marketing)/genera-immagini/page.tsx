/* Pagina d'atterraggio a fondo scuro fisso: questo guscio resta scuro di giorno
 * e di notte, per scelta. I colori chiari qui dentro NON passano dai token
 * apposta: se prendessero il tema, di giorno diventerebbero scuri su scuro. */
import type { Metadata } from "next";
import { Briciole } from "@/components/briciole";
import Link from "next/link";

import { auth } from "@/auth";
import { Wordmark } from "@/components/brand/wordmark";

import { GeneraClient } from "./genera-client";
import { contenutoPubblicatoDiPagina } from "@/lib/server/contenuto-pagina";
import { BlocchiPagina, riscrittura } from "@/lib/page-content-react";

import "../immaginia-landing.css"; // i blocchi del pannello usano .page-block*

// ─────────────────────────────────────────────────────────────────────────────
// Pagina pubblica del generatore di immagini (26/7, punto 8 della coda).
//
// Involucro server: metadati e intestazione qui, lo strumento nel figlio
// client. È lo stesso schema di `/rimuovi-sfondo` — una pagina per strumento,
// raggiungibile da una ricerca, senza dover prima creare un progetto.
//
// `canonical` proprio: senza, la pagina dichiarerebbe la home come originale e
// resterebbe fuori dall'indice (errore già trovato nell'audit del 25/7).
//
// Il login lo legge il **server** e lo passa giù. Con `useSession` nel browser
// c'era un istante in cui la pagina invitava a registrarsi chi era già dentro:
// il dato ce l'ha chi risponde, e farlo indovinare di nuovo al client produce
// solo un lampeggio sbagliato.
// ─────────────────────────────────────────────────────────────────────────────

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  // 60 caratteri: oltre, Google tronca.
  title: "Generatore di immagini AI gratis · Immaginia",
  description:
    "Genera immagini con l'intelligenza artificiale gratis: descrivi quello che vuoi, scegli stile e proporzioni, scarica il risultato. Senza filigrana.",
  alternates: { canonical: "/genera-immagini" },
  openGraph: {
    title: "Generatore di immagini AI gratis · Immaginia",
    description:
      "Descrivi quello che vuoi, scegli stile e proporzioni, scarica l'immagine. Gratis e senza filigrana.",
    url: "/genera-immagini",
    images: ["/og.jpg"],
  },
};

export default async function GeneraImmaginiPage() {
  const session = await auth();
  // Voce 90 t2 (lettera 267): la pagina legge i blocchi pubblicati dal pannello.
  const contenuto = await contenutoPubblicatoDiPagina("genera-immagini");

  return (
    <main
      lang="it"
      data-testid="genera-immagini"
      className="min-h-screen bg-[#0f1115] text-[#f3f5f9]"
    >
      <div className="mx-auto max-w-5xl px-5 pt-8 sm:px-8 sm:pt-12">
        <header className="flex flex-wrap items-center justify-between gap-5 border-b border-white/10 pb-7">
          <Wordmark href="/" className="text-3xl text-primary-foreground" />
          <nav className="flex flex-wrap items-center gap-3 text-[15px] font-semibold">
            <Link
              href="/rimuovi-sfondo"
              className="rounded-full border border-white/15 px-5 py-2.5 transition hover:bg-su-scuro/10"
            >
              Rimuovi sfondo
            </Link>
            <Link
              href="/editor"
              className="rounded-full border border-white/15 px-5 py-2.5 transition hover:bg-su-scuro/10"
            >
              Editor
            </Link>
          </nav>
        </header>
        <Briciole percorso="/genera-immagini" className="mt-6 flex flex-wrap items-center gap-1.5 text-[14px] text-su-scuro-servizio" />

        <section className="py-12 sm:py-14">
          <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl">
            {riscrittura(contenuto, "hero", "heading") ?? "Generatore di immagini"}
          </h1>
          <p className="mt-4 max-w-2xl text-[18px] leading-8 text-su-scuro-testo">
            {riscrittura(contenuto, "hero", "body") ?? (
              <>
                Descrivi quello che hai in mente e ottieni un&apos;immagine.
                Gratis, senza filigrana, e con i limiti scritti in chiaro qui
                sotto invece che scoperti al terzo tentativo.
              </>
            )}
          </p>
        </section>

        <BlocchiPagina contenuto={contenuto} />
      </div>

      <GeneraClient isLoggedIn={Boolean(session?.user)} email={session?.user?.email ?? ""} />
    </main>
  );
}
