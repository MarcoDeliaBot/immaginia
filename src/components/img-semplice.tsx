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
// ── 9/8: l'elenco chiuso di proprietà è diventato uno SPREAD ────────────────
// Serviva `onLoad` (per leggere le misure vere di una foto) e `draggable`
// nell'anteprima ingrandibile. Allungare l'elenco una proprietà alla volta
// spinge il pannello successivo a rimettersi un `img` suo con la sua deroga —
// ed è proprio la cosa che il tetto sulle disabilitazioni esiste per impedire.
// Con lo spread questo componente accetta tutto ciò che accetta un `img`, e la
// deroga resta una sola per tutto il progetto.
import type { ComponentPropsWithoutRef } from "react";

type Props = ComponentPropsWithoutRef<"img"> & { src: string; testid?: string };

export const ImgSemplice = ({ alt = "", testid, ...resto }: Props) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img alt={alt} data-testid={testid} {...resto} />
);
