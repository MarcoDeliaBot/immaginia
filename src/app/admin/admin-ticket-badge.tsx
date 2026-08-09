"use client";

// ─────────────────────────────────────────────────────────────────────────────
// NOTIFICA TICKET (richiesta Marco 24/7).
//
// Il link "Ticket" del pannello porta ora il numero di ticket **aperti**, e si
// aggiorna da solo ogni minuto: prima bisognava entrare nella coda per sapere
// se qualcuno aveva scritto.
//
// Scelte, tutte per non essere fastidiosi:
// · zero ticket aperti → **nessun pallino**. Un badge che segna "0" è rumore.
// · la priorità alta colora di rosso invece di aggiungere un secondo numero.
// · l'aggiornamento è silenzioso: se la rete cade, il badge tiene l'ultimo
//   valore invece di lampeggiare a zero.
// · si ferma quando la scheda è in secondo piano — non ha senso interrogare il
//   server mentre nessuno guarda.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useRef, useState } from "react";

import { adminHeaders } from "./admin-types";

const REFRESH_MS = 60_000;

interface TicketCount {
  open: number;
  working: number;
  urgent: number;
}

export const AdminTicketBadge = ({ adminKey }: { adminKey: string }) => {
  const [count, setCount] = useState<TicketCount | null>(null);
  const alive = useRef(true);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/tickets/count", {
        headers: adminHeaders(adminKey),
      });
      if (!response.ok) return; // tiene l'ultimo valore buono
      const body = await response.json();
      if (!alive.current || body?.ok !== true) return;
      setCount({
        open: Number(body.open) || 0,
        working: Number(body.working) || 0,
        urgent: Number(body.urgent) || 0,
      });
    } catch {
      /* rete assente: il badge resta com'era */
    }
  }, [adminKey]);

  useEffect(() => {
    alive.current = true;
    void load();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, REFRESH_MS);
    // tornando sulla scheda si riallinea subito, senza aspettare il minuto
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive.current = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  if (!count || count.open <= 0) return null;

  const urgent = count.urgent > 0;
  const label = [
    `${count.open} ${count.open === 1 ? "ticket aperto" : "ticket aperti"}`,
    urgent ? `${count.urgent} ad alta priorità` : null,
    count.working > 0 ? `${count.working} in lavorazione` : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <span
      data-testid="admin-ticket-badge"
      data-open={count.open}
      data-urgent={urgent ? "true" : "false"}
      title={label}
      className={`ml-1 inline-flex h-6 min-w-6 items-center justify-center rounded-full px-2 text-[13px] font-bold tabular-nums ${
        urgent ? "bg-adm-guasto-pieno text-adm-su-accento" : "bg-adm-accento text-adm-su-accento"
      }`}
    >
      {count.open > 99 ? "99+" : count.open}
      <span className="sr-only"> — {label}</span>
    </span>
  );
};
