// ─────────────────────────────────────────────────────────────────────────────
// L'ANTEPRIMA DELLA BOZZA DELLA HOMEPAGE (voce 44, 13/8)
//
// La stessa homepage che vedrebbe un visitatore, ma resa con la **bozza**
// invece che con ciò che è pubblicato. Serve a guardare una modifica prima di
// darla al mondo — che è la ragione per cui esistono le bozze.
//
// ⚠️ **PERCHÉ NON È `/?anteprima=1` SULLA PAGINA PUBBLICA.** Era la strada più
// corta e sarebbe stata sbagliata per due motivi indipendenti, e basta uno dei
// due:
//  1. **il permesso**: un parametro nella stringa di richiesta lo scrive
//     chiunque. Servirebbe un controllo dentro la pagina pubblica, cioè un
//     ramo «se sei admin mostra altro» proprio sulla pagina più vista del
//     sito — il posto dove un difetto costa di più;
//  2. **la cache**: la home pubblica è indicizzata e messa in cache per
//     indirizzo. Un testo non ancora approvato servito una volta sola sotto un
//     indirizzo con un parametro può restare in una cache intermedia e
//     comparire a un estraneo. Una bozza è per definizione una cosa che non
//     deve uscire.
//
// Qui invece la porta è un'altra: sta sotto `/admin`, che `robots.ts` vieta ai
// motori dal primo giorno, il controllo è **sul server** e non sulla grafica —
// vedi [[protezione-nella-grafica]] — e la pagina è dichiarata `noindex` e
// dinamica, quindi non finisce in nessuna cache.
// ─────────────────────────────────────────────────────────────────────────────

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { auth } from "@/auth";
import { ruoloDiUtente } from "@/lib/server/ruolo-utente";
import { isLandingLocale } from "@/lib/landing-locales";

import { LocalizedLandingPage } from "../../../(marketing)/localized-landing";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Anteprima bozza homepage · Immaginia",
  robots: { index: false, follow: false, nocache: true },
};

export default async function AnteprimaHomepage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLandingLocale(locale)) notFound();

  // ⚠️ **Il controllo è qui, prima di rendere qualsiasi cosa.** Non basta la
  // chiave in `localStorage` che apre la console: quella è un meccanismo del
  // browser, e questa pagina rende contenuti sul server. Chi non è superuser
  // riceve un 404 — non un «non autorizzato», che confermerebbe che l'indirizzo
  // esiste.
  const sessione = await auth();
  const id = sessione?.user?.id;
  if (!id) notFound();
  if ((await ruoloDiUtente(id)) !== "superuser") notFound();

  return (
    <>
      {/* La striscia serve a non confondere l'anteprima con il sito vero: si
          guarda una homepage identica a quella pubblica, ed è esattamente il
          momento in cui è facile credere di essere altrove. */}
      <div
        data-testid="anteprima-bozza-striscia"
        style={{
          position: "sticky",
          top: 0,
          zIndex: 9999,
          background: "#7C3AED",
          color: "#fff",
          padding: "10px 16px",
          fontSize: 15,
          fontWeight: 600,
          textAlign: "center",
        }}
      >
        Anteprima della bozza — questa pagina non è pubblica. Lingua: {locale}
      </div>
      <LocalizedLandingPage locale={locale} anteprima />
    </>
  );
}
