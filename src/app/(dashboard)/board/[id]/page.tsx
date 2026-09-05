import { protectServer } from "@/features/auth/utils";

import { BoardView } from "./board-view";


import type { Metadata } from "next";

export const metadata: Metadata = { title: "Board · Immaginia" };


export default async function BachecaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await protectServer();
  const { id } = await params;

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col pb-10">
      <BoardView boardId={id} />
    </div>
  );
}
