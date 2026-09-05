import { protectServer } from "@/features/auth/utils";

import { BoardClient } from "../board-client";


import type { Metadata } from "next";

export const metadata: Metadata = { title: "Revisione · Immaginia" };


// ─────────────────────────────────────────────────────────────────────────────
// IL FLUSSO DI REVISIONE (spostato qui il 30/7).
//
// Era `/board`, cioe' l'unica Bacheca che esistesse. Dal 30/7 `/board` e'
// l'elenco delle bacheche che crei tu, e questa resta com'era al suo indirizzo:
// e' l'UNICO posto dove si cambia lo stato di un progetto, coi permessi e le
// mail a chi deve muoversi. Cancellarla per fare spazio alle bacheche nuove
// avrebbe buttato via una funzione intera.
// ─────────────────────────────────────────────────────────────────────────────
export default async function FlussoRevisionePage() {
  await protectServer();

  return (
    <div className="mx-auto flex max-w-screen-xl flex-col pb-10">
      <BoardClient />
    </div>
  );
}
