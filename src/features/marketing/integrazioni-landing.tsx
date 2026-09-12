import type { ReactNode } from "react";
import Link from "next/link";

import { Briciole } from "@/components/briciole";
import { JsonLd } from "@/components/json-ld";

// ─────────────────────────────────────────────────────────────────────────────
// LA PAGINA DELLE INTEGRAZIONI AI (24/8).
//
// Il server MCP esiste dal 2/8, OAuth funziona, tredici strumenti — e fino a
// oggi NESSUNA pagina lo raccontava: /integrazioni rispondeva 404. Questa
// pagina è la traduzione di `docs/MCP.md` per una persona che non è uno
// sviluppatore, in due lingue vere (it/en) invece di trentasei riempite a
// macchina. Le altre lingue restano da fare, ed è scritto nel diario.
//
// Due scelte che non sono di stile:
// · **Il limite sta IN PAGINA**: via ChatGPT il permesso di modifica
//   (`commands:write`) non viene concesso — vedi `AMBITI_OAUTH` in
//   `src/lib/oauth/protocollo.ts`. Una pagina che promette più di quello che
//   il prodotto fa produce il ticket, non la vendita.
// · **Nessun percorso dell'interfaccia** («vai in Account → …»): la scheda
//   della chiave si sta spostando proprio in questi giorni, e un'istruzione
//   che invecchia è peggio di un rimando alla guida tecnica.
// ─────────────────────────────────────────────────────────────────────────────

/** La guida tecnica: il repository è pubblico, la pagina non lo ricopia. */
const GUIDA_TECNICA =
  "https://github.com/MarcoDeliaBot/immaginia/blob/main/docs/MCP.md";

interface Passo {
  titolo: string;
  testo: string;
}

interface Domanda {
  d: string;
  r: string;
}

export interface TestiIntegrazioni {
  lang: "it" | "en";
  percorso: string;
  /** Il rimando alla stessa pagina nell'altra lingua. */
  altraLingua: { href: string; label: string };
  crumb: string;
  navCta: string;
  pill: string;
  h1Prima: string;
  h1Em: string;
  lead: string;
  badges: string[];
  passi: Passo[];
  stradeTitolo: string;
  stradeLead: string;
  chatgpt: {
    titolo: string;
    testo: string;
    permessiTitolo: string;
    permessi: string[];
  };
  sviluppatori: {
    titolo: string;
    testo: string;
    guida: string;
  };
  limiteTitolo: string;
  limiteTesto: string;
  nonPuoTitolo: string;
  nonPuoLead: string;
  nonPuo: Passo[];
  faqTitolo: string;
  faq: Domanda[];
  chiusuraTitolo: string;
  chiusuraLead: string;
  chiusuraCta: string;
  footMeta: string;
}

const Spark = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 0c.55 6.1 5.85 11.4 12 12-6.15.6-11.45 5.9-12 12-.55-6.1-5.85-11.4-12-12C6.15 11.4 11.45 6.1 12 0Z" />
  </svg>
);

const Wordmark = ({ chiaro = false }: { chiaro?: boolean }) => (
  <>
    <span className="spark" style={chiaro ? { color: "var(--scintilla)" } : undefined}>
      <Spark />
    </span>{" "}
    <span className="wm-word">
      immag<span className="i-viola">i</span>nia
    </span>
  </>
);

export const IntegrazioniLanding = ({
  t,
  children,
}: {
  t: TestiIntegrazioni;
  children?: ReactNode;
}) => (
  <div lang={t.lang} data-testid="pagina-integrazioni">
    <header className="ai-nav" data-od-id="ai-nav">
      <div className="container inner">
        <div className="row" style={{ gap: 0 }}>
          <Link href="/" className="wordmark">
            <Wordmark />
          </Link>
          <span className="crumb">{t.crumb}</span>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <Link href={t.altraLingua.href} className="btn btn-quiet btn-sm">
            {t.altraLingua.label}
          </Link>
          <Link href="/dashboard" className="btn btn-ghost btn-sm">
            {t.navCta}
          </Link>
        </div>
      </div>
    </header>

    <div className="container" style={{ paddingTop: 24 }}>
      <Briciole percorso={t.percorso} />
    </div>

    <main id="content">
      <section className="ai-hero container" data-od-id="ai-hero">
        <span className="pill pill-magia" style={{ marginInline: "auto" }}>
          <span className="spark" style={{ width: 13, height: 13 }}>
            <Spark />
          </span>{" "}
          {t.pill}
        </span>
        <h1>
          {t.h1Prima} <span className="em">{t.h1Em}</span>
        </h1>
        <p className="lead">{t.lead}</p>
        <div className="ai-badges">
          {t.badges.map((badge) => (
            <span key={badge} className="pill">
              {badge}
            </span>
          ))}
        </div>
      </section>

      <section className="ai-sec container" data-od-id="ai-passi">
        <div className="ai-steps">
          {t.passi.map((passo, i) => (
            <div key={passo.titolo} className="ai-step">
              <span className="n num">{i + 1}</span>
              <h3>{passo.titolo}</h3>
              <p>{passo.testo}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="ai-sec container ai-sec-bordo" data-od-id="ai-strade">
        <div className="ai-sec-testa">
          <h2>{t.stradeTitolo}</h2>
          <p className="lead">{t.stradeLead}</p>
        </div>
        <div className="ai-strade">
          <article className="ai-carta">
            <h3>{t.chatgpt.titolo}</h3>
            <p>{t.chatgpt.testo}</p>
            <p className="ai-permessi-titolo">{t.chatgpt.permessiTitolo}</p>
            <ul className="ai-permessi">
              {t.chatgpt.permessi.map((permesso) => (
                <li key={permesso}>{permesso}</li>
              ))}
            </ul>
          </article>
          <article className="ai-carta">
            <h3>{t.sviluppatori.titolo}</h3>
            <p>{t.sviluppatori.testo}</p>
            <p>
              <a
                href={GUIDA_TECNICA}
                rel="noopener noreferrer"
                target="_blank"
                className="ai-guida"
              >
                {t.sviluppatori.guida}
              </a>
            </p>
          </article>
        </div>
        {/* Il limite NON è una nota a piè di pagina: sta qui, dove si sceglie
            la strada, perché è qui che una promessa di troppo farebbe danno. */}
        <aside className="ai-limite" data-testid="ai-limite">
          <h3>{t.limiteTitolo}</h3>
          <p>{t.limiteTesto}</p>
        </aside>
      </section>

      <section className="ai-sec container ai-sec-bordo" data-od-id="ai-non-puo">
        <div className="ai-sec-testa">
          <h2>{t.nonPuoTitolo}</h2>
          <p className="lead">{t.nonPuoLead}</p>
        </div>
        <div className="ai-non-puo">
          {t.nonPuo.map((voce) => (
            <article key={voce.titolo} className="ai-carta ai-carta-quieta">
              <h3>{voce.titolo}</h3>
              <p>{voce.testo}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="ai-sec container ai-sec-bordo" data-od-id="ai-faq">
        <div className="ai-sec-testa">
          <h2>{t.faqTitolo}</h2>
        </div>
        <div className="ai-faq">
          {t.faq.map((domanda, i) => (
            <details key={domanda.d} open={i === 0}>
              <summary>
                {domanda.d}
                <span className="plus">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </summary>
              <p>{domanda.r}</p>
            </details>
          ))}
        </div>
        {/* Le stesse domande dei <details>, dallo STESSO array: due elenchi
            diventerebbero due risposte diverse, una per le persone e una per
            Google (il pattern è quello di /rimuovi-sfondo). */}
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: t.faq.map((domanda) => ({
              "@type": "Question",
              name: domanda.d,
              acceptedAnswer: { "@type": "Answer", text: domanda.r },
            })),
          }}
        />
      </section>

      <section className="ai-sec container" data-od-id="ai-chiusura">
        <div className="ai-chiusura">
          <h2>{t.chiusuraTitolo}</h2>
          <p className="lead">{t.chiusuraLead}</p>
          <Link href="/sign-up" className="btn btn-magia btn-lg">
            {t.chiusuraCta}
          </Link>
        </div>
      </section>
      {children}
    </main>

    <footer className="pagefoot ai-piede" data-od-id="footer">
      <div className="container row-between" style={{ flexWrap: "wrap", gap: 14 }}>
        <Link href="/" className="wordmark wordmark--light">
          <Wordmark chiaro />
        </Link>
        <span className="meta ai-piede-meta">{t.footMeta}</span>
      </div>
    </footer>
  </div>
);
