import fs from "fs";
import path from "path";
import type { Metadata } from "next";

import "../immaginia-landing.css"; // sistema visivo condiviso
import "./page.css"; // stili specifici della quick action

export const metadata: Metadata = {
  // 60 caratteri: oltre, Google tronca (audit 25/7)
  title: "Rimuovi lo sfondo da un'immagine, gratis · Immaginia",
  description:
    "Rimozione sfondo online gratis: carica una foto e ottieni un PNG trasparente in pochi secondi. Senza filigrana e senza account.",
  // Senza canonical proprio, la pagina dichiarava la home come originale:
  // equivaleva a chiedere a Google di non indicizzarla (audit 25/7).
  alternates: { canonical: "/rimuovi-sfondo" },
};

export default function RimuoviSfondoPage() {
  const html = fs.readFileSync(
    path.join(process.cwd(), "src/app/(marketing)/rimuovi-sfondo/_rs.html"),
    "utf8",
  );
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}
