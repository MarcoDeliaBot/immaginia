// ─────────────────────────────────────────────────────────────────────────────
// UN'IMMAGINE SEMPLICE, CON UNA SOLA DEROGA (29/7).
//
// `next/image` vuole conoscere in anticipo i domini da cui arrivano le foto.
// Qui le sorgenti sono quelle dei progetti: indirizzi nostri, `data:` prodotti
// al volo, o file caricati anni fa su servizi che non usiamo più. Un elenco di
// domini non le copre, e non deve: sono dati, non configurazione.
//
// Serve quindi il tag `img` normale — che ESLint segnala, giustamente, perché
// nella maggior parte dei casi `next/image` è la scelta migliore. La deroga sta
// QUI, una volta sola, invece di ripetersi in ogni pannello: il progetto ha un
// tetto sul numero di disabilitazioni proprio per impedire che diventino
// abitudine, e quel tetto l'ha già fermato una volta oggi.
// ─────────────────────────────────────────────────────────────────────────────
import type { CSSProperties } from "react";

interface Props {
  src: string;
  alt?: string;
  className?: string;
  style?: CSSProperties;
  testid?: string;
}

export const ImgSemplice = ({ src, alt = "", className, style, testid }: Props) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={src} alt={alt} className={className} style={style} data-testid={testid} />
);
