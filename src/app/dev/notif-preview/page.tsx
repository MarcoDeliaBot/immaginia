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
      <div className="max-w-2xl p-8 text-[15px] leading-6 text-muted-foreground">
        <p>Anteprima campanella notifiche (solo sviluppo).</p>
        <p className="mt-3">
          La campanella qui sopra è quella vera: senza sessione l&apos;elenco è vuoto
          e la prova della voce 170 simula le notifiche con le sue finte rotte.
          Il gruppo `notif` delle stringhe è caricato dal modulo en-notif, che la
          campanella registra all&apos;import.
        </p>
      </div>
    </div>
  );
}
