import Link from "next/link";
import type { MouseEvent } from "react";

import { Spark, Wordmark } from "@/components/brand";

interface LogoProps {
  /**
   * L'uscita sicura (voce 108). Il logo resta un collegamento vero — si apre
   * in una scheda nuova, si copia l'indirizzo, i motori lo leggono — ma il
   * clic normale non naviga più da solo: passa di qui, che prima salva.
   *
   * ⚠️ SENZA QUESTA PROP IL LOGO TORNEREBBE LA PORTA DI SERVIZIO. Il comando
   * «Home» nella barra è quello che si vede, ma finché il logo se ne andava
   * per conto suo bastava cliccare lui per uscire con del lavoro in coda: una
   * porta protetta e una no proteggono quanto nessuna delle due.
   */
  onNavigate?: (destinazione: string) => void;
}

export const Logo = ({ onNavigate }: LogoProps) => {
  // ⚠️ CTRL, CMD, SHIFT, ALT E IL TASTO CENTRALE NON SONO USCITE: aprono una
  // scheda nuova o una finestra, e questa pagina — con il suo lavoro — resta
  // dov'è. Intercettarli vorrebbe dire rompere un comportamento del browser
  // per proteggere da un pericolo che in quel caso non esiste.
  const intercetta = (evento: MouseEvent<HTMLAnchorElement>) => {
    if (!onNavigate) return;
    if (
      evento.button !== 0 ||
      evento.metaKey ||
      evento.ctrlKey ||
      evento.shiftKey ||
      evento.altKey
    ) {
      return;
    }
    evento.preventDefault();
    onNavigate("/dashboard");
  };

  return (
    <>
      <Link
        href="/dashboard"
        aria-label="Immaginia"
        data-testid="editor-back-dashboard"
        onClick={intercetta}
        className="grid size-11 shrink-0 place-items-center rounded-xl text-marchio-testo hover:bg-primary/10 sm:hidden [@media(max-height:500px)]:grid"
      >
        <Spark className="size-6" />
      </Link>
      <span className="hidden shrink-0 sm:inline-flex [@media(max-height:500px)]:hidden">
        {/* Il wordmark costruisce il proprio `Link` quando riceve `href`, e
            quel link non accetta un `onClick`: qui il collegamento lo fa il
            chiamante, con le stesse classi e la stessa etichetta di prima. */}
        <Link
          href="/dashboard"
          aria-label="Immaginia"
          data-testid="editor-back-dashboard-wordmark"
          onClick={intercetta}
          className="transition hover:opacity-75"
        >
          <Wordmark className="text-2xl" beta />
        </Link>
      </span>
    </>
  );
};
