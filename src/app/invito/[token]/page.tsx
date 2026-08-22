/* Pagina d'atterraggio a fondo scuro fisso: questo guscio resta scuro di giorno
 * e di notte, per scelta. I colori chiari qui dentro NON passano dai token
 * apposta: se prendessero il tema, di giorno diventerebbero scuri su scuro. */

import type { Metadata } from "next";
import Link from "next/link";

import { auth } from "@/auth";
import { Wordmark } from "@/components/brand/wordmark";
import { readInviteToken } from "@/lib/team-invite";

import { AccettaInvito } from "./accetta-invito";

// ─────────────────────────────────────────────────────────────────────────────
// «SEI STATO INVITATO IN UN PROGETTO» (26/7, punto 2 della coda).
//
// Prima si potevano invitare solo persone già registrate: chi non aveva un
// account riceveva un «chiedigli di iscriversi e poi riprova». Due passaggi con
// un'attesa in mezzo, cioè il punto in cui la gente si perde.
//
// Questa pagina è il punto d'arrivo del link. Le tre strade che deve gestire:
//
// · **link rotto o scaduto** → si dice quale dei due, perché le risposte sono
//   diverse: a uno scaduto si chiede un invito nuovo, a uno falso non si offre
//   nulla;
// · **non sei entrato** → si porta alla registrazione con l'email **già
//   compilata**, e si torna qui dopo. Far ridigitare l'indirizzo su cui è
//   arrivato l'invito è il modo più semplice di far sbagliare qualcuno;
// · **sei entrato** → un pulsante, e si è dentro.
//
// `noindex`: è una pagina personale con un token nell'indirizzo.
// ─────────────────────────────────────────────────────────────────────────────

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Invito a collaborare · Immaginia",
  robots: { index: false, follow: false },
};

export default async function InvitoPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const [read, session] = await Promise.all([
    Promise.resolve(readInviteToken(decodeURIComponent(token))),
    auth(),
  ]);

  const email = session?.user?.email ?? null;

  return (
    <main
      lang="it"
      data-testid="invito-page"
      className="grid min-h-screen place-items-center bg-[#0f1115] px-5 py-12 text-[#f3f5f9]"
    >
      <div className="w-full max-w-xl">
        <Wordmark href="/" className="text-3xl text-primary-foreground" />

        {!read.ok ? (
          <section
            data-testid="invito-non-valido"
            data-motivo={read.motivo}
            className="mt-8 rounded-2xl border border-rose-800 bg-rose-950/40 p-7"
          >
            <h1 className="text-2xl font-bold">
              {read.motivo === "scaduto"
                ? "Questo invito è scaduto"
                : "Questo invito non è valido"}
            </h1>
            <p className="mt-3 text-[16px] leading-7 text-rose-100">
              {read.motivo === "scaduto"
                ? "Gli inviti valgono sette giorni. Chiedi a chi te l'ha mandato di rifarlo: ci vuole un momento."
                : "Il link è incompleto o è stato modificato. Se te l'ha mandato qualcuno, chiedigli di rimandarlo per intero."}
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex rounded-xl border border-white/20 px-5 py-3 text-[15px] font-semibold transition hover:bg-primary-foreground/10"
            >
              Torna alla home
            </Link>
          </section>
        ) : (
          <AccettaInvito
            token={token}
            invitoEmail={read.invite.email}
            role={read.invite.role}
            sessionEmail={email}
          />
        )}
      </div>
    </main>
  );
}
