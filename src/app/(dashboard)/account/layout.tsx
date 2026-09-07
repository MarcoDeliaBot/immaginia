import type { Metadata } from "next";

// VOCE 164/290-adjacent (incarico 134): la pagina è un componente client e un
// componente client non può esportare `metadata` — senza questo layout la
// scheda del browser diceva il titolo della HOME. Un layout server minimo che
// non fa nulla se non dare il titolo giusto al segmento.
export const metadata: Metadata = { title: "Account · Immaginia" };

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
