// Telaio condiviso delle pagine /modelli (header + footer + JSON-LD).
// Server component: riusa il sistema visivo di immaginia-landing.css.
import Link from "next/link";

const Spark = () => (
  <span className="spark spark-anim" aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0c.55 6.1 5.85 11.4 12 12-6.15.6-11.45 5.9-12 12-.55-6.1-5.85-11.4-12-12C6.15 11.4 11.45 6.1 12 0Z" />
    </svg>
  </span>
);

export const SiteHeader = () => (
  <header className="topnav">
    <div className="container topnav-inner">
      <Link href="/" className="wordmark" aria-label="Immaginia home">
        <Spark />
        <span>
          immag<span style={{ color: "var(--magia)" }}>i</span>nia
        </span>
      </Link>
      <nav>
        <Link href="/modelli">Modelli</Link>
        <Link href="/prezzi">Prezzi</Link>
        <Link href="/gallery">Community</Link>
        <Link href="/demo">Editor</Link>
      </nav>
      <Link href="/sign-up" className="btn btn-magia btn-sm">
        Inizia gratis
      </Link>
    </div>
  </header>
);

export const SiteFooter = () => (
  <footer className="pagefoot">
    <div className="container">
      <div className="row-between" style={{ flexWrap: "wrap", gap: 24 }}>
        <Link href="/" className="wordmark wordmark--light" aria-label="Immaginia home">
          <Spark />
          <span>
            immag<span style={{ color: "#c4b5fd" }}>i</span>nia
          </span>
        </Link>
        <nav className="row" style={{ flexWrap: "wrap", gap: 24, fontSize: 14 }}>
          <Link href="/modelli">Modelli</Link>
          <Link href="/prezzi">Prezzi</Link>
          <Link href="/gallery">Community</Link>
          <Link href="/demo">Editor</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/termini">Termini</Link>
        </nav>
      </div>
      <p style={{ marginTop: 28, fontSize: 13, opacity: 0.7 }}>
        Immaginia — editor grafico gratuito, fatto in Italia. Tutto quello che
        Canva ti fa pagare. Gratis.
      </p>
    </div>
  </footer>
);

// Blocco JSON-LD (dati strutturati per Google). Server-only.
export const JsonLd = ({ data }: { data: Record<string, unknown> }) => (
  <script
    type="application/ld+json"
    // eslint-disable-next-line react/no-danger
    dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
  />
);
