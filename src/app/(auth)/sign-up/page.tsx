import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SignUpCard } from "@/features/auth/components/sign-up-card";
import { RicordaInvito } from "@/features/premi/ricorda-invito";

import { auth } from "@/auth";

// Prima ereditava titolo, descrizione e canonical dalla home: per Google era
// un doppione della homepage, non la pagina di registrazione. (audit SEO 25/7)
export const metadata: Metadata = {
  title: "Crea il tuo account gratuito · Immaginia",
  description:
    "Registrati gratis a Immaginia: editor grafico completo, strumenti AI, 156 famiglie di font e una community creativa. Nessuna carta richiesta durante la beta.",
  alternates: { canonical: "/sign-up" },
  openGraph: {
    title: "Crea il tuo account gratuito · Immaginia",
    description:
      "Editor completo, strumenti AI e community. Gratis durante la beta.",
    url: "/sign-up",
    type: "website",
    // Next NON eredita le immagini del layout radice quando la pagina
    // definisce il proprio openGraph: senza questa riga la condivisione
    // resta senza anteprima (audit SEO 25/7).
    images: ["/og.png"],
  },
};

const SignUpPage = async () => {
  const session = await auth();

  if (session) {
    redirect("/");
  }

  return (
    <>
      {/* Ricorda `?invito=CODICE`: qui non esiste ancora un account a cui
          attribuirlo, e fra il clic e l'iscrizione si perderebbe. */}
      <RicordaInvito loggato={false} />
      <SignUpCard />
    </>
  );
};

export default SignUpPage;
