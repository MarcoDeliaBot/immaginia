"use client";

// ─────────────────────────────────────────────────────────────────────────────
// MANUTENZIONE — le operazioni che si fanno una volta (27/7).
//
// Migrazione del database e bonifica delle immagini stavano staccate in fondo
// al pannello, in mezzo alle cose di tutti i giorni. Sono lo stesso mestiere:
// si eseguono una volta, si guarda l'esito, e non si toccano piu'. Stando
// insieme si trovano insieme.
//
// E c'e' una ragione di misura, che vale la pena dire: `page.tsx` ha un budget
// bloccante ed era al tetto. Montare due pannelli invece di uno costava due
// righe che non c'erano. Un contenitore che ha senso di suo risolve tutte e
// due le cose — quel tetto esiste proprio per provocare questa scelta invece
// di far crescere il file un'altra volta.
// ─────────────────────────────────────────────────────────────────────────────
import { AdminMigratePanel } from "./admin-migrate-panel";
import { AdminOffloadPanel } from "./admin-offload-panel";
import { AdminRecoveryPanel } from "./admin-recovery-panel";

export const AdminMaintenanceSection = ({ adminKey }: { adminKey: string }) => (
  <div className="space-y-4">
    <AdminMigratePanel adminKey={adminKey} />
    <AdminOffloadPanel adminKey={adminKey} />
    <AdminRecoveryPanel adminKey={adminKey} />
  </div>
);
