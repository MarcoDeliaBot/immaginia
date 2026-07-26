"use client";

import { notFound } from "next/navigation";

import { GeneraClient } from "@/app/(marketing)/genera-immagini/genera-client";

// ─────────────────────────────────────────────────────────────────────────────
// Anteprima isolata dello strumento con la persona **già entrata**.
//
// Su `/genera-immagini` il login lo decide il server, e giustamente: è lui a
// saperlo, e leggerlo dal browser faceva lampeggiare l'invito a registrarsi
// davanti a chi era già dentro. Il rovescio è che un test non può fingere di
// aver fatto l'accesso mettendo un finto `/api/auth/session`: la pagina non lo
// guarda nemmeno.
//
// Quindi il ramo «entrato» si verifica qui, montando il componente con il
// valore giusto. La pagina vera resta coperta dal caso «visitatore», e il
// collegamento fra i due lo garantisce il tipo del prop.
// ─────────────────────────────────────────────────────────────────────────────
export default function GeneraPreview() {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }

  return (
    <main
      lang="it"
      data-testid="genera-immagini"
      className="min-h-screen bg-[#0f1115] py-10 text-[#f3f5f9]"
    >
      <GeneraClient isLoggedIn />
    </main>
  );
}
