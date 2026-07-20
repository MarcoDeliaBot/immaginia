import type { Metadata } from "next";

import { LegalPage } from "@/features/legal/legal-content";

export const metadata: Metadata = {
  title: "Termini di Servizio · Immaginia",
  description:
    "I termini d'uso di Immaginia: editor grafico gratuito in beta aperta. I tuoi design restano tuoi.",
  alternates: { canonical: "/termini" },
};

export default function TerminiPage() {
  return <LegalPage doc="terms" />;
}
