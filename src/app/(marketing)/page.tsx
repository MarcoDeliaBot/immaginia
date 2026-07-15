import fs from "fs";
import path from "path";
import type { Metadata } from "next";

import { auth } from "@/auth";

import "./immaginia-landing.css";

export const metadata: Metadata = {
  title: "Immaginia · Tutto quello che Canva ti fa pagare. Gratis.",
  description:
    "Editor grafico web italiano con AI: rimozione sfondo, PNG trasparente e resize multiformato, gratis e senza filigrana.",
};

const NAV_GUEST = `<a href="/sign-in" class="btn btn-quiet hide-mobile">Accedi</a>
      <a href="/sign-up" class="btn btn-magia btn-sm" data-od-id="nav-cta">Crea gratis</a>`;

const NAV_LOGGED = `<a href="/dashboard" class="btn btn-magia btn-sm" data-od-id="nav-cta">Vai alla dashboard →</a>`;

// Landing v2 — session-aware: se l'utente è loggato, la nav lo porta alla dashboard.
export default async function LandingPage() {
  const session = await auth();

  let html = fs.readFileSync(
    path.join(process.cwd(), "src/app/(marketing)/_landing.html"),
    "utf8",
  );

  if (session?.user) {
    html = html.replace(NAV_GUEST, NAV_LOGGED);
    // anche il CTA hero cambia invito
    html = html.replace(
      ">Crea gratis — senza carta di credito</a>",
      ">Apri i tuoi progetti →</a>",
    );
    html = html.replace(
      'href="/sign-up" class="btn btn-magia btn-lg" data-od-id="hero-cta"',
      'href="/dashboard" class="btn btn-magia btn-lg" data-od-id="hero-cta"',
    );
  }

  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}
