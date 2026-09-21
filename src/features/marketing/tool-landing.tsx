import Link from "next/link";
import { cookies, headers } from "next/headers";
import { Briciole } from "@/components/briciole";
import { PATHNAME_HEADER, htmlLangDaCookie } from "@/lib/request-locale";
import {
  BOZZE_NON_VERIFICATE,
  contenutiPerLingua,
  testiStrumento,
} from "./tool-landing-contenuti";
import { AvvisoBozza } from "./avviso-bozza";
import { contenutoPubblicatoDiPagina } from "@/lib/server/contenuto-pagina";
import { BlocchiPagina, testoSezione } from "@/lib/page-content-react";
import type { EditablePage } from "@/lib/page-content";

import { Wordmark } from "@/components/brand/wordmark";

// ─────────────────────────────────────────────────────────────────────────────
// PAGINA-STRUMENTO (27/7, punto 14 della coda autonoma).
//
// Involucro condiviso dalle pagine che presentano UN solo strumento:
// `/collage`, `/diagrammi`, `/sottotitoli`. Nasce dopo `/genera-immagini`, che
// aveva copiato a mano intestazione, navigazione e piede: la terza copia è il
// momento in cui si estrae, non la quinta.
//
// Due regole che vengono da errori già pagati:
//
// · **I limiti si scrivono nella pagina**, non si scoprono al terzo tentativo
//   (la stessa scelta fatta per il generatore di immagini). Per questo `limits`
//   non è facoltativo: una pagina-strumento senza la sezione dei limiti non si
//   può nemmeno scrivere.
// · **La navigazione fra strumenti è una sola lista**, qui dentro. Quando erano
//   due, `/genera-immagini` linkava `/rimuovi-sfondo` e `/rimuovi-sfondo` non
//   linkava niente: uno strumento nuovo entra una volta e appare in tutte.
// ─────────────────────────────────────────────────────────────────────────────

// ⚠️ La lingua si legge dallo STESSO helper della roadmap
// (`htmlLangDaCookie`): percorso, poi cookie, poi inglese. Due letture
// diverse della stessa domanda finirebbero per divergere (WCAG 3.1.1).
const linguaRichiesta = async () => {
  const intestazioni = await headers();
  const biscotti = await cookies();
  return htmlLangDaCookie(
    intestazioni.get(PATHNAME_HEADER),
    biscotti.get("immaginia.lang")?.value,
  );
};

/** Tutte le pagine-strumento. Una voce nuova va aggiunta SOLO qui. */
export const TOOL_PAGES = [
  { href: "/collage", label: "Collage" },
  { href: "/diagrammi", label: "Diagrammi" },
  { href: "/sottotitoli", label: "Sottotitoli" },
  { href: "/genera-immagini", label: "Genera immagini" },
  { href: "/rimuovi-sfondo", label: "Rimuovi sfondo" },
  { href: "/converti-video-audio", label: "Converti video in audio" },
] as const;

export interface ToolLandingProps {
  /** Slug della pagina corrente: si esclude da sé dalla navigazione. */
  current: string;
  testId: string;
  /**
   * VOCE 183 T2 (lettera 236): se lo slug ha testi nei contenuti per lingua
   * (`collage`, `diagrammi`, `sottotitoli`), le proprietà testuali qui sotto
   * sono IGNORATE — vincono i contenuti nella lingua del percorso. Per le
   * pagine non localizzate restano obbligatorie di fatto.
   */
  h1?: string;
  lead?: string;
  cta?: { href: string; label: string; note: string };
  /**
   * L'INDIRIZZO del pulsante, separato dai suoi TESTI (lettera 359, 12/9).
   *
   * Perché non basta `cta`: quella prop porta href + label + note insieme, e
   * una pagina localizzata che la passasse per avere l'href si riporterebbe
   * dentro due testi italiani fissi, disfacendo la 236. Fino al 10/9 le tre
   * pagine passavano `cta` intera; il commit 7ebdfa41b (11/9) ha spostato i
   * testi nei contenuti per lingua e ha portato via l'href con loro, così il
   * pulsante è silenziosamente tornato a `/demo` — l'editor vuoto, che è
   * esattamente ciò che queste pagine esistono per evitare. Misurato in
   * browser il 12/9: `/collage` dava href="/demo" e il pannello Cornici non
   * si apriva.
   */
  ctaHref?: string;
  features?: readonly { title: string; text: string }[];
  limits?: readonly string[];
  /**
   * La chiave con cui questa pagina è modificabile dal pannello.
   *
   * Facoltativa di proposito: una pagina-strumento che non la passa resta
   * esattamente com'era, e non compare come modificabile da nessuna parte.
   * Passarla è ciò che rende vera la riga in `EDITABLE_PAGES` — non il
   * contrario.
   */
  pagina?: EditablePage;
}

export const ToolLanding = async ({
  current,
  testId,
  h1,
  lead,
  cta,
  ctaHref,
  features,
  limits,
  pagina,
}: ToolLandingProps) => {
  const others = TOOL_PAGES.filter((page) => page.href !== current);
  // Senza `pagina` non si tocca il database: le pagine-strumento che non
  // sono modificabili non pagano nemmeno una query.
  const contenuto = pagina ? await contenutoPubblicatoDiPagina(pagina) : null;

  // ── VOCE 183 T2 (lettera 236): L'INVOLUCRO PARLA LA LINGUA DEL PERCORSO ──
  const lingua = await linguaRichiesta();
  const corta = String(lingua ?? "").trim().toLowerCase().slice(0, 2);
  const èBozza = BOZZE_NON_VERIFICATE.includes(corta);
  const slug = (pagina ?? current.replace(/^\//, "")) as
    | "collage"
    | "diagrammi"
    | "sottotitoli";
  const t = contenutiPerLingua(lingua);
  const testi = testiStrumento(t, slug);
  const h1Finale = testi.h1 ?? h1 ?? "";
  const leadFinale = testi.lead ?? lead ?? "";
  // le pagine NON localizzate (genera-immagini e compagnia) continuano a
  // passare i testi come props: vale la props, se c'è.
  // L'href viene dalla PAGINA (è suo: dice quale strumento aprire), i testi
  // dalla lingua del percorso. `/demo` resta il ripiego per chi non dichiara
  // niente, ma per le tre pagine-strumento non è più il valore effettivo.
  const ctaFinale = cta ?? {
    href: ctaHref ?? "/demo",
    label: testi.cta.label,
    note: testi.cta.note,
  };
  const featuresFinali = features ?? testi.features;
  const limitsFinali = limits ?? testi.limits;
  void h1Finale; void leadFinale;

  return (
    <main
      lang={lingua ?? "it"}
      data-testid={testId}
      data-bozza={èBozza ? "true" : undefined}
      className="min-h-screen bg-[#0f1115] text-[#f3f5f9]"
    >
      <div className="mx-auto max-w-5xl px-5 pb-20 pt-8 sm:px-8 sm:pt-12">
        <header className="flex flex-wrap items-center justify-between gap-5 border-b border-white/10 pb-7">
          <Wordmark href="/" className="text-3xl text-primary-foreground" />
          <nav
            aria-label="Altri strumenti"
            className="flex flex-wrap items-center gap-3 text-[15px] font-semibold"
          >
            {others.map((page) => (
              <Link
                key={page.href}
                href={page.href}
                className="rounded-full border border-white/15 px-5 py-2.5 transition hover:bg-su-scuro/10"
              >
                {page.label}
              </Link>
            ))}
          </nav>
        </header>

        {èBozza && <AvvisoBozza testo={t.avvisoBozza} />}

        {/* La briciola sta SOTTO l'intestazione e sopra il titolo: e' il posto
            in cui una persona la cerca, ed e' anche l'ordine di lettura di uno
            screen reader. Le pagine-strumento stanno a un livello solo perche'
            `/strumenti` non esiste — il perche' e' in `lib/briciole.ts`. */}
        <Briciole percorso={current} className="mt-6 flex flex-wrap items-center gap-1.5 text-[14px] text-[color:var(--su-palcoscenico-terziario)]" />

        <section className="py-12 sm:py-14">
          <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl">
            {testoSezione(contenuto, "hero", "heading", h1Finale)}
          </h1>
          <p className="mt-4 max-w-2xl text-[18px] leading-8 text-[color:var(--su-palcoscenico-secondario)]">
            {testoSezione(contenuto, "hero", "body", leadFinale)}
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link
              href={ctaFinale.href}
              data-testid="tool-cta"
              className="rounded-full bg-violet-600 px-8 py-4 text-[17px] font-bold text-primary-foreground transition hover:bg-violet-500"
            >
              {ctaFinale.label}
            </Link>
            <p className="text-[15px] text-[color:var(--su-palcoscenico-terziario)]">{ctaFinale.note}</p>
          </div>
        </section>

        <section aria-labelledby="cosa-fa" className="border-t border-white/10 pt-11">
          <h2 id="cosa-fa" className="text-2xl font-bold sm:text-3xl">
            Che cosa fa
          </h2>
          <div className="mt-7 grid gap-5 sm:grid-cols-2">
            {featuresFinali.map((feature) => (
              <article
                key={feature.title}
                className="rounded-2xl border border-white/10 bg-su-scuro/[0.03] p-6"
              >
                <h3 className="text-[17px] font-bold">{feature.title}</h3>
                <p className="mt-2 text-[15px] leading-7 text-[color:var(--su-palcoscenico-secondario)]">{feature.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="limiti" className="mt-14 border-t border-white/10 pt-11">
          <h2 id="limiti" className="text-2xl font-bold sm:text-3xl">
            I limiti, scritti qui
          </h2>
          <p className="mt-3 max-w-2xl text-[15px] leading-7 text-[color:var(--su-palcoscenico-secondario)]">
            Dichiarati prima, non scoperti dopo.
          </p>
          <ul data-testid="tool-limits" className="mt-6 grid gap-3">
            {limitsFinali.map((limit) => (
              <li
                key={limit}
                className="rounded-xl border border-white/10 bg-su-scuro/[0.02] px-5 py-4 text-[15px] leading-7 text-[color:var(--su-palcoscenico-terziario)]"
              >
                {limit}
              </li>
            ))}
          </ul>
        </section>

        <BlocchiPagina contenuto={contenuto} />

        <footer className="mt-14 flex flex-wrap gap-x-6 gap-y-3 border-t border-white/10 pt-8 text-[15px] font-semibold text-[color:var(--su-palcoscenico-terziario)]">
          <Link href="/" className="transition hover:text-primary-foreground">
            Immaginia
          </Link>
          <Link href="/modelli" className="transition hover:text-primary-foreground">
            Modelli
          </Link>
          <Link href="/roadmap" className="transition hover:text-primary-foreground">
            Roadmap
          </Link>
          {/* Vedi il commento nel footer della home: il blog era raggiungibile
              solo conoscendone l'indirizzo. Le pagine-strumento sono la porta
              d'ingresso dai motori di ricerca, quindi e' proprio da qui che ha
              senso poter passare a una guida. */}
          <Link href="/blog" className="transition hover:text-primary-foreground">
            Blog
          </Link>
          <Link href="/changelog" className="transition hover:text-primary-foreground">
            Novità
          </Link>
        </footer>
      </div>
    </main>
  );
};
