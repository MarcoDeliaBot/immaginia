// ─────────────────────────────────────────────────────────────────────────────
// IL TELAIO DELLA CONSOLE ADMIN (fase 1, 8/8)
//
// Prima di oggi `/admin` non aveva nessun layout: la pagina è un componente
// client, e un componente client non può esportare `metadata` — quindi la
// console ereditava titolo e canonical della HOME. Non era un guaio di
// posizionamento (`robots.ts` vieta `/admin` da sempre, verificato), ma era una
// scheda del browser che diceva la cosa sbagliata su una stanza privata.
//
// Questo file esiste per tre ragioni, in ordine di importanza:
//  1. caricare `admin-tema.css` SOLO qui — così i token e JetBrains Mono non
//     pesano su nessuna pagina pubblica;
//  2. applicare il tema PRIMA del primo disegno;
//  3. dare finalmente un titolo e un `noindex` esplicito alla console.
// ─────────────────────────────────────────────────────────────────────────────

import type { Metadata } from "next";

import { quadroEsecuzione } from "@/lib/ambiente-esecuzione";

import "./admin-tema.css";
import "./admin-componenti.css";
import { AdminShell } from "./admin-shell";

export const metadata: Metadata = {
  title: "Console admin · Immaginia",
  // `robots.ts` già vieta `/admin` a chi rispetta le regole. Questo è il
  // secondo strato, quello che vale anche per un indirizzo arrivato per altra
  // via — un link incollato, una cronologia condivisa.
  robots: { index: false, follow: false, nocache: true },
};

const AdminLayout = ({ children }: { children: React.ReactNode }) => (
  <>
    {/* ⚠️ QUI NON C'È PIÙ NESSUNO SCRIPT DEL TEMA (voce 132, 15/8).
      * Ce n'era uno, e faceva il suo mestiere: applicava il tema della console
      * prima del primo disegno. Il guaio è che applicava il tema DELLA CONSOLE,
      * ricordato in una chiave tutta sua — quindi `/admin` poteva essere chiara
      * con il resto del sito scuro. Adesso lo script sta nel layout RADICE e
      * vale per tutte le pagine: la console eredita la stessa scelta, con la
      * stessa garanzia sul primo disegno e una riga in meno da mantenere. */}
    <div className="adm">
      {/* ⚠️ L'ambiente si legge QUI, sul server, e scende come proprietà: è un
        * dato vero (`VERCEL_ENV`), non un'ipotesi del browser. Il guscio è un
        * componente client e non potrebbe leggerlo da sé. */}
      <AdminShell ambiente={quadroEsecuzione().ambiente}>{children}</AdminShell>
    </div>
  </>
);

export default AdminLayout;
