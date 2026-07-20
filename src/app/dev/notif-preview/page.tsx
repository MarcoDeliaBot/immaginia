"use client";

// SOLO SVILUPPO: anteprima isolata della CAMPANELLA notifiche (S4), per
// testarla in sandbox dove il database Neon non è raggiungibile e la
// /dashboard è protetta da login. In produzione risponde 404.
import { notFound } from "next/navigation";

import { NotificationBell } from "@/features/social/notification-bell";

export default function NotifPreview() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="w-full flex items-center p-4 h-[68px] border-b bg-white">
        <span className="font-semibold text-slate-800">immaginia</span>
        <div className="ml-auto flex items-center gap-2">
          <NotificationBell />
        </div>
      </nav>
      <div className="p-8 text-[15px] text-slate-500">
        Anteprima campanella notifiche (solo sviluppo).
      </div>
    </div>
  );
}
