import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { RecessoClient } from "./recesso-client";

// ⚠️ Fuori dai motori di proposito: è un gesto che si compie dentro il proprio
// account, non una pagina che deve essere trovata cercando. Indicizzarla
// porterebbe qui persone senza contratto, cioè richieste che non si possono
// registrare.
export const metadata: Metadata = {
  title: "Recesso e rimborso · Immaginia",
  description:
    "Esercita il diritto di recesso di 14 giorni o chiedi un rimborso: la richiesta viene registrata con la data.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/recesso" },
};

export default async function RecessoPage() {
  // Registrare una richiesta vuole un contratto, e un contratto vuole un nome:
  // si accompagna all'accesso e si torna qui, invece di mostrare un modulo che
  // si rifiuterebbe da solo al primo clic.
  const sessione = await auth();
  if (!sessione?.user) {
    redirect(`/sign-in?callbackUrl=${encodeURIComponent("/recesso")}`);
  }
  return <RecessoClient />;
}
