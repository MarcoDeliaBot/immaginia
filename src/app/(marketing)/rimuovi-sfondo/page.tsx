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
// Il disegno non cambia: `page.css` e `immaginia-landing.css` sono gli stessi,
// e le classi qui sotto sono quelle del prototipo approvato.
// ─────────────────────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  // 60 caratteri: oltre, Google tronca (audit 25/7)
  title: "Rimuovi lo sfondo da un'immagine, gratis · Immaginia",
  description:
    "Rimozione sfondo online gratis: carica una foto e ottieni un PNG trasparente in pochi secondi. Senza filigrana, senza account, e senza caricare niente.",
  // Senza canonical proprio, la pagina dichiarava la home come originale:
  // equivaleva a chiedere a Google di non indicizzarla (audit 25/7).
  alternates: { canonical: "/rimuovi-sfondo" },
};

// Il peso del modello NON si scrive a mano: e' la somma dei file dichiarati
// nella tabella che ne verifica anche l'impronta. Se un giorno il modello
// cambia, la frase sulla pagina cambia con lui.
const MODELLO_MB = Math.round(
  VERIFIED_MODELS["studioludens/birefnet-lite-512"].assets.reduce(
    (somma, asset) => somma + asset.bytes,
    0,
  ) / 1_000_000,
);

// Un array solo per i `<details>` e per il JSON-LD: due elenchi diversi
// diventerebbero due risposte diverse alla stessa domanda, una per le persone e
// una per Google.
const DOMANDE = [
  {
    d: "Rimuovere lo sfondo è davvero gratis?",
    r: "Sì. Carichi, scontorni e scarichi il PNG trasparente senza pagare e senza registrarti. Nessuna filigrana sul risultato.",
  },
  {
    d: "Le mie immagini vengono caricate da qualche parte?",
    r: `No, e non è una promessa: è come funziona. Lo scontorno gira dentro il tuo browser, quindi la foto non parte mai verso un server — nostro o di altri. L'unica cosa che il browser scarica è il modello (~${MODELLO_MB} MB, la prima volta), che poi resta in memoria per le volte successive.`,
  },
  {
    d: "Che qualità hanno i bordi?",
    r: "Il modello gestisce dettagli difficili come capelli, pelo e trasparenze. Nell'editor puoi poi rifinire il bordo a mano con il pennello di ripristino.",
  },
  {
    d: "Quanto pesa la prima volta?",
    r: `Il modello è di circa ${MODELLO_MB} MB e si scarica una sola volta: dalla seconda immagine in poi parte subito. Su rete mobile conviene saperlo prima, ed è il motivo per cui c'è scritto qui invece che dopo.`,
  },
  {
    d: "Posso cambiare lo sfondo dopo averlo tolto?",
    r: "Sì, nell'editor: metti il soggetto su un colore, una foto o una scena generata con l'AI. Il PNG scaricato lo puoi anche riaprire dove preferisci.",
  },
];

export default async function RimuoviSfondoPage() {
  const contenuto = await contenutoPubblicatoDiPagina("rimuovi-sfondo");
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

      <main id="content">
        <section className="qa-hero container" data-od-id="qa-hero">
          <span className="pill pill-magia" style={{ marginInline: "auto" }}>
            <span className="spark" style={{ width: 13, height: 13 }}>
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0c.55 6.1 5.85 11.4 12 12-6.15.6-11.45 5.9-12 12-.55-6.1-5.85-11.4-12-12C6.15 11.4 11.45 6.1 12 0Z" />
              </svg>
            </span>{" "}
            Rimozione sfondo AI
          </span>
          <h1>
            {riscrittura(contenuto, "hero", "heading") ?? (
              <>
                Rimuovi lo sfondo da un&apos;immagine.{" "}
                <span className="em">Gratis.</span>
              </>
            )}
          </h1>
          <p className="lead">
            {riscrittura(contenuto, "hero", "body") ?? (
              <>
                Carica una foto, l&apos;AI scontorna il soggetto e scarichi il
                PNG trasparente. Nessuna registrazione, nessuna filigrana — e la
                foto non lascia il tuo browser.
              </>
            )}
          </p>
          <div className="qa-badges">
            <span className="pill">100% gratis</span>
            <span className="pill">Senza filigrana</span>
            <span className="pill">Gira nel tuo browser</span>
          </div>
        </section>

        <StrumentoSfondo maxMb={MAX_UPLOAD_MB} modelloMb={MODELLO_MB} />

        <section className="qa-sec container" data-od-id="qa-steps">
          <div className="steps">
            <div className="step">
              <span className="n num">1</span>
              <h3>Carica</h3>
              <p>Trascini, incolli o scegli una foto. Persone, prodotti, animali, loghi.</p>
            </div>
            <div className="step">
              <span className="n num">2</span>
              <h3>La magia scontorna</h3>
              <p>Il modello riconosce il soggetto e taglia lo sfondo, capelli inclusi.</p>
            </div>
            <div className="step">
              <span className="n num">3</span>
              <h3>Scarica o continua</h3>
              <p>PNG trasparente gratis, oppure apri l&apos;editor per cambiare sfondo e formato.</p>
            </div>
          </div>
        </section>

        <section
          className="qa-sec container"
          data-od-id="qa-faq"
          style={{ borderTop: "1px solid var(--border)" }}
        >
          <div style={{ textAlign: "center", maxWidth: "40ch", margin: "0 auto 40px" }}>
            <span className="eyebrow" style={{ justifyContent: "center" }}>
              Domande frequenti
            </span>
            <h2 style={{ marginTop: 12 }}>Tutto quello che chiedono su Google.</h2>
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
                Serviva solo togliere lo sfondo?
                <br />
                Puoi fare molto di più.
              </h2>
              <p className="lead" style={{ color: "#C9C0E4", margin: "14px auto 28px" }}>
                Cambia formato, aggiungi testo, genera una scena. Sempre gratis.
              </p>
              <Link href="/dashboard" className="btn btn-magia btn-lg">
                Continua a modificare in Immaginia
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
