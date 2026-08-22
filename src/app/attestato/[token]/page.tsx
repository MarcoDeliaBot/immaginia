/* Pagina d'atterraggio a fondo scuro fisso: questo guscio resta scuro di giorno
 * e di notte, per scelta. I colori chiari qui dentro NON passano dai token
 * apposta: se prendessero il tema, di giorno diventerebbero scuri su scuro. */

import type { Metadata } from "next";
import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";
import { verifyQuestCertificate } from "@/lib/quest-certificate";
import { descriviAttestato } from "@/lib/quest-certificate-labels";

// ─────────────────────────────────────────────────────────────────────────────
// ATTESTATO PUBBLICO (Quest V2 — blocco 5, 24/7).
//
// Pagina di **verifica**, non di vanto: chi riceve il link vede subito se
// l'attestato è autentico o no. Non serve login, non tocca il database, non
// espone mai l'email — solo l'@handle pubblico, che è già l'indirizzo del
// profilo. Un token manomesso non produce un errore tecnico: produce una
// pagina che dice chiaramente "non è valido".
// ─────────────────────────────────────────────────────────────────────────────
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const certificate = verifyQuestCertificate(decodeURIComponent(token));
  const title = certificate
    ? `Attestato di @${certificate.handle} · Immaginia`
    : "Attestato non valido · Immaginia";
  const description = certificate
    ? `${descriviAttestato(certificate.kind, certificate.subject)} — verificato da Immaginia.`
    : "Questo attestato non è verificabile.";
  // ── L'IMMAGINE DELL'ANTEPRIMA (30/7) ──
  // Un attestato si manda: su LinkedIn, in chat, in una storia. Senza immagine
  // il link di un traguardo ha lo stesso aspetto di un link qualunque, e non lo
  // apre nessuno. L'indirizzo è RELATIVO di proposito: Next lo risolve col
  // `metadataBase` del layout, quindi funziona uguale in locale, in anteprima e
  // in produzione — un dominio scritto a mano qui sarebbe sbagliato in due casi
  // su tre.
  const immagine = `/attestato/${encodeURIComponent(token)}/og-image`;
  return {
    title,
    description,
    // `index: false` resta: la pagina non va nei motori. L'anteprima social è
    // un'altra cosa — la costruisce chi riceve il link, non il crawler di
    // ricerca — e per questo servono `openGraph` e `twitter` espliciti.
    robots: { index: false },
    openGraph: {
      title,
      description,
      type: "article",
      images: [{ url: immagine, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [immagine] },
  };
}

export default async function CertificatePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const certificate = verifyQuestCertificate(decodeURIComponent(token));

  return (
    <main
      data-testid="quest-certificate"
      data-valid={certificate ? "true" : "false"}
      className="min-h-screen bg-[#0f1115] px-5 py-12 text-[#f3f5f9]"
    >
      <div className="mx-auto max-w-2xl">
        <Wordmark href="/" className="text-3xl text-primary-foreground" />

        {certificate ? (
          <section className="mt-10 rounded-3xl border border-emerald-800 bg-emerald-950/30 p-8">
            <p className="text-[14px] font-black uppercase tracking-[0.16em] text-emerald-300">
              Attestato verificato
            </p>
            <h1 className="mt-3 text-3xl font-black leading-tight sm:text-5xl">
              {descriviAttestato(certificate.kind, certificate.subject)}
            </h1>
            <p className="mt-5 text-lg leading-8 text-su-palcoscenico">
              Rilasciato a{" "}
              <Link
                href={`/u/${encodeURIComponent(certificate.handle)}`}
                className="font-bold text-primary-foreground underline decoration-white/30 underline-offset-4"
              >
                @{certificate.handle}
              </Link>{" "}
              il{" "}
              <time dateTime={new Date(certificate.issuedAt).toISOString()}>
                {new Date(certificate.issuedAt).toLocaleDateString("it-IT", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </time>
              .
            </p>
            <dl className="mt-8 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-primary-foreground/5 p-5">
                <dt className="text-[13px] text-su-palcoscenico">Esperienza maturata</dt>
                <dd
                  data-testid="certificate-xp"
                  className="mt-1 text-[26px] font-black tabular-nums"
                >
                  {certificate.xp} XP
                </dd>
              </div>
              <div className="rounded-2xl border border-white/10 bg-primary-foreground/5 p-5">
                <dt className="text-[13px] text-su-palcoscenico">Firma</dt>
                <dd className="mt-1 text-[16px] font-semibold text-emerald-300">
                  Valida
                </dd>
              </div>
            </dl>
            <p className="mt-8 text-[15px] leading-7 text-su-palcoscenico">
              Questo attestato è firmato da Immaginia: chiunque apra questo
              indirizzo vede la stessa verifica, senza doverci chiedere nulla.
              Non certifica il tempo passato nell&apos;app, ma risultati reali.
            </p>
          </section>
        ) : (
          <section className="mt-10 rounded-3xl border border-red-900 bg-red-950/30 p-8">
            <p className="text-[14px] font-black uppercase tracking-[0.16em] text-red-300">
              Attestato non valido
            </p>
            <h1 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">
              Questa firma non corrisponde
            </h1>
            <p className="mt-5 text-lg leading-8 text-su-palcoscenico">
              Il link potrebbe essere incompleto, modificato o non emesso da
              Immaginia. Chiedi a chi te lo ha mandato di ricopiarlo per intero.
            </p>
          </section>
        )}

        <p className="mt-8 text-[15px] text-su-palcoscenico">
          <Link href="/gallery" className="underline underline-offset-4">
            Scopri i progetti pubblici di Immaginia
          </Link>
        </p>
      </div>
    </main>
  );
}
