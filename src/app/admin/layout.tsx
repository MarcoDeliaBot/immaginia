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

import "./admin-tema.css";
import { InterruttoreTema, SCRIPT_TEMA } from "./admin-tema";

export const metadata: Metadata = {
  title: "Console admin · Immaginia",
  // `robots.ts` già vieta `/admin` a chi rispetta le regole. Questo è il
  // secondo strato, quello che vale anche per un indirizzo arrivato per altra
  // via — un link incollato, una cronologia condivisa.
  robots: { index: false, follow: false, nocache: true },
};

const AdminLayout = ({ children }: { children: React.ReactNode }) => (
  <>
    {/* ⚠️ Questo script gira PRIMA che React monti qualsiasi cosa, ed è l'unico
      * modo di non far lampeggiare il tema sbagliato a ogni caricamento.
      * `beforeInteractive` di `next/script` non serve e non basterebbe: è
      * pensato per i tag esterni, mentre qui ci vogliono due righe eseguite
      * subito, in linea, senza aspettare nessuna rete. Il contenuto è una
      * costante nostra, non arriva da nessun dato: vedi `admin-tema.tsx`. */}
    <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
    <div className="adm">
      {/* La testata nasce qui, minima, con dentro l'unica cosa che la fase 1
        * consegna. Non è un ponteggio da buttare: la fase 2 le aggiunge la
        * lente, il contrassegno dell'ambiente e le notifiche, e diventa la
        * `.topbar` del prototipo. Metterla nel layout invece che dentro
        * `page.tsx` non è una comodità: quel file è a UNA riga dal suo tetto
        * (673 su 674 in `check-quality-budgets.mjs`), e il tetto non si alza. */}
      <header className="adm-topbar" data-testid="admin-topbar">
        <span className="adm-eyebrow">Console interna · accesso riservato</span>
        <span style={{ flex: 1 }} />
        <InterruttoreTema />
      </header>
      {children}
    </div>
  </>
);

export default AdminLayout;
