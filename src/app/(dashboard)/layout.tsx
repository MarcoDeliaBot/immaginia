import { Navbar } from "./navbar";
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
      <div className="flex min-h-[100dvh] min-w-0 flex-col lg:pl-[var(--sidebar-w,76px)]">
        <Navbar />
        <main className="min-w-0 flex-1 overflow-x-clip bg-white px-3 pb-[calc(88px+env(safe-area-inset-bottom))] pt-4 sm:px-5 sm:pt-5 lg:rounded-tl-2xl lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
};
 
export default DashboardLayout;
