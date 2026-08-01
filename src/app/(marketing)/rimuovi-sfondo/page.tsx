import fs from "fs";
import { Briciole } from "@/components/briciole";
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
  return (
    <>
      {/* La pagina e' HTML statico iniettato: la briciola sta prima, in un
          contenitore suo. Meglio sopra il contenuto che assente — Search
          Console conta il percorso, non l'eleganza dell'innesto. */}
      <div className="mx-auto max-w-5xl px-5 pt-6">
        <Briciole percorso="/rimuovi-sfondo" className="flex flex-wrap items-center gap-1.5 text-[14px] text-slate-500" />
      </div>
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </>
  );
}
