import Link from "next/link";

import { Spark } from "@/components/brand";
import { SidebarRoutes } from "./sidebar-routes";

// Sidebar dashboard STRETTA solo-icone (Marco 19/7): 76px, il logo è la
// sola scintilla del brand (il wordmark completo non ci sta). Resta fixed
// come via di rientro sempre visibile.
export const Sidebar = () => {
  return (
    <aside
      data-testid="dashboard-mobile-nav"
      className="fixed inset-x-0 bottom-0 z-[70] flex h-[calc(72px+env(safe-area-inset-bottom))] min-w-0 border-t bg-muted/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:left-0 lg:top-0 lg:h-full lg:w-[76px] lg:flex-col lg:border-r lg:border-t-0 lg:bg-muted lg:pb-0"
    >
      <Link
        href="/dashboard"
        aria-label="Immaginia"
        className="hidden h-[68px] items-center justify-center transition hover:opacity-75 lg:flex"
      >
        <Spark className="size-7 text-primary" />
      </Link>
      <SidebarRoutes />
    </aside>
  );
};
