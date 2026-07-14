import fs from "fs";
import path from "path";
import type { Metadata } from "next";

import "../immaginia-landing.css"; // sistema visivo condiviso
import "./page.css"; // stili specifici della quick action

export const metadata: Metadata = {
  title: "Rimuovi lo sfondo da un'immagine — gratis e senza filigrana · Immaginia",
  description:
    "Rimozione sfondo online gratis: carica una foto, ottieni un PNG trasparente in pochi secondi. Senza filigrana, senza account. Poi continua a modificare in Immaginia.",
};

export default function RimuoviSfondoPage() {
  const html = fs.readFileSync(
    path.join(process.cwd(), "src/app/(marketing)/rimuovi-sfondo/_rs.html"),
    "utf8",
  );
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}
