import { protectServer } from "@/features/auth/utils";

import { PremiClient } from "./premi-client";

// I premi sono legati alla persona: senza sessione non c'e' niente da mostrare.
export default async function PremiPage() {
  await protectServer();

  return (
    <div className="mx-auto flex max-w-screen-md flex-col pb-10">
      <PremiClient />
    </div>
  );
}
