"use client";

/* Pagina d'atterraggio a fondo scuro fisso: questo guscio resta scuro di giorno
 * e di notte, per scelta. I colori chiari qui dentro NON passano dai token
 * apposta: se prendessero il tema, di giorno diventerebbero scuri su scuro. */


import { notFound } from "next/navigation";
import { useSearchParams } from "next/navigation";

import { AccettaInvito } from "@/app/invito/[token]/accetta-invito";
import { isProjectRole } from "@/lib/project-workflow";

// ─────────────────────────────────────────────────────────────────────────────
// Anteprima isolata dei tre stati dell'invito.
//
// Su `/invito/[token]` la sessione la legge il **server**, e giustamente: è lui
// a saperla, e un componente che la indovina dal browser mostrerebbe per un
// istante la schermata sbagliata. Il rovescio è che un test non può fingere di
// essere entrato mettendo un finto `/api/auth/session`: la pagina non lo guarda.
//
// Quindi i rami «entrato con l'indirizzo giusto» e «entrato con un altro
// indirizzo» si verificano qui, montando il componente con i valori veri. Il
// caso «non entrato» resta coperto sulla pagina vera, e il collegamento fra i
// due lo garantisce il tipo delle proprietà.
//
// È lo stesso schema di `/dev/genera-preview`, per la stessa ragione.
// ─────────────────────────────────────────────────────────────────────────────
export default function InvitoPreview() {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }

  const params = useSearchParams();
  const role = params.get("role") ?? "editor";
  const sessionEmail = params.get("sessionEmail");

  return (
    <main
      lang="it"
      data-testid="invito-page"
      className="grid min-h-screen place-items-center bg-[#0f1115] px-5 py-12 text-[#f3f5f9]"
    >
      <div className="w-full max-w-xl">
        <AccettaInvito
          token={params.get("token") ?? "token-di-prova"}
          invitoEmail={params.get("invitoEmail") ?? "bea@example.com"}
          role={isProjectRole(role) ? role : "editor"}
          sessionEmail={sessionEmail && sessionEmail.length ? sessionEmail : null}
        />
      </div>
    </main>
  );
}
