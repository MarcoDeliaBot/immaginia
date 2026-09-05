import { protectServer } from "@/features/auth/utils";

import { AnalisiCondivisioniClient } from "./analisi-client";


import type { Metadata } from "next";

export const metadata: Metadata = { title: "Condivisioni · Immaginia" };


// VOCE 249: l'analisi delle condivisioni, per chi paga. La sessione prima
// di tutto; l'API non accetta mai un userId come parametro — viene da lì.
export default async function AnalisiCondivisioniPage() {
  await protectServer();
  return <AnalisiCondivisioniClient />;
}
