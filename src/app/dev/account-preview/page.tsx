"use client";

// SOLO SVILUPPO / E2E: la pagina Account senza sessione vera, così le prove del
// browser possono guardarla. In produzione risponde 404.
//
// ── PERCHÉ È NATA (7/8, voce 32) ──
// Estraendo `account.*` dal pacchetto iniziale (70 chiavi, 3.714 byte) restava
// un buco: le altre superfici estratte hanno tutte una pagina che una prova può
// aprire — `/sign-in` per l'accesso, `/dev/support-preview` per l'assistenza,
// `/video` per lo Studio — mentre `/account` sta dietro `useSession()` e senza
// sessione non si disegna. Quindi era l'unico gruppo il cui difetto peggiore —
// le chiavi grezze al posto del testo — nessuno avrebbe potuto vedere prima di
// Marco, in produzione.
//
// ⚠️ La sessione finta sta QUI e non dentro la prova, ed è misurato: simulare
// `/api/auth/session` con `page.route` non funziona, perché il layout radice
// passa la sessione già risolta a `<SessionProvider>` e il client non la chiede
// mai — contando le richieste ne partono zero. Un `SessionProvider` annidato
// vince sul suo sottoalbero; vedi `dev/analytics-preview/page.tsx`, dove la
// stessa lezione è scritta per esteso.
import { notFound } from "next/navigation";
import { SessionProvider } from "next-auth/react";

import AccountPage from "@/app/(dashboard)/account/page";

export default function AccountPreview() {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }

  return (
    <SessionProvider
      session={{
        user: { name: "Anteprima", email: "anteprima@immaginia.test" },
        expires: "2099-01-01T00:00:00.000Z",
      }}
    >
      <AccountPage />
    </SessionProvider>
  );
}
