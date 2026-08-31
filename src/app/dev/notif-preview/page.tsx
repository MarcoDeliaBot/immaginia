"use client";

// SOLO SVILUPPO: anteprima isolata della CAMPANELLA notifiche (S4), per
// testarla in sandbox dove il database Neon non è raggiungibile e la
// /dashboard è protetta da login. In produzione risponde 404.
import { notFound } from "next/navigation";

import { NotificationBell } from "@/features/social/notification-bell";

export default function NotifPreview() {
  // Come le altre rotte-arnese: anche nel build di prova (NEXT_PUBLIC_E2E)
  // la campanella deve essere raggiungibile, altrimenti la prova prova un muro.
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }
  return (
    <div className="min-h-screen bg-muted">
      <nav className="w-full flex items-center p-4 h-[68px] border-b bg-card">
        <span className="font-semibold text-foreground">immaginia</span>
        <div className="ml-auto flex items-center gap-2">
          <NotificationBell />
        </div>
      </nav>
      <div className="p-8 text-[15px] text-muted-foreground">
        Anteprima campanella notifiche (solo sviluppo).
      </div>
    </div>
  );
}
