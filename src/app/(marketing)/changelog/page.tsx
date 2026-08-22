/* Pagina d'atterraggio a fondo scuro fisso: questo guscio resta scuro di giorno
 * e di notte, per scelta. I colori chiari qui dentro NON passano dai token
 * apposta: se prendessero il tema, di giorno diventerebbero scuri su scuro. */
import type { Metadata } from "next";
import { Briciole } from "@/components/briciole";
import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";
import {
  KIND_LABELS,
  RELEASES,
  countChanges,
  latestNumbered,
  releaseKey,
  type ChangeKind,
} from "@/lib/changelog";
import { contenutoPubblicatoDiPagina } from "@/lib/server/contenuto-pagina";
import {
  BlocchiPagina,
  riscrittura,
} from "@/lib/page-content-react";

// ─────────────────────────────────────────────────────────────────────────────
// CHANGELOG PUBBLICO (26/7) — «dove trovo la changelog?» (Marco).
//
// Non c'era: le release erano scritte in ROADMAP.md e CONTINUA.md, cioè in due
// documenti di lavoro che nessun utente aprirà mai. Questa pagina è per chi usa
// Immaginia: che cosa è cambiato, in italiano, senza nomi di file.
//
// L'elenco sta in `lib/changelog.ts` così è leggibile anche dai controlli di
// coerenza, senza duplicarlo.
// ─────────────────────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  title: "Novità e versioni · Immaginia",
  description:
    "Tutto quello che è cambiato in Immaginia, versione per versione: funzioni nuove, miglioramenti e correzioni.",
  alternates: { canonical: "/changelog" },
  openGraph: {
    title: "Novità e versioni · Immaginia",
    description: "Che cosa è cambiato in Immaginia, versione per versione.",
    url: "/changelog",
    // Next non eredita le immagini del layout radice quando la pagina
    // definisce il proprio openGraph (audit SEO 25/7).
    images: ["/og.png"],
  },
};

const KIND_STYLE: Record<ChangeKind, string> = {
  nuovo: "border-emerald-700 bg-emerald-950 text-emerald-300",
  migliorato: "border-violet-700 bg-violet-950 text-violet-200",
  corretto: "border-amber-700 bg-amber-950 text-amber-200",
};

const formatDate = (iso: string): string => {
  const [year, month, day] = iso.split("-").map(Number);
  const mesi = [
    "gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno",
    "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre",
  ];
  return `${day} ${mesi[month - 1]} ${year}`;
};

export default async function ChangelogPage() {
  const contenuto = await contenutoPubblicatoDiPagina("changelog");
  // ⚠️ L'ultima **numerata**, non l'ultima in assoluto (4/8, voce 34): da qui
  // esce `data-latest-version`, che il controllo di coerenza confronta con la
  // versione di ROADMAP.md. Una consegna senza numero in cima non deve
  // cancellare quel dato — e la data che si mostra accanto resta la sua.
  const latest = latestNumbered();

  return (
    <main
      lang="it"
      data-testid="public-changelog"
      data-latest-version={latest.version}
      className="min-h-screen bg-[#0f1115] text-[#f3f5f9]"
    >
      <div className="mx-auto max-w-4xl px-5 py-8 sm:px-8 sm:py-12">
        <header className="flex flex-wrap items-center justify-between gap-5 border-b border-white/10 pb-7">
          <Wordmark href="/" className="text-3xl text-primary-foreground" />
          <nav className="flex flex-wrap items-center gap-3 text-[15px] font-semibold">
            <Link
              href="/roadmap"
              className="rounded-full border border-white/15 px-5 py-2.5 transition hover:bg-primary-foreground/10"
            >
              Roadmap
            </Link>
            <Link
              href="/sign-up"
              className="rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2.5 text-primary-foreground transition hover:brightness-110"
            >
              Prova la beta
            </Link>
          </nav>
        </header>
        <Briciole percorso="/changelog" className="mt-6 flex flex-wrap items-center gap-1.5 text-[14px] text-su-palcoscenico" />

        <section className="py-12 sm:py-16">
          <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl">
            {riscrittura(contenuto, "hero", "heading") ?? "Novità e versioni"}
          </h1>
          <p className="mt-4 max-w-2xl text-[18px] leading-8 text-su-palcoscenico">
            {riscrittura(contenuto, "hero", "body") ?? (
              <>
                Tutto quello che è cambiato, versione per versione. Scritto per
                chi usa Immaginia: le note tecniche restano nel repository.
              </>
            )}
          </p>
          <p className="mt-3 text-[15px] text-su-palcoscenico">
            <span data-testid="changelog-count">{countChanges()}</span> voci ·
            ultima versione{" "}
            <span className="font-semibold text-violet-300">{latest.version}</span>{" "}
            del {formatDate(latest.date)}
          </p>
        </section>

        <div className="flex flex-col gap-10 pb-20">
          {RELEASES.map((release) => (
            <section
              key={releaseKey(release)}
              data-testid={`release-${releaseKey(release)}`}
              className="rounded-2xl border border-white/10 bg-primary-foreground/[0.03] p-6 sm:p-8"
            >
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                {/* ⚠️ Una consegna senza numero si presenta per quello che è
                    (4/8, voce 34). L'alternativa era inventarle un numero:
                    sarebbe stata una versione che non esiste in nessun altro
                    posto — né in ROADMAP.md né su /roadmap — cioè un dato falso
                    messo lì per far tornare un'impaginazione. */}
                <h2 className="text-2xl font-bold text-primary-foreground">
                  {release.version ?? "Consegna"}
                </h2>
                <time
                  dateTime={release.date}
                  className="text-[15px] text-su-palcoscenico"
                >
                  {formatDate(release.date)}
                </time>
              </div>
              <p className="mt-1 text-[17px] font-semibold text-violet-200">
                {release.title}
              </p>

              <ul className="mt-5 flex flex-col gap-3">
                {release.changes.map((change, index) => (
                  <li key={index} className="flex flex-wrap items-start gap-3">
                    <span
                      className={`shrink-0 rounded-full border px-3 py-1 text-[13px] font-bold ${KIND_STYLE[change.kind]}`}
                    >
                      {KIND_LABELS[change.kind]}
                    </span>
                    <span className="min-w-[240px] flex-1 text-[16px] leading-7 text-su-palcoscenico">
                      {change.text}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <footer className="border-t border-white/10 py-8 text-[15px] text-su-palcoscenico">
          Le versioni precedenti alla beta pubblica non sono elencate qui.{" "}
          <Link href="/roadmap" className="font-semibold text-violet-300 underline">
            La roadmap
          </Link>{" "}
          racconta invece che cosa arriverà.
        </footer>
      </div>
      <BlocchiPagina contenuto={contenuto} />
    </main>
  );
}
