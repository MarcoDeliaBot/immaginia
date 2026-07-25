import { protectServer } from "@/features/auth/utils";

import { BoardClient } from "./board-client";

export default async function BoardPage() {
  await protectServer();

  return (
    <div className="mx-auto flex max-w-screen-xl flex-col pb-10">
      <BoardClient />
    </div>
  );
}
