import type { Metadata } from "next";

import { protectServer } from "@/features/auth/utils";

import { TraguardiClient } from "./traguardi-client";

// ⚠️ FUORI DAI MOTORI, e non per dimenticanza: qui dentro ci sono le sfide
// settimanali e i percorsi a metà di UNA persona. Gli attestati — che sono
// fatti per essere condivisi — hanno già una pagina pubblica loro
// (`/attestato/<token>`) e compaiono sul profilo. Questa è la stanza di chi li
// ha presi, non la vetrina.
export const metadata: Metadata = {
  title: "I tuoi traguardi · Immaginia",
  robots: { index: false, follow: false },
};

export default async function TraguardiPage() {
  await protectServer();

  return (
    <div className="mx-auto flex w-full max-w-screen-md flex-col px-4 py-6 pb-12">
      <TraguardiClient />
    </div>
  );
}
