import { protectServer } from "@/features/auth/utils";

import { BoardsList } from "./boards-list";


import type { Metadata } from "next";

export const metadata: Metadata = { title: "Board · Immaginia" };


// `/board` non e' piu' le quattro colonne fisse con dentro tutti i progetti:
// e' l'elenco delle bacheche. Il flusso di revisione sta in `/board/revisione`.
export default async function BoardPage() {
  await protectServer();

  return (
    <div className="mx-auto flex max-w-screen-xl flex-col pb-10">
      <BoardsList />
    </div>
  );
}
