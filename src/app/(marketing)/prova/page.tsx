import type { Metadata } from "next";

import { EventoPagina } from "@/features/marketing/evento-pagina";
import { EVENTI } from "@/features/marketing/pixel";
import Link from "next/link";

import { CANVA_PRO_MESE, PREZZO_MESE, euro, scontoSuCanva } from "@/features/prezzi/prezzi";
import { contenutoPubblicatoDiPagina } from "@/lib/server/contenuto-pagina";
import {
  BlocchiPagina,
  riscrittura,
} from "@/lib/page-content-react";

// ─────────────────────────────────────────────────────────────────────────────
// LA PAGINA DOVE ATTERRANO GLI ANNUNCI (30/7 — punto 2).
//
// ── PERCHÉ NON SI MANDANO GLI ANNUNCI SULLA HOME ──
// La home deve dire tutto a chiunque: chi arriva da un annuncio ha visto **una**
// frase e cerca quella. Su una pagina piena di sezioni la ritrova al terzo
// scorrimento, o non la ritrova, e se ne va. Con 5-10 € al giorno ogni clic si
// paga: mandarli su una pagina che parla d'altro è spendere per far scappare
// qualcuno.
//
// ── UN MESSAGGIO SOLO, E UNA COSA SOLA DA FARE ──
// Niente barra di navigazione, niente sezioni, niente scelte. **Una promessa e
// un pulsante.** Ogni altra cosa cliccabile è un modo di non iscriversi, e su
// una pagina pagata quello è l'unico esito che conta.
//
// ── PERCHÉ È MISURABILE ──
// Questa pagina esiste per rispondere a «quale annuncio funziona?». È statica e
// non legge il database: chi arriva da una campagna arriva a ondate, e una
// lettura per visitatore è esattamente il modo in cui il 26/7 è finita la quota.
// ─────────────────────────────────────────────────────────────────────────────
export const metadata: Metadata = {
  title: "L'editor grafico che non ti fa pagare per togliere uno sfondo",
  // ⚠️ LA PERCENTUALE DEVE PARLARE DELLA STESSA UNITÀ DEL PREZZO ACCANTO (9/8).
  // Diceva «costa 7,90 € al mese, il 28% meno di Canva»: quel 28 nasce dalla
  // coppia ANNUALE 79/110, e appiccicato a un prezzo mensile era un confronto
  // fra due unità diverse dentro la stessa frase. Mese contro mese fa 34% —
  // più alto, e vero.
  description: `Immaginia è gratis: editor completo, template, font, rimozione sfondo e Brand Kit. Il Pro costa ${euro(PREZZO_MESE)} € al mese, il ${scontoSuCanva(PREZZO_MESE, CANVA_PRO_MESE)}% meno di Canva.`,
  alternates: { canonical: "https://www.immaginia.com/prova" },
  // Una landing pubblicitaria non deve competere nei risultati di ricerca con
  // la home e con /prezzi: sono la stessa offerta detta in tre modi, e Google
  // sceglierebbe lui quale mostrare. Qui si dichiara che questa è per gli
  // annunci, non per l'indice.
  robots: { index: false, follow: true },
};

export default async function ProvaPage() {
  const contenuto = await contenutoPubblicatoDiPagina("prova");
  return (
    <main
      className="mx-auto flex min-h-[100dvh] max-w-3xl flex-col justify-center px-5 py-16"
      data-testid="pagina-prova"
    >
      <EventoPagina evento={EVENTI.prezzi} />
      <p className="text-[15px] font-semibold uppercase tracking-wide text-marchio-testo">
        Gratis, senza carta di credito
      </p>

      {/* UNA PROMESSA. È la frase dell'annuncio, ripetuta identica: chi arriva
          deve riconoscere subito di essere nel posto giusto. */}
      <h1 className="mt-3 text-[42px] font-bold leading-[1.1] tracking-tight text-foreground sm:text-[52px]">
        {riscrittura(contenuto, "hero", "heading") ??
          "Togliere lo sfondo a una foto non dovrebbe costare un abbonamento."}
      </h1>

      <p className="mt-5 max-w-2xl text-[19px] leading-8 text-muted-foreground">
        {riscrittura(contenuto, "hero", "body") ?? (
          <>
            Su Immaginia lo fai gratis. Come ridimensionare un disegno, tenere il
            tuo Brand Kit e generare immagini con l&apos;AI — le funzioni per cui
            altrove si paga.
          </>
        )}
      </p>

      {/* UNA COSA SOLA DA FARE. */}
      <div className="mt-9">
        <Link
          href="/sign-up"
          data-testid="prova-cta"
          className="inline-block rounded-2xl bg-violet-600 px-8 py-4 text-[18px] font-bold text-primary-foreground shadow-lg transition hover:brightness-110"
        >
          Comincia gratis
        </Link>
        <p className="mt-3 text-nota text-muted-foreground">
          Nessuna carta, nessuna prova a tempo. Se poi ti serve il Pro costa{" "}
          {euro(PREZZO_MESE)} € al mese — contro i {CANVA_PRO_MESE} € al mese di
          Canva Pro.
        </p>
      </div>

      <ul className="mt-12 grid gap-3 sm:grid-cols-2">
        {[
          "Rimuovi lo sfondo in un clic",
          "Centinaia di template pronti",
          "Genera immagini con l'AI",
          "Esporta senza filigrana",
        ].map((r) => (
          <li key={r} className="flex gap-2 text-base leading-7 text-foreground">
            <span aria-hidden="true" className="mt-0.5 text-emerald-600">
              ✓
            </span>
            {r}
          </li>
        ))}
      </ul>
      <BlocchiPagina contenuto={contenuto} />
    </main>
  );
}
