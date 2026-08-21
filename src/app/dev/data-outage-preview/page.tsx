import { notFound } from "next/navigation";

import { ProjectsSection } from "@/app/(dashboard)/projects-section";
import { TemplatesSection } from "@/app/(dashboard)/templates-section";

// ─────────────────────────────────────────────────────────────────────────────
// Arnese di prova: le sezioni VERE della Dashboard, senza il muro del login.
//
// ── PERCHÉ SERVE UNA PAGINA APPOSTA ──
// `/dashboard` controlla la sessione **sul server**: una prova che finge la
// sessione con `page.route` non ci arriva, viene rimandata a `/sign-in`. E
// `/dev/dashboard-preview` monta `ProjectsView` con dati finti, quindi non
// passa mai dalle query — cioè non tocca mai il caso che qui interessa, che è
// proprio **cosa si vede quando le query falliscono**.
//
// Qui si montano `ProjectsSection` e `TemplatesSection`, che sono i componenti
// veri: fanno le loro chiamate, e la prova può rispondere 503 o 500 e guardare
// cosa compare.
//
// Come le altre rotte `/dev/*`, in produzione risponde 404 — ed è esclusa in
// `robots.ts`.
// ─────────────────────────────────────────────────────────────────────────────

export const dynamic = "force-dynamic";

export default function DataOutagePreview() {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }

  return (
    <div className="min-h-[100dvh] bg-background px-6 py-8">
      <main className="mx-auto flex max-w-5xl flex-col gap-10">
        <TemplatesSection />
        <ProjectsSection search="" />
      </main>
    </div>
  );
}
