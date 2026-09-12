import type { Metadata } from "next";

import Link from "next/link";
import { Briciole } from "@/components/briciole";
import { MAX_UPLOAD_MB } from "@/lib/upload-limits";
import { VERIFIED_MODELS } from "@/lib/verified-models";

import { StrumentoSfondo } from "./strumento-sfondo";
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

import "../immaginia-landing.css"; // sistema visivo condiviso
import "./page.css"; // stili specifici della quick action

// ─────────────────────────────────────────────────────────────────────────────
// LA PAGINA ERA UN PROTOTIPO SPEDITO IN PRODUZIONE (riscritta il 9/8).
//
// Fino a oggi il corpo era `_rs.html`, un file statico iniettato con
// `dangerouslySetInnerHTML`, con dentro uno `<script>` che simulava lo
// strumento: 1,7 secondi di attesa e un risultato disegnato in CSS. Adesso la
// pagina e' JSX e la parte interattiva e' un componente client che chiama il
// motore vero. Il file HTML e' stato tolto: due sorgenti per la stessa pagina
// sono il difetto che questo progetto ha gia' pagato altrove.
//
// ── VOCE 183 T3 (lettera 266): la pagina parla la lingua del percorso, come
// le pagine-strumento della 236. `/{locale}/rimuovi-sfondo` riscrive qui e i
// testi vengono da `landing-contenuti.ts`; i valori calcolati (il peso del
// modello) restano calcolati qui e riempiono i segnaposto `{modelloMb}`.
// Le riscritture del pannello (`riscrittura`) restano in italiano: è il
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

export async function generateMetadata(): Promise<Metadata> {
  const lingua = await linguaRichiesta();
  const t = contenutiPerLingua(lingua);
  return {
    // 60 caratteri: oltre, Google tronca (audit 25/7)
    title: t["rimuovi-sfondo.meta.title"],
    description: t["rimuovi-sfondo.meta.description"],
    // Senza canonical proprio, la pagina dichiarava la home come originale:
    // equivaleva a chiedere a Google di non indicizzarla (audit 25/7).
    alternates: {
      canonical: "/rimuovi-sfondo",
      languages: alternativePerPagina("rimuovi-sfondo"),
    },
  };
}

// Il peso del modello NON si scrive a mano: e' la somma dei file dichiarati
// nella tabella che ne verifica anche l'impronta. Se un giorno il modello
// cambia, la frase sulla pagina cambia con lui.
const MODELLO_MB = Math.round(
  VERIFIED_MODELS["studioludens/birefnet-lite-512"].assets.reduce(
    (somma, asset) => somma + asset.bytes,
    0,
  ) / 1_000_000,
);

// I segnaposto della lingua: stessa sostituzione di `i18n/index.ts`.
const riempi = (s: string, valori: Record<string, string | number>): string =>
  Object.entries(valori).reduce(
    (testo, [k, v]) => testo.replaceAll(`{${k}}`, String(v)),
    s,
  );

export default async function RimuoviSfondoPage() {
  const contenuto = await contenutoPubblicatoDiPagina("rimuovi-sfondo");
  const lingua = await linguaRichiesta();
  const t = contenutiPerLingua(lingua);
  const corta = String(lingua ?? "").trim().toLowerCase().slice(0, 2);
  const èBozza = BOZZE_NON_VERIFICATE.includes(corta);
  // Un array solo per i `<details>` e per il JSON-LD: due elenchi diversi
  // diventerebbero due risposte diverse alla stessa domanda, una per le persone e
  // una per Google.
  const DOMANDE = t["rimuovi-sfondo.faq.domande"].map((d, i) => ({
    d,
    r: riempi(t["rimuovi-sfondo.faq.risposte"][i] ?? "", { modelloMb: MODELLO_MB }),
  }));
  return (
    <>
      <header className="qa-nav" data-od-id="qa-nav">
        <div className="container inner">
          <div className="row" style={{ gap: 0 }}>
            <Link href="/" className="wordmark">
              <span className="spark">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0c.55 6.1 5.85 11.4 12 12-6.15.6-11.45 5.9-12 12-.55-6.1-5.85-11.4-12-12C6.15 11.4 11.45 6.1 12 0Z" />
                </svg>
              </span>{" "}
              <span className="wm-word">
                immag<span className="i-viola">i</span>nia
              </span>
            </Link>
            <span className="crumb">/ rimuovi-sfondo</span>
          </div>
          <Link href="/dashboard" className="btn btn-ghost btn-sm">
            Apri l&apos;editor
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 pt-6">
        <Briciole
          percorso="/rimuovi-sfondo"
          className="flex flex-wrap items-center gap-1.5 text-[14px] text-muted-foreground"
        />
      </div>

      <main id="content" lang={lingua ?? "it"} data-bozza={èBozza ? "true" : undefined}>
        {èBozza && <AvvisoBozza testo={t.avvisoBozza} />}
        <section className="qa-hero container" data-od-id="qa-hero">
          <span className="pill pill-magia" style={{ marginInline: "auto" }}>
            <span className="spark" style={{ width: 13, height: 13 }}>
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0c.55 6.1 5.85 11.4 12 12-6.15.6-11.45 5.9-12 12-.55-6.1-5.85-11.4-12-12C6.15 11.4 11.45 6.1 12 0Z" />
              </svg>
            </span>{" "}
            {t["rimuovi-sfondo.pill"]}
          </span>
          <h1>
            {riscrittura(contenuto, "hero", "heading") ?? (
              <>
                {t["rimuovi-sfondo.h1"]}{" "}
                <span className="em">{t["rimuovi-sfondo.h1.em"]}</span>
              </>
            )}
          </h1>
          <p className="lead">
            {riscrittura(contenuto, "hero", "body") ?? t["rimuovi-sfondo.lead"]}
          </p>
          <div className="qa-badges">
            {t["rimuovi-sfondo.badges"].map((badge) => (
              <span key={badge} className="pill">{badge}</span>
            ))}
          </div>
        </section>

        <StrumentoSfondo maxMb={MAX_UPLOAD_MB} modelloMb={MODELLO_MB} />

        <section className="qa-sec container" data-od-id="qa-steps">
          <div className="steps">
            {t["rimuovi-sfondo.steps"].map((step, i) => (
              <div className="step" key={step.title}>
                <span className="n num">{i + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section
          className="qa-sec container"
          data-od-id="qa-faq"
          style={{ borderTop: "1px solid var(--border)" }}
        >
          <div style={{ textAlign: "center", maxWidth: "40ch", margin: "0 auto 40px" }}>
            <span className="eyebrow" style={{ justifyContent: "center" }}>
              {t["rimuovi-sfondo.faq.titolo"]}
            </span>
            <h2 style={{ marginTop: 12 }}>{t["rimuovi-sfondo.faq.sottotitolo"]}</h2>
          </div>
          <div className="faq">
            {DOMANDE.map((q, i) => (
              <details key={q.d} open={i === 0}>
                <summary>
                  {q.d}
                  <span className="plus">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  </span>
                </summary>
                <p>{q.r}</p>
              </details>
            ))}
          </div>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "FAQPage",
                mainEntity: DOMANDE.map((q) => ({
                  "@type": "Question",
                  name: q.d,
                  acceptedAnswer: { "@type": "Answer", text: q.r },
                })),
              }),
            }}
          />
        </section>

        <section className="qa-sec container" data-od-id="qa-cta">
          <div
            style={{
              background: "var(--ink)",
              borderRadius: 24,
              padding: "clamp(40px,6vw,64px)",
              textAlign: "center",
              color: "#fff",
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: "auto -10% -70% 40%",
                width: "55%",
                height: "130%",
                background:
                  "radial-gradient(circle,color-mix(in oklab,var(--magia) 55%,transparent),transparent 68%)",
              }}
            />
            <div style={{ position: "relative" }}>
              <h2 style={{ color: "#fff" }}>
                {t["rimuovi-sfondo.cta.titolo.a"]}
                <br />
                {t["rimuovi-sfondo.cta.titolo.b"]}
              </h2>
              <p className="lead" style={{ color: "#C9C0E4", margin: "14px auto 28px" }}>
                {t["rimuovi-sfondo.cta.testo"]}
              </p>
              <Link href="/dashboard" className="btn btn-magia btn-lg">
                {t["rimuovi-sfondo.cta.bottone"]}
              </Link>
            </div>
          </div>
        </section>
        <BlocchiPagina contenuto={contenuto} />
      </main>

      <footer className="pagefoot" data-od-id="footer" style={{ paddingBlock: 44 }}>
        <div className="container row-between" style={{ flexWrap: "wrap", gap: 14 }}>
          <Link href="/" className="wordmark wordmark--light">
            <span className="spark" style={{ color: "var(--scintilla)" }}>
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0c.55 6.1 5.85 11.4 12 12-6.15.6-11.45 5.9-12 12-.55-6.1-5.85-11.4-12-12C6.15 11.4 11.45 6.1 12 0Z" />
              </svg>
            </span>{" "}
            <span className="wm-word">
              immag<span className="i-viola">i</span>nia
            </span>
          </Link>
          <span className="meta" style={{ color: "#8B84A8" }}>
            immaginia.com/rimuovi-sfondo · gratis, sempre
          </span>
        </div>
      </footer>
    </>
  );
}
