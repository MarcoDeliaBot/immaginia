import { protectServer } from "@/features/auth/utils";

import { AttivitaClient } from "./attivita-client";

export default async function AttivitaPage() {
  await protectServer();

  return (
    <div className="mx-auto flex max-w-screen-lg flex-col pb-10">
      <AttivitaClient />
    </div>
  );
}
