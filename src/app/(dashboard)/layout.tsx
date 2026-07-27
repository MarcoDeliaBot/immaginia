import { DashboardHeader } from "./dashboard-header";
import { DashboardSearchProvider } from "./dashboard-search";
import { Sidebar } from "./sidebar";

// Font di design (caricamento pigro, Marco 23/7): la dashboard disegna le
// anteprime-pagina dei progetti (project-page-preview → StaticCanvas), quindi
// qui servono tutte le famiglie. Fuori da editor/dashboard non si caricano.
import "../fonts-design.css";

interface DashboardLayoutProps {
  children: React.ReactNode;
};

const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  return ( 
    <div className="min-h-[100dvh] overflow-x-clip bg-muted">
      <Sidebar />
      {/* Il rientro segue la barra laterale (27/7): la variabile la imposta la
          barra stessa, cosi' questo resta un componente server e non deve
          sapere se il pannello e' aperto. Senza, allargandola il contenuto ci
          finirebbe sotto. */}
      {/* La ricerca sta in testata e filtra il contenuto: sono due alberi
          diversi, e il provider e' il ponte piu' piccolo possibile fra i due.
          Vedi `dashboard-search.tsx` per le alternative scartate. */}
      <DashboardSearchProvider>
        <div className="flex min-h-[100dvh] min-w-0 flex-col lg:pl-[var(--sidebar-w,224px)]">
          <DashboardHeader />
          {/* Padding orizzontale 24–40px come da riferimento: il contenuto
              respira senza staccarsi dai bordi su monitor larghi. */}
          <main className="min-w-0 flex-1 overflow-x-clip bg-white px-3 pb-[calc(88px+env(safe-area-inset-bottom))] pt-4 sm:px-5 sm:pt-5 lg:rounded-tl-2xl lg:px-8 lg:pb-14 lg:pt-6">
            {children}
          </main>
        </div>
      </DashboardSearchProvider>
    </div>
  );
};
 
export default DashboardLayout;
