import Link from "next/link";

import { Spark } from "@/components/brand";
import { SidebarRoutes } from "./sidebar-routes";

// Sidebar dashboard STRETTA solo-icone (Marco 19/7): 76px, il logo è la
// sola scintilla del brand (il wordmark completo non ci sta). Resta fixed
// come via di rientro sempre visibile.
export const Sidebar = () => {
  return (
    <aside className="hidden lg:flex fixed flex-col w-[76px] left-0 shrink-0 h-full border-r bg-muted">
      <Link
        href="/dashboard"
        aria-label="Immaginia"
        className="flex items-center justify-center h-[68px] hover:opacity-75 transition"
      >
        <Spark className="size-7 text-primary" />
      </Link>
      <SidebarRoutes />
    </aside>
  );
};
