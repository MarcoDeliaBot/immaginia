import { RicordaInvito } from "@/features/premi/ricorda-invito";
import { DashboardHeader } from "./dashboard-header";
import { DashboardSearchProvider } from "./dashboard-search";
import { Sidebar } from "./sidebar";
import { TrialDraftGate } from "@/features/editor/components/trial-draft-gate";

// Font di design (caricamento pigro, Marco 23/7): la dashboard disegna le
// anteprime-pagina dei progetti (project-page-preview → StaticCanvas), quindi
// qui servono tutte le famiglie. Fuori da editor/dashboard non si caricano.
import "../fonts-design.css";
/* La pillola del tema (voce 132-C): le stesse classi della landing,
    con i valori giorno/notte incorporati — solo per la dashboard. */
import "../pillola-tema-dashboard.css";

interface DashboardLayoutProps {
  children: React.ReactNode;
};

// ─────────────────────────────────────────────────────────────────────────────
// TESTATA SOPRA TUTTO, BARRA SOTTO (27/7, correttivo pixel).
//
// Prima la testata stava DENTRO la colonna del contenuto, quindi cominciava
// dopo la barra laterale: il logo finiva a 224px dal bordo, e nell'angolo in
// alto a sinistra restava l'interruttore della barra — due marchi vicini, che
// e' il «logo duplicato» segnalato.
//
// Nel riferimento la testata attraversa **tutta** la larghezza e la barra
// comincia sotto di essa. Non e' un dettaglio di allineamento: e' cio' che fa
// leggere il logo come identita' del prodotto invece che come intestazione di
// una colonna.
// ─────────────────────────────────────────────────────────────────────────────

const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  return (
    <DashboardSearchProvider>
      {/* Qui la sessione c'e': se un codice era stato ricordato prima
          dell'iscrizione, adesso si usa — senza chiedere niente a nessuno.
          Chi arriva da un link di invito ha gia' fatto la sua scelta
          cliccando, e una finestra di conferma e' il passo dove ci si ferma. */}
      <RicordaInvito loggato />
      {/* `data-tocco-comodo`: su telefono i comandi qui dentro non scendono
          sotto i 44px. La regola sta in `globals.css`, col perché. */}
      <div data-tocco-comodo className="flex min-h-[100dvh] flex-col overflow-x-clip bg-muted">
        <DashboardHeader />
        <div className="flex min-h-0 flex-1">
          <Sidebar />
          {/* Il rientro segue la barra laterale: la variabile la imposta la
              barra stessa, cosi' questo resta un componente server e non deve
              sapere se il pannello e' aperto. */}
          <div className="flex min-w-0 flex-1 flex-col lg:pl-[var(--sidebar-w,196px)]">
            {/* ⚠️ `bg-background` e non `bg-card` (voce 132): il bianco fisso
                restava bianco anche a tema notte, ed era il foglio piu' grande
                della Dashboard — cioe' il modo piu' visibile in cui la scelta
                dell'utente veniva ignorata. Il token vale in tutti e due i temi. */}
            <main className="min-w-0 flex-1 overflow-x-clip bg-background px-3 pb-[calc(88px+env(safe-area-inset-bottom))] pt-4 sm:px-5 sm:pt-5 lg:rounded-tl-2xl lg:px-7 lg:pb-12 lg:pt-6">
              <TrialDraftGate />
              {children}
            </main>
          </div>
        </div>
      </div>
    </DashboardSearchProvider>
  );
};

export default DashboardLayout;
