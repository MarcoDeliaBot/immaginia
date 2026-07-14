import fs from "fs";
import path from "path";
import type { Metadata } from "next";

import "./immaginia-landing.css";

export const metadata: Metadata = {
  title: "Immaginia · Tutto quello che Canva ti fa pagare. Gratis.",
  description:
    "Editor grafico web italiano con AI: rimozione sfondo, PNG trasparente e resize multiformato, gratis e senza filigrana.",
};

// Landing v2 (design Open Design + innesti). In questa tappa è servita come
// route Next reale con la sua CSS nel pipeline dell'app; la componentizzazione
// in React è il punto 3 della roadmap.
export default function LandingPage() {
  const html = fs.readFileSync(
    path.join(process.cwd(), "src/app/(marketing)/_landing.html"),
    "utf8",
  );
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}
