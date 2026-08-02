// ─────────────────────────────────────────────────────────────────────────────
// IL TELAIO DELLE PAGINE PUBBLICHE (2/8).
//
// Intestazione e piede del sito, in un posto solo. Stavano dentro
// `(marketing)/modelli/_chrome.tsx`, cioè in una cartella che parla di modelli:
// finché li usava solo /modelli andava bene, ma il confronto con Canva è la
// seconda pagina che ne ha bisogno — e una pagina di vendita che si disegna il
// proprio header è esattamente il modo in cui un sito comincia a sembrare
// cucito da persone diverse.
//
// Restano `class` del sistema visivo condiviso (`immaginia-landing.css`), non
// Tailwind: chi importa questo telaio importa anche quel foglio, e i due
// vocabolari non si mescolano nella stessa pagina.
// ─────────────────────────────────────────────────────────────────────────────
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
