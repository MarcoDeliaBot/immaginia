import type { Metadata } from "next";
import Link from "next/link";

import { SCALA_BETA } from "@/features/premi/premi";
import { CONDIZIONI_SEGNALAZIONE } from "@/features/premi/segnalazioni";
import { PREZZO_ANNO } from "@/features/prezzi/prezzi";
import { Briciole } from "@/components/briciole";
import { contenutoPubblicatoDiPagina } from "@/lib/server/contenuto-pagina";
import {
  BlocchiPagina,
  riscrittura,
} from "@/lib/page-content-react";
import { alternativePerPagina } from "@/lib/percorso-lingua";
import { contenutiPerLingua, BOZZE_NON_VERIFICATE } from "@/features/marketing/landing-contenuti";
import { AvvisoBozza } from "@/features/marketing/avviso-bozza";
import { cookies, headers } from "next/headers";
import { PATHNAME_HEADER, htmlLangDaCookie } from "@/lib/request-locale";

// ─────────────────────────────────────────────────────────────────────────────
// I BETA TESTER (30/7 — punto 3, decisione di Marco).
//
// ── LA COSA PIÙ IMPORTANTE DI QUESTA PAGINA È IL CRITERIO ──
// «Feedback veri» senza una definizione è una promessa che qualcuno si sentirà
// tradire: manda tre messaggi, non riceve niente, e ha ragione lui a
// arrabbiarsi. La scala è scritta col numero — due accolte valgono tre mesi,
// cinque ne valgono dodici — e le condizioni sono tre, verificabili.
//
// ⚠️ **IL CRITERIO È CAMBIATO IL 9/8, E NON PER GUSTO.** Vince il contratto:
// le tre frasi vengono da `features/premi/segnalazioni.ts`, che leggono anche
// /premi e il pannello.
//
// ── VOCE 183 T3 (lettera 266): la pagina parla la lingua del percorso, come
// le pagine-strumento della 236. `/{locale}/beta` riscrive qui e i testi
// vengono da `landing-contenuti.ts`; i numeri della scala (SCALA_BETA,
// PREZZO_ANNO) restano calcolati qui e riempiono i segnaposto. Le condizioni
// (CONDIZIONI_SEGNALAZIONE) restano nel modulo condiviso, in italiano: è il
// residuo dichiarato dall'arresto 235 §4.
// ─────────────────────────────────────────────────────────────────────────────

// La stessa lettura della roadmap: percorso, poi cookie, poi inglese.
const linguaRichiesta = async () => {
  const intestazioni = await headers();
  const biscotti = await cookies();
  return htmlLangDaCookie(
    intestazioni.get(PATHNAME_HEADER),
    biscotti.get("immaginia.lang")?.value,
  );
};

// I segnaposto della lingua: stessa sostituzione di `i18n/index.ts`.
const riempi = (s: string, valori: Record<string, string | number>): string =>
  Object.entries(valori).reduce(
    (testo, [k, v]) => testo.replaceAll(`{${k}}`, String(v)),
    s,
  );

export async function generateMetadata(): Promise<Metadata> {
  const lingua = await linguaRichiesta();
  const t = contenutiPerLingua(lingua);
  return {
    title: t["beta.meta.title"],
    description: riempi(t["beta.meta.description"], {
      s1: SCALA_BETA[0].segnalazioni,
      m1: SCALA_BETA[0].mesi,
      s2: SCALA_BETA[1].segnalazioni,
      m2: SCALA_BETA[1].mesi,
    }),
    alternates: {
      canonical: "https://www.immaginia.com/beta",
      languages: alternativePerPagina("beta"),
    },
  };
}

export default async function BetaPage() {
  const contenuto = await contenutoPubblicatoDiPagina("beta");
  const lingua = await linguaRichiesta();
  const t = contenutiPerLingua(lingua);
  const corta = String(lingua ?? "").trim().toLowerCase().slice(0, 2);
  const èBozza = BOZZE_NON_VERIFICATE.includes(corta);
  return (
    <main
      className="mx-auto max-w-3xl px-5 py-14"
      data-testid="pagina-beta"
      lang={lingua ?? "it"}
      data-bozza={èBozza ? "true" : undefined}
    >
      {èBozza && <AvvisoBozza testo={t.avvisoBozza} />}
      <Briciole percorso="/beta" className="mt-0 mb-6 flex flex-wrap items-center gap-1.5 text-[14px] text-muted-foreground" />
      <h1 className="text-[38px] font-bold leading-tight tracking-tight text-foreground">
        {riscrittura(contenuto, "hero", "heading") ?? t["beta.h1"]}
      </h1>
      <p className="mt-3 text-[17px] leading-7 text-muted-foreground">
        {riscrittura(contenuto, "hero", "body") ?? t["beta.lead"]}
      </p>

      {/* ── LA SCALA, COL NUMERO ── */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2" data-testid="beta-scala">
        {SCALA_BETA.map((s) => (
          <div
            key={s.segnalazioni}
            data-testid={`beta-scalino-${s.segnalazioni}`}
            className="rounded-2xl border-2 border-violet-200 bg-primary/10 p-6"
          >
            <p className="text-[40px] font-bold leading-none text-marchio-testo">
              {s.mesi}
            </p>
            <p className="mt-1 text-[16px] font-semibold text-foreground">
              {t["beta.mesiPro"]}
            </p>
            <p className="mt-2 text-[15px] text-muted-foreground">
              {riempi(t["beta.conSegnalazioni"], { n: s.segnalazioni })}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[15px] text-muted-foreground">
        {riempi(t["beta.dodiciMesi"], { prezzoAnno: PREZZO_ANNO })}
      </p>

      {/* ── IL CRITERIO. È la parte che conta di tutta la pagina. ── */}
      <section className="mt-10 rounded-2xl border bg-card p-6" data-testid="beta-criterio">
        <h2 className="text-[22px] font-bold text-foreground">
          {t["beta.criterio.titolo"]}
        </h2>
        <p className="mt-2 text-[16px] leading-7 text-foreground">
          {t["beta.criterio.intro"]}
        </p>
        <ul className="mt-4 space-y-2.5 text-[16px] leading-7 text-foreground">
          {CONDIZIONI_SEGNALAZIONE.map((c, i) => (
            <li key={c.id}>
              <strong>
                {i + 1}. {c.titolo}
              </strong>{" "}
              — {c.spiega}
            </li>
          ))}
        </ul>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            {/* Contrasto di notte (22/8): la scheda `bg-card` segue il tema e
                si fa scura, lo smeraldo scritto a mano no — 3,20. Lo smeraldo
                resta smeraldo, cambia la tonalita': emerald-400 fa 9,12.
                Di giorno la carta e' bianca e il 700 fa 5,48: non si tocca. */}
            <h3 className="text-base font-bold text-emerald-700 dark:text-emerald-400">{t["beta.conta.titolo"]}</h3>
            <ul className="mt-2 space-y-2 text-base leading-6 text-foreground">
              {t["beta.conta"].map((voce) => (
                <li key={voce}>{voce}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-base font-bold text-muted-foreground">{t["beta.nonConta.titolo"]}</h3>
            <ul className="mt-2 space-y-2 text-base leading-6 text-muted-foreground">
              {t["beta.nonConta"].map((voce) => (
                <li key={voce}>{voce}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* ⚠️ Le richieste di funzione NON spariscono dalla pagina: cambiano
            posto. Sono utili e le vogliamo — ma la terza condizione chiede una
            funzione già pubblicata, quindi contarle per i mesi vorrebbe dire
            promettere una cosa che il contratto esclude. Tacerlo sarebbe
            peggio: chi ne manda cinque aspetterebbe dodici mesi che non
            arrivano. */}
        <p className="mt-5 text-base leading-7 text-foreground">
          {t["beta.idee.a"]}{" "}
          <Link href="/roadmap" className="underline">
            roadmap pubblica
          </Link>
          {t["beta.idee.b"]}
        </p>
        <p className="mt-3 text-base leading-7 text-foreground">
          {t["beta.onesta"]}
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-[22px] font-bold text-foreground">{t["beta.come.titolo"]}</h2>
        <ol className="mt-3 space-y-2.5 text-[16px] leading-7 text-foreground">
          {t["beta.come"].map((passo, i) => (
            <li key={passo}>
              <strong>{i + 1}.</strong> {passo}
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/sign-up"
          data-testid="beta-cta"
          className="rounded-xl bg-primary px-5 py-3 text-base font-semibold text-primary-foreground transition hover:brightness-110"
        >
          {t["beta.cta.account"]}
        </Link>
        <Link
          href="/roadmap"
          className="rounded-xl border px-5 py-3 text-base font-semibold text-foreground transition hover:border-primary/50"
        >
          {t["beta.cta.roadmap"]}
        </Link>
      </div>

      <p className="mt-8 text-nota leading-6 text-muted-foreground">
        {/* ⚠️ Qui c'era `euro(SCALA_BETA[1].mesi)`: il formattatore di VALUTA
            applicato a un numero di MESI. Rendeva «12» per combinazione —
            `euro(12)` passa da `euroDaCentesimi(1200)` — quindi la pagina era
            giusta per caso. Il giorno in cui la scala prendesse un valore non
            intero, o `euro()` imparasse il simbolo, questa riga avrebbe scritto
            «se ne guadagni 12 €» su una pagina pubblica. */}
        {riempi(t["beta.notaFinale"], { m2: SCALA_BETA[1].mesi })}
      </p>
      <BlocchiPagina contenuto={contenuto} />
    </main>
  );
}
