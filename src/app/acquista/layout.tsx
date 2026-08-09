import type { Metadata } from "next";

// ─────────────────────────────────────────────────────────────────────────────
// LA SCHERMATA D'ORDINE — un layout suo, e non è burocrazia (8/8)
//
// ── PERCHÉ SERVE QUESTO FILE ──
// La pagina è un componente client (ha due caselle e uno stato), e un
// componente client **non può esportare `metadata`**. Senza un layout server
// accanto, `/acquista` erediterebbe titolo e canonical della home — cioè
// chiederebbe a Google di indicizzarsi come se fosse la home. È un difetto già
// pagato su `/demo`, `/gallery` e `/video`.
//
// ── E PERCHÉ FUORI DAI MOTORI ──
// Questa pagina non è contenuto: è un passaggio di una transazione, esiste solo
// per chi ha già scelto un piano ed è dentro il proprio account. Indicizzarla
// porterebbe sui motori una schermata che a un visitatore anonimo non dice
// niente e non fa niente.
// ─────────────────────────────────────────────────────────────────────────────
export const metadata: Metadata = {
  title: "Conferma l'ordine — Immaginia",
  robots: { index: false, follow: false },
};

export default function AcquistaLayout({ children }: { children: React.ReactNode }) {
  return children;
}
