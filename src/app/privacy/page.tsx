import type { Metadata } from "next";

import { LegalPage } from "@/features/legal/legal-content";

export const metadata: Metadata = {
  title: "Privacy · Immaginia",
  description:
    "Come Immaginia tratta i tuoi dati: account, progetti, AI nel browser. Non vendiamo i tuoi dati.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return <LegalPage doc="privacy" />;
}
