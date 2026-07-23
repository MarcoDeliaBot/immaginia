import { Navbar } from "./navbar";
import { Sidebar } from "./sidebar";

interface DashboardLayoutProps {
  children: React.ReactNode;
};

const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  return ( 
    <div className="min-h-[100dvh] overflow-x-clip bg-muted">
      <Sidebar />
      <div className="flex min-h-[100dvh] min-w-0 flex-col lg:pl-[76px]">
        <Navbar />
        <main className="min-w-0 flex-1 overflow-x-clip bg-white px-3 pb-[calc(88px+env(safe-area-inset-bottom))] pt-4 sm:px-5 sm:pt-5 lg:rounded-tl-2xl lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
};
 
export default DashboardLayout;
